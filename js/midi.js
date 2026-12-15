// Standard MIDI File (format 0) writer for one cycle of an exercise.

const TICKS_PER_QUARTER = 480;

function variableLength(value) {
  const bytes = [value & 0x7f];
  let remaining = value >> 7;
  while (remaining > 0) {
    bytes.unshift((remaining & 0x7f) | 0x80);
    remaining >>= 7;
  }
  return bytes;
}

function metaEvent(type, data) {
  return [0xff, type, ...variableLength(data.length), ...data];
}

function asciiBytes(text) {
  return [...text].map((char) => char.charCodeAt(0) & 0x7f);
}

/**
 * Build a .mid file.
 * passes: [{ events: [{ beat, midi, velocity, duration }], lengthBeats }]
 */
export function buildMidiFile({ passes, tempo = 100, barBeats = 4 }) {
  const events = [];
  const push = (tick, order, bytes) => events.push({ tick: Math.max(0, Math.round(tick)), order, bytes });

  push(0, 0, metaEvent(0x03, asciiBytes('Surround')));
  const mpqn = Math.round(60000000 / Math.max(20, tempo));
  push(0, 1, metaEvent(0x51, [(mpqn >> 16) & 0xff, (mpqn >> 8) & 0xff, mpqn & 0xff]));
  push(0, 2, metaEvent(0x58, [barBeats, 2, 24, 8]));
  push(0, 3, [0xc0, 0x00]);

  const notes = [];
  let passOffset = 0;
  for (const pass of passes) {
    for (const event of pass.events) {
      const start = (passOffset + event.beat) * TICKS_PER_QUARTER;
      notes.push({
        midi: event.midi,
        velocity: Math.max(1, Math.min(127, Math.round(event.velocity * 100))),
        start: Math.round(start),
        end: Math.round(start + Math.max(event.duration, 0.05) * TICKS_PER_QUARTER),
      });
    }
    passOffset += pass.lengthBeats;
  }

  // Trim overlaps of the same pitch so a note-off never cuts the next note-on.
  const byPitch = new Map();
  for (const note of notes) {
    if (!byPitch.has(note.midi)) byPitch.set(note.midi, []);
    byPitch.get(note.midi).push(note);
  }
  for (const list of byPitch.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 0; i < list.length - 1; i += 1) {
      list[i].end = Math.max(list[i].start + 10, Math.min(list[i].end, list[i + 1].start - 1));
    }
  }

  for (const note of notes) {
    push(note.start, 5, [0x90, note.midi, note.velocity]);
    push(note.end, 4, [0x80, note.midi, 0x40]);
  }

  events.sort((a, b) => a.tick - b.tick || a.order - b.order);

  const track = [];
  let previousTick = 0;
  for (const event of events) {
    track.push(...variableLength(event.tick - previousTick), ...event.bytes);
    previousTick = event.tick;
  }
  track.push(...variableLength(0), 0xff, 0x2f, 0x00);

  const length = track.length;
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, TICKS_PER_QUARTER >> 8, TICKS_PER_QUARTER & 0xff];
  const trackHeader = [0x4d, 0x54, 0x72, 0x6b, (length >> 24) & 0xff, (length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff];

  return new Uint8Array([...header, ...trackHeader, ...track]);
}
