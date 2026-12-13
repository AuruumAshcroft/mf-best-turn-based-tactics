// Gloamwick Command — campaign state and turn flow. Owns the state object every
// other module reads, and every legal transition: select, move, forecast, strike,
// enemy phase, map victory, campaign end. Rendering and input live elsewhere.
import { MAPS, terrainCodeAt } from './config.js';
import { buildArmies, movementRange, targetsFrom, unitAt, pathTo } from './units.js';
import { makeRng, resolveAction } from './combat.js';
import { planEnemyAction } from './ai.js';
import { render, STAGE_W, STAGE_H } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import * as sfx from './audio.js';

export function createGame(seed = 1) {
  const state = {
    mapIndex: 0, map: MAPS[0], units: [], turn: 1, totalTurns: 0,
    phase: 'player', mode: 'title', selected: null, forecastTarget: null,
    moveTiles: null, hoverUnit: null, hoverPath: null, cursor: { x: 1, y: 7 },
    abilityMode: false, log: [], floaters: [], banner: null, bannerColor: null,
    unitsLost: 0, enemiesDefeated: 0, stars: 3, uiButtons: [], rng: makeRng(seed),
    carriedHp: null, busy: false, instant: false,
  };

  function log(line) { state.log.push(line); }
  function addFloaters(events) {
    for (const e of events) state.floaters.push({ ...e, born: performance.now(), rise: 0 });
  }
  function alive(side) { return state.units.filter((u) => u.alive && u.side === side); }

  function loadMap(index, carriedHp) {
    state.mapIndex = index;
    state.map = MAPS[index];
    state.units = buildArmies(state.map, carriedHp);
    state.turn = 1; state.phase = 'player'; state.mode = 'idle';
    state.selected = null; state.forecastTarget = null; state.moveTiles = null;
    state.abilityMode = false; state.banner = null; state.floaters = [];
    state.cursor = { x: state.units[0].x, y: state.units[0].y };
    log(`— ${state.map.name} —`);
    log(`Objective: ${state.map.objective}.`);
  }

  function newCampaign() {
    state.unitsLost = 0; state.enemiesDefeated = 0; state.totalTurns = 0;
    state.log = [];
    loadMap(0, null);
    log('The lanterns are lit. Your move, Commander.');
  }

  function select(unit) {
    if (!unit || unit.side !== 'player' || unit.acted || !unit.alive || state.phase !== 'player') return;
    state.selected = unit;
    state.forecastTarget = null;
    state.abilityMode = false;
    state.mode = 'selected';
    state.moveTiles = unit.moved ? new Map() : movementRange(state.map, state.units, unit);
    state.cursor = { x: unit.x, y: unit.y };
    sfx.sfxSelect();
  }

  function deselect() {
    state.selected = null; state.forecastTarget = null; state.moveTiles = null;
    state.abilityMode = false;
    if (state.mode === 'selected' || state.mode === 'targeting' || state.mode === 'forecast') state.mode = 'idle';
  }

  function finishUnit(unit) {
    unit.acted = true;
    deselect();
    checkEnd();
  }

  function checkEnd() {
    if (state.mode === 'victory' || state.mode === 'defeat' || state.mode === 'between') return true;
    const boss = state.units.find((u) => u.boss);
    const foesLeft = alive('enemy').length;
    if (foesLeft === 0 || (boss && !boss.alive)) {
      state.enemiesDefeated += state.map.enemies.length - foesLeft;
      state.totalTurns += state.turn;
      state.stars = state.unitsLost === 0 ? 3 : state.unitsLost <= 2 ? 2 : 1;
      if (state.turn > state.map.turnLimit - 3) state.stars = Math.max(1, state.stars - 1);
      state.mode = state.mapIndex < MAPS.length - 1 ? 'between' : 'victory';
      // Carry HP forward: half the wounds mend between isles.
      state.carriedHp = {};
      for (const u of state.units.filter((u) => u.side === 'player')) {
        state.carriedHp[u.id] = u.alive ? Math.min(u.maxHp, u.hp + Math.ceil((u.maxHp - u.hp) / 2)) : Math.ceil(u.maxHp / 2);
      }
      log(state.mode === 'victory' ? 'The Umbral Warden falls. Dawn returns!' : 'Isle relit!');
      sfx.sfxTurn();
      return true;
    }
    if (alive('player').length === 0 || state.turn > state.map.turnLimit) {
      state.mode = 'defeat';
      log(state.turn > state.map.turnLimit ? 'The turn limit ran out — gloom wins.' : 'Every lantern has gone out.');
      return true;
    }
    return false;
  }

  function tryTarget(unit) {
    const sel = state.selected;
    if (!sel || !unit) return false;
    const targets = targetsFrom(state.units, sel, sel.x, sel.y, state.map);
    if (targets.includes(unit)) {
      state.forecastTarget = unit;
      state.mode = 'forecast';
      sfx.sfxSelect();
      return true;
    }
    return false;
  }

  function clickTile(x, y) {
    if (state.busy || state.phase !== 'player') return;
    if (['title', 'between', 'victory', 'defeat'].includes(state.mode)) return;
    state.cursor = { x, y };
    const clicked = unitAt(state.units, x, y);
    const sel = state.selected;
    if (sel && clicked && clicked !== sel && tryTarget(clicked)) return;
    if (sel && state.mode === 'selected' && !sel.moved && state.moveTiles?.has(x + ',' + y) &&
        !(x === sel.x && y === sel.y)) {
      sel.x = x; sel.y = y; sel.moved = true;
      state.moveTiles = new Map();
      state.hoverPath = null;
      log(`${sel.name} moves to ${state.map.rows[y][x] === 'F' ? 'the Lanternwood' : 'new ground'}.`);
      sfx.sfxMove();
      const targets = targetsFrom(state.units, sel, sel.x, sel.y, state.map);
      state.mode = targets.length ? 'targeting' : 'selected';
      return;
    }
    if (clicked && clicked.side === 'player' && !clicked.acted) { select(clicked); return; }
    if (sel && clicked === sel) { /* stay selected; Wait button ends the unit */ return; }
    if (!clicked) deselect();
  }

  function hoverTile(x, y) {
    state.cursor = { x, y };
    state.hoverUnit = unitAt(state.units, x, y);
    const sel = state.selected;
    if (sel && state.mode === 'selected' && !sel.moved && state.moveTiles?.has(x + ',' + y)) {
      state.hoverPath = pathTo(state.moveTiles, x, y);
    } else state.hoverPath = null;
  }

  function confirmForecast() {
    const sel = state.selected, target = state.forecastTarget;
    if (!sel || !target) return;
    const wasAbility = state.abilityMode;
    const events = resolveAction(state, sel, target, { ability: wasAbility });
    addFloaters(events);
    if (events.some((e) => e.type === 'heal')) sfx.sfxHeal();
    else if (events.some((e) => e.type === 'miss')) sfx.sfxMiss();
    else sfx.sfxHit();
    state.forecastTarget = null;
    state.abilityMode = false;
    if (checkEnd()) return;
    // Pip's Slip Away: strike, then move again.
    if (wasAbility && sel.cls === 'scout' && sel.alive) {
      sel.moved = false;
      state.mode = 'selected';
      state.moveTiles = movementRange(state.map, state.units, sel, 4);
      log('Pip slips away — move again, then Wait.');
      return;
    }
    finishUnit(sel);
  }

  function useAbility() {
    const sel = state.selected;
    if (!sel || sel.acted || state.phase !== 'player') return;
    if (sel.cls === 'knight') {
      addFloaters(resolveAction(state, sel, sel, { ability: true }));
      sfx.sfxHeal();
      finishUnit(sel);
      return;
    }
    state.abilityMode = !state.abilityMode;
    if (state.abilityMode) {
      state.mode = 'targeting';
      log(`${sel.name} readies ${sel.ability}. Choose a target.`);
    } else if (state.mode === 'targeting') {
      state.mode = 'selected';
      if (!sel.moved) state.moveTiles = movementRange(state.map, state.units, sel);
    }
    sfx.sfxSelect();
  }

  function waitUnit() {
    if (state.selected) { log(`${state.selected.name} holds position.`); finishUnit(state.selected); }
  }

  const delay = (ms) => new Promise((r) => setTimeout(r, state.instant ? 0 : ms));

  async function endTurn() {
    if (state.phase !== 'player' || state.busy) return;
    if (['title', 'between', 'victory', 'defeat'].includes(state.mode)) return;
    deselect();
    state.phase = 'enemy';
    state.mode = 'enemy';
    state.banner = 'ENEMY PHASE';
    state.bannerColor = 'rgba(122,31,31,0.94)';
    log('— Enemy phase: the Murk moves —');
    sfx.sfxTurn();
    state.busy = true;
    await delay(900);
    state.banner = null;
    for (const enemy of alive('enemy')) {
      if (!enemy.alive || alive('player').length === 0) break;
      const plan = planEnemyAction(state, enemy);
      enemy.x = plan.moveTo.x; enemy.y = plan.moveTo.y;
      state.cursor = { x: enemy.x, y: enemy.y };
      sfx.sfxMove();
      await delay(420);
      if (plan.target && plan.target.alive) {
        const events = resolveAction(state, enemy, plan.target, { ability: plan.ability });
        addFloaters(events);
        if (events.some((e) => e.type === 'miss')) sfx.sfxMiss(); else sfx.sfxHit();
        await delay(650);
      }
      if (checkEnd()) { state.busy = false; return; }
    }
    state.turn++;
    state.phase = 'player';
    state.mode = 'idle';
    for (const u of state.units) {
      u.acted = false; u.moved = false;
      if (u.side === 'player') u.guarding = false;
      if (u.alive && terrainCodeAt(state.map, u.x, u.y) === 'S') {
        u.hp = Math.min(u.maxHp, u.hp + 4);
        state.floaters.push({ type: 'heal', x: u.x, y: u.y, text: '+4 shrine', born: performance.now(), rise: 0 });
      }
    }
    state.banner = 'PLAYER PHASE';
    state.bannerColor = 'rgba(140,74,20,0.94)';
    log(`— Turn ${state.turn}: your move —`);
    sfx.sfxTurn();
    state.busy = false;
    setTimeout(() => { if (state.banner === 'PLAYER PHASE') state.banner = null; }, state.instant ? 0 : 900);
    checkEnd();
  }

  function pressButton(id) {
    if (id === 'start') newCampaign();
    else if (id === 'restart') {
      if (state.mode === 'victory' && state.mapIndex < MAPS.length - 1) loadMap(state.mapIndex + 1, state.carriedHp);
      else newCampaign();
    } else if (id === 'nextmap') loadMap(state.mapIndex + 1, state.carriedHp);
    else if (id === 'endturn') endTurn();
    else if (id === 'confirm') confirmForecast();
    else if (id === 'cancel') {
      state.forecastTarget = null; state.abilityMode = false;
      state.mode = state.selected ? 'selected' : 'idle';
      if (state.selected && !state.selected.moved) {
        state.moveTiles = movementRange(state.map, state.units, state.selected);
      }
    } else if (id === 'ability') useAbility();
    else if (id === 'wait') waitUnit();
  }

  function cycleUnit() {
    const ready = alive('player').filter((u) => !u.acted);
    if (!ready.length) return;
    const idx = ready.indexOf(state.selected);
    select(ready[(idx + 1) % ready.length]);
  }

  const api = {
    state, newCampaign, loadMap, select, clickTile, hoverTile, confirmForecast,
    useAbility, waitUnit, endTurn, pressButton, cycleUnit, deselect, checkEnd, log,
  };
  return api;
}

function boot() {
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  canvas.width = STAGE_W; canvas.height = STAGE_H;
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 1);
  const game = createGame(seed);
  const { state } = game;
  game.newCampaign();
  state.mode = 'title';
  const shot = params.get('shot');
  if (shot) {
    state.instant = true;
    applyShot(game, shot);
  }
  bindInput(canvas, game);
  window.__gloamwick = game; // headless play-tests drive the real actions through here
  function frame(now) {
    state.floaters = state.floaters.filter((f) => now - f.born < 2600);
    for (const f of state.floaters) f.rise = Math.min(26, (now - f.born) / 60);
    render(ctx, state);
    if (status) status.textContent = `${state.map.name}. Turn ${state.turn}. ${state.phase} phase.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') boot();
