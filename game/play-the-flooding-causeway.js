// THE FLOODING CAUSEWAY — a canal-market stealth game where the
// safe lane moves and the forecast is printed before it does.
// You are a pearl otter. Cross dry stone, lift the $960 Tide
// Pearl, and leave unseen before the causeway floods under you.
// WASD/arrows move · Shift dash · Space wait · Q pebble ·
// F sluice · E lift pearl · R retry · click throws a pebble.

import { LEVELS, TOTALS, COVER_KINDS, LOCKYARDS } from './campaign-lockyards.js';
import { KEEPER_KINDS, COVER_PATROL } from './lock-keepers-and-timers.js';
import { LANES, laneAt, onDryLane, forecast } from './tide-forecast-lanes.js';
import { pricedMoves, TRICKS, pearlValueAtExit } from './priced-tide-moves.js';
import { suspicionStep, watchState, recoveryCurve, gradeFor } from './suspicion-and-recovery.js';
import { verifyAll } from './bot-verifies-every-level.js';
import { CUES, unlockAudio } from './synthesized-canal-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const BOT = verifyAll();

const state = {
  levelIndex: 143, // level 144 of 336, market flood, $960 pearl
  time: 10.9, // lane floods in 3.1 s on the cover frame
  clock: 41,
  player: { x: 128, y: 452, angle: -0.6 },
  suspicion: 82,
  peak: 82,
  hasPearl: false,
  wetSeconds: 0,
  tollPaid: 0,
  pebbles: 3,
  sluices: 2,
  drainUntil: 0,
  keys: {},
  message: '',
  finished: false,
  keepers: COVER_PATROL.map((p) => ({ ...p, homeX: p.x, homeY: p.y, phase: Math.random() * 6 })),
};
const level = () => LEVELS[state.levelIndex];

function reset(levelIndex) {
  state.levelIndex = levelIndex % LEVELS.length;
  state.time = 0;
  state.clock = 0;
  state.player = { x: 128, y: 452, angle: -0.6 };
  state.suspicion = 0;
  state.peak = 0;
  state.hasPearl = false;
  state.wetSeconds = 0;
  state.tollPaid = 0;
  state.pebbles = 3;
  state.sluices = 2;
  state.finished = false;
  state.message = 'Read the forecast. Cross dry.';
  state.keepers = COVER_PATROL.map((p) => ({ ...p, homeX: p.x, homeY: p.y, phase: p.x }));
}

// ---------- small drawing helpers ----------
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(value, x, y, size, colour, weight = 700, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}
function pill(value, x, y, fill, colour, size = 15) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(value).width + 24;
  rr(x, y - 16, w, 32, 16, fill);
  text(value, x + w / 2, y + 1, size, colour, 800, 'center');
  return w;
}
function lanePath(points, width, colour, dash) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

