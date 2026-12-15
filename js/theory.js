// Music theory engine for the enclosure trainer.
// Everything is pitch-class based; MIDI is used for register.

export const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export const ROOTS = [
  { pc: 0, label: 'C' },
  { pc: 1, label: 'D♭' },
  { pc: 2, label: 'D' },
  { pc: 3, label: 'E♭' },
  { pc: 4, label: 'E' },
  { pc: 5, label: 'F' },
  { pc: 6, label: 'F♯' },
  { pc: 7, label: 'G' },
  { pc: 8, label: 'A♭' },
  { pc: 9, label: 'A' },
  { pc: 10, label: 'B♭' },
  { pc: 11, label: 'B' },
];

export const rootLabel = (pc) => ROOTS.find((r) => r.pc === pc)?.label ?? 'C';
export const prefersFlats = (pc) => rootLabel(pc).includes('♭');

export const SCALES = {
  major: { label: 'Major (Ionian)', intervals: [0, 2, 4, 5, 7, 9, 11] },
  dorian: { label: 'Dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  mixolydian: { label: 'Mixolydian', intervals: [0, 2, 4, 5, 7, 9, 10] },
  locrian: { label: 'Locrian', intervals: [0, 1, 3, 5, 6, 8, 10] },
  diminished: { label: 'Diminished (whole–half)', intervals: [0, 2, 3, 5, 6, 8, 9, 11] },
  harmonicMinor: { label: 'Harmonic minor', intervals: [0, 2, 3, 5, 7, 8, 11] },
  wholeTone: { label: 'Whole tone', intervals: [0, 2, 4, 6, 8, 10] },
  lydian: { label: 'Lydian', intervals: [0, 2, 4, 6, 7, 9, 11] },
  phrygianDominant: { label: 'Phrygian dominant', intervals: [0, 1, 4, 5, 7, 8, 10] },
  altered: { label: 'Altered', intervals: [0, 1, 3, 4, 6, 8, 10] },
  melodicMinor: { label: 'Melodic minor', intervals: [0, 2, 3, 5, 7, 9, 11] },
  lydianDominant: { label: 'Lydian dominant', intervals: [0, 2, 4, 6, 7, 9, 10] },
  harmonicMajor: { label: 'Harmonic major', intervals: [0, 2, 4, 5, 7, 8, 11] },
  bebopDominant: { label: 'Bebop dominant', intervals: [0, 2, 4, 5, 7, 9, 10, 11] },
};

export const CHORDS = {
  maj7: { symbol: '△7', name: 'Major 7', intervals: [0, 4, 7, 11], degrees: [1, 3, 5, 7], scale: 'major' },
  dom7: { symbol: '7', name: 'Dominant 7', intervals: [0, 4, 7, 10], degrees: [1, 3, 5, 7], scale: 'mixolydian' },
  min7: { symbol: 'm7', name: 'Minor 7', intervals: [0, 3, 7, 10], degrees: [1, 3, 5, 7], scale: 'dorian' },
  m7b5: { symbol: 'ø7', name: 'Half-diminished 7', intervals: [0, 3, 6, 10], degrees: [1, 3, 5, 7], scale: 'locrian' },
  dim7: { symbol: '°7', name: 'Diminished 7', intervals: [0, 3, 6, 9], degrees: [1, 3, 5, 7], scale: 'diminished' },
  mMaj7: { symbol: 'm△7', name: 'Minor major 7', intervals: [0, 3, 7, 11], degrees: [1, 3, 5, 7], scale: 'harmonicMinor' },
  maj6: { symbol: '6', name: 'Major 6', intervals: [0, 4, 7, 9], degrees: [1, 3, 5, 6], scale: 'major' },
  min6: { symbol: 'm6', name: 'Minor 6', intervals: [0, 3, 7, 9], degrees: [1, 3, 5, 6], scale: 'dorian' },
  maj9: { symbol: '△9', name: 'Major 9', intervals: [0, 4, 7, 11, 14], degrees: [1, 3, 5, 7, 9], scale: 'major' },
  dom9: { symbol: '9', name: 'Dominant 9', intervals: [0, 4, 7, 10, 14], degrees: [1, 3, 5, 7, 9], scale: 'mixolydian' },
  min9: { symbol: 'm9', name: 'Minor 9', intervals: [0, 3, 7, 10, 14], degrees: [1, 3, 5, 7, 9], scale: 'dorian' },
  dom7b9: { symbol: '7♭9', name: 'Dominant 7♭9', intervals: [0, 4, 7, 10, 13], degrees: [1, 3, 5, 7, 9], scale: 'phrygianDominant' },
  dom7sharp9: { symbol: '7♯9', name: 'Dominant 7♯9', intervals: [0, 4, 7, 10, 15], degrees: [1, 3, 5, 7, 9], scale: 'altered' },
  maj7sharp11: { symbol: '△7♯11', name: 'Major 7♯11', intervals: [0, 4, 7, 11, 18], degrees: [1, 3, 5, 7, 11], scale: 'lydian' },
  thirteen: { symbol: '13', name: 'Dominant 13', intervals: [0, 4, 7, 10, 14, 21], degrees: [1, 3, 5, 7, 9, 13], scale: 'mixolydian' },
  add9: { symbol: 'add9', name: 'Add 9', intervals: [0, 4, 7, 14], degrees: [1, 3, 5, 9], scale: 'major' },
  sus4: { symbol: 'sus4', name: 'Sus 4', intervals: [0, 5, 7], degrees: [1, 4, 5], scale: 'mixolydian' },
  sus2: { symbol: 'sus2', name: 'Sus 2', intervals: [0, 2, 7], degrees: [1, 2, 5], scale: 'major' },
  maj: { symbol: '', name: 'Major triad', intervals: [0, 4, 7], degrees: [1, 3, 5], scale: 'major' },
  min: { symbol: 'm', name: 'Minor triad', intervals: [0, 3, 7], degrees: [1, 3, 5], scale: 'dorian' },
  dim: { symbol: '°', name: 'Diminished triad', intervals: [0, 3, 6], degrees: [1, 3, 5], scale: 'locrian' },
  aug: { symbol: '+', name: 'Augmented triad', intervals: [0, 4, 8], degrees: [1, 3, 5], scale: 'wholeTone' },
};

export const CHORD_ORDER = [
  'maj7', 'dom7', 'min7', 'm7b5', 'dim7', 'mMaj7', 'maj6', 'min6',
  'maj9', 'dom9', 'min9', 'dom7b9', 'dom7sharp9', 'maj7sharp11', 'thirteen',
  'add9', 'sus4', 'sus2', 'maj', 'min', 'dim', 'aug',
];

const CHORD_SUFFIX_MAP = {
  '': 'maj', maj: 'maj', 5: 'maj',
  6: 'maj6', maj6: 'maj6', 69: 'maj6', '6/9': 'maj6',
  7: 'dom7', dom7: 'dom7', '7alt': 'dom7sharp9',
  9: 'dom9', 13: 'thirteen', '7b9': 'dom7b9', '7#9': 'dom7sharp9',
  maj7: 'maj7', maj9: 'maj9', 'maj7#11': 'maj7sharp11',
  m: 'min', min: 'min', m6: 'min6', min6: 'min6',
  m7: 'min7', min7: 'min7', m9: 'min9', min9: 'min9',
  m7b5: 'm7b5', min7b5: 'm7b5', 'm7-5': 'm7b5',
  dim: 'dim', o: 'dim', dim7: 'dim7', o7: 'dim7',
  aug: 'aug', '+': 'aug',
  sus: 'sus4', sus4: 'sus4', sus2: 'sus2', 4: 'sus4', 2: 'sus2',
  add9: 'add9', add2: 'add9',
  mmaj7: 'mMaj7',
};

function normalizeChordSuffix(suffix) {
  let text = String(suffix).trim();
  // Ignore a slash bass note (C/E), but keep 6/9.
  text = text.replace(/\/[A-Ga-g][#b♯♭]?$/, '');
  text = text.replace(/[()\s]/g, '')
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/[△Δ]/g, 'maj')
    .replace(/ø7?/g, 'm7b5')
    .replace(/°7?/g, (match) => (match === '°7' ? 'dim7' : 'dim'));

  if (/^mM7$/i.test(text) || /^mMaj7$/i.test(text)) text = 'mmaj7';
  else if (/^M/.test(text)) text = 'maj' + text.slice(1);
  else if (/^-/.test(text)) text = 'm' + text.slice(1);
  return text.toLowerCase();
}

function fallbackChordKey(text) {
  if (text.startsWith('maj')) return text.includes('9') ? 'maj9' : 'maj7';
  if (text.startsWith('m7b5') || text.startsWith('min7b5')) return 'm7b5';
  if (text.startsWith('m') || text.startsWith('min')) return text.includes('9') ? 'min9' : 'min7';
  if (text.startsWith('dim') || text.startsWith('o')) return 'dim7';
  if (text.startsWith('aug') || text.startsWith('+')) return 'aug';
  if (text.includes('alt')) return 'dom7sharp9';
  if (text.includes('13')) return 'thirteen';
  if (text.includes('b9')) return 'dom7b9';
  if (text.includes('#9')) return 'dom7sharp9';
  if (text.includes('9')) return 'dom9';
  if (text.includes('7')) return 'dom7';
  if (text.includes('6')) return 'maj6';
  if (text.includes('sus')) return 'sus4';
  return 'maj';
}

export function chordFromSuffix(suffix) {
  const text = normalizeChordSuffix(suffix);
  return CHORD_SUFFIX_MAP[text] ?? fallbackChordKey(text);
}

/**
 * Parse a chord chart ("Dm7 G7 | Cmaj7") into custom-progression entries,
 * relative to the given key root.
 */
export function parseChanges(text, keyRootPc = 0) {
  const tokens = String(text ?? '').split(/[\s|,;]+/).filter(Boolean);
  const chords = [];

  for (const token of tokens) {
    const clean = token.replace(/^[|:]+|[|:]+$/g, '');
    if (!clean || /^(nc|n\.?c\.?|%)$/i.test(clean)) continue;
    const match = clean.match(/^([A-Ga-g])([#b♯♭]?)(.*)$/);
    if (!match) continue;

    const suffix = normalizeChordSuffix(match[3]);
    const known = CHORD_SUFFIX_MAP[suffix];
    if (known === undefined && !/^(maj|min|m|dim|aug|sus|add|alt|no|omit|[0-9#b+/-])*$/i.test(suffix)) continue;

    const letter = match[1].toUpperCase();
    const accidental = match[2];
    const rootPc = (
      NATURAL_PCS[letter]
      + (accidental === '#' || accidental === '♯' ? 1 : accidental === 'b' || accidental === '♭' ? -1 : 0)
      + 12
    ) % 12;

    chords.push({
      interval: ((rootPc - keyRootPc) % 12 + 12) % 12,
      chordKey: known ?? fallbackChordKey(suffix),
    });
    if (chords.length >= 16) break;
  }
  return chords;
}

/**
 * Chord progressions relative to the selected key centre. `interval` is in
 * semitones above the key root.
 */
export const PROGRESSIONS = {
  none: { label: 'Single chord', degrees: null },
  iiVI: {
    label: 'ii–V–I (major)',
    degrees: [
      { interval: 2, chordKey: 'min7' },
      { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'maj7' },
    ],
  },
  iiVi: {
    label: 'ii–V–i (minor)',
    degrees: [
      { interval: 2, chordKey: 'm7b5' },
      { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'min7' },
    ],
  },
  turn: {
    label: 'I–vi–ii–V',
    degrees: [
      { interval: 0, chordKey: 'maj7' },
      { interval: 9, chordKey: 'min7' },
      { interval: 2, chordKey: 'min7' },
      { interval: 7, chordKey: 'dom7' },
    ],
  },
  rhythmChanges: {
    label: 'Rhythm changes (A)',
    degrees: [
      { interval: 0, chordKey: 'maj7' },
      { interval: 9, chordKey: 'min7' },
      { interval: 2, chordKey: 'min7' },
      { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'maj7' },
      { interval: 9, chordKey: 'min7' },
      { interval: 2, chordKey: 'min7' },
      { interval: 7, chordKey: 'dom7' },
    ],
  },
  circle: {
    label: 'Circle of fifths',
    degrees: [
      { interval: 0, chordKey: 'maj7' },
      { interval: 5, chordKey: 'maj7' },
      { interval: 11, chordKey: 'm7b5' },
      { interval: 4, chordKey: 'min7' },
      { interval: 9, chordKey: 'min7' },
      { interval: 2, chordKey: 'min7' },
      { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'maj7' },
    ],
  },
  blues: {
    label: '12-bar blues',
    degrees: [
      { interval: 0, chordKey: 'dom7' },
      { interval: 5, chordKey: 'dom7' },
      { interval: 0, chordKey: 'dom7' },
      { interval: 0, chordKey: 'dom7' },
      { interval: 5, chordKey: 'dom7' },
      { interval: 5, chordKey: 'dom7' },
      { interval: 0, chordKey: 'dom7' },
      { interval: 0, chordKey: 'dom7' },
      { interval: 7, chordKey: 'dom7' },
      { interval: 5, chordKey: 'dom7' },
      { interval: 0, chordKey: 'dom7' },
      { interval: 7, chordKey: 'dom7' },
    ],
  },
  blueBossa: {
    label: 'Blue Bossa',
    degrees: [
      { interval: 0, chordKey: 'min7' }, { interval: 0, chordKey: 'min7' },
      { interval: 5, chordKey: 'min7' }, { interval: 5, chordKey: 'min7' },
      { interval: 2, chordKey: 'm7b5' }, { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'min7' }, { interval: 0, chordKey: 'min7' },
      { interval: 3, chordKey: 'min7' }, { interval: 8, chordKey: 'dom7' },
      { interval: 1, chordKey: 'maj7' }, { interval: 1, chordKey: 'maj7' },
      { interval: 2, chordKey: 'm7b5' }, { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'min7' }, { interval: 0, chordKey: 'min7' },
    ],
  },
  autumnLeaves: {
    label: 'Autumn Leaves (A)',
    degrees: [
      { interval: 2, chordKey: 'min7' }, { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'maj7' }, { interval: 5, chordKey: 'maj7' },
      { interval: 11, chordKey: 'm7b5' }, { interval: 4, chordKey: 'dom7' },
      { interval: 9, chordKey: 'min7' },
      { interval: 2, chordKey: 'min7' }, { interval: 7, chordKey: 'dom7' },
      { interval: 0, chordKey: 'maj7' }, { interval: 5, chordKey: 'maj7' },
      { interval: 11, chordKey: 'm7b5' }, { interval: 4, chordKey: 'dom7' },
      { interval: 9, chordKey: 'min7' },
    ],
  },
  custom: { label: 'Custom…', degrees: null },
};

export const PROGRESSION_ORDER = [
  'none', 'iiVI', 'iiVi', 'turn', 'blues', 'rhythmChanges', 'circle',
  'blueBossa', 'autumnLeaves', 'custom',
];

export function progressionLength(progressionKey) {
  return PROGRESSIONS[progressionKey]?.degrees?.length ?? 1;
}

export function chordFromDegrees(degrees, keyRootPc, index) {
  if (!degrees?.length) return null;
  const item = degrees[((index % degrees.length) + degrees.length) % degrees.length];
  return {
    rootPc: (keyRootPc + item.interval) % 12,
    chordKey: item.chordKey,
  };
}

export function progressionChord(progressionKey, keyRootPc, index) {
  return chordFromDegrees(PROGRESSIONS[progressionKey]?.degrees, keyRootPc, index);
}

export const ENCLOSURES = {
  chromatic: {
    label: 'Chromatic (standard)',
    short: 'chromatic',
    steps: [
      { side: 'above', type: 'chromatic' },
      { side: 'below', type: 'chromatic' },
    ],
  },
  diatonicAbove: {
    label: 'Diatonic above',
    short: 'diatonic above',
    steps: [
      { side: 'above', type: 'scale' },
      { side: 'below', type: 'chromatic' },
    ],
  },
  diatonicBelow: {
    label: 'Diatonic below',
    short: 'diatonic below',
    steps: [
      { side: 'above', type: 'chromatic' },
      { side: 'below', type: 'scale' },
    ],
  },
  diatonicBoth: {
    label: 'Diatonic both',
    short: 'diatonic both',
    steps: [
      { side: 'above', type: 'scale' },
      { side: 'below', type: 'scale' },
    ],
  },
  doubleAbove: {
    label: 'Double above (4 notes)',
    short: 'double above',
    steps: [
      { side: 'above', type: 'chromatic', distance: 2 },
      { side: 'above', type: 'chromatic' },
      { side: 'below', type: 'chromatic' },
    ],
  },
  doubleBelow: {
    label: 'Double below (4 notes)',
    short: 'double below',
    steps: [
      { side: 'above', type: 'chromatic' },
      { side: 'below', type: 'chromatic', distance: 2 },
      { side: 'below', type: 'chromatic' },
    ],
  },
  doubleChromatic: {
    label: 'Double chromatic (5 notes)',
    short: 'double chromatic',
    steps: [
      { side: 'above', type: 'chromatic', distance: 2 },
      { side: 'above', type: 'chromatic' },
      { side: 'below', type: 'chromatic', distance: 2 },
      { side: 'below', type: 'chromatic' },
    ],
  },
};

export const ENCLOSURE_ORDER = [
  'chromatic', 'diatonicAbove', 'diatonicBelow', 'diatonicBoth',
  'doubleAbove', 'doubleBelow', 'doubleChromatic',
];

const INVERSION_LABELS = [
  'Root position', '1st inversion', '2nd inversion', '3rd inversion',
  '4th inversion', '5th inversion',
];
export const inversionLabel = (i) => INVERSION_LABELS[i] ?? `${i}th inversion`;

const DEGREE_LABELS = {
  0: 'root', 1: '♭9', 2: '9th', 3: '♭3', 4: '3rd', 5: '11th', 6: '♭5',
  7: '5th', 8: '♯5', 9: '6th', 10: '♭7', 11: '7th',
};

const SCALE_DEGREE_LABELS = {
  0: 'root', 1: '♭2', 2: '2nd', 3: '♭3', 4: '3rd', 5: '4th',
  6: '♭5', 7: '5th', 8: '♭6', 9: '6th', 10: '♭7', 11: '7th',
};

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function noteName(midi, flat = false) {
  const names = flat ? FLAT_NAMES : SHARP_NAMES;
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${names[pc]}${octave}`;
}

/**
 * Idiomatic spelling for a note in context: chromatic upper neighbours read as
 * flats, chromatic lower neighbours as sharps, scale tones follow the key.
 */
export function noteNameFor(midi, { preferFlat = false, scalePcs = null, role = null } = {}) {
  const pc = ((midi % 12) + 12) % 12;
  let flat = preferFlat;
  if (scalePcs && !scalePcs.includes(pc)) {
    if (role === 'above') flat = true;
    else if (role === 'below') flat = false;
  }
  return noteName(midi, flat);
}

export function degreeLabel(targetMidi, rootPc) {
  const pc = ((targetMidi - rootPc) % 12 + 12) % 12;
  return DEGREE_LABELS[pc] ?? '';
}

export function scaleDegreeLabel(targetMidi, rootPc) {
  const pc = ((targetMidi - rootPc) % 12 + 12) % 12;
  return SCALE_DEGREE_LABELS[pc] ?? '';
}

/**
 * Degree label for a chord tone, e.g. 13th chords really read "13th",
 * sus chords "4th", dim7 "°7".
 */
export function chordDegreeLabel(chordKey, targetMidi, rootPc) {
  const chord = CHORDS[chordKey];
  const pc = ((targetMidi - rootPc) % 12 + 12) % 12;
  const index = chord.intervals.findIndex((interval) => interval % 12 === pc);
  const degree = chord.degrees?.[index];
  if (degree === undefined) return DEGREE_LABELS[pc] ?? '';

  const interval = chord.intervals[index];
  if (degree === 1) return 'root';
  if (degree === 2) return '2nd';
  if (degree === 3) return interval === 3 ? '♭3' : '3rd';
  if (degree === 4) return '4th';
  if (degree === 5) return interval === 6 ? '♭5' : interval === 8 ? '♯5' : '5th';
  if (degree === 6) return '6th';
  if (degree === 7) return interval === 10 ? '♭7' : interval === 9 ? '°7' : '7th';
  if (degree === 9) return interval === 13 ? '♭9' : interval === 15 ? '♯9' : '9th';
  if (degree === 11) return interval === 18 ? '♯11' : '11th';
  if (degree === 13) return '13th';
  return DEGREE_LABELS[pc] ?? '';
}

export function chordName(rootPc, chordKey) {
  return `${rootLabel(rootPc)}${CHORDS[chordKey].symbol}`;
}

export function chordToneCount(chordKey) {
  return CHORDS[chordKey].intervals.length;
}

export function normalizeInversion(chordKey, inversion) {
  const n = chordToneCount(chordKey);
  return ((inversion % n) + n) % n;
}

function orient(notes, direction) {
  if (direction === 'down') return [...notes].reverse();
  if (direction === 'both') return [...notes, ...[...notes].reverse().slice(1)];
  return notes;
}

/**
 * Target notes for a pass. Chord mode voices an inversion (close, drop-2 or
 * drop-3); scale mode walks the chord's parent scale from the root. Direction
 * can run the list up, down, or up and back.
 */
export function buildTargets({
  rootPc, chordKey, inversion = 0, octave = 3, direction = 'up',
  voicing = 'close', targetMode = 'chord',
}) {
  const base = 12 * (octave + 1) + rootPc;

  if (targetMode === 'scale') {
    const intervals = SCALES[CHORDS[chordKey].scale].intervals;
    return orient(intervals.map((interval) => base + interval), direction);
  }

  const pitchClasses = CHORDS[chordKey].intervals.map((interval) => interval % 12);
  const inv = normalizeInversion(chordKey, inversion);
  const rotated = [...pitchClasses.slice(inv), ...pitchClasses.slice(0, inv)];

  // Stack the rotated chord tones upward from the inversion's bass note.
  let previous = -1;
  const midis = rotated.map((pc) => {
    let midi = base + pc;
    while (midi <= previous) midi += 12;
    previous = midi;
    return midi;
  });

  if (voicing === 'drop2' && midis.length >= 3) {
    midis[midis.length - 2] -= 12;
    midis.sort((a, b) => a - b);
  } else if (voicing === 'drop3' && midis.length >= 4) {
    midis[midis.length - 3] -= 12;
    midis.sort((a, b) => a - b);
  }

  return orient(midis, direction);
}

const CHORD_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL_TEXT = { '-1': '♭', 0: '', 1: '♯' };

/**
 * Spell a chord tone by its chord degree (C7's seventh is B♭, not A♯).
 * Returns null when the spelling needs a double accidental; callers fall back
 * to the plain enharmonic name.
 */
function spellChordTone(rootPc, chordKey, midi) {
  const chord = CHORDS[chordKey];
  const pc = ((midi % 12) + 12) % 12;
  const degreeIndex = chord.intervals.findIndex((interval) => interval % 12 === ((pc - rootPc) % 12 + 12) % 12);
  const degree = chord.degrees?.[degreeIndex];
  if (!degree) return null;

  const rootLetter = rootLabel(rootPc)[0];
  const letter = CHORD_LETTERS[(CHORD_LETTERS.indexOf(rootLetter) + degree - 1) % 7];
  const naturalPc = NATURAL_PCS[letter];

  let diff = ((pc - naturalPc) % 12 + 12) % 12;
  if (diff > 6) diff -= 12;
  if (Math.abs(diff) > 1) return null;

  const octave = Math.round((midi - naturalPc) / 12) - 1;
  return `${letter}${ACCIDENTAL_TEXT[diff]}${octave}`;
}

function chromaticNeighbor(target, side, distance = 1) {
  return side === 'above' ? target + distance : target - distance;
}

function scaleNeighbor(target, scalePcs, side, ordinal = 1) {
  let found = 0;
  for (let distance = 1; distance <= 11; distance += 1) {
    const midi = side === 'above' ? target + distance : target - distance;
    if (scalePcs.includes(((midi % 12) + 12) % 12)) {
      found += 1;
      if (found === ordinal) return midi;
    }
  }
  return side === 'above' ? target + ordinal : target - ordinal;
}

/**
 * Build the full enclosure exercise: one 3-note group per chord tone.
 */
export function buildExercise(options) {
  const {
    rootPc, chordKey, inversion = 0, octave = 3, direction = 'up',
    enclosureKey = 'chromatic', approach = 'aboveFirst',
    voicing = 'close', targetMode = 'chord', scaleKey = null, focusInterval = null, shape = 'all',
  } = options;

  const chord = CHORDS[chordKey];
  const scale = SCALES[scaleKey] ?? SCALES[chord.scale];
  const scalePcs = scale.intervals.map((i) => (rootPc + i) % 12);
  const enc = ENCLOSURES[enclosureKey] ?? ENCLOSURES.chromatic;
  const targets = buildTargets({ rootPc, chordKey, inversion, octave, direction, voicing, targetMode });
  const inv = targetMode === 'scale' ? 0 : normalizeInversion(chordKey, inversion);
  const preferFlat = prefersFlats(rootPc);

  const steps = approach === 'belowFirst' ? [...(enc.steps ?? [])].reverse() : (enc.steps ?? []);

  const makeGroup = (target) => {
    const approachNotes = steps.map((step) => ({
      side: step.side,
      midi: step.type === 'scale'
        ? scaleNeighbor(target, scalePcs, step.side, step.ordinal ?? 1)
        : chromaticNeighbor(target, step.side, step.distance ?? 1),
    }));
    const notes = [...approachNotes.map((note) => note.midi), target];
    const targetName = targetMode === 'scale'
      ? noteName(target, preferFlat)
      : spellChordTone(rootPc, chordKey, target) ?? noteName(target, preferFlat);
    const noteNames = notes.map((midi, index) => {
      if (index === notes.length - 1) return targetName;
      return noteNameFor(midi, { preferFlat, scalePcs, role: approachNotes[index].side });
    });
    return {
      target,
      above: approachNotes.find((note) => note.side === 'above')?.midi,
      below: approachNotes.find((note) => note.side === 'below')?.midi,
      notes,
      noteNames,
      kind: 'enclosure',
      degree: targetMode === 'scale' ? scaleDegreeLabel(target, rootPc) : chordDegreeLabel(chordKey, target, rootPc),
    };
  };

  let groups = targets.map(makeGroup);

  // Exercise shapes: arpeggiate into one target, or surround only guide tones.
  if (shape === 'guideTones') {
    groups = groups.filter((group) => [3, 4, 10, 11].includes(((group.target - rootPc) % 12 + 12) % 12));
  } else if (shape === 'arpeggio7' || shape === 'arpeggio9') {
    const ascending = [...groups].sort((a, b) => a.target - b.target);
    let anchor = null;

    if (shape === 'arpeggio7') {
      anchor = ascending.find((group) => [10, 11].includes(((group.target - rootPc) % 12 + 12) % 12)) ?? null;
    } else {
      const ninthPc = (rootPc + 2) % 12;
      anchor = ascending.find((group) => ((group.target - rootPc) % 12 + 12) % 12 === 2) ?? null;
      if (!anchor) {
        let midi = Math.max(...ascending.map((group) => group.target)) + 1;
        while (((midi % 12) + 12) % 12 !== ninthPc) midi += 1;
        anchor = makeGroup(midi);
      }
    }

    if (anchor) {
      const anchorIndex = ascending.indexOf(anchor);
      const arpeggio = ascending.slice(0, anchorIndex >= 0 ? anchorIndex : ascending.length).map((group) => ({
        ...group,
        kind: 'arpeggio',
        notes: [group.target],
        noteNames: [group.noteNames[group.noteNames.length - 1]],
      }));
      groups = [...arpeggio, anchor];
    }
  }

  // Focus drill: keep every group on the chosen interval, if present.
  if (focusInterval !== null) {
    const focused = groups.filter((group) => ((group.target - rootPc) % 12 + 12) % 12 === focusInterval);
    if (focused.length) groups = focused;
  }

  return {
    groups,
    targets: groups.map((group) => group.target),
    scalePcs,
    scaleLabel: scale.label,
    rootPc,
    chordKey,
    inversion: inv,
    direction: shape === 'arpeggio7' || shape === 'arpeggio9' ? 'up' : direction,
    enclosureKey,
    approach,
    voicing,
    targetMode,
    focusInterval,
    shape,
    preferFlat,
  };
}

/**
 * Turn an exercise into beat-positioned note events plus the pass length.
 * Approaching notes are short; the target is accented and held.
 */
export function exerciseToEvents(exercise, { beatsPerNote = 0.5, gapBeats = 0.5, barBeats = 4 } = {}) {
  const events = [];
  let beat = 0;

  exercise.groups.forEach((group, gi) => {
    group.notes.forEach((midi, ni) => {
      const isTarget = midi === group.target;
      const isArpeggio = isTarget && group.kind === 'arpeggio';
      events.push({
        midi,
        beat,
        group: gi,
        note: ni,
        role: isTarget ? (isArpeggio ? 'arpeggio' : 'target') : 'approach',
        velocity: isTarget ? 0.95 : ni === 0 ? 0.78 : 0.68,
        duration: isTarget ? beatsPerNote * (isArpeggio ? 1.4 : 2.3) : beatsPerNote * 1.1,
      });
      beat += beatsPerNote;
    });
  });

  // Round the pass up to whole bars so loops, count-ins and the metronome
  // stay aligned in any meter.
  return { events, lengthBeats: Math.ceil((beat + gapBeats) / barBeats) * barBeats };
}
