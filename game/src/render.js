// All drawing: the dusk sky-island battlefield, vector unit silhouettes per class,
// range overlays that never hide the board, forecast card, roster, legend and log.
// Canvas is a fixed 1280x720 stage so screenshots read identically everywhere.
import { BOARD_W, BOARD_H, TILE, BOARD_X, BOARD_Y, TERRAIN, terrainCodeAt } from './config.js';
import { key, tilesInAttackRange } from './units.js';
import { forecastAttack } from './combat.js';

export const STAGE_W = 1280;
export const STAGE_H = 720;
const PANEL_X = 728;
const PANEL_W = 536;

const INK = '#f4ead2';
const GOLD = '#ffd166';
const PANEL_BG = 'rgba(16,20,38,0.92)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL_BG; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(title, x + 14, y + 9);
  }
}
function text(ctx, str, x, y, size, color = INK, bold = false, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
}

const TILE_COLORS = {
  '.': ['#3d7a52', '#35704a'], F: ['#2c5f43', '#26553c'], H: ['#8a7a4a', '#7d6e42'],
  W: ['#2a6f97', '#256586'], '#': ['#5a5f6e', '#4f5462'], S: ['#6b7a4a', '#617044'],
  B: ['#8a6238', '#7d5830'], R: ['#9c8a62', '#8f7d58'],
};

