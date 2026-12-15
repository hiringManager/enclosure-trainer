// Microphone note detection for wait-for-me checking.

import { detectPitch, frequencyToMidi } from './pitch.js';

export class MicInput {
  constructor({ audioContext, onNote, onStatus, onHeard, minClarity = 0.88 }) {
    this.ctx = audioContext;
    this.onNote = onNote;
    this.onStatus = onStatus;
    this.onHeard = onHeard;
    this.minClarity = minClarity;

    this.stream = null;
    this.source = null;
    this.analyser = null;
    this.data = null;
    this.timer = null;
    this.active = false;

    this.history = [];
    this.lastEmitted = null;
    this.lastEmitAt = 0;
    this.prevRms = 0;
    this.noiseFloor = 0.003;
    this.heard = null;
  }

  async start() {
    if (this.active) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.onStatus?.('unsupported');
      return false;
    }

    this.onStatus?.('requesting');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      this.onStatus?.('denied');
      return false;
    }

    this.source = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 4096;
    this.source.connect(this.analyser);
    this.data = new Float32Array(this.analyser.fftSize);
    this.active = true;
    this.onStatus?.('listening');
    this.timer = window.setInterval(() => this.tick(), 55);

    const track = this.stream.getAudioTracks()[0];
    if (track) track.onended = () => this.stop();
    return true;
  }

  stop() {
    if (!this.active && !this.stream) return;
    this.active = false;
    window.clearInterval(this.timer);
    this.timer = null;
    const stream = this.stream;
    this.stream = null;
    stream?.getTracks().forEach((track) => track.stop());
    this.source?.disconnect();
    this.source = null;
    this.analyser = null;
    this.history = [];
    this.lastEmitted = null;
    this.heard = null;
    this.onHeard?.(null);
    this.onStatus?.('stopped');
  }

  tick() {
    if (!this.analyser) return;
    this.analyser.getFloatTimeDomainData(this.data);
    this.feed(this.data, this.ctx.sampleRate);
  }

  /**
   * Process one frame of time-domain audio. Returns the detected MIDI note
   * (or null) and fires onNote once a note is stable and newly articulated.
   */
  feed(samples, sampleRate) {
    const { freq, clarity, rms } = detectPitch(samples, sampleRate, {
      maxFreq: 4200,
      rmsFloor: 0.002,
    });
    const gate = Math.max(0.003, this.noiseFloor);
    const previousHeard = this.heard;

    if (!freq || clarity < this.minClarity || rms < gate) {
      this.history.length = 0;
      if (rms < gate * 0.6) this.lastEmitted = null;
      if (!freq || clarity < this.minClarity) {
        this.noiseFloor = Math.min(
          0.006,
          Math.max(0.001, this.noiseFloor * 0.98 + Math.min(rms, 0.02) * 0.02),
        );
      }
      if (previousHeard !== null) {
        this.heard = null;
        this.onHeard?.(null);
      }
      this.prevRms = rms;
      return null;
    }

    // A fresh attack re-arms the same note.
    if (rms > this.prevRms * 1.8 && rms > gate * 2.5) this.lastEmitted = null;
    this.prevRms = rms;

    // Majority vote over recent frames smooths octave slips on real piano.
    const midi = frequencyToMidi(freq);
    this.history.push(midi);
    if (this.history.length > 5) this.history.shift();

    const counts = new Map();
    for (const value of this.history) counts.set(value, (counts.get(value) ?? 0) + 1);
    let best = midi;
    let bestCount = 0;
    for (const [value, count] of counts) {
      if (count > bestCount) {
        best = value;
        bestCount = count;
      }
    }

    const display = bestCount >= 3 ? best : previousHeard;
    if (display !== previousHeard) {
      this.heard = display;
      this.onHeard?.(display);
    }

    const now = performance.now();
    if (bestCount >= 3 && best !== this.lastEmitted && now - this.lastEmitAt > 80) {
      this.lastEmitted = best;
      this.lastEmitAt = now;
      this.onNote?.(best, clarity);
    }
    return bestCount >= 3 ? best : null;
  }
}
