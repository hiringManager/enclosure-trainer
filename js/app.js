import {
  ROOTS, CHORDS, CHORD_ORDER, ENCLOSURES, ENCLOSURE_ORDER, SCALES,
  PROGRESSIONS, PROGRESSION_ORDER, chordFromDegrees, parseChanges,
  buildExercise, buildTargets, exerciseToEvents, chordToneCount, normalizeInversion,
  inversionLabel, noteName, chordName, rootLabel, prefersFlats,
} from './theory.js';
import { PianoEngine } from './audio.js';
import { renderNotation } from './notation.js';
import { MicInput } from './mic.js';
import { buildMidiFile } from './midi.js';

const STORAGE_KEY = 'surround.practice.v1';
const STATS_KEY = 'surround.stats.v1';
const PRESETS_KEY = 'surround.workouts.v1';
const UI_KEY = 'surround.ui.v1';
const SEEN_KEY = 'surround.seen.v1';
const THEME_KEY = 'surround.theme.v1';

const DEFAULT_CUSTOM = [
  { interval: 2, chordKey: 'min7' },
  { interval: 7, chordKey: 'dom7' },
  { interval: 0, chordKey: 'maj7' },
];

const DEFAULTS = {
  rootPc: 0,
  chordKey: 'maj7',
  progressionKey: 'none',
  customChords: DEFAULT_CUSTOM,
  inversion: 0,
  focusInterval: null,
  voicing: 'close',
  targetMode: 'chord',
  shape: 'all',
  direction: 'up',
  octave: 3,
  enclosureKey: 'chromatic',
  scaleOverride: 'auto',
  approach: 'aboveFirst',
  tempo: 100,
  targetTempo: 0,
  subdivision: 'eighth',
  meter: '4/4',
  countInBars: 0,
  backingBeat: 1,
  playMode: 'exercise',
  sessionMinutes: 0,
  loop: true,
  repeatLimit: 0,
  cycleInversions: false,
  cycleKeys: false,
  echoSpace: false,
  waitForInput: false,
  blindAnswer: false,
  repeatUntilClean: false,
  adaptiveTempo: false,
  backingStyle: 'off',
  ramp: false,
  earMode: false,
  metronome: false,
  swingAmount: 0,
  clickSubdivision: 'quarter',
  pedal: false,
  reverb: 0.32,
  volume: 0.8,
  lineLevel: 1,
  backingLevel: 0.85,
  clickLevel: 1,
};

const SUBDIVISIONS = {
  quarter: { label: 'Quarter notes', beats: 1 },
  eighth: { label: 'Eighth notes', beats: 0.5 },
  triplet: { label: 'Triplets', beats: 1 / 3 },
  sixteenth: { label: 'Sixteenth notes', beats: 0.25 },
};

const METERS = { '3/4': 3, '4/4': 4, '5/4': 5 };

const PRESETS = {
  warmup: { label: 'Warm-up', patch: { tempo: 80 } },
  iiVI: { label: 'ii–V–I', patch: { progressionKey: 'iiVI', cycleInversions: true, tempo: 96 } },
  twelveKeys: { label: '12 keys', patch: { cycleKeys: true, repeatLimit: 4, tempo: 100 } },
  speedCheck: { label: 'Speed check', patch: { waitForInput: true, adaptiveTempo: true, tempo: 90 } },
  spread: { label: 'Spread', patch: { voicing: 'drop2', cycleInversions: true, tempo: 88 } },
  scaleRun: { label: 'Scale run', patch: { targetMode: 'scale', tempo: 112 } },
  blues: { label: 'Blues', patch: { progressionKey: 'blues', tempo: 100 } },
};

const state = { ...DEFAULTS };
const APP_TITLE = document.title;

const els = {
  rootGrid: document.getElementById('rootGrid'),
  progressionSelect: document.getElementById('progressionSelect'),
  customEditor: document.getElementById('customEditor'),
  customRows: document.getElementById('customRows'),
  addChordBtn: document.getElementById('addChordBtn'),
  changesInput: document.getElementById('changesInput'),
  importChangesBtn: document.getElementById('importChangesBtn'),
  chordSelect: document.getElementById('chordSelect'),
  qualityField: document.getElementById('qualityField'),
  chordBest: document.getElementById('chordBest'),
  inversionPills: document.getElementById('inversionPills'),
  replayTakeBtn: document.getElementById('replayTakeBtn'),
  exportTakeBtn: document.getElementById('exportTakeBtn'),
  focusSelect: document.getElementById('focusSelect'),
  focusField: document.getElementById('focusField'),
  voicingSelect: document.getElementById('voicingSelect'),
  voicingField: document.getElementById('voicingField'),
  directionSeg: document.getElementById('directionSeg'),
  octaveSeg: document.getElementById('octaveSeg'),
  approachSeg: document.getElementById('approachSeg'),
  scaleSelect: document.getElementById('scaleSelect'),
  targetModeSeg: document.getElementById('targetModeSeg'),
  shapeSelect: document.getElementById('shapeSelect'),
  enclosureSelect: document.getElementById('enclosureSelect'),
  tempoRange: document.getElementById('tempoRange'),
  tempoOut: document.getElementById('tempoOut'),
  targetSelect: document.getElementById('targetSelect'),
  tapBtn: document.getElementById('tapBtn'),
  subdivisionSelect: document.getElementById('subdivisionSelect'),
  meterSeg: document.getElementById('meterSeg'),
  countInSelect: document.getElementById('countInSelect'),
  backingBeatSeg: document.getElementById('backingBeatSeg'),
  playModeSelect: document.getElementById('playModeSelect'),
  sessionSelect: document.getElementById('sessionSelect'),
  sessionClock: document.getElementById('sessionClock'),
  blindToggle: document.getElementById('blindToggle'),
  loopToggle: document.getElementById('loopToggle'),
  repeatSelect: document.getElementById('repeatSelect'),
  cycleToggle: document.getElementById('cycleToggle'),
  cycleKeysToggle: document.getElementById('cycleKeysToggle'),
  echoToggle: document.getElementById('echoToggle'),
  waitToggle: document.getElementById('waitToggle'),
  repeatCleanToggle: document.getElementById('repeatCleanToggle'),
  adaptiveToggle: document.getElementById('adaptiveToggle'),
  backingSelect: document.getElementById('backingSelect'),
  rampToggle: document.getElementById('rampToggle'),
  midiBtn: document.getElementById('midiBtn'),
  midiStatus: document.getElementById('midiStatus'),
  exportMidiBtn: document.getElementById('exportMidiBtn'),
  recordBtn: document.getElementById('recordBtn'),
  recordStatus: document.getElementById('recordStatus'),
  recordingAudio: document.getElementById('recordingAudio'),
  recordingDownload: document.getElementById('recordingDownload'),
  micBtn: document.getElementById('micBtn'),
  micStatus: document.getElementById('micStatus'),
  earToggle: document.getElementById('earToggle'),
  metronomeToggle: document.getElementById('metronomeToggle'),
  swingSelect: document.getElementById('swingSelect'),
  clickSelect: document.getElementById('clickSelect'),
  pedalToggle: document.getElementById('pedalToggle'),
  reverbRange: document.getElementById('reverbRange'),
  reverbOut: document.getElementById('reverbOut'),
  volumeRange: document.getElementById('volumeRange'),
  volumeOut: document.getElementById('volumeOut'),
  lineRange: document.getElementById('lineRange'),
  lineOut: document.getElementById('lineOut'),
  backingRange: document.getElementById('backingRange'),
  backingOut: document.getElementById('backingOut'),
  clickRange: document.getElementById('clickRange'),
  clickOut: document.getElementById('clickOut'),
  playBtn: document.getElementById('playBtn'),
  playLabel: document.getElementById('playLabel'),
  passInfo: document.getElementById('passInfo'),
  beatDots: document.getElementById('beatDots'),
  chordSymbol: document.getElementById('chordSymbol'),
  chordMeta: document.getElementById('chordMeta'),
  chordTags: document.getElementById('chordTags'),
  progressionStrip: document.getElementById('progressionStrip'),
  sequence: document.getElementById('sequence'),
  sequenceCard: document.getElementById('sequenceCard'),
  sequenceHint: document.getElementById('sequenceHint'),
  notation: document.getElementById('notation'),
  keyboard: document.getElementById('keyboard'),
  shuffleBtn: document.getElementById('shuffleBtn'),
  stepBtn: document.getElementById('stepBtn'),
  resetBtn: document.getElementById('resetBtn'),
  presetChips: document.getElementById('presetChips'),
  savedPresetChips: document.getElementById('savedPresetChips'),
  savePresetBtn: document.getElementById('savePresetBtn'),
  presetForm: document.getElementById('presetForm'),
  presetName: document.getElementById('presetName'),
  presetSaveConfirm: document.getElementById('presetSaveConfirm'),
  presetSaveCancel: document.getElementById('presetSaveCancel'),
  shareBtn: document.getElementById('shareBtn'),
  logSummary: document.getElementById('logSummary'),
  logChart: document.getElementById('logChart'),
  logHeatmap: document.getElementById('logHeatmap'),
  logGoal: document.getElementById('logGoal'),
  logGoalFill: document.getElementById('logGoalFill'),
  logGoalText: document.getElementById('logGoalText'),
  logWeek: document.getElementById('logWeek'),
  logDetail: document.getElementById('logDetail'),
  goalSelect: document.getElementById('goalSelect'),
  backupBtn: document.getElementById('backupBtn'),
  restoreBtn: document.getElementById('restoreBtn'),
  restoreInput: document.getElementById('restoreInput'),
  dataStatus: document.getElementById('dataStatus'),
  clearLogBtn: document.getElementById('clearLogBtn'),
  mobilePlayBtn: document.getElementById('mobilePlayBtn'),
  mobilePlayLabel: document.getElementById('mobilePlayLabel'),
  mobilePassInfo: document.getElementById('mobilePassInfo'),
  mobileChord: document.getElementById('mobileChord'),
  summaryCard: document.getElementById('summaryCard'),
  summaryStats: document.getElementById('summaryStats'),
  summaryAgainBtn: document.getElementById('summaryAgainBtn'),
  summaryDismissBtn: document.getElementById('summaryDismissBtn'),
  statusDot: document.getElementById('statusDot'),
  statusText: document.getElementById('statusText'),
  helpBtn: document.getElementById('helpBtn'),
  themeBtn: document.getElementById('themeBtn'),
  netStatus: document.getElementById('netStatus'),
  helpClose: document.getElementById('helpClose'),
  helpOverlay: document.getElementById('helpOverlay'),
  worksheetBtn: document.getElementById('worksheetBtn'),
  worksheetOverlay: document.getElementById('worksheetOverlay'),
  worksheetBody: document.getElementById('worksheetBody'),
  worksheetMeta: document.getElementById('worksheetMeta'),
  worksheetSub: document.getElementById('worksheetSub'),
  worksheetPrint: document.getElementById('worksheetPrint'),
  worksheetClose: document.getElementById('worksheetClose'),
  worksheetDate: document.getElementById('worksheetDate'),
  quizToggleBtn: document.getElementById('quizToggleBtn'),
  quizOverlay: document.getElementById('quizOverlay'),
  quizOptions: document.getElementById('quizOptions'),
  quizFeedback: document.getElementById('quizFeedback'),
  quizScore: document.getElementById('quizScore'),
  quizHearBtn: document.getElementById('quizHearBtn'),
  quizNextBtn: document.getElementById('quizNextBtn'),
  quizClose: document.getElementById('quizClose'),
  quizTypeSeg: document.getElementById('quizTypeSeg'),
  quizPrompt: document.getElementById('quizPrompt'),
  introOverlay: document.getElementById('introOverlay'),
  introClose: document.getElementById('introClose'),
  introStart: document.getElementById('introStart'),
  introNotation: document.getElementById('introNotation'),
};

const ROVING_GROUPS = [
  els.rootGrid, els.inversionPills, els.directionSeg, els.octaveSeg,
  els.approachSeg, els.targetModeSeg, els.meterSeg, els.backingBeatSeg, els.quizTypeSeg,
];

function syncRovingGroup(container) {
  const buttons = [...container.querySelectorAll('button')];
  if (!buttons.length) return;
  const enabled = buttons.filter((button) => !button.disabled);
  const active = enabled.find((button) => button.classList.contains('is-active')) ?? enabled[0] ?? null;
  for (const button of buttons) button.tabIndex = button === active ? 0 : -1;
}

function setupRovingGroup(container) {
  container.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const buttons = [...container.querySelectorAll('button:not(:disabled)')];
    const index = buttons.indexOf(document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    event.stopPropagation();
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    buttons[(index + delta + buttons.length) % buttons.length].focus();
  });
}

const engine = new PianoEngine();
let session = null;
let starting = false;
let savedWorkouts = [];
let activeChip = null;
let activeKey = null;
let activeNotation = null;
let currentPhase = 'idle';
let blindRevealed = false;
let tapTimes = [];
let stepEvents = null;
let stepIndex = 0;
let lastTake = null;

const keyMap = new Map();
const KEY_START = 33; // A1
const KEY_END = 108; // C8
const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);

// ---------------------------------------------------------------------------
// Exercise resolution

function progressionDegreesFor(base) {
  if (base.progressionKey === 'custom') return base.customChords;
  return PROGRESSIONS[base.progressionKey]?.degrees ?? null;
}

function displayChordKey() {
  const chord = chordFromDegrees(progressionDegreesFor(state), state.rootPc, 0);
  return chord ? chord.chordKey : state.chordKey;
}

/** Intervals available as focus targets for the current chord/scale. */
function focusIntervals() {
  const probe = buildExercise(resolveConfig({ ...state, focusInterval: null }, 0));
  const intervals = new Set();
  for (const group of probe.groups) {
    intervals.add(((group.target - probe.rootPc) % 12 + 12) % 12);
  }
  return intervals;
}

/**
 * The chord, inversion and tempo for a given pass. In Harmony mode each pass
 * walks one chord of the progression; inversion cycling advances once per
 * full progression cycle.
 */