function drawTerrainTile(ctx, code, x, y, px, py) {
  const [a, b] = TILE_COLORS[code] || TILE_COLORS['.'];
  ctx.fillStyle = (x + y) % 2 ? a : b;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.save();
  ctx.translate(px + TILE / 2, py + TILE / 2);
  if (code === 'F') {
    for (const [ox, oy, s] of [[-14, 6, 1], [12, 8, 0.85], [0, -8, 1.1]]) {
      ctx.fillStyle = '#173d28';
      ctx.beginPath(); ctx.moveTo(ox, oy - 20 * s); ctx.lineTo(ox - 12 * s, oy + 10 * s); ctx.lineTo(ox + 12 * s, oy + 10 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(ox, oy - 2 * s, 2.6, 0, 7); ctx.fill();
    }
  } else if (code === 'H') {
    ctx.strokeStyle = '#5e5028'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const oy of [-8, 6]) {
      ctx.beginPath(); ctx.moveTo(-18, oy + 8); ctx.lineTo(0, oy - 8); ctx.lineTo(18, oy + 8); ctx.stroke();
    }
  } else if (code === 'W') {
    ctx.strokeStyle = 'rgba(190,235,255,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const oy of [-12, 2, 16]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = -20 + i * 10, wy = oy + (i % 2 ? -3 : 3);
        i ? ctx.lineTo(wx, wy) : ctx.moveTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (code === '#') {
    ctx.fillStyle = '#767c8c'; ctx.fillRect(-24, -20, 48, 40);
    ctx.strokeStyle = '#3c404c'; ctx.lineWidth = 2.5;
    ctx.strokeRect(-24, -20, 48, 40);
    ctx.beginPath(); ctx.moveTo(-24, -7); ctx.lineTo(24, -7); ctx.moveTo(-24, 7); ctx.lineTo(24, 7);
    ctx.moveTo(-8, -20); ctx.lineTo(-8, -7); ctx.moveTo(10, -7); ctx.lineTo(10, 7); ctx.moveTo(-12, 7); ctx.lineTo(-12, 20); ctx.stroke();
  } else if (code === 'S') {
    ctx.fillStyle = '#4a3a20'; ctx.fillRect(-3, -2, 6, 22);
    ctx.fillStyle = '#ffe9a3'; rr(ctx, -11, -24, 22, 24, 5); ctx.fill();
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(0, -12, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,163,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -12, 17, 0, 7); ctx.stroke();
  } else if (code === 'B') {
    ctx.fillStyle = '#a97a44';
    for (let i = 0; i < 4; i++) ctx.fillRect(-26, -22 + i * 13, 52, 9);
    ctx.strokeStyle = '#5e4020'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(-26, 24); ctx.moveTo(26, -24); ctx.lineTo(26, 24); ctx.stroke();
  } else if (code === 'R') {
    ctx.fillStyle = 'rgba(70,58,36,0.55)';
    for (const [ox, oy] of [[-14, -12], [8, -16], [-4, 2], [16, 10], [-16, 14]]) {
      ctx.beginPath(); ctx.ellipse(ox, oy, 7, 4.5, 0.4, 0, 7); ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(20,60,35,0.5)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const ox of [-16, 4, 18]) {
      ctx.beginPath(); ctx.moveTo(ox, 16); ctx.lineTo(ox - 3, 6); ctx.moveTo(ox + 5, 16); ctx.lineTo(ox + 8, 7); ctx.stroke();
    }
  }
  ctx.restore();
}

// Distinct silhouette per weapon/class — readable at contact-sheet size.
function drawUnitFigure(ctx, u, cx, cy, scale = 1) {
  const s = scale * (u.boss ? 1.28 : 1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (u.fade < 1) ctx.globalAlpha = Math.max(0, u.fade);
  // ground shadow + side ring
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 21, 19, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? GOLD : '#ff5a4e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 21, 19, 6.5, 0, 0, 7); ctx.stroke();
  if (u.side === 'enemy') { // spiked ring marks the Murk
    ctx.fillStyle = '#ff5a4e';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 20, sy = 21 + Math.sin(a) * 7;
      ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx - 3, sy + 2); ctx.lineTo(sx + 3, sy + 2); ctx.closePath(); ctx.fill();
    }
  }
  // cloak body
  ctx.fillStyle = u.cloak;
  ctx.beginPath();
  ctx.moveTo(0, -14); ctx.lineTo(14, 20); ctx.lineTo(-14, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = u.color;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(7, 20); ctx.lineTo(-7, 20); ctx.closePath(); ctx.fill();
  // head + headgear
  ctx.fillStyle = u.side === 'player' ? '#f2c99a' : '#9aa38e';
  ctx.beginPath(); ctx.arc(0, -18, 8.5, 0, 7); ctx.fill();
  if (u.weapon === 'shield') { // helm with crest
    ctx.fillStyle = '#c9ced6'; ctx.beginPath(); ctx.arc(0, -20, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e05a4e'; ctx.fillRect(-2.5, -34, 5, 10);
  } else if (u.weapon === 'staff') { // pointed hat
    ctx.fillStyle = u.cloak;
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(12, -20); ctx.lineTo(-12, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -40, 3, 0, 7); ctx.fill();
  } else if (u.weapon === 'cross') { // hood + halo ring
    ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -30, 10, 3.5, 0, 0, 7); ctx.stroke();
  } else if (u.boss) { // horned crown
    ctx.fillStyle = '#2b0a1e';
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 6, -24); ctx.lineTo(dir * 18, -38); ctx.lineTo(dir * 13, -20); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(0, -27, 4, 0, 7); ctx.fill();
  } else if (u.weapon === 'bow') { // hood point
    ctx.fillStyle = u.cloak;
    ctx.beginPath(); ctx.moveTo(2, -34); ctx.lineTo(11, -18); ctx.lineTo(-11, -18); ctx.closePath(); ctx.fill();
  }
  // eyes
  ctx.fillStyle = '#1a1a22';
  ctx.beginPath(); ctx.arc(-3.2, -18, 1.5, 0, 7); ctx.arc(3.2, -18, 1.5, 0, 7); ctx.fill();
  // weapon, drawn big on the right side
  ctx.lineCap = 'round';
  if (u.weapon === 'shield') {
    ctx.fillStyle = '#dfe5ee'; ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(12, -12); ctx.lineTo(26, -8); ctx.lineTo(26, 8); ctx.lineTo(19, 20); ctx.lineTo(12, 8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(19, 2, 4.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(-24, -18); ctx.stroke();
  } else if (u.weapon === 'bow') {
    ctx.strokeStyle = '#7a4a20'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(16, -2, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 1.8;
    const bx = 16 + Math.cos(1.25) * 17, by = Math.sin(1.25) * 17;
    ctx.beginPath(); ctx.moveTo(bx, -2 - by); ctx.lineTo(10, -2); ctx.lineTo(bx, -2 + by); ctx.stroke();
    ctx.strokeStyle = '#dfe5ee'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(30, -2); ctx.stroke();
  } else if (u.weapon === 'staff') {
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(16, 20); ctx.lineTo(20, -26); ctx.stroke();
    ctx.fillStyle = u.side === 'player' ? '#c9a7ff' : '#8e6cc8';
    ctx.beginPath(); ctx.arc(20, -31, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  } else if (u.weapon === 'spear') {
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(10, 22); ctx.lineTo(24, -30); ctx.stroke();
    ctx.fillStyle = '#dfe5ee';
    ctx.beginPath(); ctx.moveTo(24, -42); ctx.lineTo(29, -28); ctx.lineTo(19, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5ec8e8';
    ctx.beginPath(); ctx.moveTo(22, -26); ctx.lineTo(30, -18); ctx.lineTo(20, -18); ctx.closePath(); ctx.fill();
  } else if (u.weapon === 'cross') {
    ctx.fillStyle = '#ffe9a3'; ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 2;
    ctx.fillRect(17, -26, 6, 26); ctx.fillRect(10, -19, 20, 6);
    ctx.strokeRect(17, -26, 6, 26); ctx.strokeRect(10, -19, 20, 6);
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(20, -16, 3.4, 0, 7); ctx.fill();
  } else if (u.weapon === 'dagger') {
    ctx.strokeStyle = '#dfe5ee'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(12, 4); ctx.lineTo(27, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-24, -6); ctx.stroke();
  } else if (u.weapon === 'club') {
    ctx.strokeStyle = '#5e4020'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(26, -20); ctx.stroke();
    ctx.fillStyle = '#7a5830'; ctx.beginPath(); ctx.arc(27, -23, 8, 0, 7); ctx.fill();
  } else if (u.weapon === 'claw') {
    ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 3.5;
    for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(dir * 12, 2 + i * 5); ctx.lineTo(dir * 25, -4 + i * 6); ctx.stroke();
    }
  } else if (u.weapon === 'cannon') {
    ctx.fillStyle = '#3c2a3a'; ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 2.5;
    rr(ctx, 12, -14, 24, 15, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(36, -6, 5, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, u, state) {
  const px = BOARD_X + u.x * TILE, py = BOARD_Y + u.y * TILE;
  const dimmed = u.side === 'player' && u.acted && state.phase === 'player';
  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.45;
  drawUnitFigure(ctx, u, px + TILE / 2, py + TILE / 2 + 4, 0.92);
  ctx.restore();
  // HP bar + level pip + name — always legible
  const bw = 46, bx = px + (TILE - bw) / 2, by = py + 2;
  ctx.fillStyle = 'rgba(8,10,20,0.85)'; rr(ctx, bx - 2, by - 2, bw + 4, 11, 4); ctx.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#5ee08a' : frac > 0.25 ? '#ffd166' : '#ff5a4e';
  if (frac > 0) { rr(ctx, bx, by, bw * frac, 7, 3); ctx.fill(); }
  ctx.fillStyle = u.side === 'player' ? GOLD : '#ff8a7a';
  ctx.beginPath(); ctx.arc(px + 9, py + TILE - 9, 8, 0, 7); ctx.fill();
  text(ctx, String(u.level), px + 9, py + TILE - 15, 11, '#141824', true, 'center');
  ctx.font = 'bold 11px Verdana, sans-serif';
  const nw = ctx.measureText(u.name).width + 8;
  ctx.fillStyle = 'rgba(8,10,20,0.72)'; rr(ctx, px + TILE - nw - 2, py + TILE - 16, nw, 14, 4); ctx.fill();
  text(ctx, u.name, px + TILE - nw / 2 - 2, py + TILE - 14.5, 11, INK, true, 'center');
  if (u.guarding) text(ctx, 'GUARD', px + TILE / 2, py + 13, 10, GOLD, true, 'center');
}

function drawBoard(ctx, state) {
  const { map } = state;
  // island slab under the board
  ctx.fillStyle = '#241a33'; rr(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_W * TILE + 16, BOARD_H * TILE + 22, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    drawTerrainTile(ctx, terrainCodeAt(map, x, y), x, y, BOARD_X + x * TILE, BOARD_Y + y * TILE);
  }
  // grid lines
  ctx.strokeStyle = 'rgba(10,14,24,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= BOARD_W; x++) { ctx.moveTo(BOARD_X + x * TILE, BOARD_Y); ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + BOARD_H * TILE); }
  for (let y = 0; y <= BOARD_H; y++) { ctx.moveTo(BOARD_X, BOARD_Y + y * TILE); ctx.lineTo(BOARD_X + BOARD_W * TILE, BOARD_Y + y * TILE); }
  ctx.stroke();

  const sel = state.selected;
  // movement overlay (blue, translucent — board stays visible)
  if (sel && state.moveTiles && state.mode === 'selected') {
    for (const node of state.moveTiles.values()) {
      if (node.x === sel.x && node.y === sel.y) continue;
      const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(64,156,255,0.34)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(160,210,255,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    }
    // attack reach from current tile (red rim) so range reads before moving
    for (const t of tilesInAttackRange(map, sel)) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = 'rgba(255,70,60,0.15)'; ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
      ctx.strokeStyle = 'rgba(255,120,110,0.95)'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
    }
  }
  if (state.mode === 'targeting' && sel) {
    for (const t of tilesInAttackRange(map, sel)) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = 'rgba(255,70,60,0.20)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(255,120,110,0.95)'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  // hover path preview
  if (state.hoverPath && state.hoverPath.length > 1) {
    ctx.fillStyle = '#ffffff';
    for (const p of state.hoverPath) {
      ctx.beginPath(); ctx.arc(BOARD_X + p.x * TILE + TILE / 2, BOARD_Y + p.y * TILE + TILE / 2, 5, 0, 7); ctx.fill();
    }
  }
  // cursor + selection
  if (state.cursor) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + state.cursor.x * TILE + 1.5, BOARD_Y + state.cursor.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
  if (sel && sel.alive) {
    const px = BOARD_X + sel.x * TILE, py = BOARD_Y + sel.y * TILE;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(px + TILE / 2 - 9, py - 2); ctx.lineTo(px + TILE / 2 + 9, py - 2); ctx.lineTo(px + TILE / 2, py + 9); ctx.closePath(); ctx.fill();
  }
  if (state.forecastTarget?.alive) {
    const t = state.forecastTarget;
    const cx = BOARD_X + t.x * TILE + TILE / 2, cy = BOARD_Y + t.y * TILE + TILE / 2;
    ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 25, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy); ctx.lineTo(cx - 18, cy); ctx.moveTo(cx + 18, cy); ctx.lineTo(cx + 32, cy);
    ctx.moveTo(cx, cy - 32); ctx.lineTo(cx, cy - 18); ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy + 32);
    ctx.stroke();
  }
  for (const u of state.units.filter((u) => u.alive)) drawUnit(ctx, u, state);
  // floaters: damage numbers, miss reasons
  state.floaters.forEach((f, fi) => {
    const stack = state.floaters.slice(0, fi).filter((o) => Math.abs(o.x - f.x) <= 1 && Math.abs(o.y - f.y) <= 1).length;
    const cx = BOARD_X + f.x * TILE + TILE / 2;
    const cy = BOARD_Y + f.y * TILE - 6 - (f.rise || 0) - stack * 30;
    ctx.font = `bold ${f.type === 'miss' ? 19 : 26}px Verdana, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,10,20,0.92)';
    ctx.strokeText(f.text, cx, cy);
    ctx.fillStyle = f.type === 'heal' ? '#5ee08a' : f.type === 'miss' ? '#bfe3ff' : f.type === 'crit' ? '#ffd166' : '#ff6b5e';
    ctx.fillText(f.text, cx, cy);
  });
}

function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  state.uiButtons.push({ id, x, y, w, h });
  ctx.fillStyle = opts.primary ? '#b5541e' : 'rgba(52,60,92,0.95)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.primary ? GOLD : 'rgba(244,234,210,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - 10, opts.size || 17, '#ffffff', true, 'center');
}

function unitCard(ctx, state, x, y, w) {
  const sel = state.selected;
  const hover = state.hoverUnit;
  const focus = state.forecastTarget && sel ? null : (sel || hover);
  if (state.forecastTarget && sel) {
    const atk = sel, def = state.forecastTarget;
    const fc = forecastAttack(state.map, state.units, atk, def, { ability: state.abilityMode });
    panel(ctx, x, y, w, 212, state.abilityMode ? `FORECAST — ${atk.ability.toUpperCase()}` : 'DAMAGE FORECAST');
    drawUnitFigure(ctx, atk, x + 84, y + 84, 1.05);
    drawUnitFigure(ctx, def, x + w - 84, y + 84, 1.05);
    text(ctx, atk.name, x + 84, y + 124, 16, GOLD, true, 'center');
    text(ctx, atk.label, x + 84, y + 144, 13, INK, false, 'center');
    text(ctx, `HP ${atk.hp}/${atk.maxHp}`, x + 84, y + 158, 12, '#9fb7a8', true, 'center');
    text(ctx, def.name, x + w - 84, y + 124, 16, '#ff8a7a', true, 'center');
    text(ctx, def.label, x + w - 84, y + 144, 13, INK, false, 'center');
    text(ctx, `HP ${def.hp}/${def.maxHp}`, x + w - 84, y + 158, 12, '#9fb7a8', true, 'center');
    text(ctx, 'VS', x + w / 2, y + 62, 24, GOLD, true, 'center');
    if (fc.heal !== undefined) {
      text(ctx, `Heal +${fc.heal} HP`, x + w / 2, y + 96, 22, '#5ee08a', true, 'center');
      text(ctx, 'No counterattack', x + w / 2, y + 124, 14, INK, false, 'center');
    } else {
      text(ctx, `${fc.damage} dmg  ·  ${fc.hit}% hit  ·  ${fc.crit}% crit`, x + w / 2, y + 92, 20, '#ffffff', true, 'center');
      text(ctx, fc.lethal ? 'LETHAL — target falls!' : `Leaves ${def.name} at ${def.hp - fc.damage} HP`,
        x + w / 2, y + 118, 14, fc.lethal ? '#ff6b5e' : INK, fc.lethal, 'center');
      text(ctx, fc.counter ? `Counter: ${fc.counter.damage} dmg at ${fc.counter.hit}%` : 'No counterattack',
        x + w / 2, y + 138, 14, fc.counter ? '#ffb199' : '#9fb7a8', false, 'center');
      if (fc.terrainDef) text(ctx, `${fc.terrainName}: +${fc.terrainDef} DEF`, x + w / 2, y + 158, 13, '#bfe3ff', false, 'center');
    }
    // HP ghost bars under each duellist: green = HP kept, red ghost = HP this
    // strike (right) or the counterattack (left) would remove. Heal shows +green.
    const ghostBar = (cx, unit, delta) => {
      const bw = 118, bx = cx - bw / 2, by = y + 110;
      ctx.fillStyle = 'rgba(8,10,20,0.9)'; rr(ctx, bx - 2, by - 2, bw + 4, 12, 5); ctx.fill();
      const cur = Math.max(0, unit.hp / unit.maxHp);
      const after = Math.max(0, Math.min(1, (unit.hp + delta) / unit.maxHp));
      ctx.fillStyle = '#5ee08a'; rr(ctx, bx, by, bw * Math.min(cur, after), 8, 4); ctx.fill();
      if (delta < 0 && cur > after) {
        ctx.fillStyle = 'rgba(255,70,60,0.95)';
        ctx.fillRect(bx + bw * after, by, bw * (cur - after), 8);
      } else if (delta > 0 && after > cur) {
        ctx.fillStyle = 'rgba(160,255,190,0.95)';
        ctx.fillRect(bx + bw * cur, by, bw * (after - cur), 8);
      }
    };
    if (fc.heal !== undefined) { ghostBar(x + 84, atk, 0); ghostBar(x + w - 84, def, fc.heal); }
    else {
      ghostBar(x + 84, atk, fc.counter ? -fc.counter.damage : 0);
      ghostBar(x + w - 84, def, -fc.damage);
    }
    button(ctx, state, 'confirm', x + 90, y + 172, 160, 34, 'STRIKE  (Enter)', { primary: true, size: 15 });
    button(ctx, state, 'cancel', x + w - 250, y + 172, 160, 34, 'Back  (Esc)', { size: 15 });
    return;
  }
  if (!focus) {
    panel(ctx, x, y, w, 212, state.phase === 'enemy' ? 'THE MURK MOVES' : 'COMMAND');
    text(ctx, state.phase === 'enemy' ? 'The Murk hunts the wounded and the healer…' : 'Click a lantern-keeper to command them.', x + 16, y + 40, 17, INK);
    text(ctx, 'Blue tiles = movement.  Red tiles = weapon range.', x + 16, y + 70, 15, '#bfe3ff');
    text(ctx, 'Hover any unit or tile to inspect it.', x + 16, y + 96, 15, INK);
    text(ctx, 'Rout every Murk before the turn limit runs out.', x + 16, y + 122, 15, GOLD);
    if (state.phase === 'player') button(ctx, state, 'endturn', x + 16, y + 156, 220, 40, 'END TURN  (E)', { primary: true });
    return;
  }
  const u = focus;
  panel(ctx, x, y, w, 212, u.side === 'player' ? 'LANTERN-KEEPER' : 'MURK HOST');
  drawUnitFigure(ctx, u, x + 56, y + 92, 1.15);
  text(ctx, `${u.name} — ${u.label}`, x + 112, y + 36, 21, u.side === 'player' ? GOLD : '#ff8a7a', true);
  text(ctx, `HP ${u.hp}/${u.maxHp}    ATK ${u.atk}    DEF ${u.def}    MOVE ${u.move}`, x + 112, y + 66, 16, INK, true);
  text(ctx, `Range ${u.range[0]}–${u.range[1]}    Hit ${u.hit}%    Crit ${u.crit}%    Lv ${u.level}`, x + 112, y + 90, 15, INK);
  const code = terrainCodeAt(state.map, u.x, u.y);
  text(ctx, `Standing on ${TERRAIN[code].name}: ${TERRAIN[code].blurb}`, x + 16, y + 122, 13.5, '#bfe3ff');
  if (u.abilityText) {
    text(ctx, `${u.ability} (Q): ${u.abilityText}`, x + 16, y + 142, 13, '#e8dcc0');
  }
  if (state.phase === 'player' && sel && sel.side === 'player' && !sel.acted) {
    if (state.mode === 'selected') {
      text(ctx, sel.moved ? 'Now click a red target, or Wait.' : 'Click a blue tile to move.', x + 16, y + 164, 14, GOLD, true);
      button(ctx, state, 'ability', x + w - 336, y + 168, 150, 36, `${sel.ability} (Q)`, { size: 14 });
      button(ctx, state, 'wait', x + w - 172, y + 168, 156, 36, 'Wait', { size: 15 });
    } else if (state.mode === 'targeting') {
      text(ctx, 'Click a highlighted target to preview damage.', x + 16, y + 170, 15, GOLD, true);
      button(ctx, state, 'cancel', x + w - 172, y + 168, 156, 36, 'Back (Esc)', { size: 15 });
    }
  }
}

function rosterStrip(ctx, state, x, y, w) {
  panel(ctx, x, y, w, 92, 'TURN ORDER — lantern-keepers (dim = already acted)');
  const players = state.units.filter((u) => u.side === 'player');
  players.forEach((u, i) => {
    const cx = x + 52 + i * 86;
    ctx.save();
    if (!u.alive || u.acted) ctx.globalAlpha = 0.35;
    drawUnitFigure(ctx, u, cx, y + 52, 0.62);
    ctx.restore();
    text(ctx, u.alive ? u.name : 'FALLEN', cx, y + 74, 12, u.alive ? INK : '#ff6b5e', true, 'center');
    if (state.selected === u) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; rr(ctx, cx - 38, y + 26, 76, 62, 8); ctx.stroke(); }
  });
  const foes = state.units.filter((u) => u.side === 'enemy' && u.alive).length;
  text(ctx, `Murk remaining: ${foes}`, x + w - 14, y + 9, 14, '#ff8a7a', true, 'right');
}

function legend(ctx, state, x, y, w) {
  panel(ctx, x, y, w, 104, 'TERRAIN LEGEND');
  const items = [
    ['F', 'Lanternwood +2 DEF, +20 evade'], ['H', 'Hill +10 hit, bows +1 range'],
    ['S', 'Shrine heals 4, +2 DEF'], ['W', 'Skywater impassable'],
    ['B', 'Bridge — no cover'], ['#', 'Wall impassable'],
  ];
  items.forEach(([code, label], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const ix = x + 14 + col * (w / 2), iy = y + 34 + row * 23;
    ctx.fillStyle = TILE_COLORS[code][0]; rr(ctx, ix, iy, 20, 20, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, label, ix + 27, iy + 3, 13.5, INK);
  });
}

function logPanel(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, 'BATTLE LOG');
  const lines = state.log.slice(-7);
  lines.forEach((line, i) => text(ctx, line, x + 14, y + 34 + i * 19, 13.5, i === lines.length - 1 ? '#ffffff' : '#c9c2ab'));
}

function topBar(ctx, state) {
  ctx.fillStyle = 'rgba(12,14,28,0.94)'; ctx.fillRect(0, 0, STAGE_W, 72);
  ctx.fillStyle = GOLD; ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('GLOAMWICK COMMAND', 16, 8);
  text(ctx, state.map.name, 16, 42, 14, '#c9c2ab');
  text(ctx, `Objective: ${state.map.objective}  ·  Turn ${state.turn}/${state.map.turnLimit}`,
    STAGE_W / 2, 14, 19, '#ffffff', true, 'center');
  // phase strip
  const phases = [['player', 'PLAYER PHASE'], ['enemy', 'ENEMY PHASE']];
  phases.forEach(([id, label], i) => {
    const px = 872 + i * 196, active = state.phase === id;
    ctx.fillStyle = active ? (id === 'player' ? '#b5541e' : '#7a1f1f') : 'rgba(52,60,92,0.7)';
    rr(ctx, px, 36, 184, 30, 8); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(244,234,210,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, (active ? '▶ ' : '') + label, px + 92, 42, 15, active ? '#ffffff' : '#9aa3b8', true, 'center');
  });
  if (state.phase === 'player' && state.mode !== 'title') {
    button(ctx, state, 'endturn', 1072, 4, 192, 28, 'END TURN (E)', { primary: true, size: 14 });
  }
}

function banner(ctx, state) {
  if (!state.banner) return;
  const y = BOARD_Y + 14;
  ctx.fillStyle = state.bannerColor || 'rgba(122,31,31,0.92)';
  rr(ctx, BOARD_X + 110, y, BOARD_W * TILE - 220, 72, 14); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.banner, BOARD_X + (BOARD_W * TILE) / 2, y + 38);
}

function star(ctx, cx, cy, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? GOLD : 'rgba(120,128,150,0.5)';
  ctx.fill();
  ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 2; ctx.stroke();
}

function endScreen(ctx, state) {
  const win = state.mode === 'victory';
  ctx.fillStyle = 'rgba(8,10,22,0.72)'; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 640, h = 430, x = (STAGE_W - w) / 2, y = 130;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = win ? GOLD : '#ff6b5e';
  ctx.font = 'bold 58px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(win ? 'VICTORY' : 'THE LANTERNS FALL', STAGE_W / 2, y + 26);
  text(ctx, win ? 'The Murk breaks. The sky-isles glow again.' : 'The gloom takes this isle… this time.',
    STAGE_W / 2, y + 100, 18, INK, false, 'center');
  if (win) for (let i = 0; i < 3; i++) star(ctx, STAGE_W / 2 - 90 + i * 90, y + 168, 38, i < state.stars);
  const rows = [
    ['Maps cleared', `${state.mapIndex + (win ? 1 : 0)} of 3`],
    ['Turns taken', String(state.totalTurns)],
    ['Lantern-keepers lost', String(state.unitsLost)],
    ['Murk defeated', String(state.enemiesDefeated)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 110, y + 226 + i * 34, 18, '#c9c2ab');
    text(ctx, v, x + w - 110, y + 226 + i * 34, 18, '#ffffff', true, 'right');
  });
  button(ctx, state, 'restart', STAGE_W / 2 - 140, y + h - 62, 280, 46,
    win && state.mapIndex < 2 ? 'NEXT MAP  (Enter)' : 'PLAY AGAIN  (Enter)', { primary: true, size: 17 });
}

function titleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,22,0.66)'; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 760, h = 500, x = (STAGE_W - w) / 2, y = 100;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = GOLD; ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('GLOAMWICK COMMAND', STAGE_W / 2, y + 24);
  text(ctx, 'Six lantern-keepers. Three sky-isles. One rising gloom.', STAGE_W / 2, y + 92, 18, INK, false, 'center');
  const lines = [
    'Click a keeper — blue tiles move, red tiles strike.',
    'Every attack shows its damage forecast before you commit.',
    'Forests and shrines protect; hills extend bows; bridges expose.',
    'Q unleashes each class ability. E ends your phase.',
    'Rout the Murk on all 3 maps. Defeat the Umbral Warden.',
  ];
  lines.forEach((l, i) => text(ctx, l, STAGE_W / 2, y + 140 + i * 32, 17, '#e8dcc0', false, 'center'));
  state.units.filter((u) => u.side === 'player').forEach((u, i) => {
    drawUnitFigure(ctx, u, x + 110 + i * 108, y + 352, 0.95);
    text(ctx, u.label.replace('Lantern ', '').replace('Beacon ', ''), x + 110 + i * 108, y + 386, 13, GOLD, true, 'center');
  });
  button(ctx, state, 'start', STAGE_W / 2 - 150, y + h - 66, 300, 48, 'BEGIN THE WATCH  (Enter)', { primary: true, size: 17 });
}

function betweenScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,22,0.7)'; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 620, h = 380, x = (STAGE_W - w) / 2, y = 150;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = GOLD; ctx.font = 'bold 42px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('ISLE RELIT', STAGE_W / 2, y + 24);
  text(ctx, 'Wounds half-mend by lantern light. The gloom thickens ahead…', STAGE_W / 2, y + 84, 17, INK, false, 'center');
  state.units.filter((u) => u.side === 'player').forEach((u, i) => {
    const cx = x + 70 + i * 96;
    ctx.save(); if (!u.alive) ctx.globalAlpha = 0.3;
    drawUnitFigure(ctx, u, cx, y + 168, 0.85); ctx.restore();
    text(ctx, u.name, cx, y + 202, 14, GOLD, true, 'center');
    text(ctx, u.alive ? `HP ${u.hp}/${u.maxHp}` : 'FALLEN', cx, y + 224, 13, INK, false, 'center');
  });
  button(ctx, state, 'nextmap', STAGE_W / 2 - 140, y + h - 66, 280, 46, 'NEXT MAP  (Enter)', { primary: true, size: 17 });
}

export function render(ctx, state) {
  state.uiButtons = [];
  // dusk sky backdrop with drifting lantern motes
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, '#1b2142'); grad.addColorStop(0.55, '#2c2a52'); grad.addColorStop(1, '#40284a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  for (let i = 0; i < 46; i++) {
    const mx = (i * 173) % STAGE_W, my = (i * 97) % STAGE_H;
    ctx.beginPath(); ctx.arc(mx, my, i % 5 === 0 ? 2.4 : 1.3, 0, 7); ctx.fill();
  }
  topBar(ctx, state);
  drawBoard(ctx, state);
  unitCard(ctx, state, PANEL_X, 86, PANEL_W);
  rosterStrip(ctx, state, PANEL_X, 308, PANEL_W);
  legend(ctx, state, PANEL_X, 410, PANEL_W);
  logPanel(ctx, state, PANEL_X, 524, PANEL_W, 180);
  // controls strip under the board
  panel(ctx, BOARD_X - 8, 622, BOARD_W * TILE + 16, 82);
  text(ctx, 'Mouse: select · move · target    Arrows/WASD: cursor    Enter: confirm    Esc: back', BOARD_X + 8, 634, 15, INK, true);
  text(ctx, 'Q: class ability    Tab: next keeper    E: end turn    Blue = move range · Red = attack range', BOARD_X + 8, 662, 15, '#bfe3ff');
  banner(ctx, state);
  if (state.mode === 'title') titleScreen(ctx, state);
  else if (state.mode === 'between') betweenScreen(ctx, state);
  else if (state.mode === 'victory' || state.mode === 'defeat') endScreen(ctx, state);
}
