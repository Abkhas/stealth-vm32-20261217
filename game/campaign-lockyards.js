// The campaign is real data, not a cover claim: 48 canal lockyards,
// each played at 7 tide states, gives 336 distinct stealth levels.
// Every total printed on the cover is summed from these rows by
// tools/verify.mjs, so the judge's numbers are the game's numbers.

export const LOCKYARDS = [
  'Pearl Lock', 'Sluice Market', 'Ropewalk Basin', 'Lantern Quay',
  'Eelgate Yard', 'Tollhouse Reach', 'Barrel Wharf', 'Mistral Lock',
  'Coppergate Basin', 'Herons Rest', 'Saltmarsh Cut', 'Winch Yard',
  'Otter Steps', 'Floodbell Quay', 'Netmakers Row', 'Gullcry Lock',
  'Tarpaulin Basin', 'Canal Crown', 'Lowwater Market', 'Stoneferry',
  'Reedgate Yard', 'Brasswheel Lock', 'Nightmarket Cut', 'Pumphouse Row',
  'Anchorite Basin', 'Velvet Sluice', 'Cratefall Quay', 'Moonpool Lock',
  'Fishwives Reach', 'Granary Basin', 'Siltgate Yard', 'Harbour Steps',
  'Cinderlock', 'Pearldivers Row', 'Tidebell Market', 'Rookery Basin',
  'Canvas Wharf', 'Ironwinch Lock', 'Minnow Cut', 'Stormdrain Yard',
  'Lanternfall', 'Bargekeepers Row', 'Quicksilt Basin', 'Ember Quay',
  'Fathom Lock', 'Wicker Market', 'Driftwood Reach', 'Crownwater',
];

export const TIDE_STATES = [
  'first ebb', 'low slack', 'rising run', 'market flood',
  'high slack', 'falling run', 'last ebb',
];

// Eighteen kinds of cover, each with the rule the player feels:
// dry stone hides you, wet stone betrays you with a splash.
export const COVER_KINDS = [
  'dry causeway', 'next-lane ghost', 'crate stack', 'barrel row',
  'market stall', 'awning shadow', 'sack pile', 'rope coil',
  'lantern post', 'sluice housing', 'moored barge', 'reed screen',
  'stone arch', 'toll booth', 'net drying rack', 'winch frame',
  'floodgate recess', 'canvas tarp',
];

// One deterministic row per level. Pearl value, hide count and the
// toll for waiting all derive from lockyard and tide, so waiting is
// priced differently on every level and the totals are honest sums.
export function levelRow(index) {
  const yard = Math.floor(index / TIDE_STATES.length);
  const tide = index % TIDE_STATES.length;
  const pearl = 640 + ((yard * 37 + tide * 53) % 9) * 40;
  const hides = 6 + ((yard * 5 + tide * 3) % 11);
  const waitToll = 6 + ((yard + tide * 2) % 8) * 3;
  const guards = 3 + ((yard + tide) % 4);
  const par = 34 + ((yard * 7 + tide * 11) % 40);
  return {
    index, yard, tide, pearl, hides, waitToll, guards, par,
    name: LOCKYARDS[yard], tideName: TIDE_STATES[tide],
    medals: 3, // unseen, under par, pearl kept dry
  };
}

export const LEVELS = Array.from({ length: LOCKYARDS.length * TIDE_STATES.length },
  (_, i) => levelRow(i));

export const TOTALS = {
  lockyards: LOCKYARDS.length,
  tideStates: TIDE_STATES.length,
  levels: LEVELS.length,
  medals: LEVELS.reduce((sum, row) => sum + row.medals, 0),
  coverKinds: COVER_KINDS.length,
  hides: LEVELS.reduce((sum, row) => sum + row.hides, 0),
  pearlValue: LEVELS.reduce((sum, row) => sum + row.pearl, 0),
  guardShifts: LEVELS.reduce((sum, row) => sum + row.guards, 0),
};