function resolveConfig(base, passIndex) {
  const degrees = progressionDegreesFor(base);
  const cycleLength = degrees?.length ?? 1;
  const keyShift = base.cycleKeys ? Math.floor(passIndex / cycleLength) % 12 : 0;
  const keyRootPc = (base.rootPc + keyShift) % 12;

  let rootPc = keyRootPc;
  let chordKey = base.chordKey;

  const chord = chordFromDegrees(degrees, keyRootPc, passIndex);
  if (chord) {
    rootPc = chord.rootPc;
    chordKey = chord.chordKey;
  }

  const inversionOffset = base.targetMode === 'scale'
    ? 0
    : base.cycleInversions ? Math.floor(passIndex / cycleLength) : 0;
  const inversion = base.targetMode === 'scale'
    ? 0
    : normalizeInversion(chordKey, base.inversion + inversionOffset);
  const scaleKey = base.scaleOverride === 'auto' ? null : base.scaleOverride;

  // Keep the figure on the 88-key-ish range the keyboard and samples cover,
  // even after transposing through keys or cycling inversions.
  let octave = base.octave;
  const buildAt = (o) => buildTargets({
    rootPc, chordKey, inversion, octave: o, direction: 'up',
    voicing: base.voicing, targetMode: base.targetMode,
  });
  let targets = buildAt(octave);
  while (octave > 2 && Math.max(...targets) + 2 > 108) {
    octave -= 1;
    targets = buildAt(octave);
  }
  while (octave < 5 && Math.min(...targets) - 2 < 33) {
    octave += 1;
    targets = buildAt(octave);
  }

  return {
    ...base,
    rootPc,
    chordKey,
    inversion,
    keyRootPc,
    octave,
    scaleKey,
    focusInterval: base.progressionKey === 'none' ? base.focusInterval : null,
  };
}

// ---------------------------------------------------------------------------
// Persistence

function syncHash() {
  try {
    history.replaceState(null, '', `#s=${encodeURIComponent(btoa(JSON.stringify(state)))}`);
  } catch {
    // History/hash unavailable; keep going.
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable; keep going.
  }
  syncHash();
}

