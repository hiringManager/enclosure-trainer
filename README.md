# Surround · Chromatic Enclosure Trainer

A practice app for chromatic enclosures ("surrounds") around chord tones, built with plain HTML, CSS and JavaScript. No framework, no build step.

## Features

- **Every chord tone gets surrounded.** The exercise walks through a chord: upper neighbour, lower neighbour, target, then the next chord tone. Switch Surround to **Scale tones** to walk the chord's parent scale instead.
- **Any chord, any inversion.** Triads, sus chords, sixths, sevenths, altered dominants and 9th/11th/13th extensions, in every inversion, voiced close, drop-2 or drop-3. Chord tones are spelled by degree (B♭ in C7, not A♯).
- **Harmony mode.** Walk ii–V–I (major or minor), a I–vi–ii–V turnaround, a 12-bar blues, Rhythm changes, a circle-of-fifths sequence, Blue Bossa or Autumn Leaves, one chord per pass, so enclosures land on real changes. Or choose Custom and build your own progression of up to sixteen chords, or paste a chord chart like `Dm7 G7 | Cmaj7 A7` and import it.
- **Focus drill**: isolate any chord tone or scale degree and loop just that one surround.
- **Jam & trade modes**: mute the exercise line and play over the changes, or alternate exercise and solo passes.
- **Ascending, descending, or up-and-back** in a single pass.
- **Four enclosure styles**:
  - Chromatic (standard): chromatic above, chromatic below
  - Diatonic above: scale tone above, chromatic below
  - Diatonic below: chromatic above, scale tone below
  - Diatonic both
- **Above-first or below-first** approach order.
- **Scale override**: keep the chord's parent scale or force any scale (altered, Lydian, Phrygian dominant, diminished, whole tone…) for the diatonic neighbours and scale-tone mode.
- **Rhythm and meter**: quarters, eighths, triplets or sixteenths in 3/4, 4/4 or 5/4, with the notation switching between plain stems, single beams, double beams and triplet marks and the count-in matching the meter.
- **Practice tools**: bar-aligned count-in (1 bar, 2 bars or off), an optional 5–30 minute session timer, beat lights, optional metronome with eighth-note subdivision, light-to-hard swing, loop with an optional repeat limit, cycle inversions, cycle through all 12 keys, a speed ramp (+4 BPM per pass) with an optional target tempo, tap tempo, an "echo space" that leaves one pass of silence so you can play the figure back, and an ear mode that hides the figure while it plays.
- **Wait-for-me checking**: after each reference pass the loop waits while you play the figure on the on-screen keyboard, a MIDI controller or the microphone (any octave), marking correct notes, flashing mistakes and counting them before moving on. **Hide figure while answering** keeps it blind for memory practice, and **Repeat until clean** holds the same figure until it's played without mistakes. With **adaptive tempo** on, a clean pass nudges the tempo up 4 BPM and a pass with mistakes brings it down 4.
- **Microphone input** uses monophonic pitch detection (YIN-style autocorrelation), so play one note at a time. MIDI or the on-screen keys are more precise if you have them.
- **Mobile transport** stays pinned to the bottom of the screen so you can play, stop and read the current pass while scrolling the settings.
- **Backing** for harmonic context: a sustained chord pad, a root–fifth bass line, both, or a trio (bass plus comping chords), with the backing chord on beat 1 or 2, independent exercise / backing / click levels and an optional sustain pedal.
- **Workout presets** for a warm-up, ii–V–I, all 12 keys, a speed check, spread voicings or a scale run, plus your own named workouts saved in the panel library. The URL always encodes the current setup, so any exercise can be bookmarked, copied with **Copy link**, or shared.
- **In-app help** (`?`) covering the exercise, harmony, practice tools, note checking and shortcuts.
- **Practice log** tracks daily time, passes, best tempo and wait-for-me accuracy, with a 7-day chart, a clickable 12-week heatmap, a daily goal, a week total, a day streak and a clear button. A set-complete summary with a **Go again** button appears when a repeat-limited set or session timer ends, and notes when the daily goal is reached.
- **Backup & restore**: export all local settings, the practice log and saved workouts as JSON and restore them on another device.
- **Step mode**: walk the figure one note at a time with the Step button (or `N`) to learn a tricky surround slowly.
- **Keyboard shortcuts**: Space to play/stop, ←/→ for inversions, ↑/↓ for octave, `N` to step a note. The on-screen piano is a single tab stop navigated with the arrow keys.
- **Grand-staff notation** under the figure, with proper clefs, key-aware barlines, time signatures, ledger lines, accidentals and beamed eighth notes. Click any note on the staff to hear it.
- **Theory on screen**: chord-degree labels on the piano keys and roman numerals under each progression chord.
- **Ear quiz**: hear a surround and name the chord tone it landed on, its style or approach order, or identify a chord quality or inversion, with score and streak tracking.
- **Sampled piano** (Salamander Grand Piano), convolution reverb and a responsive on-screen keyboard you can click to audition notes.
- **Export**: bounce one cycle of the current exercise to a Standard MIDI File for a DAW or notation app.
- **Record**: capture the loop's audio (piano, backing and click) and play or download it.
- **Take capture**: every checked pass can be replayed or exported as a MIDI file of what you actually played.
- **Printable worksheet**: a paper preview of the current exercise in every inversion (or each chord of the progression), with note names and staff notation, ready to print.
- **Installable / offline**: a web app manifest and service worker cache the app and samples, so it can be installed and keeps working without the server once loaded (an Offline badge appears when the network drops).
- **Light and dark themes**, with the choice remembered.
- Settings persist in `localStorage` and in the URL hash.

## Run it

```bash
cd enclosure-trainer
npm start
```

Then open <http://localhost:4173>. Set `PORT` to serve it elsewhere.

You can also serve the folder with any static file server. Use a server rather than opening `index.html` from disk: browsers block ES modules (and usually the piano samples) on `file://`.

## Test the theory engine

```bash
npm test
```

## Credits

- Piano samples: [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, licensed CC BY 3.0, served locally from `samples/`.
- Clef outlines adapted from Wikimedia Commons ([Treble clef.svg](https://commons.wikimedia.org/wiki/File:Treble_clef.svg), [Bass clef.svg](https://commons.wikimedia.org/wiki/File:Bass_clef.svg)): standard public-domain music symbols.
- Everything else is hand-written for this app.
