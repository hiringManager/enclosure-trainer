// Piano engine: sampled Salamander piano with a synthesized fallback,
// convolution reverb, metronome clicks and a panic/fade-out.

const SAMPLE_NOTES = (() => {
  const map = {};
  for (let octave = 1; octave <= 7; octave += 1) {
    for (const [name, pc] of [['C', 0], ['Ds', 3], ['Fs', 6], ['A', 9]]) {
      map[12 * (octave + 1) + pc] = `${name}${octave}`;
    }
  }
  map[108] = 'C8';
  return map;
})();

export class PianoEngine {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.status = 'idle';
    this.onStatus = null;
    this.voices = new Set();
    this.initPromise = null;
    this.wave = null;
    this.pedal = false;
  }

  async init() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this._buildGraph();
      this.initPromise = this._loadSamples();
    }
    if (this.initPromise) await this.initPromise;
    return this;
  }

  async resume() {
    if (this.ctx && this.ctx.state !== 'running') {
      await this.ctx.resume();
    }
  }

  _setStatus(status) {
    this.status = status;
    this.onStatus?.(status, this.buffers.size);
  }

  _buildGraph() {
    const ctx = this.ctx;

    this.bus = ctx.createGain();
    this.lineBus = ctx.createGain();
    this.backingBus = ctx.createGain();
    this.lineBus.connect(this.bus);
    this.backingBus.connect(this.bus);

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 24;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.25;

    this.dry = ctx.createGain();
    this.dry.gain.value = 1;

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._makeImpulse(2.9, 2.7);

    this.wet = ctx.createGain();
    this.wet.gain.value = 0.32;

    this.clickBus = ctx.createGain();
    this.clickBus.gain.value = 1;

    this.bus.connect(this.dry);
    this.dry.connect(this.master);
    this.bus.connect(this.reverb);
    this.reverb.connect(this.wet);
    this.wet.connect(this.master);

    this.clickBus.connect(this.master);
    this.master.connect(this.compressor);
    this.compressor.connect(ctx.destination);

    this._buildWave();
  }

  _buildWave() {
    const real = new Float32Array(11);
    const imag = new Float32Array([0, 1, 0.5, 0.28, 0.16, 0.1, 0.06, 0.04, 0.025, 0.015, 0.01]);
    this.wave = this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  _makeImpulse(seconds = 2.8, decay = 2.6) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, length, rate);
    const preDelay = Math.floor(rate * 0.014);

    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      let lowpass = 0;
      for (let i = 0; i < length; i += 1) {
        const noise = Math.random() * 2 - 1;
        lowpass = lowpass * 0.7 + noise * 0.3;
        const t = i / length;
        const fadeIn = i < preDelay ? 0 : Math.min(1, (i - preDelay) / (rate * 0.02));
        const envelope = Math.pow(1 - t, decay) * fadeIn;
        data[i] = lowpass * envelope * 0.7;
      }
    }
    return impulse;
  }

  async _loadSamples() {
    this._setStatus('loading');
    const entries = Object.entries(SAMPLE_NOTES);
    await Promise.allSettled(entries.map(async ([midi, name]) => {
      const url = new URL(`samples/${name}.mp3`, document.baseURI);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Missing sample ${name}`);
      const data = await response.arrayBuffer();
      const buffer = await this.ctx.decodeAudioData(data);
      this.buffers.set(Number(midi), buffer);
    }));

    if (this.buffers.size > 0) this._setStatus('samples');
    else this._setStatus('synth');
  }

  setReverb(amount) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.wet.gain.setTargetAtTime(Math.max(0.0001, amount * 0.85), now, 0.03);
  }

  setVolume(amount) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(Math.max(0.0001, amount), now, 0.03);
  }

  createRecordingStream() {
    if (!this.ctx) return null;
    if (!this.recordDest) {
      this.recordDest = this.ctx.createMediaStreamDestination();
      this.compressor.connect(this.recordDest);
    }
    return this.recordDest.stream;
  }

  setPedal(on) {
    this.pedal = Boolean(on);
  }

  setMix({ line, backing, click } = {}) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (line !== undefined) this.lineBus.gain.setTargetAtTime(Math.max(0.0001, line), now, 0.03);
    if (backing !== undefined) this.backingBus.gain.setTargetAtTime(Math.max(0.0001, backing), now, 0.03);
    if (click !== undefined) this.clickBus.gain.setTargetAtTime(Math.max(0.0001, click), now, 0.03);
  }

  playClick(when, accent = false, level = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const time = Math.max(when, ctx.currentTime);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = accent ? 1760 : 1320;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime((accent ? 0.16 : 0.1) * level, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    osc.connect(gain);
    gain.connect(this.clickBus);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  playNote(midi, when, velocity = 0.8, duration = 0.6, bus = 'line') {
    if (!this.ctx) return;
    const time = Math.max(when, this.ctx.currentTime + 0.002);
    const output = bus === 'backing' ? this.backingBus : this.lineBus;
    if (this.buffers.size > 0) this._playSample(midi, time, velocity, duration, output);
    else this._playSynth(midi, time, velocity, duration, output);
  }

  _nearestSample(midi) {
    let nearest = null;
    let distance = Infinity;
    for (const key of this.buffers.keys()) {
      const d = Math.abs(key - midi);
      if (d < distance) {
        distance = d;
        nearest = key;
      }
    }
    return nearest;
  }

  _playSample(midi, when, velocity, duration, output = this.lineBus) {
    const ctx = this.ctx;
    const sampleMidi = this._nearestSample(midi);
    const buffer = this.buffers.get(sampleMidi);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = Math.pow(2, (midi - sampleMidi) / 12);

    // Single-layer samples: use velocity to open the tone up, the way a
    // harder hammer strike sounds brighter.
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 0.4;
    const cutoff = 1400 + velocity * 9200;
    tone.frequency.setValueAtTime(cutoff, when);
    tone.frequency.setTargetAtTime(Math.max(850, cutoff * 0.5), when + 0.01, 0.45);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.35, Math.min(0.35, (midi - 60) / 90));

    const gain = ctx.createGain();
    const level = 0.46 * velocity;
    const naturalEnd = when + buffer.duration / source.playbackRate.value;
    const releaseAt = this.pedal
      ? Math.min(naturalEnd, when + 3.2)
      : when + Math.max(0.24, duration);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.007);
    gain.gain.setValueAtTime(level, releaseAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, releaseAt + 0.3);

    source.connect(tone);
    tone.connect(panner);
    panner.connect(gain);
    gain.connect(output);
    source.start(when);
    source.stop(Math.min(releaseAt + 0.35, naturalEnd + 0.05));

    const voice = { source, gain };
    this.voices.add(voice);
    source.onended = () => this.voices.delete(voice);
  }

  _playSynth(midi, when, velocity, duration, output = this.lineBus) {
    const ctx = this.ctx;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);

    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    if (this.wave) osc.setPeriodicWave(this.wave);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'triangle';
    shimmer.frequency.value = freq * 2.003;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.08;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(Math.min(12000, freq * 12), when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.2), when + 1.4);

    const gain = ctx.createGain();
    const level = 0.34 * velocity;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(level * 0.45, when + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(1.3, duration + 1));

    osc.connect(filter);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    const stopAt = when + Math.max(1.5, duration + 1.2);
    osc.start(when);
    shimmer.start(when);
    osc.stop(stopAt);
    shimmer.stop(stopAt);

    const voice = { source: osc, gain };
    this.voices.add(voice);
    osc.onended = () => this.voices.delete(voice);
  }

  panic() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const voice of this.voices) {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(0.0001, now, 0.012);
        voice.source.stop(now + 0.08);
      } catch {
        // Already stopped.
      }
    }
    this.voices.clear();
  }
}