function readSavedState() {
  if (location.hash.startsWith('#s=')) {
    try {
      return JSON.parse(atob(decodeURIComponent(location.hash.slice(3))));
    } catch {
      // Fall through to localStorage.
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clamp01(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : fallback;
}

function sanitizeState() {
  if (!CHORDS[state.chordKey]) state.chordKey = DEFAULTS.chordKey;
  if (!PROGRESSIONS[state.progressionKey]) state.progressionKey = DEFAULTS.progressionKey;
  if (!Array.isArray(state.customChords) || state.customChords.length === 0) {
    state.customChords = DEFAULT_CUSTOM.map((chord) => ({ ...chord }));
  } else {
    state.customChords = state.customChords.slice(0, 16).map((chord) => ({
      interval: (((Number(chord?.interval) || 0) % 12) + 12) % 12,
      chordKey: CHORDS[chord?.chordKey] ? chord.chordKey : 'maj7',
    }));
  }
  if (!ENCLOSURES[state.enclosureKey]) state.enclosureKey = DEFAULTS.enclosureKey;
  const rootPc = Number(state.rootPc);
  state.rootPc = ROOTS.some((r) => r.pc === rootPc) ? rootPc : DEFAULTS.rootPc;
  if (!['close', 'drop2', 'drop3'].includes(state.voicing)) state.voicing = DEFAULTS.voicing;
  if (!['chord', 'scale'].includes(state.targetMode)) state.targetMode = DEFAULTS.targetMode;
  if (!['all', 'arpeggio7', 'arpeggio9', 'guideTones'].includes(state.shape)) state.shape = DEFAULTS.shape;
  state.tempo = Math.min(200, Math.max(40, Number(state.tempo) || DEFAULTS.tempo));
  state.targetTempo = Math.min(200, Math.max(0, Math.round(Number(state.targetTempo) || 0)));
  state.octave = Math.min(5, Math.max(2, Number(state.octave) || DEFAULTS.octave));
  state.inversion = normalizeInversion(displayChordKey(), Number(state.inversion) || 0);
  state.reverb = clamp01(state.reverb, DEFAULTS.reverb);
  state.volume = clamp01(state.volume, DEFAULTS.volume);
  for (const key of ['lineLevel', 'backingLevel', 'clickLevel']) {
    state[key] = clamp01(state[key], DEFAULTS[key]);
  }
  state.direction = ['up', 'down', 'both'].includes(state.direction) ? state.direction : 'up';
  state.approach = state.approach === 'belowFirst' ? 'belowFirst' : 'aboveFirst';
  state.loop = Boolean(state.loop);
  state.repeatLimit = [0, 2, 4, 8].includes(Number(state.repeatLimit)) ? Number(state.repeatLimit) : 0;
  state.focusInterval = state.focusInterval === null || state.focusInterval === undefined
    ? null
    : Math.min(11, Math.max(0, Math.round(Number(state.focusInterval)) || 0));
  if (!SUBDIVISIONS[state.subdivision]) state.subdivision = DEFAULTS.subdivision;
  if (!METERS[state.meter]) state.meter = DEFAULTS.meter;
  if (!['quarter', 'eighth'].includes(state.clickSubdivision)) state.clickSubdivision = DEFAULTS.clickSubdivision;
  state.swingAmount = Math.min(0.3, Math.max(0, Number(state.swingAmount) || 0));
  state.countInBars = [0, 1, 2].includes(Number(state.countInBars)) ? Number(state.countInBars) : DEFAULTS.countInBars;
  state.backingBeat = [1, 2].includes(Number(state.backingBeat)) ? Number(state.backingBeat) : DEFAULTS.backingBeat;
  if (!['exercise', 'jam', 'trade'].includes(state.playMode)) state.playMode = DEFAULTS.playMode;
  state.sessionMinutes = Math.min(120, Math.max(0, Number(state.sessionMinutes) || 0));
  if (!['off', 'pad', 'bass', 'both', 'trio'].includes(state.backingStyle)) state.backingStyle = DEFAULTS.backingStyle;
  if (state.scaleOverride !== 'auto' && !SCALES[state.scaleOverride]) state.scaleOverride = 'auto';
  if (state.focusInterval === null || state.focusInterval === undefined) {
    state.focusInterval = null;
  } else {
    const focus = Math.round(Number(state.focusInterval));
    state.focusInterval = Number.isFinite(focus) && focusIntervals().has(focus) ? focus : null;
  }
}

function applyState(saved) {
  if (!saved || typeof saved !== 'object') return;
  // Older links stored a plain backing switch and a swing switch.
  if (saved.backing === true && !saved.backingStyle) saved.backingStyle = 'pad';
  if (saved.swing === true && saved.swingAmount === undefined) saved.swingAmount = 0.17;
  for (const key of Object.keys(DEFAULTS)) {
    if (key in saved) state[key] = saved[key];
  }
  sanitizeState();
}

function loadState() {
  applyState(readSavedState());
}

// ---------------------------------------------------------------------------
// Practice log

let stats = { days: {} };
let selectedLogDay = null;
let sessionStart = null;
let sessionPasses = 0;
let sessionBestTempo = 0;
let sessionCorrect = 0;
let sessionMistakes = 0;
let sessionChordStats = {};

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function todayKey() {
  return dayKey(new Date());
}

function sanitizeStats(value) {
  const days = {};
  const rawDays = value && typeof value.days === 'object' && value.days ? value.days : {};
  for (const [key, entry] of Object.entries(rawDays)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    if (!entry || typeof entry !== 'object') continue;
    days[key] = {
      seconds: Math.max(0, Number(entry.seconds) || 0),
      passes: Math.max(0, Math.round(Number(entry.passes) || 0)),
      bestTempo: Math.max(0, Math.round(Number(entry.bestTempo) || 0)),
      correct: Math.max(0, Math.round(Number(entry.correct) || 0)),
      mistakes: Math.max(0, Math.round(Number(entry.mistakes) || 0)),
    };
  }
  const chords = {};
  if (value?.chords && typeof value.chords === 'object') {
    for (const [key, entry] of Object.entries(value.chords)) {
      if (!CHORDS[key] || !entry || typeof entry !== 'object') continue;
      chords[key] = {
        passes: Math.max(0, Math.round(Number(entry.passes) || 0)),
        bestTempo: Math.min(300, Math.max(0, Math.round(Number(entry.bestTempo) || 0))),
      };
    }
  }
  return {
    days,
    chords,
    goal: Math.min(120, Math.max(0, Number(value?.goal) || 0)),
  };
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return sanitizeStats(JSON.parse(raw));
  } catch {
    // Ignore malformed stats.
  }
  return { days: {}, chords: {} };
}

function renderChordBest() {
  const entry = stats.chords?.[displayChordKey()];
  if (!entry || (!entry.passes && !entry.bestTempo)) {
    els.chordBest.hidden = true;
    return;
  }
  const bits = [];
  if (entry.bestTempo) bits.push(`best ${entry.bestTempo} BPM`);
  bits.push(`${entry.passes} ${entry.passes === 1 ? 'pass' : 'passes'}`);
  els.chordBest.hidden = false;
  els.chordBest.textContent = bits.join(' · ');
}

function formatClock(seconds) {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function currentSessionSummary() {
  if (sessionStart === null) return null;
  return {
    seconds: (Date.now() - sessionStart) / 1000,
    passes: sessionPasses,
    bestTempo: sessionBestTempo,
    correct: sessionCorrect,
    mistakes: sessionMistakes,
  };
}

function showSummary(summary) {
  if (!summary) return;
  const bits = [];
  if (summary.passes) bits.push(`${summary.passes} ${summary.passes === 1 ? 'pass' : 'passes'}`);
  bits.push(formatClock(summary.seconds));
  if (summary.bestTempo) bits.push(`best ${summary.bestTempo} BPM`);
  if (state.targetTempo > 0 && summary.bestTempo >= state.targetTempo) bits.push('target reached');
  const attempts = summary.correct + summary.mistakes;
  if (attempts > 0) bits.push(`${Math.round((summary.correct / attempts) * 100)}% accuracy`);
  const goal = Number(stats.goal) || 0;
  if (goal > 0 && (stats.days[todayKey()]?.seconds ?? 0) / 60 >= goal) bits.push('daily goal reached');
  els.summaryStats.textContent = bits.join(' · ');
  els.summaryCard.hidden = false;
}

function hideSummary() {
  els.summaryCard.hidden = true;
}

function formatDuration(seconds) {
  const total = Math.round(seconds);
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function currentStreak() {
  const cursor = new Date();
  if (!stats.days[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (stats.days[dayKey(cursor)]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function saveStats() {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Storage unavailable; keep going.
  }
  renderStats();
  renderChordBest();
}

function renderStats() {
  const today = stats.days[todayKey()];
  const streak = currentStreak();
  const bits = [];
  if (today) {
    bits.push(`Today ${formatDuration(today.seconds)}`);
    if (today.passes) bits.push(`${today.passes} ${today.passes === 1 ? 'pass' : 'passes'}`);
    if (today.bestTempo) bits.push(`best ${today.bestTempo} BPM`);
    const attempts = (today.correct ?? 0) + (today.mistakes ?? 0);
    if (attempts > 0) bits.push(`${Math.round(((today.correct ?? 0) / attempts) * 100)}% accuracy`);
  } else {
    bits.push('Nothing logged today');
  }
  if (streak > 1) bits.push(`${streak}-day streak`);
  els.logSummary.textContent = bits.join(' · ');

  const goal = Number(stats.goal) || 0;
  els.goalSelect.value = String(goal);
  const todayMinutes = (today?.seconds ?? 0) / 60;
  if (goal > 0) {
    els.logGoal.hidden = false;
    els.logGoal.classList.toggle('is-reached', todayMinutes >= goal);
    els.logGoalFill.style.width = `${Math.min(100, (todayMinutes / goal) * 100)}%`;
    els.logGoalText.textContent = `${Math.round(todayMinutes)} / ${goal} min`;
  } else {
    els.logGoal.hidden = true;
  }

  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    days.push(date);
  }
  const weekSeconds = days.reduce((sum, date) => sum + (stats.days[dayKey(date)]?.seconds ?? 0), 0);
  els.logWeek.textContent = weekSeconds > 0 ? `Last 7 days · ${formatDuration(weekSeconds)}` : '';

  els.logChart.innerHTML = '';
  const minutes = days.map((date) => (stats.days[dayKey(date)]?.seconds ?? 0) / 60);
  const max = Math.max(1, ...minutes);
  days.forEach((date, index) => {
    const key = dayKey(date);
    const column = document.createElement('button');
    column.type = 'button';
    column.className = `log-day${selectedLogDay === key ? ' is-selected' : ''}`;
    column.title = `${Math.round(minutes[index])} min`;
    column.setAttribute('aria-label', `${date.toDateString()}: ${Math.round(minutes[index])} minutes`);
    column.addEventListener('click', () => {
      selectedLogDay = selectedLogDay === key ? null : key;
      renderStats();
    });
    const track = document.createElement('span');
    track.className = 'log-track';
    const bar = document.createElement('span');
    bar.className = 'log-bar';
    bar.style.height = minutes[index] > 0 ? `${Math.max(6, (minutes[index] / max) * 100)}%` : '0%';
    track.appendChild(bar);
    const label = document.createElement('span');
    label.className = 'log-day-label';
    label.textContent = 'SMTWTFS'[date.getDay()];
    column.append(track, label);
    els.logChart.appendChild(column);
  });

  renderHeatmap();

  if (!selectedLogDay) {
    els.logDetail.textContent = '';
    return;
  }
  const entry = stats.days[selectedLogDay];
  const date = new Date(`${selectedLogDay}T12:00:00`);
  const dayText = Number.isNaN(date.getTime())
    ? selectedLogDay
    : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (!entry) {
    els.logDetail.textContent = `${dayText} · no practice`;
    return;
  }
  const attempts = (entry.correct ?? 0) + (entry.mistakes ?? 0);
  const parts = [dayText, formatDuration(entry.seconds)];
  if (entry.passes) parts.push(`${entry.passes} passes`);
  if (entry.bestTempo) parts.push(`best ${entry.bestTempo} BPM`);
  if (attempts) parts.push(`${Math.round(((entry.correct ?? 0) / attempts) * 100)}% accuracy`);
  els.logDetail.textContent = parts.join(' · ');
}

function renderHeatmap() {
  els.logHeatmap.innerHTML = '';
  const today = new Date();
  const mondayOffset = (today.getDay() + 6) % 7;
  const thisMonday = new Date(today);
  thisMonday.setDate(today.getDate() - mondayOffset);
  const start = new Date(thisMonday);
  start.setDate(thisMonday.getDate() - 11 * 7);

  for (let week = 0; week < 12; week += 1) {
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + week * 7 + day);
      if (date > today) {
        const blank = document.createElement('span');
        blank.className = 'log-cell is-empty';
        els.logHeatmap.appendChild(blank);
        continue;
      }
      const key = dayKey(date);
      const seconds = stats.days[key]?.seconds ?? 0;
      const level = seconds === 0 ? 0 : seconds < 300 ? 1 : seconds < 900 ? 2 : seconds < 1800 ? 3 : 4;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `log-cell level-${level}${selectedLogDay === key ? ' is-selected' : ''}`;
      cell.title = `${date.toDateString()} · ${Math.round(seconds / 60)} min`;
      cell.setAttribute('aria-label', `${date.toDateString()}: ${Math.round(seconds / 60)} minutes`);
      cell.addEventListener('click', () => {
        selectedLogDay = selectedLogDay === key ? null : key;
        renderStats();
      });
      els.logHeatmap.appendChild(cell);
    }
  }
}

function recordSession() {
  if (sessionStart === null) return;
  const seconds = Math.min(7200, Math.max(0, (Date.now() - sessionStart) / 1000));
  if (seconds < 5 && sessionPasses === 0) {
    sessionStart = null;
    sessionCorrect = 0;
    sessionMistakes = 0;
    sessionChordStats = {};
    return;
  }
  const key = todayKey();
  const day = stats.days[key] ?? { seconds: 0, passes: 0, bestTempo: 0, correct: 0, mistakes: 0 };
  day.seconds += seconds;
  day.passes += sessionPasses;
  day.bestTempo = Math.max(day.bestTempo, sessionBestTempo);
  day.correct = (day.correct ?? 0) + sessionCorrect;
  day.mistakes = (day.mistakes ?? 0) + sessionMistakes;
  stats.days[key] = day;

  stats.chords ??= {};
  for (const [chordKey, attempt] of Object.entries(sessionChordStats)) {
    const existing = stats.chords[chordKey] ?? { passes: 0, bestTempo: 0 };
    stats.chords[chordKey] = {
      passes: existing.passes + attempt.passes,
      bestTempo: Math.max(existing.bestTempo, attempt.bestTempo),
    };
  }

  const keys = Object.keys(stats.days).sort();
  while (keys.length > 120) delete stats.days[keys.shift()];

  sessionStart = null;
  sessionPasses = 0;
  sessionBestTempo = 0;
  sessionCorrect = 0;
  sessionMistakes = 0;
  sessionChordStats = {};
  saveStats();
}

// ---------------------------------------------------------------------------
// Controls

function buildRootGrid() {
  for (const root of ROOTS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'root-pill';
    button.dataset.pc = String(root.pc);
    button.textContent = root.label;
    button.addEventListener('click', () => {
      state.rootPc = root.pc;
      commit();
    });
    els.rootGrid.appendChild(button);
  }
}

function buildProgressionSelect() {
  for (const key of PROGRESSION_ORDER) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = PROGRESSIONS[key].label;
    els.progressionSelect.appendChild(option);
  }
  els.progressionSelect.addEventListener('change', () => {
    state.progressionKey = els.progressionSelect.value;
    state.inversion = normalizeInversion(displayChordKey(), state.inversion);
    commit();
  });
}

function renderCustomEditor() {
  const active = state.progressionKey === 'custom';
  els.customEditor.hidden = !active;
  if (!active) return;

  els.customRows.innerHTML = '';
  state.customChords.forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = 'custom-row';

    const rootSelect = document.createElement('select');
    rootSelect.className = 'custom-root';
    rootSelect.setAttribute('aria-label', `Chord ${index + 1} root`);
    for (const root of ROOTS) {
      const option = document.createElement('option');
      option.value = String(root.pc);
      option.textContent = root.label;
      rootSelect.appendChild(option);
    }
    rootSelect.value = String((state.rootPc + entry.interval) % 12);
    rootSelect.addEventListener('change', () => {
      const interval = (((Number(rootSelect.value) - state.rootPc) % 12) + 12) % 12;
      state.customChords = state.customChords.map((chord, i) => (i === index ? { ...chord, interval } : chord));
      commit();
    });

    const qualitySelect = document.createElement('select');
    qualitySelect.className = 'custom-quality';
    qualitySelect.setAttribute('aria-label', `Chord ${index + 1} quality`);
    for (const key of CHORD_ORDER) {
      const chord = CHORDS[key];
      const option = document.createElement('option');
      option.value = key;
      option.textContent = `${chord.symbol || 'maj'} · ${chord.name}`;
      qualitySelect.appendChild(option);
    }
    qualitySelect.value = entry.chordKey;
    qualitySelect.addEventListener('change', () => {
      state.customChords = state.customChords.map((chord, i) => (i === index ? { ...chord, chordKey: qualitySelect.value } : chord));
      commit();
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'custom-remove';
    remove.setAttribute('aria-label', `Remove chord ${index + 1}`);
    remove.textContent = '×';
    remove.disabled = state.customChords.length <= 1;
    remove.addEventListener('click', () => {
      if (state.customChords.length <= 1) return;
      state.customChords = state.customChords.filter((_, i) => i !== index);
      commit();
    });

    row.append(rootSelect, qualitySelect, remove);
    els.customRows.appendChild(row);
  });
  els.addChordBtn.disabled = state.customChords.length >= 16;
}

function buildChordSelect() {
  for (const key of CHORD_ORDER) {
    const chord = CHORDS[key];
    const option = document.createElement('option');
    option.value = key;
    option.textContent = `${chord.name} (${chord.symbol || 'triad'})`;
    els.chordSelect.appendChild(option);
  }
  els.chordSelect.addEventListener('change', () => {
    state.chordKey = els.chordSelect.value;
    state.inversion = normalizeInversion(state.chordKey, state.inversion);
    commit();
  });
}

function buildScaleSelect() {
  const auto = document.createElement('option');
  auto.value = 'auto';
  auto.textContent = 'Auto (chord scale)';
  els.scaleSelect.appendChild(auto);
  for (const [key, scale] of Object.entries(SCALES)) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = scale.label;
    els.scaleSelect.appendChild(option);
  }
  els.scaleSelect.addEventListener('change', () => {
    state.scaleOverride = els.scaleSelect.value;
    commit();
  });
}

function buildVoicingSelect() {
  for (const [value, label] of [['close', 'Close position'], ['drop2', 'Drop 2'], ['drop3', 'Drop 3']]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    els.voicingSelect.appendChild(option);
  }
  els.voicingSelect.addEventListener('change', () => {
    state.voicing = els.voicingSelect.value;
    commit();
  });
}

function buildEnclosureSelect() {
  for (const key of ENCLOSURE_ORDER) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = ENCLOSURES[key].label;
    els.enclosureSelect.appendChild(option);
  }
  els.enclosureSelect.addEventListener('change', () => {
    state.enclosureKey = els.enclosureSelect.value;
    commit();
  });
}

function buildSegmented(container, options, onSelect) {
  for (const option of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'seg-btn';
    button.dataset.value = String(option.value);
    button.textContent = option.label;
    button.addEventListener('click', () => onSelect(option.value));
    container.appendChild(button);
  }
}

function syncSegmented(container, value) {
  for (const button of container.children) {
    button.classList.toggle('is-active', button.dataset.value === String(value));
  }
}

function renderFocusSelect() {
  const probe = buildExercise(resolveConfig({ ...state, focusInterval: null }, 0));
  const options = [{ value: 'all', label: 'All targets' }];
  const seen = new Set();
  for (const group of probe.groups) {
    const interval = ((group.target - probe.rootPc) % 12 + 12) % 12;
    if (seen.has(interval)) continue;
    seen.add(interval);
    options.push({ value: String(interval), label: `${group.degree} · ${noteName(group.target, probe.preferFlat)}` });
  }

  els.focusSelect.innerHTML = '';
  for (const option of options) {
    const element = document.createElement('option');
    element.value = option.value;
    element.textContent = option.label;
    els.focusSelect.appendChild(element);
  }
  els.focusSelect.value = state.focusInterval === null ? 'all' : String(state.focusInterval);
  const disabled = state.progressionKey !== 'none';
  els.focusSelect.disabled = disabled;
  els.focusField.classList.toggle('is-disabled', disabled);
}

function renderInversionPills() {
  const count = chordToneCount(displayChordKey());
  const labels = ['Root', '1st', '2nd', '3rd', '4th', '5th'];
  els.inversionPills.innerHTML = '';
  for (let i = 0; i < count; i += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill';
    button.dataset.value = String(i);
    button.textContent = labels[i] ?? `${i}th`;
    button.classList.toggle('is-active', i === state.inversion);
    button.disabled = state.targetMode === 'scale';
    button.addEventListener('click', () => {
      state.inversion = i;
      commit();
    });
    els.inversionPills.appendChild(button);
  }
  els.inversionPills.classList.toggle('is-disabled', state.targetMode === 'scale');
}

function bindSwitch(input, key) {
  input.addEventListener('change', () => {
    state[key] = input.checked;
    commit({ render: false });
    refreshEarMode();
  });
}

function bindRange(input, key, apply) {
  input.addEventListener('input', () => {
    const value = Number(input.value);
    const normalized = ['reverb', 'volume', 'lineLevel', 'backingLevel', 'clickLevel'].includes(key) ? value / 100 : value;
    state[key] = normalized;
    apply?.(normalized);
    syncRangeOutputs();
    saveState();
  });
}

function syncRangeOutputs() {
  els.tempoOut.textContent = state.tempo;
  els.reverbOut.textContent = `${Math.round(state.reverb * 100)}%`;
  els.volumeOut.textContent = `${Math.round(state.volume * 100)}%`;
  els.lineOut.textContent = `${Math.round(state.lineLevel * 100)}%`;
  els.backingOut.textContent = `${Math.round(state.backingLevel * 100)}%`;
  els.clickOut.textContent = `${Math.round(state.clickLevel * 100)}%`;
}

function syncControls() {
  for (const button of els.rootGrid.children) {
    button.classList.toggle('is-active', Number(button.dataset.pc) === state.rootPc);
  }
  els.progressionSelect.value = state.progressionKey;
  els.chordSelect.value = state.chordKey;
  const progressionActive = state.progressionKey !== 'none';
  els.chordSelect.disabled = progressionActive;
  els.qualityField.classList.toggle('is-disabled', progressionActive);
  els.enclosureSelect.value = state.enclosureKey;
  els.scaleSelect.value = state.scaleOverride;
  renderFocusSelect();
  els.voicingSelect.value = state.voicing;
  els.voicingSelect.disabled = state.targetMode === 'scale';
  els.voicingField.classList.toggle('is-disabled', state.targetMode === 'scale');
  renderInversionPills();
  renderCustomEditor();
  syncSegmented(els.directionSeg, state.direction);
  const arpShape = state.shape === 'arpeggio7' || state.shape === 'arpeggio9';
  for (const button of els.directionSeg.children) button.disabled = arpShape;
  els.directionSeg.classList.toggle('is-disabled', arpShape);
  syncSegmented(els.octaveSeg, state.octave);
  syncSegmented(els.approachSeg, state.approach);
  syncSegmented(els.targetModeSeg, state.targetMode);
  els.shapeSelect.value = state.shape;
  els.tempoRange.value = String(state.tempo);
  els.targetSelect.value = String(state.targetTempo);
  els.subdivisionSelect.value = state.subdivision;
  syncSegmented(els.meterSeg, state.meter);
  syncSegmented(els.backingBeatSeg, state.backingBeat);
  els.countInSelect.value = String(state.countInBars);
  els.playModeSelect.value = state.playMode;
  els.sessionSelect.value = String(state.sessionMinutes);
  els.blindToggle.checked = state.blindAnswer;
  els.blindToggle.disabled = !state.waitForInput;
  els.blindToggle.closest('.switch-row')?.classList.toggle('is-disabled', !state.waitForInput);
  els.repeatCleanToggle.checked = state.repeatUntilClean;
  els.repeatCleanToggle.disabled = !state.waitForInput;
  els.repeatCleanToggle.closest('.switch-row')?.classList.toggle('is-disabled', !state.waitForInput);
  renderBeatDots();
  const swingAvailable = state.subdivision === 'eighth';
  els.swingSelect.value = String(state.swingAmount);
  els.swingSelect.disabled = !swingAvailable;
  els.swingSelect.closest('.field')?.classList.toggle('is-disabled', !swingAvailable);
  els.clickSelect.value = state.clickSubdivision;
  els.pedalToggle.checked = state.pedal;
  els.loopToggle.checked = state.loop;
  els.repeatSelect.value = String(state.repeatLimit);
  els.repeatSelect.disabled = !state.loop;
  els.cycleToggle.checked = state.cycleInversions;
  els.cycleKeysToggle.checked = state.cycleKeys;
  els.echoToggle.checked = state.echoSpace;
  els.waitToggle.checked = state.waitForInput;
  els.adaptiveToggle.checked = state.adaptiveTempo;
  els.adaptiveToggle.disabled = !state.waitForInput;
  els.adaptiveToggle.closest('.switch-row')?.classList.toggle('is-disabled', !state.waitForInput);
  els.backingSelect.value = state.backingStyle;
  els.rampToggle.checked = state.ramp;
  els.earToggle.checked = state.earMode;
  els.metronomeToggle.checked = state.metronome;
  els.reverbRange.value = String(Math.round(state.reverb * 100));
  els.volumeRange.value = String(Math.round(state.volume * 100));
  els.lineRange.value = String(Math.round(state.lineLevel * 100));
  els.backingRange.value = String(Math.round(state.backingLevel * 100));
  els.clickRange.value = String(Math.round(state.clickLevel * 100));
  syncRangeOutputs();
  for (const container of ROVING_GROUPS) syncRovingGroup(container);
  renderChordBest();
}

function commit({ render = true } = {}) {
  state.inversion = normalizeInversion(displayChordKey(), state.inversion);
  if (state.focusInterval !== null && !focusIntervals().has(state.focusInterval)) {
    state.focusInterval = null;
  }
  saveState();
  syncControls();
  if (render && !session) renderStage();
}

// ---------------------------------------------------------------------------
// Stage rendering

function renderSequence(exercise) {
  els.sequence.innerHTML = '';
  exercise.groups.forEach((group, gi) => {
    const groupEl = document.createElement('div');
    groupEl.className = 'seq-group';
    groupEl.setAttribute('role', 'group');
    groupEl.setAttribute('aria-label', `${group.degree}: ${group.notes.map((m) => noteName(m, exercise.preferFlat)).join(', ')}`);

    const notesEl = document.createElement('div');
    notesEl.className = 'seq-notes';
    group.notes.forEach((midi, ni) => {
      const chip = document.createElement('span');
      chip.className = `chip ${midi === group.target ? 'chip-target' : 'chip-approach'}`;
      chip.dataset.group = String(gi);
      chip.dataset.note = String(ni);
      chip.textContent = group.noteNames[ni];
      notesEl.appendChild(chip);
    });

    const label = document.createElement('div');
    label.className = 'seq-label';
    label.textContent = group.degree;

    groupEl.append(notesEl, label);
    els.sequence.appendChild(groupEl);
  });
}

function renderKeyboardTones(exercise) {
  for (const [midi, key] of keyMap) {
    key.classList.remove('is-chord-tone');
    key.querySelector('.key-degree')?.remove();
    key.setAttribute('aria-label', noteName(midi, exercise.preferFlat));
  }
  for (const group of exercise.groups) {
    const key = keyMap.get(group.target);
    if (!key) continue;
    key.classList.add('is-chord-tone');
    const label = document.createElement('span');
    label.className = 'key-degree';
    label.textContent = group.degree === 'root' ? 'R' : group.degree;
    key.appendChild(label);
    key.setAttribute('aria-label', `${noteName(group.target, exercise.preferFlat)} ${group.degree}`);
  }
}

function renderProgressionStrip(currentIndex = 0, keyRootPc = state.rootPc) {
  const degrees = progressionDegreesFor(state);
  if (!degrees) {
    els.progressionStrip.hidden = true;
    els.progressionStrip.innerHTML = '';
    return;
  }
  els.progressionStrip.hidden = false;
  els.progressionStrip.innerHTML = '';
  degrees.forEach((_, index) => {
    if (index > 0) {
      const separator = document.createElement('span');
      separator.className = 'prog-sep';
      separator.textContent = '→';
      els.progressionStrip.appendChild(separator);
    }
    const chord = chordFromDegrees(degrees, keyRootPc, index);
    const item = document.createElement('span');
    item.className = 'prog-item';
    const chip = document.createElement('span');
    chip.className = `prog-chip${index === currentIndex ? ' is-current' : ''}`;
    chip.textContent = chordName(chord.rootPc, chord.chordKey);
    const numeral = document.createElement('span');
    numeral.className = 'prog-numeral';
    numeral.textContent = romanNumeral(degrees[index % degrees.length]?.interval ?? 0, chord.chordKey);
    item.append(chip, numeral);
    els.progressionStrip.appendChild(item);
  });
}

const ROMAN_BASE = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
const ROMAN_SUFFIX = {
  maj7: '△7', dom7: '7', min7: '7', m7b5: 'ø7', dim7: '°7', mMaj7: '△7',
  maj6: '6', min6: '6', maj9: '9', dom9: '9', min9: '9', dom7b9: '7♭9',
  dom7sharp9: '7♯9', maj7sharp11: '△7♯11', thirteen: '13', add9: 'add9',
  sus4: 'sus4', sus2: 'sus2', maj: '', min: '', dim: '°', aug: '+',
};
const ROMAN_LOWER = new Set(['min7', 'm7b5', 'dim7', 'mMaj7', 'min6', 'min9', 'min', 'dim']);

function romanNumeral(interval, chordKey) {
  const base = ROMAN_BASE[((interval % 12) + 12) % 12] ?? 'I';
  const numeral = ROMAN_LOWER.has(chordKey) ? base.toLowerCase() : base;
  return `${numeral}${ROMAN_SUFFIX[chordKey] ?? ''}`;
}

function directionText(direction) {
  return direction === 'down' ? 'descending' : direction === 'both' ? 'up & down' : 'ascending';
}

function renderStage(exercise = buildExercise(resolveConfig(state, 0)), inCycle = 0, keyRootPc = state.rootPc, timing = null) {
  els.chordSymbol.textContent = chordName(exercise.rootPc, exercise.chordKey);
  els.mobileChord.textContent = els.chordSymbol.textContent;
  const metaBits = [];
  if (exercise.focusInterval !== null) metaBits.push(`Focus ${exercise.groups[0]?.degree ?? ''}`);
  else metaBits.push(exercise.targetMode === 'scale' ? 'Scale tones' : inversionLabel(exercise.inversion));
  metaBits.push(directionText(exercise.direction), exercise.scaleLabel);
  els.chordMeta.textContent = metaBits.join(' · ');

  const enc = ENCLOSURES[exercise.enclosureKey];
  els.chordTags.innerHTML = '';
  const tagTexts = [enc.short, exercise.approach === 'aboveFirst' ? 'above → below' : 'below → above'];
  if (state.progressionKey !== 'none') tagTexts.unshift(PROGRESSIONS[state.progressionKey].label);
  for (const text of tagTexts) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = text;
    els.chordTags.appendChild(tag);
  }

  els.sequenceHint.textContent = [
    ...enc.steps.map((step) => `${step.type === 'scale' ? 'diatonic' : 'chromatic'} ${step.side}${step.distance === 2 ? ' 2nd' : ''}`),
    'target',
  ].join(' · ');

  const subdivision = timing?.subdivision ?? state.subdivision;
  const barBeats = timing?.barBeats ?? METERS[state.meter] ?? 4;
  renderSequence(exercise);
  renderNotation(els.notation, exercise, subdivision, {
    barBeats,
    beatsPerNote: SUBDIVISIONS[subdivision]?.beats ?? 0.5,
  });
  renderKeyboardTones(exercise);
  renderProgressionStrip(inCycle, keyRootPc);
  clearActive();
  stepEvents = null;
  stepIndex = 0;
}

