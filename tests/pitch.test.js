import assert from 'node:assert/strict';
import { detectPitch, frequencyToMidi } from '../js/pitch.js';

const sampleRate = 48000;

function tone(freq, { size = 4096, amp = 0.4, harmonics = [1] } = {}) {
  const buffer = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    let value = 0;
    harmonics.forEach((amount, index) => {
      value += amount * Math.sin(2 * Math.PI * freq * (index + 1) * (i / sampleRate));
    });
    buffer[i] = value * amp;
  }
  return buffer;
}

for (const freq of [110, 220, 440, 880, 1760]) {
  const result = detectPitch(tone(freq), sampleRate, { maxFreq: 4200 });
  assert.ok(result.freq, `detected ${freq}`);
  assert.ok(Math.abs(result.freq - freq) < 1, `${freq} -> ${result.freq}`);
  assert.equal(frequencyToMidi(result.freq), frequencyToMidi(freq));
  assert.ok(result.clarity > 0.9);
}

// Harmonic-rich, piano-like tone still resolves to the fundamental.
const rich = tone(261.63, { harmonics: [1, 0.6, 0.35, 0.2, 0.12] });
const richResult = detectPitch(rich, sampleRate, { maxFreq: 4200 });
assert.ok(richResult.freq);
assert.ok(Math.abs(richResult.freq - 261.63) < 1.5, `rich -> ${richResult.freq}`);

// Noise and silence are rejected.
let seed = 42;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return (seed / 4294967296) * 2 - 1;
};
const noise = new Float32Array(4096);
for (let i = 0; i < noise.length; i += 1) noise[i] = random() * 0.2;
assert.equal(detectPitch(noise, sampleRate).freq, null);
assert.equal(detectPitch(new Float32Array(4096), sampleRate).freq, null);

console.log('pitch tests passed');
