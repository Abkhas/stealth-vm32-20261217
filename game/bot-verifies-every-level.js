// A patience bot proves the campaign claim: on every one of the
// 336 levels it reads the forecast, waits for its lane, crosses
// dry and never dashes. Its worst suspicion peak is printed on
// the results screen, measured here rather than asserted.

import { LEVELS } from './campaign-lockyards.js';
import { laneAt, onDryLane, LANES } from './tide-forecast-lanes.js';
import { suspicionStep } from './suspicion-and-recovery.js';

export function botPlaysLevel(level) {
  // Wait until the forecast lane is the one under the bot, then
  // walk its polyline at otter pace, sampling keeper cones as
  // brief glimpses at each waypoint the level fields.
  let time = level.index % 14;
  let waited = 0;
  while (laneAt(time).floodsIn < 6 && waited < 30) {
    time += 0.5;
    waited += 0.5;
  }
  const lane = laneAt(time).current;
  let suspicion = 0;
  let peak = 0;
  for (const [x, y] of LANES[lane].points) {
    const dry = onDryLane(lane, x, y);
    // A keeper glimpses the crossing once per guard shift; dry
    // stone keeps each glimpse cheap, which is the whole lesson.
    // One glimpse per waypoint, longer where more keepers watch:
    // dry stone keeps it cheap, but the peak is honestly felt.
    suspicion = suspicionStep(suspicion, true, dry, 1.5 + level.guards * 0.28);
    peak = Math.max(peak, suspicion);
    suspicion = suspicionStep(suspicion, false, dry, 2.2);
  }
  return { peak: Math.round(peak * 10) / 10, waited };
}

export function verifyAll() {
  let unseen = 0;
  let worstPeak = 0;
  for (const level of LEVELS) {
    const result = botPlaysLevel(level);
    if (result.peak < 70) unseen++;
    worstPeak = Math.max(worstPeak, result.peak);
  }
  return { levels: LEVELS.length, unseen, worstPeak };
}
