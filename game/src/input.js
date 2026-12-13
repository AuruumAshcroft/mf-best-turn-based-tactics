// Mouse and keyboard: clicks select/move/target (or press drawn buttons),
// arrows/WASD move the cursor, Enter confirms, Esc backs out, Q ability,
// Tab cycles keepers, E ends the turn.
import { BOARD_X, BOARD_Y, TILE, BOARD_W, BOARD_H } from './config.js';
import { STAGE_W, STAGE_H } from './render.js';

export function bindInput(canvas, game) {
  const { state } = game;
  function stagePos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
    };
  }
  function tileAt(pos) {
    const x = Math.floor((pos.x - BOARD_X) / TILE);
    const y = Math.floor((pos.y - BOARD_Y) / TILE);
    if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return null;
    return { x, y };
  }
  canvas.addEventListener('mousemove', (event) => {
    const tile = tileAt(stagePos(event));
    if (tile) game.hoverTile(tile.x, tile.y);
  });
  canvas.addEventListener('click', (event) => {
    const pos = stagePos(event);
    const btn = [...state.uiButtons].reverse().find((b) =>
      pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
    if (btn) { game.pressButton(btn.id); return; }
    const tile = tileAt(pos);
    if (tile) game.clickTile(tile.x, tile.y);
  });
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (moves[k]) {
      event.preventDefault();
      const [dx, dy] = moves[k];
      const x = Math.max(0, Math.min(BOARD_W - 1, state.cursor.x + dx));
      const y = Math.max(0, Math.min(BOARD_H - 1, state.cursor.y + dy));
      game.hoverTile(x, y);
    } else if (k === 'enter' || k === ' ') {
      event.preventDefault();
      if (state.mode === 'title') game.pressButton('start');
      else if (state.mode === 'between') game.pressButton('nextmap');
      else if (state.mode === 'victory' || state.mode === 'defeat') game.pressButton('restart');
      else if (state.forecastTarget) game.confirmForecast();
      else game.clickTile(state.cursor.x, state.cursor.y);
    } else if (k === 'escape') game.pressButton('cancel');
    else if (k === 'q') game.useAbility();
    else if (k === 'e') game.endTurn();
    else if (k === 'tab') { event.preventDefault(); game.cycleUnit(); }
  });
}
