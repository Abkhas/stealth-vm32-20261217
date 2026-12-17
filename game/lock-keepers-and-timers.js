// Fourteen lock-keeper kinds. The four on the cover are the first
// four rows: one silhouette, one colour, one tool, one readable
// timer each, so the player learns a patrol the way they learn a
// face. Later lockyards field the rest of the roster.

export const KEEPER_KINDS = [
  { name: 'Captain Rosa', coat: '#c0272d', hat: 'tricorn', tool: 'spyglass',
    speed: 34, cone: 150, temper: 'names you at 100%' },
  { name: 'Old Bram', coat: '#2456a6', hat: 'oilskin', tool: 'bucket',
    speed: 22, cone: 118, temper: 'dozes, boots splash' },
  { name: 'Tilo', coat: '#6d3bbf', hat: 'flat cap', tool: 'broom',
    speed: 40, cone: 126, temper: 'looks away on a beat' },
  { name: 'Sister Wren', coat: '#0f766e', hat: 'scarf', tool: 'lantern',
    speed: 30, cone: 140, temper: 'lantern widens her cone' },
  { name: 'Mateo the Tollman', coat: '#b45309', hat: 'bowler', tool: 'ledger',
    speed: 26, cone: 122, temper: 'counts tolls aloud' },
  { name: 'Aunt Sella', coat: '#9d2c6e', hat: 'shawl', tool: 'net needle',
    speed: 24, cone: 130, temper: 'hears splashes far' },
  { name: 'Piotr', coat: '#374151', hat: 'watch cap', tool: 'winch hook',
    speed: 36, cone: 132, temper: 'never dozes' },
  { name: 'Little Fen', coat: '#15803d', hat: 'straw', tool: 'eel basket',
    speed: 46, cone: 112, temper: 'fast, short cone' },
  { name: 'Widow Marr', coat: '#1f2937', hat: 'veil', tool: 'flood bell',
    speed: 20, cone: 148, temper: 'rings the alarm early' },
  { name: 'Cas the Roper', coat: '#7c4a12', hat: 'bandana', tool: 'rope coil',
    speed: 32, cone: 124, temper: 'checks crate stacks' },
  { name: 'Ivo Lantern', coat: '#0e7490', hat: 'hood', tool: 'storm lamp',
    speed: 28, cone: 144, temper: 'lamp burns awning shadow' },
  { name: 'Greta Silt', coat: '#5b5bd6', hat: 'bonnet', tool: 'sounding pole',
    speed: 25, cone: 128, temper: 'probes the causeway' },
  { name: 'Hob the Ferryman', coat: '#854d0e', hat: 'wide brim', tool: 'oar',
    speed: 30, cone: 120, temper: 'watches the barge lane' },
  { name: 'Sister Alba-Rey', coat: '#be185d', hat: 'mantilla', tool: 'hand bell',
    speed: 27, cone: 136, temper: 'bell halves recovery' },
];

// The cover patrol: learnable loops with named beats. Each keeper
// walks waypoints, pauses, and turns on a timer the rail prints.
export const COVER_PATROL = [
  { kind: 0, x: 618, y: 300, angle: 2.25, state: 'losing interest',
    timer: '82% and falling', suspicion: 82 },
  { kind: 1, x: 196, y: 196, angle: 0.5, state: 'dozing',
    timer: 'wakes in 0.8 s', suspicion: 12 },
  { kind: 2, x: 470, y: 148, angle: 2.0, state: 'watching',
    timer: 'looks away in 1.4 s', suspicion: 34 },
  { kind: 3, x: 376, y: 460, angle: -1.25, state: 'patrolling',
    timer: 'turns in 1.4 s', suspicion: 48 },
];