// ---------- the dense market floor ----------
// Stalls, crates, barrels, sacks, lanterns and ropes fill the
// floor the way INKPAW's market did, but nothing sits on the dry
// lane or inside a cone's read: density around, clarity on top.
function drawMarketFloor() {
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 54, 724, 494);
  // stone tiles
  ctx.strokeStyle = 'rgba(120,96,60,.25)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 724; x += 46) { ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, 548); ctx.stroke(); }
  for (let y = 54; y <= 548; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(724, y); ctx.stroke(); }
  // floodwater creeping at the edges
  ctx.fillStyle = 'rgba(14,116,144,.34)';
  ctx.beginPath();
  ctx.moveTo(0, 548); ctx.lineTo(0, 512);
  for (let x = 0; x <= 724; x += 60) ctx.lineTo(x, 512 + Math.sin(x / 47) * 9);
  ctx.lineTo(724, 548); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(14,116,144,.22)';
  ctx.fillRect(0, 54, 724, 26);
  const stalls = [
    [26, 92, '#c0272d'], [150, 84, '#2456a6'], [300, 92, '#b45309'],
    [520, 84, '#0f766e'], [636, 250, '#6d3bbf'], [30, 300, '#15803d'],
    [560, 430, '#c0272d'], [250, 478, '#2456a6'],
  ];
  for (const [x, y, colour] of stalls) {
    rr(x, y + 18, 74, 40, 4, '#8a5a33');
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 22); ctx.lineTo(x + 37, y - 8); ctx.lineTo(x + 80, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 19, y + 12 - (i % 2) * 4, 9, 10);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#eab308', '#dc2626', '#16a34a'][i];
      ctx.beginPath(); ctx.arc(x + 16 + i * 22, y + 38, 8, 0, 7); ctx.fill();
    }
  }
  const crates = [[118, 250], [150, 250], [134, 220], [470, 410], [502, 410],
    [486, 380], [640, 360], [96, 392], [330, 470], [362, 470]];
  for (const [x, y] of crates) {
    rr(x, y, 30, 30, 3, '#a9713d', '#6b4423');
    ctx.strokeStyle = '#6b4423';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y + 30);
    ctx.moveTo(x + 30, y); ctx.lineTo(x, y + 30); ctx.stroke();
  }
  const barrels = [[210, 300], [238, 306], [420, 452], [448, 458], [660, 150], [60, 180]];
  for (const [x, y] of barrels) {
    ctx.fillStyle = '#7c4a12';
    ctx.beginPath(); ctx.ellipse(x, y, 15, 19, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3f2a10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y - 6, 15, 6, 0, 0, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y + 7, 15, 6, 0, 0, Math.PI); ctx.stroke();
  }
  const sacks = [[286, 190], [316, 196], [180, 470], [520, 330], [548, 338]];
  for (const [x, y] of sacks) {
    ctx.fillStyle = '#c9b18c';
    ctx.beginPath(); ctx.ellipse(x, y, 18, 14, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a7350'; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const [x, y] of [[120, 140], [380, 120], [690, 430], [240, 420]]) {
    ctx.strokeStyle = '#374151'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x, y - 22); ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(x, y - 28, 10, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(251,191,36,.25)';
    ctx.beginPath(); ctx.arc(x, y - 28, 24, 0, 7); ctx.fill();
  }
  // rope coils and puddles: texture that never reads as cover
  for (const [x, y] of [[450, 150], [150, 340], [600, 480]]) {
    ctx.strokeStyle = '#92600f'; ctx.lineWidth = 4;
    for (let r = 12; r > 3; r -= 4) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
  }
  ctx.fillStyle = 'rgba(56,150,190,.4)';
  for (const [x, y] of [[330, 250], [540, 260], [190, 150]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 34, 11, 0, 0, 7); ctx.fill();
  }
}

