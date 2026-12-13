// Enemy phase brain: each Murk unit scores every tile it can reach by the best shot
// it could take from there (expected damage, kill bonus, focus on the wounded),
// prefers cover, and the Warden spends its nova when the party clusters.
import { terrainAt } from './config.js';
import { movementRange, targetsFrom, manhattan } from './units.js';
import { forecastAttack } from './combat.js';

export function planEnemyAction(state, enemy) {
  const { map, units } = state;
  const range = movementRange(map, units, enemy);
  let best = null;
  for (const node of range.values()) {
    const targets = targetsFrom(units, enemy, node.x, node.y, map);
    const cover = terrainAt(map, node.x, node.y);
    let score = (cover.def * 1.2) + (cover.evade * 0.04);
    // Drift toward the nearest lantern-keeper even when nothing is in range yet.
    const players = units.filter((u) => u.alive && u.side === 'player');
    const nearest = Math.min(...players.map((p) => manhattan(node.x, node.y, p.x, p.y)));
    score -= nearest * 1.5;
    let target = null;
    for (const t of targets) {
      const fc = forecastAttack(map, units, enemy, t, { fromX: node.x, fromY: node.y });
      let s = (fc.damage * fc.hit) / 100;
      if (fc.lethal) s += 14;                       // finish the wounded
      if (t.cls === 'healer') s += 5;               // hunt the Beacon Keeper
      if (t.hp <= t.maxHp * 0.4) s += 4;
      if (fc.counter) s -= (fc.counter.damage * fc.counter.hit) / 160;
      if (!target || s > target.score) target = { unit: t, score: s, forecast: fc };
    }
    if (target) score += 20 + target.score;
    if (!best || score > best.score) best = { x: node.x, y: node.y, score, target: target?.unit || null };
  }
  // Warden nova: worth it when two or more keepers would be caught in the blast.
  let ability = false;
  if (enemy.cls === 'warden' && best.target) {
    const caught = units.filter((u) => u.alive && u.side === 'player' &&
      manhattan(u.x, u.y, best.target.x, best.target.y) <= 1).length;
    ability = caught >= 2;
  }
  return { moveTo: { x: best.x, y: best.y }, target: best.target, ability };
}