function clearActive() {
  if (activeChip) {
    activeChip.classList.remove('is-active');
    activeChip = null;
  }
  if (activeKey) {
    activeKey.classList.remove('is-active');
    activeKey = null;
  }
  if (activeNotation) {
    activeNotation.classList.remove('is-active');
    activeNotation = null;
  }
}

function keepKeyVisible(key) {
  const scroller = els.keyboard.parentElement;
  if (scroller.scrollWidth <= scroller.clientWidth + 4) return;
  const keyRect = key.getBoundingClientRect();
  const scrollRect = scroller.getBoundingClientRect();
  if (keyRect.left < scrollRect.left || keyRect.right > scrollRect.right) {
    const delta = (keyRect.left + keyRect.width / 2) - (scrollRect.left + scrollRect.width / 2);
    scroller.scrollBy({ left: delta, behavior: 'smooth' });
  }
}

function highlightEvent(event) {
  if (!event) {
    clearActive();
    return;
  }
  if (state.blindAnswer && state.waitForInput && currentPhase === 'waiting' && !blindRevealed) {
    clearActive();
    return;
  }
  clearActive();
  activeChip = els.sequence.querySelector(`[data-group="${event.group}"][data-note="${event.note}"]`);
  activeChip?.classList.add('is-active');
  activeKey = keyMap.get(event.midi) ?? null;
  if (activeKey) {
    activeKey.classList.add('is-active');
    keepKeyVisible(activeKey);
  }
  activeNotation = els.notation.querySelector(`.note[data-group="${event.group}"][data-note="${event.note}"]`);
  activeNotation?.classList.add('is-active');
}

function renderBeatDots() {
  const beats = METERS[state.meter] ?? 4;
  if (els.beatDots.children.length === beats) return;
  els.beatDots.innerHTML = '';
  for (let i = 0; i < beats; i += 1) els.beatDots.appendChild(document.createElement('span'));
}

function setBeat(beat) {
  for (const [index, dot] of [...els.beatDots.children].entries()) {
    dot.classList.toggle('is-on', beat === index + 1);
  }
}

function refreshEarMode() {
  const hidden = (state.earMode && currentPhase === 'play')
    || (state.blindAnswer && state.waitForInput && currentPhase === 'waiting' && !blindRevealed);
  els.sequenceCard.classList.toggle('is-ear-hidden', hidden);
}

function sequenceChip(event) {
  return els.sequence.querySelector(`[data-group="${event.group}"][data-note="${event.note}"]`);
}

function setPassInfo(text) {
  els.passInfo.textContent = text;
  els.mobilePassInfo.textContent = text;
}

function applyTempo(next) {
  state.tempo = next;
  els.tempoRange.value = String(next);
  syncRangeOutputs();
  saveState();
}

function handleCheck(payload) {
  if (payload.status === 'start') {
    setPassInfo('Your turn · play the figure');
  } else if (payload.status === 'correct') {
    sessionCorrect += 1;
    sequenceChip(payload.played)?.classList.add('is-hit');
    setPassInfo(payload.mistakes
      ? `${payload.index} / ${payload.total} · ${payload.mistakes} missed`
      : `${payload.index} / ${payload.total}`);
  } else if (payload.status === 'wrong') {
    sessionMistakes += 1;
    const chip = sequenceChip(payload.expected);
    if (chip) {
      chip.classList.add('is-wrong');
      window.setTimeout(() => chip.classList.remove('is-wrong'), 280);
    }
    const blind = state.blindAnswer && currentPhase === 'waiting' && !blindRevealed;
    setPassInfo(blind ? 'Try again' : `Try again · ${chip?.textContent ?? ''}`);
  } else if (payload.status === 'complete') {
    if (payload.take?.length) {
      lastTake = { notes: payload.take, tempo: payload.tempo ?? state.tempo };
      updateTakeButtons();
    }
    let message = `Done · ${payload.total} notes${payload.mistakes ? ` · ${payload.mistakes} missed` : ' · clean'}`;
    if (state.adaptiveTempo && state.waitForInput) {
      const step = payload.mistakes === 0 ? 4 : -4;
      const ceiling = state.targetTempo > 0 ? Math.max(state.tempo, state.targetTempo) : 200;
      const next = Math.max(40, Math.min(ceiling, state.tempo + step));
      if (next !== state.tempo) {
        applyTempo(next);
        message += ` · ${step > 0 ? '↑' : '↓'} ${next} BPM`;
      }
    }
    blindRevealed = true;
    refreshEarMode();
    setPassInfo(message);
  } else if (payload.status === 'cancelled') {
    setPassInfo('');
  }
}

function syncTitle(phase, pass) {
  if (phase === 'waiting') document.title = '● Your turn · Surround';
  else if (phase === 'play' && pass) document.title = `▶ ${chordName(pass.exercise.rootPc, pass.exercise.chordKey)} · Surround`;
  else if (phase === 'idle' || phase === 'countin') document.title = APP_TITLE;
}

function passInfoText(pass) {
  const bits = [];
  if (pass.solo) bits.push(pass.playMode === 'jam' ? 'Jam' : 'Solo');
  if (pass.cycleLength > 1) {
    bits.push(`${chordName(pass.exercise.rootPc, pass.exercise.chordKey)} · ${pass.inCycle + 1}/${pass.cycleLength}`);
  } else {
    bits.push(`Pass ${pass.index + 1}`);
  }
  if (state.cycleKeys) bits.push(`key ${rootLabel(pass.keyRootPc)}`);
  bits.push(`${pass.tempo} BPM`);
  if (state.loop) {
    bits.push(state.repeatLimit > 0
      ? `cycle ${Math.floor((pass.contentIndex ?? pass.index) / pass.cycleLength) + 1}/${state.repeatLimit}`
      : 'looping');
  }
  return bits.join(' · ');
}

// ---------------------------------------------------------------------------
// Keyboard

function buildKeyboard() {
  const whites = [];
  for (let midi = KEY_START; midi <= KEY_END; midi += 1) {
    if (WHITE_PCS.has(midi % 12)) whites.push(midi);
  }
  const whiteWidth = 100 / whites.length;
  const blackWidth = whiteWidth * 0.62;
  let whiteIndex = 0;

  const fragment = document.createDocumentFragment();
  for (let midi = KEY_START; midi <= KEY_END; midi += 1) {
    const isWhite = WHITE_PCS.has(midi % 12);
    const key = document.createElement('button');
    key.type = 'button';
    key.className = `key ${isWhite ? 'white' : 'black'}`;
    key.dataset.midi = String(midi);
    key.style.width = `${isWhite ? whiteWidth : blackWidth}%`;
    key.style.left = `${isWhite ? whiteIndex * whiteWidth : whiteIndex * whiteWidth - blackWidth / 2}%`;
    key.setAttribute('aria-label', noteName(midi, true));

    if (isWhite) {
      if (midi % 12 === 0) {
        const label = document.createElement('span');
        label.className = 'key-name';
        label.textContent = `C${Math.floor(midi / 12) - 1}`;
        key.appendChild(label);
      }
      whiteIndex += 1;
    }

    key.tabIndex = -1;
    key.addEventListener('click', () => {
      session?.handleInput(midi);
      audition(midi, key);
    });
    key.addEventListener('keydown', (event) => {
      const delta = event.key === 'ArrowRight' ? 1
        : event.key === 'ArrowLeft' ? -1
          : event.key === 'ArrowUp' ? 12
            : event.key === 'ArrowDown' ? -12 : 0;
      if (!delta) return;
      event.preventDefault();
      event.stopPropagation();
      const next = keyMap.get(midi + delta);
      if (!next) return;
      key.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    });
    keyMap.set(midi, key);
    fragment.appendChild(key);
  }
  els.keyboard.appendChild(fragment);
  // One tab stop for the whole keyboard, starting at middle C.
  keyMap.get(60)?.setAttribute('tabindex', '0');
}

async function audition(midi, key) {
  await engine.init();
  await engine.resume();
  engine.playNote(midi, engine.ctx.currentTime + 0.01, 0.85, 1.2);
  key.classList.add('is-pressed');
  window.setTimeout(() => key.classList.remove('is-pressed'), 240);
}

async function playStaffNote(midi, noteElement) {
  await engine.init();
  await engine.resume();
  engine.playNote(midi, engine.ctx.currentTime + 0.01, 0.85, 0.9);
  session?.handleInput(midi);
  noteElement.classList.add('is-pressed');
  const key = keyMap.get(midi);
  key?.classList.add('is-pressed');
  window.setTimeout(() => {
    noteElement.classList.remove('is-pressed');
    key?.classList.remove('is-pressed');
  }, 220);
}

// ---------------------------------------------------------------------------
// MIDI input

let midiAccess = null;

function setMidiStatus(text) {
  els.midiStatus.textContent = text;
}

