import assert from 'node:assert/strict';
import { buildMidiFile } from '../js/midi.js';

const passes = [{
  lengthBeats: 8,
  events: [
    { beat: 0, midi: 60, velocity: 0.78, duration: 0.55 },
    { beat: 0.5, midi: 59, velocity: 0.68, duration: 0.55 },
    { beat: 1, midi: 60, velocity: 0.95, duration: 1.15 },
    { beat: 2, midi: 64, velocity: 0.78, duration: 0.55 },
  ],
}];

const bytes = buildMidiFile({ passes, tempo: 120, barBeats: 4 });
assert.ok(bytes instanceof Uint8Array);
assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'MThd');
assert.equal(String.fromCharCode(...bytes.slice(14, 18)), 'MTrk');

const view = new DataView(bytes.buffer);
assert.equal(view.getUint16(8), 0); // format 0
assert.equal(view.getUint16(10), 1); // one track
assert.equal(view.getUint16(12), 480); // ticks per quarter
const trackLength = view.getUint32(18);
assert.equal(trackLength, bytes.length - 22);

// Walk the track and collect meta/note events.
const events = [];
let index = 22;
let tick = 0;
let running = 0;
const readVar = () => {
  let value = 0;
  for (;;) {
    const byte = bytes[index++];
    value = (value << 7) | (byte & 0x7f);
    if (!(byte & 0x80)) return value;
  }
};
while (index < bytes.length) {
  tick += readVar();
  let status = bytes[index];
  if (status === 0xff) {
    index += 1;
    const type = bytes[index++];
    const length = readVar();
    const data = [...bytes.slice(index, index + length)];
    index += length;
    events.push({ tick, kind: 'meta', type, data });
    if (type === 0x2f) break;
    continue;
  }
  if (status & 0x80) {
    running = status;
    index += 1;
  } else {
    status = running;
  }
  const kind = status & 0xf0;
  const data1 = bytes[index++];
  const twoDataBytes = kind !== 0xc0 && kind !== 0xd0;
  const data2 = twoDataBytes && index < bytes.length ? bytes[index++] : 0;
  events.push({ tick, kind: kind === 0x90 ? 'on' : kind === 0x80 ? 'off' : 'other', midi: data1, velocity: data2 });
}

const tempo = events.find((e) => e.kind === 'meta' && e.type === 0x51);
assert.equal((tempo.data[0] << 16) | (tempo.data[1] << 8) | tempo.data[2], 500000);
const meter = events.find((e) => e.kind === 'meta' && e.type === 0x58);
assert.deepEqual(meter.data.slice(0, 2), [4, 2]);

const noteOns = events.filter((e) => e.kind === 'on' && e.velocity > 0);
const noteOffs = events.filter((e) => e.kind === 'off');
assert.equal(noteOns.length, 4);
assert.equal(noteOffs.length, 4);
assert.equal(noteOns[0].tick, 0);
assert.equal(noteOns[0].midi, 60);
assert.equal(noteOns[1].tick, 240);
assert.equal(noteOns[2].tick, 480);
assert.equal(noteOns[2].velocity, 95);

// The repeated C is cut before the second C starts.
const cOffs = noteOffs.filter((e) => e.midi === 60).map((e) => e.tick);
const cOns = noteOns.filter((e) => e.midi === 60).map((e) => e.tick);
assert.ok(cOffs[0] < cOns[1], `${cOffs[0]} < ${cOns[1]}`);

console.log('midi tests passed');