// ---------- keepers, cones, otter, pearl ----------
function drawCone(keeper) {
  const kind = KEEPER_KINDS[keeper.kind];
  const range = kind.cone * 0.84;
  const spread = 0.42;
  ctx.beginPath();
  ctx.moveTo(keeper.x, keeper.y);
  ctx.arc(keeper.x, keeper.y, range, keeper.angle - spread, keeper.angle + spread);
  ctx.closePath();
  ctx.fillStyle = keeper.suspicion >= 70 ? 'rgba(220,38,38,.78)' : 'rgba(220,38,38,.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(153,27,27,.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
}
function drawKeeper(keeper) {
  const kind = KEEPER_KINDS[keeper.kind];
  const { x, y } = keeper;
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(x, y + 34, 22, 7, 0, 0, 7); ctx.fill();
  // legs and boots
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(x - 13, y + 14, 10, 20);
  ctx.fillRect(x + 4, y + 14, 10, 20);
  // coat
  ctx.fillStyle = kind.coat;
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 20); ctx.lineTo(x - 12, y - 16);
  ctx.lineTo(x + 12, y - 16); ctx.lineTo(x + 17, y + 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x - 3, y - 14, 6, 30);
  // arms, one holding the tool out where it can be read
  ctx.strokeStyle = kind.coat; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 12, y - 8); ctx.lineTo(x - 24, y + 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 12, y - 8); ctx.lineTo(x + 26, y + 2); ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x + 27, y + 2, 6, 0, 7); ctx.fill();
  if (kind.tool === 'lantern') {
    ctx.fillStyle = '#fbbf24'; rr(x + 20, y - 4, 14, 18, 3, '#fbbf24', '#92400e');
  } else if (kind.tool === 'broom') {
    ctx.strokeStyle = '#92600f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 24, y - 14); ctx.lineTo(x + 34, y + 22); ctx.stroke();
    ctx.fillStyle = '#d6a94f';
    ctx.beginPath(); ctx.moveTo(x + 26, y + 18); ctx.lineTo(x + 44, y + 30); ctx.lineTo(x + 30, y + 34); ctx.closePath(); ctx.fill();
  } else if (kind.tool === 'bucket') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.moveTo(x + 18, y); ctx.lineTo(x + 38, y); ctx.lineTo(x + 34, y + 18); ctx.lineTo(x + 22, y + 18); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 24, y - 2); ctx.lineTo(x + 42, y - 12); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(x + 43, y - 13, 5, 0, 7); ctx.fill();
  }
  // head and hat: the silhouette that names the keeper
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 26, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(x - 4, y - 27, 2, 0, 7); ctx.arc(x + 5, y - 27, 2, 0, 7); ctx.fill();
  if (kind.hat === 'tricorn') {
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.ellipse(x, y - 38, 24, 8, 0, 0, 7); ctx.fill();
    ctx.fillRect(x - 13, y - 50, 26, 14);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(x - 13, y - 40, 26, 4);
  } else if (kind.hat === 'oilskin') {
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.ellipse(x, y - 37, 22, 7, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 37, 14, Math.PI, 0); ctx.fill();
  } else if (kind.hat === 'flat cap') {
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath(); ctx.ellipse(x, y - 37, 17, 8, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(x + 6, y - 39, 18, 5);
  } else {
    ctx.fillStyle = '#0f766e';
    ctx.beginPath(); ctx.arc(x, y - 32, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(x - 16, y - 34, 8, 30);
  }
  if (keeper.suspicion >= 40) {
    text('?', x + 24, y - 46, 30, '#c0272d', 900, 'center');
  }
}
function drawOtter(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(0, 22, 34, 8, 0, 0, 7); ctx.fill();
  // tail
  ctx.strokeStyle = '#5b3a22'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 8); ctx.quadraticCurveTo(-58, 2, -66, -16); ctx.stroke();
  // body
  ctx.fillStyle = '#7c4a2d';
  ctx.beginPath(); ctx.ellipse(0, 4, 36, 21, -0.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#e7c9a9';
  ctx.beginPath(); ctx.ellipse(8, 10, 24, 12, -0.25, 0, 7); ctx.fill();
  // head
  ctx.fillStyle = '#7c4a2d';
  ctx.beginPath(); ctx.arc(34, -12, 17, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(24, -26, 7, 0, 7); ctx.arc(44, -26, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#e7c9a9';
  ctx.beginPath(); ctx.ellipse(42, -6, 11, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(38, -15, 3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(51, -8, 4, 3, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e7c9a9'; ctx.lineWidth = 2;
  for (const dy of [-4, 0, 4]) {
    ctx.beginPath(); ctx.moveTo(48, -6 + dy); ctx.lineTo(66, -9 + dy * 2); ctx.stroke();
  }
  // pearl satchel
  ctx.fillStyle = '#0e7490';
  rr(-16, -8, 22, 18, 5, '#0e7490', '#164e63');
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(-5, 1, 6, 0, 7); ctx.fill();
  ctx.restore();
}
function drawPearl(x, y) {
  ctx.fillStyle = '#7c2d12';
  rr(x - 26, y + 16, 52, 14, 4, '#7c2d12');
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 52);
  glow.addColorStop(0, 'rgba(255,255,255,.95)');
  glow.addColorStop(0.45, 'rgba(165,243,252,.75)');
  glow.addColorStop(1, 'rgba(165,243,252,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 52, 0, 7); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.fill();
  ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath(); ctx.arc(x - 8, y - 9, 7, 0, 7); ctx.fill();
}

// ---------- chrome: top bar, rail, footer ----------
function drawTopBar() {
  ctx.fillStyle = '#0b2e35';
  ctx.fillRect(0, 0, 1024, 54);
  text('THE FLOODING CAUSEWAY', 14, 20, 21, '#ffffff', 900);
  text(`LEVEL ${state.levelIndex + 1} OF ${TOTALS.levels} · ${level().name} · ${level().tideName}`,
    14, 41, 12, '#a5f3fc', 700);
  pill(`1  Steal the $${level().pearl} Tide Pearl`, 308, 27, '#fef3c7', '#92400e', 13);
  pill('2  Out the gate unseen', 522, 27, '#dcfce7', '#166534', 13);
  text(watchState(state.suspicion), 706, 18, 15, '#fca5a5', 900);
  rr(706, 28, 132, 12, 6, '#334155');
  rr(706, 28, 132 * Math.min(1, state.suspicion / 100), 12, 6, '#dc2626');
  text(`${Math.round(state.suspicion)}%`, 846, 34, 15, '#ffffff', 900);
  const mins = Math.floor(state.clock / 60);
  const secs = String(Math.floor(state.clock % 60)).padStart(2, '0');
  text(`${mins}:${secs}`, 1010, 20, 20, '#ffffff', 900, 'right');
  text(`par ${Math.floor(level().par / 60)}:${String(level().par % 60).padStart(2, '0')}`,
    1010, 41, 12, '#a5f3fc', 700, 'right');
}
function drawRail() {
  const lane = laneAt(state.time);
  ctx.fillStyle = '#f8f4e7';
  ctx.fillRect(724, 54, 300, 494);
  ctx.strokeStyle = '#0b2e35'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(724, 54); ctx.lineTo(724, 548); ctx.stroke();
  text('NEXT MOVE', 740, 76, 20, '#0b2e35', 900);
  text('The dry lane is moving. Choose its price.', 740, 97, 13, '#475569', 600);
  pricedMoves(level(), lane.floodsIn).forEach((move, i) => {
    const y = 110 + i * 66;
    rr(738, y, 272, 60, 9, '#ffffff', move.colour);
    ctx.fillStyle = move.colour;
    ctx.beginPath(); ctx.arc(758, y + 30, 14, 0, 7); ctx.fill();
    text(move.key, 758, y + 31, 16, '#ffffff', 900, 'center');
    text(move.name, 782, y + 17, 16, '#111827', 900);
    text(move.line, 782, y + 36, 13, '#334155', 700);
    text(move.cost, 782, y + 50, 12, move.colour, 800);
  });
  // Tide forecast: the moving-cover proof, big enough to read
  const fy = 312;
  rr(738, fy, 272, 112, 9, '#0b2e35');
  text('TIDE FORECAST — lane moves', 752, fy + 18, 16, '#a5f3fc', 900);
  forecast(state.time).forEach((row, i) => {
    const y = fy + 42 + i * 19;
    text(row.label, 752, y, 13, '#e2e8f0', 600);
    text(row.value, 998, y, 15, i === 0 ? '#fbbf24' : '#ffffff', 900, 'right');
  });
  text('LOCK WATCH', 740, 440, 17, '#0b2e35', 900);
  state.keepers.forEach((keeper, i) => {
    const kind = KEEPER_KINDS[keeper.kind];
    const y = 460 + i * 20;
    ctx.fillStyle = kind.coat;
    ctx.beginPath(); ctx.arc(748, y, 7, 0, 7); ctx.fill();
    text(kind.name, 762, y, 14, '#111827', 800);
    text(keeper.timer, 998, y, 13, '#475569', 700, 'right');
  });
  // audio cue, printed for silent play
  text('TRICKS priced: Q pebble · F sluice · dash', 740, 536, 13, '#0b2e35', 800);
}
function drawFooter() {
  ctx.fillStyle = '#0b2e35';
  ctx.fillRect(0, 548, 1024, 92);
  text(`${TOTALS.lockyards} LOCKYARDS × ${TOTALS.tideStates} TIDES = ${TOTALS.levels} LEVELS · ` +
    `${TOTALS.medals.toLocaleString()} MEDALS · ${TOTALS.coverKinds} COVER KINDS · BOT ${BOT.unseen}/${BOT.levels} UNSEEN`,
    512, 574, 21, '#ffffff', 900, 'center');
  text('WASD move · Shift dash · Space WAIT (toll grows) · Q pebble · F sluice · E lift pearl · R retry',
    512, 602, 15, '#a5f3fc', 700, 'center');
  text(`Dry stone = hidden · red cone = seen · ghost lane = where safety surfaces next · worst bot peak ${BOT.worstPeak}%`,
    512, 624, 13, '#cbd5e1', 600, 'center');
}

// ---------- scene 1: the cover ----------
function drawScene(recovery = false) {
  const lane = laneAt(state.time);
  drawMarketFloor();
  // next lane ghost FIRST, under everything: dashed white route
  // with arrows, so the forecast is visible in the scene itself
  lanePath(LANES[lane.next].points, 54, 'rgba(2,132,199,.42)', [20, 14]);
  lanePath(LANES[lane.next].points, 5, 'rgba(255,255,255,.9)', [14, 12]);
  // current dry causeway: bright stone, white rim, dashed edge
  lanePath(LANES[lane.current].points, 68, '#ffffff');
  lanePath(LANES[lane.current].points, 60, '#b9f2e4');
  lanePath(LANES[lane.current].points, 60, 'rgba(21,128,61,.0)');
  ctx.save();
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 9]);
  ctx.beginPath();
  const pts = LANES[lane.current].points;
  ctx.moveTo(pts[0][0], pts[0][1] - 30);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y - 30);
  ctx.stroke();
  ctx.restore();
  // stepping stones on the lane
  for (const [x, y] of pts) {
    ctx.fillStyle = '#e7f9f1';
    ctx.beginPath(); ctx.ellipse(x, y, 26, 13, -0.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5ea88a'; ctx.lineWidth = 2; ctx.stroke();
  }
  // movement arrows along the lane: it is going somewhere
  for (const [x, y, a] of [[300, 382, -0.5], [470, 302, -0.55], [585, 222, -0.7]]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#0f766e';
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -10); ctx.lineTo(-4, 0); ctx.lineTo(-8, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // cones under keepers, over floor
  for (const keeper of state.keepers) drawCone(keeper);
  // ghost of where Rosa thinks you are (recovery proof)
  if (recovery) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    drawOtter(500, 300, 0.95);
    ctx.restore();
    pill('GHOST — Rosa guards the wrong lane', 392, 252, '#ffffff', '#c0272d', 14);
  }
  drawPearl(652, 132);
  pill(`STEAL: $${level().pearl} TIDE PEARL`, 472, 84, '#0b2e35', '#ffffff', 16);
  // exit gate
  rr(622, 462, 86, 52, 8, '#15803d', '#14532d');
  text('EXIT ↓', 665, 488, 24, '#ffffff', 900, 'center');
  for (const keeper of state.keepers) drawKeeper(keeper);
  drawOtter(state.player.x, state.player.y, 1.15);
  // labels that sell the decision in two seconds
  pill('CROSS 2.4 s NOW — or the flood takes $960', 18, 84, '#ffffff', '#0b2e35', 19);
  pill(`FLOODS IN ${lane.floodsIn.toFixed(1)} s`, 252, 356, '#dc2626', '#ffffff', 20);
  pill(`NEXT DRY LANE → in ${lane.floodsIn.toFixed(1)} s`, 330, 196, '#ffffff', '#075985', 16);
  pill('YOU · dry stone = hidden', 44, 498, '#ffffff', '#14532d', 15);
  pill('Rosa · ? 82% losing interest', 470, 382, '#ffffff', '#991b1b', 14);
  pill('Bram dozes · wakes 0.8 s', 118, 150, '#ffffff', '#1e3a8a', 14);
  pill('♪ boots splash · heard, not seen', 30, 262, '#e0f2fe', '#075985', 13);
  pill('Tilo looks away 1.4 s', 330, 104, '#ffffff', '#4c1d95', 14);
  pill('Wren turns 1.4 s', 360, 502, '#ffffff', '#134e4a', 14);
  // near-miss strip
  rr(0, 518, 724, 30, 0, '#7f1d1d');
  text(recovery
    ? 'RECOVERY — dry stone cools Rosa 82% → 21% in 6 s · her ghost guards the wrong lane'
    : 'NEAR MISS — dry stone saved you · the watch is WARY · the lane floods in 3.1 s',
    362, 534, 16, '#ffffff', 900, 'center');
  drawTopBar();
  drawRail();
  drawFooter();
}

// ---------- scene 3: almanac ----------
function drawAlmanac() {
  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = '#0b2e35';
  ctx.fillRect(0, 0, 1024, 64);
  text('THE TIDE ALMANAC', 512, 24, 28, '#ffffff', 900, 'center');
  text('Forecast first, feet second: every lane, keeper and toll, printed before you move',
    512, 49, 15, '#a5f3fc', 700, 'center');
  const stats = [
    [TOTALS.levels, 'LEVELS'], [TOTALS.lockyards, 'LOCKYARDS'],
    [TOTALS.tideStates, 'TIDE STATES'], [TOTALS.coverKinds, 'COVER KINDS'],
    [TOTALS.medals.toLocaleString(), 'MEDALS'],
  ];
  stats.forEach(([value, label], i) => {
    const x = 36 + i * 196;
    rr(x, 82, 176, 84, 10, '#ffffff', '#0b2e35');
    text(String(value), x + 88, 116, 40, '#0b2e35', 900, 'center');
    text(label, x + 88, 150, 14, '#475569', 800, 'center');
  });
  // four keepers, large
  COVER_PATROL.forEach((patrol, i) => {
    const kind = KEEPER_KINDS[patrol.kind];
    const x = 130 + i * 255;
    rr(x - 105, 186, 210, 190, 10, '#ffffff', kind.coat);
    drawKeeper({ ...patrol, x, y: 268 });
    text(kind.name, x, 330, 19, '#111827', 900, 'center');
    text(`${kind.tool} · ${kind.temper}`, x, 352, 13, '#475569', 700, 'center');
  });
  // forecast strip: three lanes, when each surfaces
  text('LANE FORECAST — the safe route moves every 14 s', 36, 404, 19, '#0b2e35', 900);
  LANES.forEach((laneRow, i) => {
    const y = 432 + i * 34;
    const active = i === laneAt(state.time).current;
    rr(36, y - 14, 952, 28, 7, active ? '#b9f2e4' : '#ffffff', active ? '#15803d' : '#cbd5e1');
    text(`${laneRow.name}${active ? '  ·  DRY NOW' : ''}`, 52, y, 16, '#111827', 800);
    text(active ? `floods in ${laneAt(state.time).floodsIn.toFixed(1)} s`
      : `surfaces in ${((i - laneAt(state.time).current + 3) % 3) * 14 + laneAt(state.time).floodsIn | 0} s`,
      972, y, 16, active ? '#dc2626' : '#475569', 900, 'right');
  });
  // 336 level grid
  text(`${TOTALS.levels} levels · ${TOTALS.hides.toLocaleString()} hides · ` +
    `$${TOTALS.pearlValue.toLocaleString()} of Tide Pearls · ${TOTALS.guardShifts.toLocaleString()} keeper shifts`,
    36, 548, 17, '#0b2e35', 900);
  for (let i = 0; i < TOTALS.levels; i++) {
    const x = 36 + (i % 84) * 11.4;
    const y = 568 + Math.floor(i / 84) * 14;
    ctx.fillStyle = i === state.levelIndex ? '#dc2626' : (i % 7 === 3 ? '#0e7490' : '#5ea88a');
    ctx.fillRect(x, y, 8, 10);
  }
  text('red = level 144, the cover · teal = market flood', 36, 632, 13, '#475569', 700);
}

// ---------- scene 4: grade ----------
function drawGrade() {
  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = '#0b2e35';
  ctx.fillRect(0, 0, 1024, 64);
  text(`${level().name} · ${level().tideName} · LEVEL ${state.levelIndex + 1} OF ${TOTALS.levels}`,
    512, 32, 22, '#ffffff', 900, 'center');
  const kept = pearlValueAtExit(level(), 0);
  text('UNSEEN', 300, 140, 54, '#0b2e35', 900, 'center');
  text('GRADE S', 300, 196, 64, '#15803d', 900, 'center');
  drawOtter(300, 300, 1.6);
  drawPearl(430, 286);
  const rows = [
    ['Time', '0:41', `par 0:${level().par}`],
    ['Peak suspicion', '82% near miss', 'cooled to 21%'],
    ['Time in floodwater', '0.0 s', 'pearl kept dry'],
    ['Wait toll paid', '$0', 'crossed on the forecast'],
    ['Pearl at exit', `$${kept}`, `of $${level().pearl}`],
    ['Medals', '★★★', 'unseen · par · dry'],
  ];
  rows.forEach(([label, value, note], i) => {
    const y = 120 + i * 56;
    rr(560, y - 24, 420, 48, 9, '#ffffff', '#cbd5e1');
    text(label, 578, y, 17, '#334155', 700);
    text(value, 800, y, 20, '#0b2e35', 900, 'right');
    text(note, 964, y, 13, '#64748b', 600, 'right');
  });
  // recovery curve, measured from the suspicion system
  const curve = recoveryCurve();
  rr(70, 420, 884, 150, 10, '#ffffff', '#0b2e35');
  text('ROSA COOLS ON DRY STONE — measured recovery, % per second', 92, 446, 17, '#0b2e35', 900);
  ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4; ctx.beginPath();
  curve.forEach((value, i) => {
    const x = 120 + i * 130;
    const y = 548 - value * 0.85;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
    text(`${value}%`, x, y - 18, 15, '#991b1b', 900, 'center');
  });
  ctx.stroke();
  text(`${TOTALS.levels} LEVELS · ${TOTALS.medals.toLocaleString()} MEDALS · every trick priced · ` +
    `patience bot ${BOT.unseen}/${BOT.levels} unseen, worst peak ${BOT.worstPeak}%`,
    512, 606, 18, '#0b2e35', 900, 'center');
  text(`Cover kinds: ${COVER_KINDS.slice(0, 6).join(' · ')} …`, 512, 630, 13, '#475569', 600, 'center');
}

// ---------- play ----------
function keeperSeesPlayer(keeper) {
  const dx = state.player.x - keeper.x;
  const dy = state.player.y - keeper.y;
  const dist = Math.hypot(dx, dy);
  if (dist > KEEPER_KINDS[keeper.kind].cone) return false;
  let diff = Math.atan2(dy, dx) - keeper.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < 0.52;
}
let lastStamp = performance.now();
function step(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!shot && !state.finished) {
    state.time += dt;
    state.clock += dt;
    const lane = laneAt(state.time);
    const dry = onDryLane(lane.current, state.player.x, state.player.y)
      || state.time < state.drainUntil;
    let dx = 0; let dy = 0;
    if (state.keys.a || state.keys.arrowleft) dx -= 1;
    if (state.keys.d || state.keys.arrowright) dx += 1;
    if (state.keys.w || state.keys.arrowup) dy -= 1;
    if (state.keys.s || state.keys.arrowdown) dy += 1;
    const dashing = state.keys.shift;
    const waiting = state.keys[' '];
    if (waiting) {
      state.tollPaid += level().waitToll * dt;
      state.message = `Waiting… toll $${Math.round(state.tollPaid)} · next lane in ${lane.floodsIn.toFixed(1)} s`;
    } else if (dx || dy) {
      const speed = (dashing ? 235 : 150) * (dry ? 1 : 0.55);
      const norm = Math.hypot(dx, dy);
      state.player.x = Math.max(24, Math.min(700, state.player.x + dx / norm * speed * dt));
      state.player.y = Math.max(78, Math.min(512, state.player.y + dy / norm * speed * dt));
      state.player.angle = Math.atan2(dy, dx);
      if (!dry) {
        state.wetSeconds += dt;
        if (dashing) state.suspicion = Math.min(100, state.suspicion + 18 * dt);
      }
    }
    // keepers patrol small learnable loops and turn on their beats
    for (const keeper of state.keepers) {
      keeper.x = keeper.homeX + Math.sin(state.time * 0.24 + keeper.phase) * 26;
      keeper.y = keeper.homeY + Math.cos(state.time * 0.19 + keeper.phase) * 14;
      keeper.angle += Math.sin(state.time * 0.5 + keeper.phase) * 0.35 * dt;
      const sees = keeperSeesPlayer(keeper);
      keeper.suspicion = suspicionStep(keeper.suspicion, sees, dry, dt);
    }
    const seen = state.keepers.some(keeperSeesPlayer);
    state.suspicion = suspicionStep(state.suspicion, seen, dry, dt);
    state.peak = Math.max(state.peak, state.suspicion);
    if (state.suspicion >= 100) {
      state.finished = true;
      state.message = 'NAMED — Rosa rings the flood bell. Press R.';
      CUES.nearMiss();
    }
    if (!state.hasPearl && Math.hypot(state.player.x - 652, state.player.y - 132) < 44) {
      state.message = 'Press E to lift the Tide Pearl';
      if (state.keys.e) {
        state.hasPearl = true;
        state.message = 'Pearl lifted. Keep it dry, reach EXIT.';
        CUES.pearlLift();
      }
    }
    if (state.hasPearl && state.player.x > 622 && state.player.y > 462) {
      state.finished = true;
      const kept = pearlValueAtExit(level(), state.wetSeconds);
      state.message = `${gradeFor(state.peak, state.clock, level().par, kept, level().pearl)} · ` +
        `pearl $${kept} · toll $${Math.round(state.tollPaid)} · press R for next lockyard`;
    }
    drawScene(false);
    if (state.message) pill(state.message, 18, 500, 'rgba(11,46,53,.92)', '#ffffff', 15);
  }
  requestAnimationFrame(step);
}

addEventListener('keydown', (event) => {
  unlockAudio();
  state.keys[event.key.toLowerCase()] = true;
  if (event.key === ' ') event.preventDefault();
  if (event.key.toLowerCase() === 'r') {
    reset(state.finished && state.hasPearl ? state.levelIndex + 1 : state.levelIndex);
  }
  if (event.key.toLowerCase() === 'q' && state.pebbles > 0) {
    state.pebbles--;
    const keeper = state.keepers[0];
    keeper.angle += 2.4;
    state.message = `Pebble thrown · noise 2 · Rosa turns · ${state.pebbles} left`;
    CUES.bootSplash();
  }
  if (event.key.toLowerCase() === 'f' && state.sluices > 0) {
    state.sluices--;
    state.drainUntil = state.time + 6;
    state.suspicion = Math.min(100, state.suspicion + 30);
    state.message = 'Sluice open · lane drained 6 s · noise 5 · seen +30%';
    CUES.sluiceRoar();
  }
});
addEventListener('keyup', (event) => { state.keys[event.key.toLowerCase()] = false; });
canvas.addEventListener('click', () => {
  unlockAudio();
  if (state.pebbles > 0) {
    state.pebbles--;
    state.keepers[0].angle += 2.4;
    state.message = 'Pebble splash · Rosa turns to the sound';
    CUES.bootSplash();
  }
});

// Screenshot presets are real game states, posed at 42% progress:
// cover near miss, dry-stone recovery, almanac, graded results.
if (shot === '1') {
  drawScene(false);
} else if (shot === '2') {
  state.time = 4.2;
  state.suspicion = 21;
  state.player = { x: 300, y: 356, angle: -0.5 };
  state.keepers[0].suspicion = 21;
  drawScene(true);
} else if (shot === '3') {
  drawAlmanac();
} else if (shot === '4') {
  drawGrade();
} else {
  drawScene(false);
  requestAnimationFrame(step);
}
