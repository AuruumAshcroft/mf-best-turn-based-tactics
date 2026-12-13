// Combat maths and resolution: damage forecasts the player reads before committing,
// hit/crit rolls with named miss reasons, counterattacks, and class abilities.
import { terrainAt, terrainCodeAt } from './config.js';
import { manhattan, unitAt } from './units.js';

// Deterministic seeded RNG so screenshot states and tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function defenseOf(map, units, unit) {
  const t = terrainAt(map, unit.x, unit.y);
  let def = unit.def + (t ? t.def : 0) + (unit.guarding ? 5 : 0);
  // Bram's Bulwark aura: adjacent allies of a guarding knight take less.
  if (unit.side === 'player' && unit.cls !== 'knight') {
    const knight = units.find((u) => u.alive && u.cls === 'knight' && u.guarding &&
      manhattan(u.x, u.y, unit.x, unit.y) === 1);
    if (knight) def += 2;
  }
  return def;
}

export function hitChance(map, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const t = terrainAt(map, defender.x, defender.y);
  let hit = attacker.hit - (t ? t.evade : 0);
  if (terrainCodeAt(map, fromX, fromY) === 'H') hit += 10;
  if (terrainCodeAt(map, defender.x, defender.y) === 'F' && attacker.weapon === 'bow') hit -= 5;
  return Math.max(5, Math.min(100, hit));
}

export function missReason(map, defender) {
  const code = terrainCodeAt(map, defender.x, defender.y);
  if (code === 'F') return 'Missed — Lanternwood cover!';
  if (code === 'H') return 'Missed — high ground!';
  if (code === 'S') return 'Missed — shrine ward!';
  return 'Missed!';
}

// The forecast panel's numbers: exactly what will happen, before the player confirms.
export function forecastAttack(map, units, attacker, defender, opts = {}) {
  const fromX = opts.fromX ?? attacker.x, fromY = opts.fromY ?? attacker.y;
  if (attacker.cls === 'healer' && defender.side === attacker.side) {
    return { heal: Math.min(12, defender.maxHp - defender.hp), hit: 100, crit: 0, counter: null, lethal: false };
  }
  let raw = attacker.atk;
  if (opts.ability && attacker.cls === 'archer') raw = Math.round(raw * 0.6) + 4;
  const damage = Math.max(1, raw - defenseOf(map, units, defender));
  const hit = hitChance(map, attacker, defender, fromX, fromY);
  let counter = null;
  const d = manhattan(defender.x, defender.y, fromX, fromY);
  if (defender.hp - damage > 0 && defender.cls !== 'healer' &&
      d >= defender.range[0] && d <= defender.range[1]) {
    counter = {
      damage: Math.max(1, defender.atk - defenseOf(map, units, attacker)),
      hit: hitChance(map, defender, attacker),
    };
  }
  return {
    damage, hit, crit: attacker.crit, counter,
    lethal: damage >= defender.hp,
    terrainDef: terrainAt(map, defender.x, defender.y)?.def ?? 0,
    terrainName: terrainAt(map, defender.x, defender.y)?.name ?? '',
  };
}

function strike(state, attacker, defender, opts, events) {
  const { map, units, rng } = state;
  const fc = forecastAttack(map, units, attacker, defender, opts);
  if (fc.heal !== undefined) {
    defender.hp = Math.min(defender.maxHp, defender.hp + 12);
    events.push({ type: 'heal', x: defender.x, y: defender.y, text: '+' + fc.heal, unit: defender });
    state.log.push(`${attacker.name} kindles ${defender.name}'s lantern (+${fc.heal} HP).`);
    return;
  }
  const roll = rng() * 100;
  if (roll > fc.hit) {
    events.push({ type: 'miss', x: defender.x, y: defender.y, text: missReason(map, defender), unit: defender });
    state.log.push(`${attacker.name} attacks ${defender.name} — ${missReason(map, defender).toLowerCase()}`);
    return;
  }
  const crit = rng() * 100 < fc.crit;
  const dmg = crit ? Math.round(fc.damage * 1.6) : fc.damage;
  defender.hp -= dmg;
  events.push({ type: crit ? 'crit' : 'damage', x: defender.x, y: defender.y, text: (crit ? 'CRIT ' : '') + '-' + dmg, unit: defender });
  state.log.push(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (critical!)' : ''}.`);
  if (defender.hp <= 0) {
    defender.hp = 0; defender.alive = false;
    attacker.kills++;
    if (attacker.kills >= 2 && attacker.level < 5) { attacker.level++; attacker.atk += 1; }
    events.push({ type: 'death', x: defender.x, y: defender.y, text: 'FALLEN', unit: defender });
    state.log.push(`${defender.name} (${defender.label}) has fallen.`);
    if (defender.side === 'player') state.unitsLost++;
  }
}

// Resolve one full action (attack / heal / ability) plus counterattack. Returns floaters.
export function resolveAction(state, attacker, defender, opts = {}) {
  const events = [];
  const { map, units } = state;
  if (opts.ability && attacker.cls === 'knight') {
    attacker.guarding = true;
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + 3);
    events.push({ type: 'heal', x: attacker.x, y: attacker.y, text: 'BULWARK +3', unit: attacker });
    state.log.push(`${attacker.name} raises Bulwark (+5 DEF, allies shielded).`);
    return events;
  }
  strike(state, attacker, defender, opts, events);
  // Ability riders.
  if (opts.ability && defender.alive !== undefined) {
    if (attacker.cls === 'archer') {
      for (const u of units.filter((e) => e.alive && e.side !== attacker.side && e !== defender &&
          manhattan(e.x, e.y, defender.x, defender.y) === 1)) {
        strike(state, attacker, u, { ability: true }, events);
      }
    } else if (attacker.cls === 'mage') {
      const others = units.filter((e) => e.alive && e.side !== attacker.side && e !== defender)
        .sort((a, b) => manhattan(a.x, a.y, defender.x, defender.y) - manhattan(b.x, b.y, defender.x, defender.y));
      if (others[0]) {
        state.log.push('Chain Spark arcs onward!');
        strike(state, attacker, others[0], { ability: true }, events);
      }
    } else if (attacker.cls === 'lancer') {
      const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
      const behind = unitAt(units, defender.x + dx, defender.y + dy);
      if (behind && behind.side !== attacker.side) {
        state.log.push('Piercing Rush skewers the rank behind!');
        strike(state, attacker, behind, {}, events);
      }
    } else if (attacker.cls === 'warden') {
      for (const u of units.filter((e) => e.alive && e.side !== attacker.side && e !== defender &&
          manhattan(e.x, e.y, defender.x, defender.y) <= 1)) {
        strike(state, attacker, u, { ability: true }, events);
      }
    }
  }
  // Counterattack if the defender survived and can reach.
  if (defender.alive && defender.side !== attacker.side && defender.cls !== 'healer') {
    const d = manhattan(defender.x, defender.y, attacker.x, attacker.y);
    if (d >= defender.range[0] && d <= defender.range[1] && attacker.alive) {
      state.log.push(`${defender.name} counterattacks!`);
      strike(state, defender, attacker, {}, events);
    }
  }
  return events;
}