async function connectMidi() {
  if (!navigator.requestMIDIAccess) {
    setMidiStatus('not supported');
    return;
  }
  try {
    midiAccess = await navigator.requestMIDIAccess();
    attachMidiInputs();
    midiAccess.onstatechange = () => attachMidiInputs();
  } catch (error) {
    console.error(error);
    setMidiStatus('access denied');
  }
}

function attachMidiInputs() {
  if (!midiAccess) return;
  const inputs = [...midiAccess.inputs.values()];
  for (const input of inputs) input.onmidimessage = handleMidiMessage;
  setMidiStatus(inputs.length ? `${inputs.length} input${inputs.length === 1 ? '' : 's'}` : 'no inputs');
}

async function handleMidiMessage(event) {
  const [status, note, velocity] = event.data;
  if ((status & 0xf0) !== 0x90 || velocity === 0) return;
  await engine.init();
  await engine.resume();
  const level = Math.min(0.95, 0.35 + (velocity / 127) * 0.6);
  engine.playNote(note, engine.ctx.currentTime + 0.006, level, 1.0);
  session?.handleInput(note);
}

// ---------------------------------------------------------------------------
// Microphone input

let micInput = null;

const MIC_LABELS = {
  requesting: 'requesting…',
  listening: 'listening',
  denied: 'mic denied',
  unsupported: 'not supported',
  stopped: 'off',
};

function handleMicStatus(status) {
  els.micBtn.classList.toggle('is-on', status === 'listening');
  els.micStatus.textContent = MIC_LABELS[status] ?? status;
}

function handleMicHeard(midi) {
  if (midi === null) {
    els.micStatus.textContent = micInput?.active ? 'listening' : 'off';
  } else {
    els.micStatus.textContent = `heard ${noteName(midi, prefersFlats(state.rootPc))}`;
  }
}

function handleMicNote(midi) {
  if (!session?.waiting) return;
  // Let the reference pass and its reverb tail settle before listening.
  if (engine.ctx.currentTime - session.waitingSince < 0.7) return;
  session.handleInput(midi);
}

let micStarting = false;

async function toggleMic() {
  if (micInput?.active) {
    micInput.stop();
    micInput = null;
    return;
  }
  if (micStarting) return;
  micStarting = true;
  try {
    await engine.init();
    await engine.resume();
    micInput = new MicInput({
      audioContext: engine.ctx,
      onNote: handleMicNote,
      onStatus: handleMicStatus,
      onHeard: handleMicHeard,
    });
    const started = await micInput.start();
    if (!started) micInput = null;
  } finally {
    micStarting = false;
  }
}

// ---------------------------------------------------------------------------
// Backing

/**
 * Beat-based backing notes for one pass: a pad, a root/fifth bass line, or both.
 */
function backingEventsFor(base, config, passIndex, lengthBeats) {
  const style = base.backingStyle;
  const events = [];
  const barBeats = METERS[base.meter] ?? 4;

  const anchor = Math.max(0, Math.min(barBeats - 1, (Number(base.backingBeat) || 1) - 1));

  if (style === 'pad' || style === 'both') {
    const tones = buildTargets({ ...config, targetMode: 'chord', voicing: 'close', direction: 'up' });
    for (const midi of tones) {
      const shifted = midi - 12 >= 33 ? midi - 12 : midi;
      events.push({
        beat: anchor,
        midi: shifted,
        velocity: style === 'both' ? 0.14 : 0.2,
        duration: Math.max(0.5, lengthBeats - anchor) * 0.95,
      });
    }
  }

  if (style === 'trio') {
    const tones = buildTargets({ ...config, targetMode: 'chord', voicing: 'close', direction: 'up' });
    for (let beat = anchor; beat < barBeats; beat += 2) {
      for (const midi of tones) {
        events.push({
          beat,
          midi: midi + 12 <= 108 ? midi + 12 : midi,
          velocity: 0.2,
          duration: 0.3,
        });
      }
    }
  }

  if (style === 'bass' || style === 'both' || style === 'trio') {
    const nextRootPc = resolveConfig(base, passIndex + 1).rootPc;
    const bassRoot = 36 + config.rootPc;
    let approach = 36 + nextRootPc - 1;
    while (approach >= 52) approach -= 12;
    while (approach < 33) approach += 12;

    for (let beat = 0; beat < barBeats; beat += 1) {
      let offset;
      if (beat === barBeats - 1) offset = approach - bassRoot;
      else if (beat === 0) offset = 0;
      else if (beat === 1) offset = 7;
      else if (beat === 2) offset = 4;
      else offset = 7;
      events.push({
        beat,
        midi: bassRoot + offset,
        velocity: beat === 0 ? 0.5 : 0.4,
        duration: 0.85,
      });
    }
  }

  return events;
}

// ---------------------------------------------------------------------------
// Playback session

class Session {
  constructor({ engine: piano, getState, onPass, onActive, onPhase, onBeat, onCheck, onFinish }) {
    this.engine = piano;
    this.getState = getState;
    this.onPass = onPass;
    this.onActive = onActive;
    this.onPhase = onPhase;
    this.onBeat = onBeat;
    this.onCheck = onCheck;
    this.onFinish = onFinish;
    this.passes = [];
    this.passIndex = 0;
    this.exerciseCursor = 0;
    this.nextPassTime = 0;
    this.firstPassStart = 0;
    this.countInStart = 0;
    this.countInSpb = 0;
    this.countInBarBeats = 4;
    this.displayedPass = -1;
    this.activeIndex = -1;
    this.currentPass = null;
    this.phase = null;
    this.beat = null;
    this.endPass = Infinity;
    this.lastLoopState = null;
    this.waiting = false;
    this.waitingPass = null;
    this.waitingSince = 0;
    this.inputIndex = 0;
    this.mistakes = 0;
    this.inputLog = [];
    this.completedPasses = 0;
    this.pendingFinishAt = null;
    this.timer = null;
    this.raf = null;
    this.stopped = false;
  }

  start() {
    const ctx = this.engine.ctx;
    const initial = this.getState();
    const cycleLength = progressionDegreesFor(initial)?.length ?? 1;
    const barBeats = METERS[initial.meter] ?? 4;
    const countInBeats = barBeats * (Number.isFinite(initial.countInBars) ? initial.countInBars : 1);
    this.countInBarBeats = barBeats;
    this.countInSpb = 60 / initial.tempo;
    this.countInStart = ctx.currentTime + (countInBeats > 0 ? 0.15 : 0.08);
    this.firstPassStart = this.countInStart + countInBeats * this.countInSpb;
    this.nextPassTime = this.firstPassStart;
    this.endPass = initial.loop
      ? (initial.repeatLimit > 0 ? initial.repeatLimit * cycleLength - 1 : Infinity)
      : cycleLength - 1;
    this.lastLoopState = initial.loop;
    for (let beat = 0; beat < countInBeats; beat += 1) {
      this.engine.playClick(this.countInStart + beat * this.countInSpb, beat % barBeats === 0);
    }
    this.timer = window.setInterval(() => this.schedule(), 30);
    this.schedule();
    this.frame();
  }

  schedule() {
    if (this.stopped) return;
    const base = this.getState();
    const now = this.engine.ctx.currentTime;
    if (this.nextPassTime < now - 0.05) this.nextPassTime = now + 0.05;

    const cycleLength = progressionDegreesFor(base)?.length ?? 1;
    const barBeats = METERS[base.meter] ?? 4;

    while (this.nextPassTime < now + 0.35) {
      const mastery = base.waitForInput && base.repeatUntilClean;
      const contentIndex = mastery ? this.exerciseCursor : this.passIndex;
      if (contentIndex > this.endPass) break;
      // In wait-for-me mode only the reference pass is scheduled; the next
      // one waits until the played-back figure is complete.
      if (this.waiting) break;
      if (base.waitForInput && this.passIndex > this.completedPasses) break;
      const inCycle = contentIndex % cycleLength;

      const config = resolveConfig(base, contentIndex);
      const ceiling = base.targetTempo > 0 ? Math.max(base.tempo, base.targetTempo) : 200;
      const tempo = Math.min(ceiling, base.tempo + (base.ramp && !base.adaptiveTempo ? contentIndex * 4 : 0));
      const spb = 60 / tempo;
      const exercise = buildExercise(config);
      const { events, lengthBeats } = exerciseToEvents(exercise, {
        beatsPerNote: SUBDIVISIONS[base.subdivision]?.beats ?? 0.5,
        barBeats,
      });

      const startTime = this.nextPassTime;
      const endTime = startTime + lengthBeats * spb;
      const nextStart = base.echoSpace && !base.waitForInput ? endTime + lengthBeats * spb : endTime;
      const solo = base.playMode === 'jam'
        || (base.playMode === 'trade' && this.passIndex % 2 === 1);
      const pass = {
        index: this.passIndex,
        contentIndex,
        inCycle,
        cycleLength,
        barBeats,
        subdivision: base.subdivision,
        playMode: base.playMode,
        solo,
        startTime,
        endTime,
        nextStart,
        tempo,
        inversion: exercise.inversion,
        keyRootPc: config.keyRootPc,
        exercise,
        events: [],
      };

      for (const event of backingEventsFor(base, config, this.passIndex, lengthBeats)) {
        this.engine.playNote(event.midi, startTime + event.beat * spb, event.velocity, event.duration * spb, 'backing');
      }

      if (!solo) {
        for (const event of events) {
          let beat = event.beat;
          if (base.swingAmount > 0 && base.subdivision === 'eighth') {
            const eighth = Math.round(event.beat / 0.5);
            if (eighth % 2 === 1) beat += base.swingAmount;
          }
          const time = startTime + beat * spb;
          const duration = event.duration * spb;
          this.engine.playNote(event.midi, time, event.velocity, duration);
          pass.events.push({ ...event, time, duration });
        }
      }

      if (base.metronome) {
        const cycleBeats = Math.round((nextStart - startTime) / spb);
        const step = base.clickSubdivision === 'eighth' ? 0.5 : 1;
        for (let beat = 0; beat < cycleBeats; beat += step) {
          const onBeat = Number.isInteger(beat);
          this.engine.playClick(
            startTime + beat * spb,
            Math.abs(beat % barBeats) < 0.0001,
            onBeat ? 1 : 0.45,
          );
        }
      }

      this.passes.push(pass);
      this.nextPassTime = nextStart;
      this.passIndex += 1;
      if (!mastery) this.exerciseCursor = this.passIndex;
    }
  }

  setPhase(phase) {
    if (this.phase === phase) return;
    this.phase = phase;
    this.onPhase(phase, this.currentPass);
  }

  handleInput(midi) {
    if (!this.waiting || !this.waitingPass) return false;
    const pass = this.waitingPass;
    const expected = pass.events[this.inputIndex];
    if (!expected) return false;
    const pitchClass = (value) => ((value % 12) + 12) % 12;
    this.inputLog.push({ midi, at: performance.now() });

    if (pitchClass(midi) === pitchClass(expected.midi)) {
      this.inputIndex += 1;
      const next = pass.events[this.inputIndex] ?? null;
      this.onCheck?.({
        status: 'correct',
        played: expected,
        index: this.inputIndex,
        total: pass.events.length,
        mistakes: this.mistakes,
        next,
      });
      this.onActive(next);
      if (!next) this.completeInput();
    } else {
      this.mistakes += 1;
      this.onCheck?.({
        status: 'wrong',
        expected,
        total: pass.events.length,
        mistakes: this.mistakes,
      });
    }
    return true;
  }

  isSetComplete(pass) {
    const appState = this.getState();
    const mastery = appState.waitForInput && appState.repeatUntilClean;
    const index = mastery ? this.exerciseCursor : (pass.contentIndex ?? pass.index);
    return mastery ? index > this.endPass : index >= this.endPass;
  }

  completeInput() {
    const pass = this.waitingPass;
    if (!pass) return;
    this.waiting = false;
    this.waitingPass = null;
    this.completedPasses = pass.index + 1;
    const firstInput = this.inputLog[0]?.at ?? performance.now();
    const take = this.inputLog.map((input) => ({
      midi: input.midi,
      at: Math.max(0, (input.at - firstInput) / 1000),
    }));
    this.onCheck?.({
      status: 'complete',
      total: pass.events.length,
      mistakes: this.mistakes,
      take,
      tempo: pass.tempo,
    });
    this.onActive(null);

    const mastery = this.getState().waitForInput && this.getState().repeatUntilClean;
    if (mastery && this.mistakes === 0) this.exerciseCursor += 1;

    const now = this.engine.ctx.currentTime;
    if (this.isSetComplete(pass)) this.pendingFinishAt = now + 0.9;
    else this.nextPassTime = now + 0.6;
  }

