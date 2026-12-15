import assert from 'node:assert/strict';
import {
  buildTargets,
  buildExercise,
  exerciseToEvents,
  noteName,
  noteNameFor,
  normalizeInversion,
  progressionChord,
  progressionLength,
  parseChanges,
  CHORDS,
  ENCLOSURES,
} from '../js/theory.js';

// Close-position voicings.
assert.deepEqual(buildTargets({ rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'up' }), [60, 64, 67, 71]);
assert.deepEqual(buildTargets({ rootPc: 0, chordKey: 'maj7', inversion: 1, octave: 4, direction: 'up' }), [64, 67, 71, 72]);
assert.deepEqual(buildTargets({ rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'down' }), [71, 67, 64, 60]);
assert.deepEqual(buildTargets({ rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'both' }), [60, 64, 67, 71, 67, 64, 60]);

// Five-note chord, fourth inversion: the 9th in the bass, stacked close.
assert.deepEqual(
  buildTargets({ rootPc: 0, chordKey: 'maj9', inversion: 4, octave: 4, direction: 'up' }),
  [62, 72, 76, 79, 83],
);

// Standard chromatic enclosure: upper, lower, target.
const chromatic = buildExercise({
  rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'up',
  enclosureKey: 'chromatic', approach: 'aboveFirst',
});
assert.deepEqual(chromatic.groups[0].notes, [61, 59, 60]);
assert.deepEqual(chromatic.groups[1].notes, [65, 63, 64]);

// Diatonic above: F natural over E in C major, chromatic below (D sharp).
const diatonicAbove = buildExercise({
  rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'up',
  enclosureKey: 'diatonicAbove', approach: 'aboveFirst',
});
assert.deepEqual(diatonicAbove.groups[1].notes, [65, 63, 64]);

// Diatonic below: chromatic above (F), diatonic below (D).
const diatonicBelow = buildExercise({
  rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'down',
  enclosureKey: 'diatonicBelow', approach: 'aboveFirst',
});
assert.deepEqual(diatonicBelow.groups[0].notes, [72, 69, 71]);

// Below-first approach reverses the two neighbours only.
const belowFirst = buildExercise({
  rootPc: 0, chordKey: 'maj7', inversion: 0, octave: 4, direction: 'up',
  enclosureKey: 'chromatic', approach: 'belowFirst',
});
assert.deepEqual(belowFirst.groups[0].notes, [59, 61, 60]);

// Longer enclosures.
const longAbove = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, enclosureKey: 'doubleAbove' });
assert.deepEqual(longAbove.groups[0].notes, [62, 61, 59, 60]);
const longBelow = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, enclosureKey: 'doubleBelow' });
assert.deepEqual(longBelow.groups[0].notes, [61, 58, 59, 60]);
const longChromatic = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, enclosureKey: 'doubleChromatic' });
assert.deepEqual(longChromatic.groups[0].notes, [62, 61, 58, 59, 60]);
const longReversed = buildExercise({
  rootPc: 0, chordKey: 'maj7', octave: 4, enclosureKey: 'doubleChromatic', approach: 'belowFirst',
});
assert.deepEqual(longReversed.groups[0].notes, [59, 58, 61, 62, 60]);

// Exercise shapes: arpeggio into the 7th, and guide tones.
const arpSeventh = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, shape: 'arpeggio7' });
assert.deepEqual(arpSeventh.groups.map((g) => g.notes), [[60], [64], [67], [72, 70, 71]]);
assert.deepEqual(arpSeventh.groups.map((g) => g.kind), ['arpeggio', 'arpeggio', 'arpeggio', 'enclosure']);
const arpEvents = exerciseToEvents(arpSeventh);
assert.equal(arpEvents.events.length, 6);
assert.equal(arpEvents.events[0].role, 'arpeggio');
assert.equal(arpEvents.events.at(-1).role, 'target');
const guideTones = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, shape: 'guideTones' });
assert.deepEqual(guideTones.targets, [64, 71]);
assert.deepEqual(guideTones.groups.map((g) => g.degree), ['3rd', '7th']);

