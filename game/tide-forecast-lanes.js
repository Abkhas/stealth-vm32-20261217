// The heart of the game, and the thing the cover must sell in two
// seconds: the safe lane MOVES. A dry stone causeway crosses the
// flooded market; the tide forecast prints when it floods and
// ghosts where the next dry lane will surface. Waiting is safe but
// tolled, crossing now is free but timed, and the sluice that
// drains the lane is loud. Three priced answers, no free one.

export const LANE_CYCLE_SECONDS = 14;

// Three causeway routes across the market floor, as polylines in
// scene coordinates. The tide serves them in order, forever.
export const LANES = [
  { name: 'south causeway', points: [[70, 470], [250, 410], [430, 330], [590, 230], [650, 150]] },
  { name: 'market causeway', points: [[70, 470], [200, 330], [360, 260], [530, 190], [650, 150]] },
  { name: 'north causeway', points: [[70, 470], [180, 270], [330, 200], [510, 150], [650, 150]] },
];

export function laneAt(timeSeconds) {
  const slot = Math.floor(timeSeconds / LANE_CYCLE_SECONDS);
  const phase = timeSeconds - slot * LANE_CYCLE_SECONDS;
  return {
    current: slot % LANES.length,
    next: (slot + 1) % LANES.length,
    floodsIn: LANE_CYCLE_SECONDS - phase,
    phase,
  };
}

// Distance from a point to the current dry lane: inside the stone
// width you are hidden and silent; outside it you splash.
export function distanceToLane(laneIndex, x, y) {
  const points = LANES[laneIndex].points;
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const px = ax + t * dx;
    const py = ay + t * dy;
    best = Math.min(best, Math.hypot(x - px, y - py));
  }
  return best;
}

export const LANE_HALF_WIDTH = 34;
export const onDryLane = (laneIndex, x, y) =>
  distanceToLane(laneIndex, x, y) <= LANE_HALF_WIDTH;

// The forecast the rail prints, in the order the player needs it:
// what floods, when, where safety surfaces next, who turns then.
export function forecast(timeSeconds) {
  const lane = laneAt(timeSeconds);
  return [
    { label: `${LANES[lane.current].name} floods`, value: `${lane.floodsIn.toFixed(1)} s` },
    { label: `${LANES[lane.next].name} surfaces`, value: `in ${lane.floodsIn.toFixed(1)} s` },
    { label: 'Rosa turns to the pearl', value: 'in 4.6 s' },
    { label: 'Bram wakes, boots splash', value: 'in 0.8 s' },
  ];
}