  frame() {
    if (this.stopped) return;
    const now = this.engine.ctx.currentTime;
    const appState = this.getState();

    while (this.passes.length > 2 && this.passes[0].nextStart < now - 2 && this.passes[0] !== this.waitingPass) {
      this.passes.shift();
    }

    if (this.waiting && !appState.waitForInput) {
      this.waiting = false;
      this.waitingPass = null;
      this.completedPasses = this.passIndex;
      this.nextPassTime = now + 0.3;
      this.onCheck?.({ status: 'cancelled' });
      this.onActive(null);
    }

    let pass = null;
    if (now >= this.firstPassStart) {
      for (const candidate of this.passes) {
        if (candidate.startTime <= now && now < candidate.nextStart) {
          pass = candidate;
          break;
        }
      }
      if (!pass && this.passes.length) pass = this.passes[this.passes.length - 1];
    }

    if (!pass) {
      this.setPhase('countin');
    } else {
      this.currentPass = pass;
      if (pass.index !== this.displayedPass && pass.startTime <= now) {
        this.displayedPass = pass.index;
        this.activeIndex = -1;
        this.onPass(pass);
      }

      if (pass.startTime <= now && now < pass.endTime) {
        this.setPhase('play');
        let index = -1;
        for (let i = 0; i < pass.events.length; i += 1) {
          if (pass.events[i].time <= now) index = i;
          else break;
        }
        if (index !== this.activeIndex) {
          this.activeIndex = index;
          this.onActive(index >= 0 ? pass.events[index] : null);
        }
      } else if (pass.startTime <= now && appState.waitForInput && !pass.solo) {
        if (!this.waiting && pass.index >= this.completedPasses && !this.pendingFinishAt) {
          this.waiting = true;
          this.waitingPass = pass;
          this.waitingSince = now;
          this.inputIndex = 0;
          this.mistakes = 0;
          this.inputLog = [];
          this.setPhase('waiting');
          this.onActive(pass.events[0] ?? null);
          this.onCheck?.({ status: 'start', total: pass.events.length, next: pass.events[0] ?? null });
        }
      } else {
        const hasEcho = pass.nextStart > pass.endTime + 0.01;
        this.setPhase(hasEcho ? 'echo' : 'gap');
        if (this.activeIndex !== -1) {
          this.activeIndex = -1;
          this.onActive(null);
        }
      }
    }

    // Beat lights: count-in, then the pass plus any echo space.
    let beat = null;
    if (now >= this.countInStart && now < this.firstPassStart) {
      beat = (Math.floor((now - this.countInStart) / this.countInSpb) % this.countInBarBeats) + 1;
    } else if (pass && now >= pass.startTime && now < pass.nextStart && !this.waiting) {
      const spb = 60 / pass.tempo;
      const barBeats = pass.barBeats ?? 4;
      beat = (Math.floor((now - pass.startTime) / spb) % barBeats) + 1;
    }
    if (beat !== this.beat) {
      this.beat = beat;
      this.onBeat(beat);
    }

    // Keep the end of the set in sync when Loop is toggled mid-session.
    if (pass && this.lastLoopState !== appState.loop) {
      const cycleLength = progressionDegreesFor(appState)?.length ?? 1;
      if (appState.loop) {
        this.endPass = appState.repeatLimit > 0 ? appState.repeatLimit * cycleLength - 1 : Infinity;
      } else {
        const contentIndex = pass.contentIndex ?? pass.index;
        this.endPass = Math.min(
          this.endPass,
          (Math.floor(contentIndex / cycleLength) + 1) * cycleLength - 1,
        );
      }
      this.lastLoopState = appState.loop;
    }

    if (this.pendingFinishAt && now >= this.pendingFinishAt) {
      this.finish();
      return;
    }

    if (!this.waiting && !this.pendingFinishAt && pass && this.isSetComplete(pass) && now > pass.nextStart + 0.15) {
      this.finish();
      return;
    }

    this.raf = window.requestAnimationFrame(() => this.frame());
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    window.clearInterval(this.timer);
    window.cancelAnimationFrame(this.raf);
    this.engine.panic();
    this.onActive(null);
    this.onBeat(null);
    this.setPhase('idle');
  }

  finish() {
    if (this.stopped) return;
    const callback = this.onFinish;
    this.stop();
    callback?.();
  }
}

// ---------------------------------------------------------------------------
// Transport

let sessionTimer = null;
let sessionDeadline = 0;

function clearSessionTimer() {
  if (sessionTimer) {
    window.clearInterval(sessionTimer);
    sessionTimer = null;
  }
  els.sessionClock.hidden = true;
}

function startSessionTimer() {
  clearSessionTimer();
  const minutes = Number(state.sessionMinutes) || 0;
  if (minutes <= 0) return;
  sessionDeadline = Date.now() + minutes * 60000;
  els.sessionClock.hidden = false;

  const tick = () => {
    const left = Math.max(0, sessionDeadline - Date.now());
    els.sessionClock.textContent = `${formatClock(left / 1000)} left`;
    if (left <= 0) {
      clearSessionTimer();
      session?.finish();
    }
  };
  tick();
  sessionTimer = window.setInterval(tick, 500);
}

function setPlayButton(mode) {
  els.stepBtn.disabled = mode !== 'idle';
  const apply = (button, label) => {
    button.classList.toggle('is-playing', mode === 'playing');
    button.classList.toggle('is-loading', mode === 'loading');
    button.disabled = mode === 'loading';
    label.textContent = mode === 'playing' ? 'Stop' : mode === 'loading' ? 'Loading…' : 'Play';
    button.setAttribute('aria-label', mode === 'playing' ? 'Stop playback' : 'Play exercise');
  };
  apply(els.playBtn, els.playLabel);
  apply(els.mobilePlayBtn, els.mobilePlayLabel);
}

async function togglePlayback() {
  if (session) {
    stopPlayback();
    return;
  }
  if (starting) return;
  hideSummary();
  starting = true;
  setPlayButton('loading');
  try {
    await engine.init();
    await engine.resume();
    engine.setReverb(state.reverb);
    engine.setVolume(state.volume);

    if (!session) {
      session = new Session({
        engine,
        getState: () => ({ ...state }),
        onPass: (pass) => {
          sessionPasses += 1;
          sessionBestTempo = Math.max(sessionBestTempo, pass.tempo);
          const chordEntry = sessionChordStats[pass.exercise.chordKey] ?? { passes: 0, bestTempo: 0 };
          chordEntry.passes += 1;
          chordEntry.bestTempo = Math.max(chordEntry.bestTempo, pass.tempo);
          sessionChordStats[pass.exercise.chordKey] = chordEntry;
          renderStage(pass.exercise, pass.inCycle, pass.keyRootPc, {
            barBeats: pass.barBeats,
            subdivision: pass.subdivision,
          });
          setPassInfo(passInfoText(pass));
        },
        onActive: (event) => highlightEvent(event),
        onCheck: (payload) => handleCheck(payload),
        onPhase: (phase, pass) => {
          currentPhase = phase;
          if (phase === 'waiting' || phase === 'play' || phase === 'idle') blindRevealed = false;
          refreshEarMode();
          if (phase === 'countin') setPassInfo('Count-in…');
          else if (phase === 'waiting') setPassInfo('Your turn · play the figure');
          else if (phase === 'echo') setPassInfo('Your turn · play it back');
          else if (phase === 'play' && pass) setPassInfo(passInfoText(pass));
          else if (phase === 'idle') setPassInfo('');
          syncTitle(phase, pass);
        },
        onBeat: (beat) => setBeat(beat),
        onFinish: () => {
          const summary = currentSessionSummary();
          session = null;
          clearSessionTimer();
          setPlayButton('idle');
          setPassInfo('');
          clearActive();
          setBeat(null);
          currentPhase = 'idle';
          refreshEarMode();
          renderStage();
          recordSession();
          showSummary(summary);
        },
      });
      sessionStart = Date.now();
      sessionPasses = 0;
      sessionBestTempo = 0;
      sessionCorrect = 0;
      sessionMistakes = 0;
      session.start();
      startSessionTimer();
      setPlayButton('playing');
    }
  } catch (error) {
    console.error(error);
    setPlayButton('idle');
  } finally {
    starting = false;
  }
}

function stopPlayback() {
  if (!session) return;
  const current = session;
  session = null;
  current.stop();
  clearSessionTimer();
  recordSession();
  setPlayButton('idle');
  setPassInfo('');
  clearActive();
  setBeat(null);
  currentPhase = 'idle';
  refreshEarMode();
  renderStage();
}

// ---------------------------------------------------------------------------
// Misc

function buildExportPasses() {
  const cycleLength = progressionDegreesFor(state)?.length ?? 1;
  const barBeats = METERS[state.meter] ?? 4;
  const beatsPerNote = SUBDIVISIONS[state.subdivision]?.beats ?? 0.5;
  const passes = [];

  for (let passIndex = 0; passIndex < cycleLength; passIndex += 1) {
    const config = resolveConfig(state, passIndex);
    const exercise = buildExercise(config);
    const { events, lengthBeats } = exerciseToEvents(exercise, { beatsPerNote, barBeats });

    const merged = events.map((event) => {
      let beat = event.beat;
      if (state.swingAmount > 0 && state.subdivision === 'eighth') {
        const eighth = Math.round(event.beat / 0.5);
        if (eighth % 2 === 1) beat += state.swingAmount;
      }
      return { ...event, beat };
    });

    for (const event of backingEventsFor(state, config, passIndex, lengthBeats)) {
      merged.push(event);
    }

    passes.push({ events: merged, lengthBeats });
  }
  return passes;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportMidi() {
  const bytes = buildMidiFile({
    passes: buildExportPasses(),
    tempo: state.tempo,
    barBeats: METERS[state.meter] ?? 4,
  });
  downloadBlob(
    new Blob([bytes], { type: 'audio/midi' }),
    `surround-${state.progressionKey !== 'none' ? state.progressionKey : state.chordKey}-${state.tempo}bpm.mid`,
  );
}

function backupData() {
  const payload = {
    app: 'surround',
    version: 1,
    exportedAt: new Date().toISOString(),
    theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
    state,
    stats,
    workouts: savedWorkouts,
  };
  const date = new Date().toISOString().slice(0, 10);
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `surround-backup-${date}.json`,
  );
  els.dataStatus.textContent = 'backup saved';
}

async function restoreData(file) {
  if (!file) return;
  try {
    const payload = JSON.parse(await file.text());
    if (!payload || payload.app !== 'surround') throw new Error('Not a Surround backup');
    if (session) stopPlayback();
    if (payload.theme === 'light' || payload.theme === 'dark') applyTheme(payload.theme);

    if (payload.state && typeof payload.state === 'object') {
      Object.assign(state, DEFAULTS);
      state.customChords = DEFAULT_CUSTOM.map((chord) => ({ ...chord }));
      applyState(payload.state);
    }
    if (payload.stats && typeof payload.stats.days === 'object') {
      stats = sanitizeStats(payload.stats);
      saveStats();
    }
    if (Array.isArray(payload.workouts)) {
      savedWorkouts = payload.workouts
        .filter((item) => item && typeof item.name === 'string' && item.state && typeof item.state === 'object')
        .slice(-16)
        .map((item) => ({
          ...item,
          id: item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        }));
      persistSavedWorkouts();
      renderSavedWorkouts();
    }

    saveState();
    syncControls();
    renderStage();
    renderStats();
    setPassInfo('');
    els.dataStatus.textContent = 'restored';
  } catch (error) {
    console.warn(error);
    els.dataStatus.textContent = 'invalid backup';
  }
}

let recorder = null;
let recordingUrl = null;
let recordingStarting = false;

async function toggleRecording() {
  if (recorder && recorder.state === 'recording') {
    recorder.stop();
    return;
  }
  if (recordingStarting) return;
  recordingStarting = true;
  try {
    await engine.init();
    await engine.resume();
  } finally {
    recordingStarting = false;
  }
  const stream = engine.createRecordingStream();
  if (!stream || typeof MediaRecorder === 'undefined') {
    els.recordStatus.textContent = 'not supported';
    return;
  }

  const chunks = [];
  const active = new MediaRecorder(stream);
  recorder = active;
  active.addEventListener('dataavailable', (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  });
  active.addEventListener('stop', () => {
    const blob = new Blob(chunks, { type: active.mimeType || 'audio/webm' });
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = URL.createObjectURL(blob);
    els.recordingAudio.src = recordingUrl;
    els.recordingAudio.hidden = false;
    els.recordingDownload.href = recordingUrl;
    els.recordingDownload.download = 'surround-practice.webm';
    els.recordingDownload.hidden = false;
    els.recordBtn.textContent = 'Record';
    els.recordBtn.classList.remove('is-recording');
    els.recordStatus.textContent = `${Math.max(1, Math.round(blob.size / 1024))} KB`;
  });
  active.start();
  els.recordBtn.textContent = 'Stop';
  els.recordBtn.classList.add('is-recording');
  els.recordStatus.textContent = 'recording…';
}

function updateTakeButtons() {
  const hasTake = Boolean(lastTake?.notes?.length);
  els.replayTakeBtn.disabled = !hasTake;
  els.exportTakeBtn.disabled = !hasTake;
}

async function replayTake() {
  if (!lastTake?.notes?.length) return;
  await engine.init();
  await engine.resume();
  const start = engine.ctx.currentTime + 0.15;
  for (const note of lastTake.notes) {
    engine.playNote(note.midi, start + note.at, 0.8, 0.5);
  }
}

function exportTake() {
  if (!lastTake?.notes?.length) return;
  const tempo = lastTake.tempo || state.tempo;
  const events = lastTake.notes.map((note) => ({
    beat: (note.at * tempo) / 60,
    midi: note.midi,
    velocity: 0.8,
    duration: 0.35,
  }));
  const lastBeat = events[events.length - 1]?.beat ?? 0;
  const lengthBeats = Math.max(4, Math.ceil((lastBeat + 1) / 4) * 4);
  const bytes = buildMidiFile({
    passes: [{ events, lengthBeats }],
    tempo,
    barBeats: METERS[state.meter] ?? 4,
  });
  downloadBlob(new Blob([bytes], { type: 'audio/midi' }), 'surround-take.mid');
}

async function stepNote() {
  if (session) return;
  if (!stepEvents) {
    stepEvents = exerciseToEvents(buildExercise(resolveConfig(state, 0)), {
      beatsPerNote: SUBDIVISIONS[state.subdivision]?.beats ?? 0.5,
      barBeats: METERS[state.meter] ?? 4,
    }).events;
    stepIndex = 0;
  }
  if (!stepEvents.length) return;
  const event = stepEvents[stepIndex % stepEvents.length];
  stepIndex += 1;
  await engine.init();
  await engine.resume();
  engine.playNote(event.midi, engine.ctx.currentTime + 0.01, event.velocity, 0.5);
  highlightEvent(event);
}

function tapTempo() {
  const now = performance.now();
  if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes = [];
  tapTimes.push(now);
  if (tapTimes.length > 5) tapTimes.shift();
  if (tapTimes.length >= 2) {
    const intervals = [];
    for (let i = 1; i < tapTimes.length; i += 1) intervals.push(tapTimes[i] - tapTimes[i - 1]);
    const average = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    state.tempo = Math.max(40, Math.min(200, Math.round(60000 / average)));
    els.tempoRange.value = String(state.tempo);
    syncRangeOutputs();
    saveState();
  }
  els.tapBtn.classList.add('is-tapped');
  window.setTimeout(() => els.tapBtn.classList.remove('is-tapped'), 160);
}

function buildPresetChips() {
  for (const [key, preset] of Object.entries(PRESETS)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preset-chip';
    button.dataset.preset = key;
    button.textContent = preset.label;
    button.addEventListener('click', () => applyPreset(key));
    els.presetChips.appendChild(button);
  }
}

function loadSavedWorkouts() {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.name === 'string' && item.state && typeof item.state === 'object')
      .slice(-16);
  } catch {
    return [];
  }
}

function persistSavedWorkouts() {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(savedWorkouts));
  } catch {
    // Storage unavailable; keep going.
  }
}

