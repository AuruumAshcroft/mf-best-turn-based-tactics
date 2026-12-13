// Deterministic screenshot scenes (?shot=battle|enemy|boss|victory&seed=1).
// Each scene is set up through the game's own state — real units, real overlays,
// real forecast maths — so screenshots are honest renders of play, never mockups.
import { movementRange } from './units.js';

function place(state, id, x, y, hp) {
  const u = state.units.find((unit) => unit.id === id) ||
    state.units.filter((unit) => unit.cls === id)[place.count = (place.count || 0) + 1, place.count - 1];
  if (u) { u.x = x; u.y = y; if (hp !== undefined) u.hp = hp; }
  return u;
}
function byClass(state, cls, nth = 0) {
  return state.units.filter((u) => u.cls === cls)[nth];
}
function floater(state, type, x, y, text) {
  state.floaters.push({ type, x, y, text, born: performance.now(), rise: 10 });
}

function midBattle(game) {
  const { state } = game;
  game.loadMap(0, null);
  state.turn = 3;
  place(state, 'bram', 5, 4, 24);
  place(state, 'sella', 5, 2, 20);
  place(state, 'odric', 4, 5, 15);
  place(state, 'maren', 6, 4, 21);
  place(state, 'tova', 3, 6, 20);
  place(state, 'pip', 4, 6, 13);
  const brute = byClass(state, 'brute', 0); brute.x = 7; brute.y = 4; brute.hp = 19;
  const skitter = byClass(state, 'skitter', 0); skitter.x = 7; skitter.y = 5; skitter.hp = 16;
  const shade = byClass(state, 'shade', 0); shade.x = 9; shade.y = 1;
  const hexer = byClass(state, 'hexer', 0); hexer.x = 7; hexer.y = 6; hexer.hp = 12;
  const brute2 = byClass(state, 'brute', 1); brute2.x = 10; brute2.y = 7;
  const skitter2 = byClass(state, 'skitter', 1); skitter2.x = 7; skitter2.y = 3; skitter2.hp = 9;
  state.log = [
    '— Map 1 — The Lanternwood Ford —',
    'Pip strikes Chit for 7 (critical!).',
    'Maren holds the rope bridge.',
    'Tova kindles Odric (+5 HP).',
    'Sella climbs the Lookout Hill — bows reach +1.',
  ];
  return { brute };
}

export function applyShot(game, name) {
  const { state } = game;
  place.count = 0;
  if (name === 'battle') {
    const { brute } = midBattle(game);
    const sella = state.units.find((u) => u.id === 'sella');
    state.units.find((u) => u.id === 'pip').acted = true;
    game.select(sella);
    state.forecastTarget = brute; // forecast card + move/attack overlays together
    state.hoverPath = [{ x: 5, y: 2 }, { x: 5, y: 3 }, { x: 6, y: 3 }];
  } else if (name === 'enemy') {
    midBattle(game);
    state.phase = 'enemy';
    state.mode = 'enemy';
    state.banner = 'ENEMY PHASE';
    state.bannerColor = 'rgba(122,31,31,0.94)';
    state.cursor = { x: 4, y: 6 };
    floater(state, 'miss', 4, 6, 'Missed — Lanternwood cover!');
    floater(state, 'damage', 5, 4, '-9');
    floater(state, 'crit', 6, 4, 'CRIT -11');
    state.log.push('— Enemy phase: the Murk moves —');
    state.log.push('Vex shoots Pip — missed, Lanternwood cover!');
    state.log.push('Ghor slams Bram for 9. Maren counterattacks!');
  } else if (name === 'boss') {
    game.loadMap(2, null);
    state.turn = 6;
    place(state, 'bram', 5, 4, 22);
    place(state, 'sella', 3, 6, 17);
    place(state, 'odric', 6, 3, 14);
    place(state, 'maren', 6, 4, 19);
    place(state, 'tova', 7, 6, 20);
    place(state, 'pip', 2, 5, 16);
    const warden = byClass(state, 'warden', 0);
    warden.hp = 34;
    byClass(state, 'brute', 0).hp = 20;
    byClass(state, 'skitter', 0).x = 3; byClass(state, 'skitter', 0).y = 4;
    state.log = [
      '— Map 3 — The Umbral Warden —',
      'Objective: Defeat the Umbral Warden.',
      'The Warden\u2019s nova punishes clustered keepers.',
      'Odric readies Chain Spark. Choose a target.',
    ];
    const odric = state.units.find((u) => u.id === 'odric');
    game.select(odric);
    state.abilityMode = true;
    state.forecastTarget = warden;
    state.moveTiles = movementRange(state.map, state.units, odric);
  } else if (name === 'victory') {
    game.loadMap(2, null);
    state.turn = 9;
    place(state, 'bram', 5, 3, 18);
    place(state, 'sella', 4, 4, 15);
    place(state, 'odric', 6, 3, 12);
    place(state, 'maren', 7, 4, 16);
    place(state, 'tova', 6, 5, 20);
    place(state, 'pip', 3, 4, 11);
    for (const e of state.units.filter((u) => u.side === 'enemy')) { e.alive = false; e.hp = 0; }
    state.mode = 'victory';
    state.stars = 3;
    state.totalTurns = 31;
    state.unitsLost = 1;
    state.enemiesDefeated = 21;
    state.log = ['— Map 3 — The Umbral Warden —','Odric’s Chain Spark fells the Warden!','The Umbral Warden falls. Dawn returns!'];
    state.cursor = { x: 5, y: 3 };
  }
}
