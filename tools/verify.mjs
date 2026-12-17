// Sums the campaign data and runs the patience bot over all 336
// levels, so every number on the cover is measured, not claimed.
// Run: node tools/verify.mjs
import { TOTALS } from '../game/campaign-lockyards.js';
import { KEEPER_KINDS } from '../game/lock-keepers-and-timers.js';
import { verifyAll } from '../game/bot-verifies-every-level.js';
import { recoveryCurve } from '../game/suspicion-and-recovery.js';

const bot = verifyAll();
console.log(JSON.stringify({
  ...TOTALS,
  keeperKinds: KEEPER_KINDS.length,
  bot,
  recovery: recoveryCurve(),
}, null, 2));
if (bot.unseen !== bot.levels) {
  console.error('bot failed a level');
  process.exit(1);
}