function renderSavedWorkouts() {
  els.savedPresetChips.innerHTML = '';
  for (const item of savedWorkouts) {
    const wrap = document.createElement('span');
    wrap.className = 'saved-chip';

    const apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'saved-apply';
    apply.textContent = item.name;
    apply.addEventListener('click', () => applySavedWorkout(item.id));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'saved-remove';
    remove.setAttribute('aria-label', `Delete workout ${item.name}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      savedWorkouts = savedWorkouts.filter((workout) => workout.id !== item.id);
      persistSavedWorkouts();
      renderSavedWorkouts();
    });

    wrap.append(apply, remove);
    els.savedPresetChips.appendChild(wrap);
  }
}

function applySavedWorkout(id) {
  const workout = savedWorkouts.find((item) => item.id === id);
  if (!workout) return;
  if (session) stopPlayback();
  tapTimes = [];
  Object.assign(state, DEFAULTS);
  state.customChords = DEFAULT_CUSTOM.map((chord) => ({ ...chord }));
  applyState(workout.state);
  saveState();
  syncControls();
  renderStage();
  setPassInfo('');
}

function showPresetForm() {
  els.presetForm.hidden = false;
  els.presetName.value = '';
  els.presetName.focus();
}

function hidePresetForm() {
  els.presetForm.hidden = true;
}

function saveWorkout() {
  const name = (els.presetName.value.trim() || `Workout ${savedWorkouts.length + 1}`).slice(0, 30);
  savedWorkouts = [
    ...savedWorkouts,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      state: { ...state, customChords: state.customChords.map((chord) => ({ ...chord })) },
    },
  ].slice(-16);
  persistSavedWorkouts();
  renderSavedWorkouts();
  hidePresetForm();
}

function applyPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;
  if (session) stopPlayback();
  tapTimes = [];
  const { reverb, volume, lineLevel, backingLevel, clickLevel, pedal } = state;
  Object.assign(state, DEFAULTS, preset.patch, {
    reverb, volume, lineLevel, backingLevel, clickLevel, pedal,
  });
  state.customChords = DEFAULT_CUSTOM.map((chord) => ({ ...chord }));
  state.inversion = normalizeInversion(displayChordKey(), state.inversion);
  saveState();
  syncControls();
  renderStage();
  setPassInfo('');
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href);
    els.shareBtn.textContent = 'Copied';
  } catch {
    els.shareBtn.textContent = 'Copy failed';
  }
  window.setTimeout(() => { els.shareBtn.textContent = 'Copy link'; }, 1400);
}

function resetSettings() {
  if (session) stopPlayback();
  tapTimes = [];
  Object.assign(state, DEFAULTS);
  state.customChords = DEFAULT_CUSTOM.map((chord) => ({ ...chord }));
  saveState();
  engine.setReverb(state.reverb);
  engine.setVolume(state.volume);
  engine.setPedal(state.pedal);
  engine.setMix({ line: state.lineLevel, backing: state.backingLevel, click: state.clickLevel });
  syncControls();
  renderStage();
  setPassInfo('');
}

function applyTheme(theme) {
  const light = theme === 'light';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f2ece1' : '#12110e');
  els.themeBtn.textContent = light ? '☾' : '☀';
  els.themeBtn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
  try {
    localStorage.setItem(THEME_KEY, light ? 'light' : 'dark');
  } catch {
    // Storage unavailable; keep going.
  }
}

function setAppInert(inert) {
  for (const el of [document.querySelector('.app'), document.querySelector('.mobile-transport')]) {
    if (el) el.inert = inert;
  }
}

function openHelp() {
  if (!els.helpOverlay.hidden) return;
  els.helpOverlay.hidden = false;
  document.body.classList.add('has-overlay');
  setAppInert(true);
  els.helpClose.focus();
}

function closeHelp() {
  if (els.helpOverlay.hidden) return;
  els.helpOverlay.hidden = true;
  document.body.classList.remove('has-overlay');
  setAppInert(false);
  els.helpBtn.focus();
}

function openIntro() {
  if (!els.introOverlay.hidden) return;
  els.introOverlay.hidden = false;
  document.body.classList.add('has-overlay');
  setAppInert(true);
  renderNotation(
    els.introNotation,
    buildExercise({
      rootPc: 0,
      chordKey: 'maj7',
      inversion: 0,
      octave: 4,
      direction: 'up',
      enclosureKey: 'chromatic',
      approach: 'aboveFirst',
    }),
    'eighth',
    { barBeats: 4, beatsPerNote: 0.5 },
  );
  els.introStart.focus();
}

function closeIntro() {
  if (els.introOverlay.hidden) return;
  els.introOverlay.hidden = true;
  document.body.classList.remove('has-overlay');
  setAppInert(false);
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage unavailable; keep going.
  }
  els.playBtn.focus();
}

function worksheetEntries() {
  const entries = [];
  if (state.progressionKey !== 'none') {
    const count = progressionDegreesFor(state)?.length ?? 1;
    for (let index = 0; index < count; index += 1) entries.push(buildExercise(resolveConfig(state, index)));
  } else if (state.targetMode === 'scale') {
    entries.push(buildExercise(resolveConfig({ ...state, focusInterval: null }, 0)));
  } else {
    const count = chordToneCount(displayChordKey());
    for (let inversion = 0; inversion < count; inversion += 1) {
      entries.push(buildExercise(resolveConfig({ ...state, inversion, focusInterval: null }, 0)));
    }
  }
  return entries;
}

function openWorksheet() {
  els.worksheetBody.innerHTML = '';
  const entries = worksheetEntries();

  for (const exercise of entries) {
    const entry = document.createElement('article');
    entry.className = 'ws-entry';

    const head = document.createElement('div');
    head.className = 'ws-entry-head';
    const chord = document.createElement('span');
    chord.className = 'ws-chord';
    chord.textContent = `${chordName(exercise.rootPc, exercise.chordKey)} · ${inversionLabel(exercise.inversion)}`;
    const scale = document.createElement('span');
    scale.className = 'ws-scale';
    scale.textContent = `${exercise.scaleLabel} · ${state.meter}`;
    head.append(chord, scale);
    entry.appendChild(head);

    const noteRow = document.createElement('div');
    noteRow.className = 'ws-notes';
    for (const group of exercise.groups) {
      const groupEl = document.createElement('span');
      groupEl.className = 'ws-group';
      group.notes.forEach((midi, index) => {
        const note = document.createElement('span');
        note.className = `ws-note${midi === group.target ? ' is-target' : ''}`;
        note.textContent = group.noteNames[index];
        groupEl.appendChild(note);
      });
      noteRow.appendChild(groupEl);
    }
    entry.appendChild(noteRow);

    const notation = document.createElement('div');
    notation.className = 'ws-notation';
    notation.setAttribute('aria-hidden', 'true');
    renderNotation(notation, exercise, state.subdivision, {
      barBeats: METERS[state.meter] ?? 4,
      beatsPerNote: SUBDIVISIONS[state.subdivision]?.beats ?? 0.5,
    });
    entry.appendChild(notation);

    els.worksheetBody.appendChild(entry);
  }

  els.worksheetMeta.textContent = `${state.tempo} BPM · ${state.meter} · ${SUBDIVISIONS[state.subdivision]?.label ?? ''} · ${ENCLOSURES[state.enclosureKey]?.label ?? ''}`;
  els.worksheetSub.textContent = state.progressionKey !== 'none'
    ? PROGRESSIONS[state.progressionKey].label
    : `${chordName(state.rootPc, state.chordKey)} · ${directionText(entries[0]?.direction ?? state.direction)}`;
  els.worksheetDate.textContent = new Date().toLocaleDateString();

  els.worksheetOverlay.hidden = false;
  document.body.classList.add('has-overlay', 'has-worksheet');
  setAppInert(true);
  els.worksheetPrint.focus();
}

function closeWorksheet() {
  if (els.worksheetOverlay.hidden) return;
  els.worksheetOverlay.hidden = true;
  document.body.classList.remove('has-overlay', 'has-worksheet');
  setAppInert(false);
  els.worksheetBtn.focus();
}

// ---------------------------------------------------------------------------
// Ear quiz

let quiz = null;
let quizPass = 0;
let quizType = 'target';
let quizCorrect = 0;
let quizTotal = 0;
let quizStreak = 0;
let quizTimer = null;

function updateQuizScore() {
  els.quizScore.textContent = `${quizCorrect} / ${quizTotal} · streak ${quizStreak}`;
}

async function playQuizQuestion() {
  const current = quiz;
  if (!current) return;
  await engine.init();
  await engine.resume();
  if (!engine.ctx) return;
  const start = engine.ctx.currentTime + 0.12;
  if (current.block) {
    for (const midi of current.playNotes) engine.playNote(midi, start, 0.7, 1.1);
  } else {
    current.playNotes.forEach((midi, index) => {
      engine.playNote(midi, start + index * 0.32, index === current.playNotes.length - 1 ? 0.95 : 0.8, 0.55);
    });
  }
}

function answerQuiz(option, button) {
  if (!quiz || quiz.answered) return;
  quiz.answered = true;
  const correct = option.value === quiz.answer;
  quizTotal += 1;
  if (correct) {
    quizCorrect += 1;
    quizStreak += 1;
  } else {
    quizStreak = 0;
  }

  for (const element of els.quizOptions.children) {
    element.disabled = true;
    if (element.dataset.value === String(quiz.answer)) element.classList.add('is-correct');
    else if (element === button) element.classList.add('is-wrong');
  }
  const answerLabel = quiz.options.find((item) => item.value === quiz.answer)?.label ?? '';
  els.quizFeedback.textContent = correct ? 'Correct!' : `Not quite · it was ${answerLabel}`;
  updateQuizScore();
  if (engine.ctx) {
    const start = engine.ctx.currentTime + 0.06;
    if (quiz.block) {
      for (const midi of quiz.reinforce) engine.playNote(midi, start, 0.65, 1.0);
    } else if (quiz.picked) {
      engine.playNote(quiz.picked.target, start, 0.78, 0.6);
    }
  }
  window.clearTimeout(quizTimer);
  quizTimer = window.setTimeout(() => newQuizQuestion(), 1900);
}

function renderQuizOptions() {
  els.quizOptions.innerHTML = '';
  for (const option of quiz.options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quiz-option';
    button.dataset.value = String(option.value);
    button.textContent = option.label;
    button.addEventListener('click', () => answerQuiz(option, button));
    els.quizOptions.appendChild(button);
  }
}

function newQuizQuestion() {
  window.clearTimeout(quizTimer);
  const baseConfig = resolveConfig({ ...state, focusInterval: null, shape: 'all' }, quizPass);
  quizPass += 1;
  let exercise = buildExercise(baseConfig);
  let picked = null;
  let options = [];
  let answer = null;
  let prompt = '';
  let playNotes = [];
  let block = false;
  let reinforce = [];

  if (quizType === 'style') {
    const styleKey = ENCLOSURE_ORDER[Math.floor(Math.random() * ENCLOSURE_ORDER.length)];
    exercise = buildExercise({ ...baseConfig, enclosureKey: styleKey });
    picked = exercise.groups[Math.floor(Math.random() * exercise.groups.length)];
    answer = styleKey;
    options = ENCLOSURE_ORDER.map((key) => ({ value: key, label: ENCLOSURES[key].label }));
    prompt = 'Which surround style was that?';
    playNotes = picked.notes;
  } else if (quizType === 'order') {
    const approach = Math.random() < 0.5 ? 'aboveFirst' : 'belowFirst';
    exercise = buildExercise({ ...baseConfig, approach });
    picked = exercise.groups[Math.floor(Math.random() * exercise.groups.length)];
    answer = approach;
    options = [
      { value: 'aboveFirst', label: 'Above → below' },
      { value: 'belowFirst', label: 'Below → above' },
    ];
    prompt = 'Which order did the approach use?';
    playNotes = picked.notes;
  } else if (quizType === 'chord') {
    const chordKey = CHORD_ORDER[Math.floor(Math.random() * CHORD_ORDER.length)];
    exercise = buildExercise({ ...baseConfig, chordKey, targetMode: 'chord', shape: 'all' });
    playNotes = [...exercise.targets];
    reinforce = [...exercise.targets];
    block = true;
    answer = chordKey;
    const pool = CHORD_ORDER.filter((key) => key !== chordKey);
    const choices = [chordKey];
    while (choices.length < 4 && pool.length) {
      choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    options = choices
      .map((key) => ({ value: key, label: chordName(exercise.rootPc, key) }))
      .sort(() => Math.random() - 0.5);
    prompt = 'Which chord was that?';
  } else if (quizType === 'inversion') {
    const count = chordToneCount(baseConfig.chordKey);
    const inversion = Math.floor(Math.random() * count);
    exercise = buildExercise({ ...baseConfig, inversion, shape: 'all' });
    playNotes = [...exercise.targets];
    reinforce = [...exercise.targets];
    block = true;
    answer = inversion;
    options = Array.from({ length: count }, (_, index) => ({ value: index, label: inversionLabel(index) }));
    prompt = 'Which inversion was that?';
  } else {
    picked = exercise.groups[Math.floor(Math.random() * exercise.groups.length)];
    const seen = new Set();
    for (const group of exercise.groups) {
      const interval = ((group.target - exercise.rootPc) % 12 + 12) % 12;
      if (seen.has(interval)) continue;
      seen.add(interval);
      options.push({
        value: interval,
        label: `${group.degree} · ${noteName(group.target, exercise.preferFlat)}`,
      });
    }
    answer = ((picked.target - exercise.rootPc) % 12 + 12) % 12;
    prompt = 'Which chord tone did that surround land on?';
    playNotes = picked.notes;
  }

  quiz = { exercise, picked, options, answer, prompt, answered: false, playNotes, block, reinforce };
  els.quizPrompt.textContent = prompt;
  els.quizFeedback.textContent = '';
  renderQuizOptions();
  updateQuizScore();
  playQuizQuestion();
}

function openQuiz() {
  if (session) stopPlayback();
  quizCorrect = 0;
  quizTotal = 0;
  quizStreak = 0;
  quizPass = 0;
  els.quizOverlay.hidden = false;
  document.body.classList.add('has-overlay');
  setAppInert(true);
  newQuizQuestion();
  els.quizClose.focus();
}

function closeQuiz() {
  if (els.quizOverlay.hidden) return;
  window.clearTimeout(quizTimer);
  quiz = null;
  els.quizOverlay.hidden = true;
  document.body.classList.remove('has-overlay');
  setAppInert(false);
  els.quizToggleBtn.focus();
}

function activateTab(name) {
  for (const tab of document.querySelectorAll('.panel-tab')) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  for (const panel of document.querySelectorAll('.tab-panel')) {
    panel.hidden = panel.id !== `panel-${name}`;
  }
  try {
    localStorage.setItem(UI_KEY, name);
  } catch {
    // Storage unavailable; keep going.
  }
}

function shuffleExercise() {
  state.rootPc = ROOTS[Math.floor(Math.random() * ROOTS.length)].pc;
  state.progressionKey = PROGRESSION_ORDER[Math.floor(Math.random() * PROGRESSION_ORDER.length)];
  state.chordKey = CHORD_ORDER[Math.floor(Math.random() * CHORD_ORDER.length)];
  state.inversion = Math.floor(Math.random() * chordToneCount(displayChordKey()));
  state.direction = ['up', 'down', 'both'][Math.floor(Math.random() * 3)];
  state.enclosureKey = ENCLOSURE_ORDER[Math.floor(Math.random() * ENCLOSURE_ORDER.length)];
  state.approach = Math.random() < 0.5 ? 'aboveFirst' : 'belowFirst';
  state.voicing = ['close', 'drop2', 'drop3'][Math.floor(Math.random() * 3)];
  commit();
}

function handleShortcut(event) {
  if (!els.introOverlay.hidden || !els.helpOverlay.hidden || !els.worksheetOverlay.hidden || !els.quizOverlay.hidden) return;
  const tag = document.activeElement?.tagName;
  const inFormControl = ['INPUT', 'SELECT', 'TEXTAREA'].includes(tag);

  if (event.code === 'Space') {
    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag)) return;
    event.preventDefault();
    togglePlayback();
    return;
  }
  if (inFormControl) return;

  if (event.key === '?') {
    event.preventDefault();
    openHelp();
    return;
  }
  if ((event.key === 'n' || event.key === 'N') && !session) {
    event.preventDefault();
    stepNote();
    return;
  }

  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const count = chordToneCount(displayChordKey());
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    state.inversion = (state.inversion + delta + count) % count;
    commit();
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    const delta = event.key === 'ArrowUp' ? 1 : -1;
    state.octave = Math.max(2, Math.min(5, state.octave + delta));
    commit();
  }
}

// ---------------------------------------------------------------------------
// Init

function init() {
  loadState();

  buildPresetChips();
  buildRootGrid();
  buildProgressionSelect();
  buildChordSelect();
  buildVoicingSelect();
  buildEnclosureSelect();
  buildScaleSelect();
  buildKeyboard();

  buildSegmented(els.directionSeg, [
    { value: 'up', label: 'Up' },
    { value: 'down', label: 'Down' },
    { value: 'both', label: 'Both' },
  ], (value) => { state.direction = value; commit(); });

  buildSegmented(els.octaveSeg, [
    { value: 2, label: '2' },
    { value: 3, label: '3' },
    { value: 4, label: '4' },
    { value: 5, label: '5' },
  ], (value) => { state.octave = Number(value); commit(); });

  buildSegmented(els.approachSeg, [
    { value: 'aboveFirst', label: 'Above → below' },
    { value: 'belowFirst', label: 'Below → above' },
  ], (value) => { state.approach = value; commit(); });

  buildSegmented(els.targetModeSeg, [
    { value: 'chord', label: 'Chord tones' },
    { value: 'scale', label: 'Scale tones' },
  ], (value) => { state.targetMode = value; commit(); });

  buildSegmented(els.meterSeg, [
    { value: '3/4', label: '3/4' },
    { value: '4/4', label: '4/4' },
    { value: '5/4', label: '5/4' },
  ], (value) => { state.meter = value; commit(); });

  buildSegmented(els.backingBeatSeg, [
    { value: 1, label: 'Beat 1' },
    { value: 2, label: 'Beat 2' },
  ], (value) => { state.backingBeat = Number(value); commit({ render: false }); });

  buildSegmented(els.quizTypeSeg, [
    { value: 'target', label: 'Target' },
    { value: 'style', label: 'Style' },
    { value: 'order', label: 'Order' },
    { value: 'chord', label: 'Chord' },
    { value: 'inversion', label: 'Inversion' },
  ], (value) => {
    quizType = value;
    syncSegmented(els.quizTypeSeg, value);
    if (!els.quizOverlay.hidden) newQuizQuestion();
  });
  syncSegmented(els.quizTypeSeg, quizType);

  bindSwitch(els.loopToggle, 'loop');
  bindSwitch(els.cycleToggle, 'cycleInversions');
  bindSwitch(els.cycleKeysToggle, 'cycleKeys');
  bindSwitch(els.echoToggle, 'echoSpace');
  bindSwitch(els.waitToggle, 'waitForInput');
  bindSwitch(els.blindToggle, 'blindAnswer');
  bindSwitch(els.repeatCleanToggle, 'repeatUntilClean');
  bindSwitch(els.adaptiveToggle, 'adaptiveTempo');
  els.backingSelect.addEventListener('change', () => {
    state.backingStyle = els.backingSelect.value;
    commit({ render: false });
  });
  bindSwitch(els.rampToggle, 'ramp');
  bindSwitch(els.earToggle, 'earMode');
  bindSwitch(els.metronomeToggle, 'metronome');
  bindSwitch(els.pedalToggle, 'pedal');
  els.swingSelect.addEventListener('change', () => {
    state.swingAmount = Number(els.swingSelect.value);
    commit({ render: false });
  });
  els.clickSelect.addEventListener('change', () => {
    state.clickSubdivision = els.clickSelect.value;
    commit({ render: false });
  });
  bindRange(els.tempoRange, 'tempo');
  bindRange(els.reverbRange, 'reverb', (value) => engine.setReverb(value));
  bindRange(els.volumeRange, 'volume', (value) => engine.setVolume(value));
  bindRange(els.lineRange, 'lineLevel', (value) => engine.setMix({ line: value }));
  bindRange(els.backingRange, 'backingLevel', (value) => engine.setMix({ backing: value }));
  bindRange(els.clickRange, 'clickLevel', (value) => engine.setMix({ click: value }));

  els.subdivisionSelect.addEventListener('change', () => {
    state.subdivision = els.subdivisionSelect.value;
    commit();
  });
  els.targetSelect.addEventListener('change', () => {
    state.targetTempo = Number(els.targetSelect.value);
    commit({ render: false });
  });
  els.countInSelect.addEventListener('change', () => {
    state.countInBars = Number(els.countInSelect.value);
    commit({ render: false });
  });
  els.playModeSelect.addEventListener('change', () => {
    state.playMode = els.playModeSelect.value;
    if (state.playMode !== 'exercise' && state.backingStyle === 'off') state.backingStyle = 'pad';
    commit({ render: false });
  });
  els.sessionSelect.addEventListener('change', () => {
    state.sessionMinutes = Number(els.sessionSelect.value);
    commit({ render: false });
  });

  els.replayTakeBtn.addEventListener('click', replayTake);
  els.exportTakeBtn.addEventListener('click', exportTake);
  els.playBtn.addEventListener('click', togglePlayback);
  els.mobilePlayBtn.addEventListener('click', togglePlayback);
  els.stepBtn.addEventListener('click', stepNote);
  els.notation.addEventListener('click', (event) => {
    const note = event.target.closest?.('.note');
    if (!note || !els.notation.contains(note)) return;
    const midi = Number(note.dataset.midi);
    if (Number.isFinite(midi)) playStaffNote(midi, note);
  });
  els.summaryAgainBtn.addEventListener('click', () => {
    hideSummary();
    togglePlayback();
  });
  els.summaryDismissBtn.addEventListener('click', hideSummary);
  els.shuffleBtn.addEventListener('click', shuffleExercise);
  els.addChordBtn.addEventListener('click', () => {
    if (state.customChords.length >= 16) return;
    state.customChords = [...state.customChords, { interval: 0, chordKey: 'maj7' }];
    commit();
  });
  const importChanges = () => {
    const parsed = parseChanges(els.changesInput.value, state.rootPc);
    if (!parsed.length) {
      els.changesInput.classList.add('is-error');
      window.setTimeout(() => els.changesInput.classList.remove('is-error'), 700);
      return;
    }
    state.customChords = parsed;
    els.changesInput.value = '';
    commit();
  };
  els.importChangesBtn.addEventListener('click', importChanges);
  els.changesInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      importChanges();
    }
  });
  els.resetBtn.addEventListener('click', resetSettings);
  els.shareBtn.addEventListener('click', copyLink);
  els.backupBtn.addEventListener('click', backupData);
  els.restoreBtn.addEventListener('click', () => els.restoreInput.click());
  els.restoreInput.addEventListener('change', async () => {
    await restoreData(els.restoreInput.files?.[0]);
    els.restoreInput.value = '';
  });
  els.savePresetBtn.addEventListener('click', showPresetForm);
  els.presetSaveConfirm.addEventListener('click', saveWorkout);
  els.presetSaveCancel.addEventListener('click', hidePresetForm);
  els.presetName.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveWorkout();
    } else if (event.key === 'Escape') {
      hidePresetForm();
    }
  });
  els.clearLogBtn.addEventListener('click', () => {
    stats = { days: {}, chords: {}, goal: stats.goal };
    selectedLogDay = null;
    saveStats();
  });
  els.goalSelect.addEventListener('change', () => {
    stats.goal = Number(els.goalSelect.value);
    saveStats();
  });
  window.addEventListener('pagehide', () => recordSession());
  els.tapBtn.addEventListener('click', tapTempo);
  els.midiBtn.addEventListener('click', connectMidi);
  els.exportMidiBtn.addEventListener('click', exportMidi);
  els.recordBtn.addEventListener('click', toggleRecording);
  if (typeof MediaRecorder === 'undefined') {
    els.recordBtn.disabled = true;
    els.recordStatus.textContent = 'not supported';
  }
  els.focusSelect.addEventListener('change', () => {
    state.focusInterval = els.focusSelect.value === 'all' ? null : Number(els.focusSelect.value);
    commit();
  });
  els.shapeSelect.addEventListener('change', () => {
    state.shape = els.shapeSelect.value;
    if (state.shape === 'arpeggio7' || state.shape === 'arpeggio9') state.direction = 'up';
    commit();
  });
  els.micBtn.addEventListener('click', toggleMic);
  if (!navigator.requestMIDIAccess) setMidiStatus('not supported');
  if (!navigator.mediaDevices?.getUserMedia) handleMicStatus('unsupported');
  els.repeatSelect.addEventListener('change', () => {
    state.repeatLimit = Number(els.repeatSelect.value);
    commit({ render: false });
  });
  document.addEventListener('keydown', handleShortcut);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeIntro();
      closeHelp();
      closeWorksheet();
      closeQuiz();
    }
  });
  els.introStart.addEventListener('click', closeIntro);
  els.introClose.addEventListener('click', closeIntro);
  els.introOverlay.addEventListener('click', (event) => {
    if (event.target === els.introOverlay) closeIntro();
  });
  // Unlock audio on the first gesture so Play starts without waiting for the
  // audio context to spin up.
  const unlockAudio = () => {
    engine.init().then(() => engine.resume()).catch(() => {});
  };
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('keydown', unlockAudio, { once: true });

  const setNetworkStatus = (online) => {
    els.netStatus.hidden = online;
  };
  window.addEventListener('online', () => setNetworkStatus(true));
  window.addEventListener('offline', () => setNetworkStatus(false));
  setNetworkStatus(navigator.onLine);

  els.helpBtn.addEventListener('click', openHelp);
  els.themeBtn.addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  });
  els.helpClose.addEventListener('click', closeHelp);
  els.helpOverlay.addEventListener('click', (event) => {
    if (event.target === els.helpOverlay) closeHelp();
  });
  els.worksheetBtn.addEventListener('click', openWorksheet);
  els.worksheetPrint.addEventListener('click', () => window.print());
  els.worksheetClose.addEventListener('click', closeWorksheet);
  els.worksheetOverlay.addEventListener('click', (event) => {
    if (event.target === els.worksheetOverlay) closeWorksheet();
  });
  els.quizToggleBtn.addEventListener('click', openQuiz);
  els.quizClose.addEventListener('click', closeQuiz);
  els.quizHearBtn.addEventListener('click', playQuizQuestion);
  els.quizNextBtn.addEventListener('click', newQuizQuestion);
  els.quizOverlay.addEventListener('click', (event) => {
    if (event.target === els.quizOverlay) closeQuiz();
  });

  for (const tab of document.querySelectorAll('.panel-tab')) {
    tab.addEventListener('click', () => activateTab(tab.dataset.tab));
  }
  document.querySelector('.panel-tabs').addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    const tabs = [...document.querySelectorAll('.panel-tab')];
    const index = tabs.findIndex((tab) => tab.classList.contains('is-active'));
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    activateTab(next.dataset.tab);
  });
  let savedTab = null;
  try {
    savedTab = localStorage.getItem(UI_KEY);
  } catch {
    // Storage unavailable; keep going.
  }
  activateTab(['chord', 'practice', 'sound'].includes(savedTab) ? savedTab : 'chord');

  engine.onStatus = (status) => {
    els.statusDot.classList.remove('is-loading', 'is-synth', 'is-ready');
    if (status === 'loading') {
      els.statusDot.classList.add('is-loading');
      els.statusText.textContent = 'Loading piano…';
    } else if (status === 'samples') {
      els.statusDot.classList.add('is-ready');
      els.statusText.textContent = 'Piano ready';
    } else if (status === 'synth') {
      els.statusDot.classList.add('is-synth');
      els.statusText.textContent = 'Synth fallback';
    }
  };

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem(THEME_KEY);
  } catch {
    // Storage unavailable; keep the dark theme.
  }
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');

  stats = loadStats();
  renderStats();
  savedWorkouts = loadSavedWorkouts();
  renderSavedWorkouts();

  for (const container of ROVING_GROUPS) setupRovingGroup(container);
  syncControls();
  renderStage();
  setPlayButton('idle');

  engine.init()
    .then(() => {
      engine.setReverb(state.reverb);
      engine.setVolume(state.volume);
      engine.setPedal(state.pedal);
      engine.setMix({
        line: state.lineLevel,
        backing: state.backingLevel,
        click: state.clickLevel,
      });
    })
    .catch((error) => {
      console.error(error);
      els.statusDot.classList.add('is-synth');
      els.statusText.textContent = 'Synth fallback';
    });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((error) => {
        console.warn('Service worker registration failed', error);
      });
    });
  }

  let seenIntro = false;
  try {
    seenIntro = localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    // Storage unavailable; show the introduction.
  }
  if (!seenIntro) openIntro();
}

init();
