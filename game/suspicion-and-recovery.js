// Detection is graded and recoverable, never a cliff: suspicion
// climbs in a cone, cools on dry stone, and a near miss (70-99%)
// leaves the watch WARY with a ghost where the keeper thinks you
// are. Breaking line of sight is a skill the game teaches.

export function suspicionStep(current, seen, onDry, dt) {
  if (seen && !onDry) return Math.min(100, current + 46 * dt);
  if (seen && onDry) return Math.min(100, current + 7 * dt);
  return Math.max(0, current - (onDry ? 10.2 : 6) * dt);
}

export function watchState(peak) {
  if (peak >= 100) return 'NAMED';
  if (peak >= 70) return 'WARY';
  if (peak >= 40) return 'CURIOUS';
  return 'CALM';
}

// The recovery the second screenshot proves: Rosa at 82% cools to
// 21% in six seconds of dry stone while her ghost guards the
// wrong lane. Numbers come from suspicionStep, not from copy.
export function recoveryCurve() {
  let value = 82;
  const points = [value];
  for (let second = 0; second < 6; second++) {
    value = suspicionStep(value, false, true, 1);
    points.push(Math.round(value));
  }
  return points;
}

export function gradeFor(peak, seconds, par, pearlKept, pearlFull) {
  if (peak >= 100) return 'NAMED';
  const dry = pearlKept >= pearlFull;
  if (peak < 40 && seconds <= par && dry) return 'UNSEEN S';
  if (peak < 70 && dry) return 'UNSEEN A';
  if (peak < 100) return 'WARY B';
  return 'NAMED';
}
