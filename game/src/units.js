// Unit construction and board geometry: who stands where, how far they can walk
// (terrain-cost Dijkstra), and which tiles their weapon can reach.
import { BOARD_W, BOARD_H, PLAYER_CLASSES, ENEMY_CLASSES, ROSTER, terrainAt } from './config.js';

let nextUid = 1;

export function makePlayerUnit(rosterEntry, x, y, carriedHp) {
  const c = PLAYER_CLASSES[rosterEntry.cls];
  return {
    uid: nextUid++, side: 'player', id: rosterEntry.id, name: rosterEntry.name, cls: rosterEntry.cls,
    label: c.label, short: c.short, x, y, hp: carriedHp ?? c.hp, maxHp: c.hp,
    atk: c.atk, def: c.def, move: c.move, range: [...c.range], hit: c.hit, crit: c.crit,
    ability: c.ability, abilityText: c.abilityText, color: c.color, cloak: c.cloak, weapon: c.weapon,
    acted: false, moved: false, guarding: false, level: 1, kills: 0, alive: true, fade: 1,
  };
}

export function makeEnemyUnit(spec, x, y) {
  const c = ENEMY_CLASSES[spec.cls];
  const names = { brute: 'Ghor', shade: 'Vex', hexer: 'Mirel', skitter: 'Chit', warden: 'The Warden' };
  return {
    uid: nextUid++, side: 'enemy', id: spec.cls + '-' + x + '-' + y, name: names[spec.cls] || c.label,
    cls: spec.cls, label: c.label, short: c.short, x, y, hp: c.hp, maxHp: c.hp,
    atk: c.atk, def: c.def, move: c.move, range: [...c.range], hit: c.hit, crit: c.crit,
    ability: c.ability, abilityText: '', color: c.color, cloak: c.cloak, weapon: c.weapon,
    acted: false, moved: false, guarding: false, level: spec.cls === 'warden' ? 5 : 2, kills: 0, alive: true, fade: 1,
    boss: spec.cls === 'warden',
  };
}

export function buildArmies(map, carriedHpById) {
  const players = ROSTER.map((r, i) => {
    const [x, y] = map.playerSpawns[i];
    return makePlayerUnit(r, x, y, carriedHpById?.[r.id]);
  });
  const enemies = map.enemies.map((e) => makeEnemyUnit(e, e.x, e.y));
  return [...players, ...enemies];
}

export const key = (x, y) => x + ',' + y;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs. Enemy-occupied tiles block; allied tiles may be passed
// through but not stopped on. Returns Map key -> {x, y, cost, prev} including the start.
export function movementRange(map, units, unit, movePoints) {
  const budget = movePoints ?? unit.move;
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  best.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD_W || ny >= BOARD_H) continue;
      const t = terrainAt(map, nx, ny);
      if (!t.passable) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      const k = key(nx, ny);
      if (!best.has(k) || best.get(k).cost > cost) {
        const node = { x: nx, y: ny, cost, prev: cur };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  // Cannot stop on an ally.
  for (const [k, node] of [...best]) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

export function pathTo(rangeMap, x, y) {
  const node = rangeMap.get(key(x, y));
  if (!node) return null;
  const path = [];
  let cur = node;
  while (cur) { path.unshift({ x: cur.x, y: cur.y }); cur = cur.prev; }
  return path;
}

// Effective max range: bows on a hill reach one tile farther.
export function effectiveRange(map, unit, fromX = unit.x, fromY = unit.y) {
  let [min, max] = unit.range;
  const code = map.rows[fromY]?.[fromX];
  if (code === 'H' && unit.weapon === 'bow') max += 1;
  return [min, max];
}

export function tilesInAttackRange(map, unit, fromX = unit.x, fromY = unit.y) {
  const [min, max] = effectiveRange(map, unit, fromX, fromY);
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    const d = manhattan(fromX, fromY, x, y);
    if (d >= min && d <= max) tiles.push({ x, y });
  }
  return tiles;
}

export function targetsFrom(units, unit, fromX, fromY, map) {
  const [min, max] = effectiveRange(map, unit, fromX, fromY);
  return units.filter((u) => {
    if (!u.alive || u === unit) return false;
    const d = manhattan(fromX, fromY, u.x, u.y);
    if (d < min || d > max) return false;
    // Healer targets allies; everyone else targets the opposing side.
    if (unit.cls === 'healer') return u.side === unit.side;
    return u.side !== unit.side;
  });
}