const arpNinth = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, shape: 'arpeggio9' });
assert.deepEqual(arpNinth.groups.map((g) => g.notes), [[60], [64], [67], [71], [75, 73, 74]]);
assert.deepEqual(arpNinth.groups.map((g) => g.kind), ['arpeggio', 'arpeggio', 'arpeggio', 'arpeggio', 'enclosure']);
assert.equal(arpNinth.groups.at(-1).degree, '9th');

// One pass of a four-note chord: 12 eighth notes + breath, rounded to a bar.
const { events, lengthBeats } = exerciseToEvents(chromatic);
assert.equal(events.length, 12);
assert.equal(lengthBeats, 8);

// Subdivisions keep the bar grid and scale note lengths.
const triplets = exerciseToEvents(chromatic, { beatsPerNote: 1 / 3 });
assert.equal(triplets.lengthBeats % 4, 0);
assert.ok(triplets.events[0].duration > 0.3 && triplets.events[0].duration < 0.4);
const sixteenths = exerciseToEvents(chromatic, { beatsPerNote: 0.25 });
assert.equal(sixteenths.lengthBeats % 4, 0);
assert.ok(sixteenths.events[2].duration > sixteenths.events[0].duration);

// Odd meters still round to whole bars.
assert.equal(exerciseToEvents(chromatic, { barBeats: 3 }).lengthBeats % 3, 0);
assert.equal(exerciseToEvents(chromatic, { barBeats: 5 }).lengthBeats % 5, 0);
assert.equal(events[2].role, 'target');
assert.ok(events[2].velocity > events[0].velocity);

// Enharmonic spelling.
assert.equal(noteName(60, false), 'C4');
assert.equal(noteName(61, false), 'C♯4');
assert.equal(noteName(61, true), 'D♭4');

// Chord tones are spelled by degree.
const c7 = buildExercise({ rootPc: 0, chordKey: 'dom7', octave: 4 });
assert.deepEqual(c7.groups[3].noteNames, ['B4', 'A4', 'B♭4']);
const f7 = buildExercise({ rootPc: 5, chordKey: 'dom7', octave: 4 });
assert.deepEqual(f7.groups[3].noteNames, ['E5', 'D5', 'E♭5']);
const cm7 = buildExercise({ rootPc: 0, chordKey: 'min7', octave: 4 });
assert.deepEqual(cm7.groups[1].noteNames, ['E4', 'D4', 'E♭4']);
const bmaj7 = buildExercise({ rootPc: 11, chordKey: 'maj7', octave: 4 });
assert.deepEqual(bmaj7.groups.map((g) => g.noteNames[2]), ['B4', 'D♯5', 'F♯5', 'A♯5']);

// Context spelling: chromatic upper neighbours read flat, lower ones sharp.
const cMajor = [0, 2, 4, 5, 7, 9, 11];
assert.equal(noteNameFor(61, { preferFlat: false, scalePcs: cMajor, role: 'above' }), 'D♭4');
assert.equal(noteNameFor(61, { preferFlat: false, scalePcs: cMajor, role: 'below' }), 'C♯4');
assert.equal(noteNameFor(61, { preferFlat: true, scalePcs: cMajor, role: 'below' }), 'C♯4');
assert.equal(noteNameFor(65, { preferFlat: false, scalePcs: cMajor, role: 'above' }), 'F4');

// Inversion wrapping.
assert.equal(normalizeInversion('maj7', 5), 1);
assert.equal(normalizeInversion('maj7', -1), 3);
assert.equal(CHORDS.maj7.intervals.length, 4);

// Scale-tone targets walk the chord's parent scale from the root.
assert.deepEqual(
  buildTargets({ rootPc: 0, chordKey: 'maj7', octave: 4, targetMode: 'scale' }),
  [60, 62, 64, 65, 67, 69, 71],
);
assert.deepEqual(
  buildTargets({ rootPc: 0, chordKey: 'maj7', octave: 4, targetMode: 'scale', direction: 'down' }),
  [71, 69, 67, 65, 64, 62, 60],
);
const scaleExercise = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, targetMode: 'scale' });
assert.equal(scaleExercise.groups.length, 7);
assert.equal(scaleExercise.groups[0].degree, 'root');
assert.equal(scaleExercise.groups[6].degree, '7th');
assert.equal(scaleExercise.inversion, 0);

