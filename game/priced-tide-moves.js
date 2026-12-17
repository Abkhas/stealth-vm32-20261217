// Every move is priced, and the prices talk to each other: the
// toll for waiting grows with the pearl, the sluice that buys dry
// stone spends silence, and a wet pearl is worth less at the exit.
// That knot — tide, toll, noise, value — is the depth system.

export function pricedMoves(level, floodsIn) {
  return [
    {
      key: '1', name: 'CROSS NOW', colour: '#15803d',
      line: `2.4 s on dry stone · seen +0%`,
      cost: `floods in ${floodsIn.toFixed(1)} s · keep $${level.pearl}`,
    },
    {
      key: '2', name: 'WAIT FOR NEXT LANE', colour: '#b45309',
      line: `ghost lane surfaces in ${floodsIn.toFixed(1)} s`,
      cost: `toll -$${level.waitToll * 3} · Rosa resets to 0%`,
    },
    {
      key: '3', name: 'OPEN THE SLUICE', colour: '#c0272d',
      line: 'drains this lane for 6.0 s',
      cost: 'seen +82% · noise 5 tiles',
    },
  ];
}

export const TRICKS = [
  { key: 'Q', name: 'pebble', price: 'noise 2 · x3', effect: 'turns one keeper' },
  { key: 'F', name: 'sluice', price: 'noise 5 · x2', effect: 'drains lane 6 s' },
  { key: 'Shift', name: 'dash', price: 'splash +18%', effect: 'fast, loud in water' },
  { key: 'Space', name: 'wait', price: 'toll / s', effect: 'tide moves, toll grows' },
];

// A pearl carried through floodwater loses value; a dry pearl
// keeps it. The exit grade reads this number, so the route home
// is priced too, not just the route in.
export function pearlValueAtExit(level, wetSeconds) {
  return Math.max(0, level.pearl - Math.round(wetSeconds * 22));
}
