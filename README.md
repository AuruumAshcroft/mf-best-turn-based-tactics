# Gloamwick Command

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AuruumAshcroft/mf-best-turn-based-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AuruumAshcroft/mf-best-turn-based-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Six lantern-keepers. Three sky-isles. One rising gloom. A complete turn-based
tactics campaign in plain canvas 2D — no libraries, no network, no assets.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder).

- **Click a lantern-keeper** — blue tiles are movement range, red tiles are weapon range.
- Click a blue tile to move (terrain costs apply), then click a red target.
- Every attack shows a **damage forecast** first: damage, hit %, crit %, counterattack,
  and the terrain bonus protecting the target. Confirm with **Enter** or the STRIKE button.
- **Q** readies the class ability, **E** ends your phase, **Tab** cycles keepers,
  **Esc** backs out, arrows/WASD move the cursor.
- Rout the Murk on all **3 maps** before the turn limit. Wounds half-mend between isles.
  The final map is guarded by the **Umbral Warden**, whose nova punishes clustered units.

## The six keepers

| Keeper | Class | Role |
| --- | --- | --- |
| Bram | Wick Knight | Shield wall. Bulwark: +5 DEF, shields adjacent allies |
| Sella | Lantern Archer | Range 2–3 (4 from a hill). Ember Volley splashes neighbours |
| Odric | Mistcaller | Heavy magic at range 1–2. Chain Spark arcs to a second foe |
| Maren | Tide Lancer | Move 6. Piercing Rush skewers the rank behind |
| Tova | Beacon Keeper | Heals 12 HP at range 1–2. The Murk hunt her first |
| Pip | Gloam Scout | Move 7, 20% crit. Slip Away: strike, then move again |

Terrain matters: Lanternwood gives +2 DEF and +20 evade, hills give +10 hit and
+1 bow range, shrines heal 4 HP a turn, skywater and walls are impassable, and
rope bridges offer no cover at all. Enemy AI scores every reachable tile by
expected damage, hunts the wounded and the healer, and prefers cover.

## Source layout

- `game/src/config.js` — terrain, classes, roster, the three maps
- `game/src/units.js` — unit construction, movement Dijkstra, weapon ranges
- `game/src/combat.js` — forecasts, hit/crit rolls, miss reasons, abilities
- `game/src/ai.js` — enemy phase planning
- `game/src/render.js` — battlefield, vector unit silhouettes, HUD panels
- `game/src/input.js` — mouse + keyboard
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=battle&seed=1`)
- `game/src/audio.js` — synthesised WebAudio blips
- `game/src/main.js` — campaign state and turn flow
- `main.ts` — entry builder: validates, copies `game/` + `screenshots/`, writes `dossier.json`

Payout wallet: `4jHD872LEu2ktDrjx9DgmJ3yGdwe7kuFAt71UfT2vM4U`

MIT licensed. All names, art and code are original.