// Spread voicings: drop-2 and drop-3.
assert.deepEqual(
  buildTargets({ rootPc: 0, chordKey: 'maj7', octave: 4, voicing: 'drop2' }),
  [55, 60, 64, 71],
);
assert.deepEqual(
  buildTargets({ rootPc: 0, chordKey: 'maj7', octave: 4, voicing: 'drop3' }),
  [52, 60, 67, 71],
);

for (const voicing of ['drop2', 'drop3']) {
  for (const chordKey of Object.keys(CHORDS)) {
    const tones = CHORDS[chordKey].intervals.length;
    for (let inversion = 0; inversion < tones; inversion += 1) {
      const exercise = buildExercise({ rootPc: 6, chordKey, inversion, octave: 3, voicing });
      assert.equal(exercise.targets.length, tones, `${chordKey} ${voicing} size`);
      assert.deepEqual(
        [...exercise.targets].sort((a, b) => a - b),
        exercise.targets,
        `${chordKey} ${voicing} ascending`,
      );
      assert.deepEqual(
        [...new Set(exercise.targets.map((m) => m % 12))].sort((a, b) => a - b),
        [...new Set(CHORDS[chordKey].intervals.map((i) => (6 + i) % 12))].sort((a, b) => a - b),
      );
    }
  }
}

// Degree labels follow the chord's own degrees.
assert.deepEqual(
  buildExercise({ rootPc: 0, chordKey: 'thirteen', octave: 4 }).groups.map((g) => g.degree),
  ['root', '3rd', '5th', '♭7', '9th', '13th'],
);
assert.deepEqual(
  buildExercise({ rootPc: 0, chordKey: 'sus4', octave: 4 }).groups.map((g) => g.degree),
  ['root', '4th', '5th'],
);
assert.deepEqual(
  buildExercise({ rootPc: 0, chordKey: 'dim7', octave: 4 }).groups.map((g) => g.degree),
  ['root', '♭3', '♭5', '°7'],
);
assert.deepEqual(
  buildExercise({ rootPc: 0, chordKey: 'dom7b9', octave: 4 }).groups.map((g) => g.degree),
  ['root', '3rd', '5th', '♭7', '♭9'],
);

// Focus keeps a single surround.
const focused = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, focusInterval: 4 });
assert.equal(focused.groups.length, 1);
assert.equal(focused.groups[0].degree, '3rd');
assert.deepEqual(focused.targets, [64]);
assert.equal(focused.groups[0].notes.length, 3);
// In up-and-back runs the focus keeps both occurrences.
const focusBoth = buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, direction: 'both', focusInterval: 0 });
assert.equal(focusBoth.groups.length, 2);
assert.deepEqual(focusBoth.targets, [60, 60]);

// A focus that isn't in the chord falls back to the full exercise.
assert.equal(buildExercise({ rootPc: 0, chordKey: 'maj7', octave: 4, focusInterval: 1 }).groups.length, 4);

// Progressions are relative to the key centre.
assert.deepEqual(progressionChord('iiVI', 0, 0), { rootPc: 2, chordKey: 'min7' });
assert.deepEqual(progressionChord('iiVI', 0, 1), { rootPc: 7, chordKey: 'dom7' });
assert.deepEqual(progressionChord('iiVI', 0, 2), { rootPc: 0, chordKey: 'maj7' });
assert.deepEqual(progressionChord('iiVI', 3, 0), { rootPc: 5, chordKey: 'min7' });
assert.deepEqual(progressionChord('turn', 0, 1), { rootPc: 9, chordKey: 'min7' });
assert.deepEqual(progressionChord('blues', 0, 0), { rootPc: 0, chordKey: 'dom7' });
assert.deepEqual(progressionChord('blues', 0, 1), { rootPc: 5, chordKey: 'dom7' });
assert.deepEqual(progressionChord('blues', 0, 8), { rootPc: 7, chordKey: 'dom7' });
assert.deepEqual(progressionChord('circle', 0, 2), { rootPc: 11, chordKey: 'm7b5' });
assert.equal(progressionLength('iiVI'), 3);
assert.equal(progressionLength('turn'), 4);
assert.equal(progressionLength('blues'), 12);
assert.equal(progressionLength('rhythmChanges'), 8);
assert.equal(progressionLength('circle'), 8);
assert.equal(progressionLength('blueBossa'), 16);
assert.equal(progressionLength('autumnLeaves'), 14);
assert.deepEqual(progressionChord('blueBossa', 0, 4), { rootPc: 2, chordKey: 'm7b5' });
assert.deepEqual(progressionChord('autumnLeaves', 0, 2), { rootPc: 0, chordKey: 'maj7' });
assert.equal(progressionLength('none'), 1);

