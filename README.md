# THE FLOODING CAUSEWAY

[![make.fun](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-vm32-20261217/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-vm32-20261217/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

**The safe lane moves, and the forecast is printed before it
does.** A pearl otter steals the $960 Tide Pearl from a flooded
canal market where one dry stone causeway crosses the stalls —
for 3.1 more seconds. CROSS 2.4 s NOW on dry stone (seen +0%,
keep $960), WAIT for the ghost lane to surface (toll −$36, Rosa
resets), or OPEN THE SLUICE to drain the lane for 6 s (seen
+82%, noise 5 tiles, Rosa names you). No free safe move, and the
prices talk: waiting tolls grow with the pearl, a wet pearl
loses $22/s of value, and the sluice that buys dry stone spends
silence.

Four lock-keepers, each one silhouette, colour, hat and tool:
Captain Rosa (tricorn, spyglass, ? 82% losing interest), Old
Bram (oilskin, bucket, dozing — wakes in 0.8 s, boots splash:
heard, not seen), Tilo (flat cap, broom, looks away in 1.4 s),
Sister Wren (scarf, lantern, turns in 1.4 s). The rail prices
every next move, the Tide Forecast prints when this lane floods
and where the next dry lane surfaces, and peaking at 70–99% is a
near miss: the watch goes WARY, a ghost marks where Rosa thinks
you are, and dry stone cools her 82% to 21% in 6 s.

**336 levels (48 lockyards × 7 tide states), 1,008 medals, 18
kinds of cover, 14 keeper kinds** — every count summed from the
campaign data by `tools/verify.mjs`, which also runs a patience
bot (read forecast, wait for the lane, cross dry, never dash)
through **all 336 levels unseen**.

Play: WASD/arrows move, Shift dash, Space WAIT (toll grows), Q
pebble, F sluice, E lift pearl, R retry, click throws a pebble.
Serve the folder and open `game/index.html` in a desktop
browser; no network, no build. Verify with
`node tools/verify.mjs`; re-render screenshots with
`python3 tools/render-screenshots.py`. Screens: live near-miss
cover at level 144/336, dry-stone recovery with ghost, the tide
almanac, graded UNSEEN S results. Sound (boot splash, flood
bell, near-miss bell, dry-stone hush) is synthesized, with
on-screen labels for silent play.
