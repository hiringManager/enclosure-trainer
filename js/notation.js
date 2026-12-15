// Grand-staff notation for an enclosure exercise.

import { noteName } from './theory.js';
import { CLEFS } from './clefs.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

// One diatonic step is half a staff space.
const STEP = 6;
const E4_DIATONIC = 30;
const TREBLE_BOTTOM_Y = 92; // E4
const BASS_TOP_Y = 116; // A3
const ORIGINAL_STAFF_TOP = 6378;
const ORIGINAL_STAFF_SPACING = (8740 - 6378) / 4;
const CLEF_SCALE = 12 / ORIGINAL_STAFF_SPACING;
const NOTE_START_X = 88;
const BEAT_WIDTH = 84;

const yFor = (diatonic) => TREBLE_BOTTOM_Y - (diatonic - E4_DIATONIC) * STEP;

function spell(name) {
  const match = name.match(/^([A-G])([^0-9-]*)(-?\d+)$/);
  return {
    letter: match?.[1] ?? 'C',
    accidental: match?.[2] ?? '',
    octave: Number(match?.[3] ?? 4),
  };
}

function clefMarkup(kind, staffTopY) {
  const clef = CLEFS[kind];
  const tx = 8 - CLEF_SCALE * clef.minX;
  const ty = staffTopY - CLEF_SCALE * ORIGINAL_STAFF_TOP;
  return `<g class="clef"><path transform="translate(${tx} ${ty}) scale(${CLEF_SCALE})" d="${clef.d}"/></g>`;
}

function ledgerMarkup(note) {
  const lines = [];
  if (note.staff === 'treble') {
    for (let y = TREBLE_BOTTOM_Y + 12; y <= note.y + 0.01; y += 12) lines.push(y);
    for (let y = 44 - 12; y >= note.y - 0.01; y -= 12) lines.push(y);
  } else {
    for (let y = 164 + 12; y <= note.y + 0.01; y += 12) lines.push(y);
    for (let y = BASS_TOP_Y - 12; y >= note.y - 0.01; y -= 12) lines.push(y);
  }
  return lines
    .map((y) => `<line class="ledger-line" x1="${note.x - 9}" y1="${y}" x2="${note.x + 9}" y2="${y}"/>`)
    .join('');
}