// Chord-chart parsing.
assert.deepEqual(parseChanges('Dm7 G7 Cmaj7', 0), [
  { interval: 2, chordKey: 'min7' },
  { interval: 7, chordKey: 'dom7' },
  { interval: 0, chordKey: 'maj7' },
]);
assert.equal(parseChanges('CM7', 0)[0].chordKey, 'maj7');
assert.equal(parseChanges('Cm7', 0)[0].chordKey, 'min7');
assert.equal(parseChanges('C-7', 0)[0].chordKey, 'min7');
assert.equal(parseChanges('C7alt', 0)[0].chordKey, 'dom7sharp9');
assert.equal(parseChanges('C7(b9)', 0)[0].chordKey, 'dom7b9');
assert.equal(parseChanges('C6/9', 0)[0].chordKey, 'maj6');
assert.equal(parseChanges('C/E', 0)[0].chordKey, 'maj');
assert.equal(parseChanges('B♭maj7', 0)[0].interval, 10);
assert.equal(parseChanges('Aø7', 0)[0].chordKey, 'm7b5');
assert.equal(parseChanges('C°7', 0)[0].chordKey, 'dim7');
assert.equal(parseChanges('Gsus4', 0)[0].chordKey, 'sus4');
assert.deepEqual(parseChanges('garbage | % | C', 0).map((c) => c.chordKey), ['maj']);
assert.equal(parseChanges('Dm7 G7', 2)[0].interval, 0);
assert.equal(parseChanges('Dm7 G7', 2)[1].interval, 5);

// Extra modes for the scale override.
const lydianDominant = buildExercise({ rootPc: 0, chordKey: 'dom7', scaleKey: 'lydianDominant' });
assert.equal(lydianDominant.scaleLabel, 'Lydian dominant');

// Every chord, inversion, direction, octave, enclosure and approach stays
// musically sane and produces one 3-note group per chord tone.
for (const chordKey of Object.keys(CHORDS)) {
  const tones = CHORDS[chordKey].intervals;
  for (let inversion = 0; inversion < tones.length; inversion += 1) {
    for (const direction of ['up', 'down', 'both']) {
      for (const octave of [2, 3, 4, 5]) {
        for (const enclosureKey of Object.keys(ENCLOSURES)) {
          for (const approach of ['aboveFirst', 'belowFirst']) {
            const exercise = buildExercise({
              rootPc: 6, chordKey, inversion, octave, direction, enclosureKey, approach,
            });
            const got = [...new Set(exercise.targets.map((m) => m % 12))].sort((a, b) => a - b);
            const want = [...new Set(tones.map((i) => (6 + i) % 12))].sort((a, b) => a - b);
            const expectedGroups = direction === 'both' ? tones.length * 2 - 1 : tones.length;
            assert.deepEqual(got, want, `${chordKey} inv${inversion} targets`);
            const noteCount = ENCLOSURES[enclosureKey].steps.length + 1;
            assert.equal(exercise.groups.length, expectedGroups);
            for (const group of exercise.groups) {
              assert.equal(group.notes.length, noteCount);
              assert.equal(group.notes[noteCount - 1], group.target);
              assert.ok(group.above > group.target && group.above - group.target <= 3);
              assert.ok(group.below < group.target && group.target - group.below <= 3);
            }
            const { events, lengthBeats } = exerciseToEvents(exercise);
            assert.equal(events.length, expectedGroups * noteCount);
            assert.equal(lengthBeats % 4, 0);
          }
        }
      }
    }
  }
}

console.log('theory tests passed');
