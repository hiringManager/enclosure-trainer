// Monophonic pitch detection (YIN-style) for microphone input.

export function frequencyToMidi(freq) {
  return Math.round(69 + 12 * Math.log2(freq / 440));
}

/**
 * Detect the fundamental of a monophonic signal.
 * Returns { freq, clarity, rms }; freq is null when nothing confident is found.
 */
export function detectPitch(buffer, sampleRate, {
  minFreq = 55,
  maxFreq = 1800,
  threshold = 0.16,
  rmsFloor = 0.004,
} = {}) {
  const size = buffer.length;

  let rms = 0;
  for (let i = 0; i < size; i += 1) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / size);
  if (rms < rmsFloor) return { freq: null, clarity: 0, rms };

  const maxLag = Math.min(Math.floor(sampleRate / minFreq), Math.floor(size / 2));
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  if (maxLag <= minLag) return { freq: null, clarity: 0, rms };

  // Difference function d(tau) = sum (x[i] - x[i + tau])^2.
  const diff = new Float32Array(maxLag + 1);
  for (let tau = minLag; tau <= maxLag; tau += 1) {
    let sum = 0;
    const limit = size - tau;
    for (let i = 0; i < limit; i += 1) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  // Cumulative mean normalized difference.
  const normalized = new Float32Array(maxLag + 1);
  let running = 0;
  normalized[0] = 1;
  for (let tau = 1; tau <= maxLag; tau += 1) {
    running += diff[tau];
    normalized[tau] = running > 0 ? (diff[tau] * tau) / running : 1;
  }

  // First dip below the threshold, else the global minimum if it's convincing.
  let estimate = -1;
  for (let tau = minLag; tau <= maxLag; tau += 1) {
    if (normalized[tau] < threshold) {
      while (tau + 1 <= maxLag && normalized[tau + 1] < normalized[tau]) tau += 1;
      estimate = tau;
      break;
    }
  }
  if (estimate === -1) {
    let best = minLag;
    for (let tau = minLag; tau <= maxLag; tau += 1) {
      if (normalized[tau] < normalized[best]) best = tau;
    }
    if (normalized[best] < 0.35) estimate = best;
    else return { freq: null, clarity: 0, rms };
  }

  // Parabolic interpolation around the dip.
  const left = normalized[estimate - 1] ?? normalized[estimate];
  const center = normalized[estimate];
  const right = normalized[estimate + 1] ?? normalized[estimate];
  const denominator = 2 * (2 * center - left - right);
  const shift = denominator !== 0 ? (right - left) / denominator : 0;
  const period = estimate + shift;

  if (!Number.isFinite(period) || period <= 0) return { freq: null, clarity: 0, rms };
  return {
    freq: sampleRate / period,
    clarity: Math.max(0, 1 - center),
    rms,
  };
}