export function renderNotation(container, exercise, subdivision = 'eighth', { barBeats = 4, beatsPerNote = 0.5 } = {}) {
  const xForBeat = (beat) => NOTE_START_X + beat * BEAT_WIDTH;
  const notes = [];
  exercise.groups.forEach((group, gi) => {
    group.notes.forEach((midi, ni) => {
      const role = midi === group.target ? 'target' : midi === group.above ? 'above' : 'below';
      const name = group.noteNames?.[ni] ?? noteName(midi, exercise.preferFlat);
      const spelling = spell(name);
      const diatonic = spelling.octave * 7 + LETTERS.indexOf(spelling.letter);
      const staff = diatonic >= 28 ? 'treble' : 'bass';
      notes.push({
        midi,
        gi,
        ni,
        role,
        name,
        spelling,
        staff,
        y: yFor(diatonic),
        x: xForBeat(notes.length * beatsPerNote),
        isTarget: role === 'target',
      });
    });
  });

  const lastBeat = Math.max(0, notes.length - 1) * beatsPerNote;
  const endBeat = (Math.floor(lastBeat / barBeats) + 1) * barBeats;
  const width = Math.max(460, xForBeat(endBeat) + 44);
  let minY = 28; // treble clef top
  let maxY = 164; // bass staff bottom
  for (const note of notes) {
    minY = Math.min(minY, note.y - 34);
    maxY = Math.max(maxY, note.y + 34);
  }
  const pad = 16;
  const viewTop = minY - pad;
  const viewHeight = maxY - minY + pad * 2;

  const staffLines = [];
  for (let line = 0; line < 5; line += 1) {
    const trebleY = 44 + line * 12;
    const bassY = BASS_TOP_Y + line * 12;
    staffLines.push(`<line class="staff-line" x1="0" y1="${trebleY}" x2="${width}" y2="${trebleY}"/>`);
    staffLines.push(`<line class="staff-line" x1="0" y1="${bassY}" x2="${width}" y2="${bassY}"/>`);
  }
  staffLines.push(`<line class="staff-line staff-edge" x1="0.5" y1="44" x2="0.5" y2="164"/>`);

  for (let beat = barBeats; beat <= endBeat; beat += barBeats) {
    const x = xForBeat(beat);
    if (beat === endBeat) {
      staffLines.push(`<line class="bar-line" x1="${x - 5}" y1="44" x2="${x - 5}" y2="164"/>`);
      staffLines.push(`<line class="bar-line bar-line-final" x1="${x}" y1="44" x2="${x}" y2="164"/>`);
    } else {
      staffLines.push(`<line class="bar-line" x1="${x}" y1="44" x2="${x}" y2="164"/>`);
    }
  }

  const timeSignature = [
    `<text class="time-sig" x="60" y="63" text-anchor="middle">${barBeats}</text>`,
    '<text class="time-sig" x="60" y="84" text-anchor="middle">4</text>',
    `<text class="time-sig" x="60" y="135" text-anchor="middle">${barBeats}</text>`,
    '<text class="time-sig" x="60" y="156" text-anchor="middle">4</text>',
  ].join('');

  const ledgerLines = notes.map(ledgerMarkup).join('');
  const noteMarkup = [];
  const beamMarkup = [];

  exercise.groups.forEach((_, gi) => {
    const groupNotes = notes.filter((note) => note.gi === gi);
    if (!groupNotes.length) return;

    const staves = new Set(groupNotes.map((note) => note.staff));
    const center = staves.size > 1 ? 104 : staves.has('treble') ? 68 : 140;
    const averageY = groupNotes.reduce((sum, note) => sum + note.y, 0) / groupNotes.length;
    const stemUp = averageY > center;

    const first = groupNotes[0];
    const last = groupNotes[groupNotes.length - 1];
    const firstBeam = first.y + (stemUp ? -26 : 26);
    const lastBeam = last.y + (stemUp ? -26 : 26);
    const slope = (lastBeam - firstBeam) / (last.x - first.x || 1);

    groupNotes.forEach((note) => {
      const beamY = firstBeam + slope * (note.x - first.x);
      const stemX = note.x + (stemUp ? 4.4 : -4.4);
      noteMarkup.push(
        `<g class="note${note.isTarget ? ' is-target' : ''}" data-group="${gi}" data-note="${note.ni}" data-midi="${note.midi}">`
        + `<title>Play ${note.name}</title>`
        + `<text class="note-accidental" x="${note.x - 11}" y="${note.y + 4}" text-anchor="end">${note.spelling.accidental}</text>`
        + `<ellipse class="note-head" cx="${note.x}" cy="${note.y}" rx="5.4" ry="3.9" transform="rotate(-18 ${note.x} ${note.y})"/>`
        + `<line class="note-stem" x1="${stemX}" y1="${note.y}" x2="${stemX}" y2="${beamY}"/>`
        + '</g>',
      );
    });

    const beamX1 = first.x + (stemUp ? 4.4 : -4.4);
    const beamX2 = last.x + (stemUp ? 4.4 : -4.4);
    const beam = [];
    if (subdivision !== 'quarter' && groupNotes.length > 1) {
      beam.push(`<line class="note-beam" x1="${beamX1}" y1="${firstBeam}" x2="${beamX2}" y2="${lastBeam}"/>`);
      if (subdivision === 'sixteenth') {
        const offset = stemUp ? 5 : -5;
        beam.push(`<line class="note-beam" x1="${beamX1}" y1="${firstBeam + offset}" x2="${beamX2}" y2="${lastBeam + offset}"/>`);
      }
    }
    if (subdivision === 'triplet') {
      const midX = (beamX1 + beamX2) / 2;
      const midY = (firstBeam + lastBeam) / 2 + (stemUp ? -5 : 11);
      beam.push(`<text class="tuplet" x="${midX}" y="${midY}" text-anchor="middle">3</text>`);
    }
    beamMarkup.push(beam.join(''));
  });

  container.innerHTML = `
    <svg viewBox="0 ${viewTop} ${width} ${viewHeight}" preserveAspectRatio="xMidYMid meet" focusable="false">
      <g class="grand-staff">
        ${staffLines.join('')}
        ${clefMarkup('treble', 44)}
        ${clefMarkup('bass', BASS_TOP_Y)}
        ${timeSignature}
        ${ledgerLines}
        ${noteMarkup.join('')}
        ${beamMarkup.join('')}
      </g>
    </svg>`;
}
