// Gloamwick Command — static design data: terrain, unit classes, and the three campaign maps.
// Everything the rules and renderer need to know about "what exists" lives here, so balance
// tweaks never touch logic. Terrain codes in the map strings: . plain, F forest, H hill,
// W water, # wall, S shrine, B bridge, R road.

export const BOARD_W = 12;
export const BOARD_H = 9;
export const TILE = 58;
export const BOARD_X = 16;
export const BOARD_Y = 86;

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, evade: 0, passable: true, blurb: 'Open ground. No bonus.' },
  F: { name: 'Lanternwood', cost: 2, def: 2, evade: 20, passable: true, blurb: 'Cover: +2 DEF, +20 evade. Slow to cross.' },
  H: { name: 'Lookout Hill', cost: 2, def: 1, evade: 10, passable: true, blurb: '+1 DEF, +10 evade, +10 hit and +1 range for bows.' },
  W: { name: 'Skywater', cost: 99, def: 0, evade: 0, passable: false, blurb: 'Impassable. Flyers only — and nobody here flies.' },
  '#': { name: 'Old Wall', cost: 99, def: 0, evade: 0, passable: false, blurb: 'Impassable stone. Blocks movement, not arrows.' },
  S: { name: 'Wick Shrine', cost: 1, def: 2, evade: 10, passable: true, blurb: 'Heals 4 HP at turn start. +2 DEF, +10 evade.' },
  B: { name: 'Rope Bridge', cost: 1, def: 0, evade: 0, passable: true, blurb: 'Crosses skywater. No cover — a killing lane.' },
  R: { name: 'Pilgrim Road', cost: 1, def: 0, evade: 0, passable: true, blurb: 'Firm footing. Units here cannot be pushed.' },
};

// Player classes. range is [min, max] Manhattan distance. ability names the Q-key special.
export const PLAYER_CLASSES = {
  knight: { label: 'Wick Knight', short: 'KNI', hp: 30, atk: 11, def: 6, move: 4, range: [1, 1], hit: 90, crit: 5,
    ability: 'Bulwark', abilityText: 'Raise shield: +5 DEF and heal 3 until next turn. Adjacent allies take -2 damage.',
    color: '#ffd166', cloak: '#b5541e', weapon: 'shield' },
  archer: { label: 'Lantern Archer', short: 'ARC', hp: 20, atk: 10, def: 2, move: 4, range: [2, 3], hit: 88, crit: 15,
    ability: 'Ember Volley', abilityText: 'Arrows burst: target and adjacent enemies take 60% damage.',
    color: '#7ee08a', cloak: '#1e6b3a', weapon: 'bow' },
  mage: { label: 'Mistcaller', short: 'MAG', hp: 18, atk: 13, def: 1, move: 4, range: [1, 2], hit: 82, crit: 10,
    ability: 'Chain Spark', abilityText: 'Lightning arcs from the target to the nearest other enemy for 70% damage.',
    color: '#b49ae8', cloak: '#4b2e83', weapon: 'staff' },
  lancer: { label: 'Tide Lancer', short: 'LAN', hp: 24, atk: 12, def: 3, move: 6, range: [1, 1], hit: 88, crit: 12,
    ability: 'Piercing Rush', abilityText: 'Spear passes through: the enemy directly behind the target takes full damage too.',
    color: '#5ec8e8', cloak: '#155e75', weapon: 'spear' },
  healer: { label: 'Beacon Keeper', short: 'HEA', hp: 20, atk: 7, def: 2, move: 5, range: [1, 2], hit: 95, crit: 0,
    ability: 'Kindle', abilityText: 'Heal an ally for 12 HP and cleanse the gloom. Her lantern also mends herself for 3.',
    color: '#fff3c4', cloak: '#8a6d1f', weapon: 'cross' },
  scout: { label: 'Gloam Scout', short: 'SCO', hp: 21, atk: 9, def: 2, move: 7, range: [1, 1], hit: 92, crit: 20,
    ability: 'Slip Away', abilityText: 'Strike, then move again up to 4 tiles. Hit-and-run made for forests.',
    color: '#f2a65a', cloak: '#7a3b12', weapon: 'dagger' },
};

export const ENEMY_CLASSES = {
  brute: { label: 'Murk Brute', short: 'BRU', hp: 28, atk: 12, def: 4, move: 4, range: [1, 1], hit: 82, crit: 5,
    ability: 'Slam', color: '#e05a4e', cloak: '#5c1a14', weapon: 'club' },
  shade: { label: 'Shade Archer', short: 'SHA', hp: 18, atk: 10, def: 1, move: 4, range: [2, 3], hit: 85, crit: 12,
    ability: 'Gloom Shot', color: '#c86dd7', cloak: '#3d1450', weapon: 'bow' },
  hexer: { label: 'Hex Weaver', short: 'HEX', hp: 17, atk: 12, def: 1, move: 4, range: [1, 2], hit: 84, crit: 8,
    ability: 'Wither', color: '#8e6cc8', cloak: '#2c1a4d', weapon: 'staff' },
  skitter: { label: 'Skitter', short: 'SKI', hp: 16, atk: 9, def: 1, move: 7, range: [1, 1], hit: 90, crit: 15,
    ability: 'Gnaw', color: '#d97b4f', cloak: '#4d2410', weapon: 'claw' },
  warden: { label: 'Umbral Warden', short: 'BOSS', hp: 46, atk: 15, def: 6, move: 4, range: [1, 2], hit: 86, crit: 10,
    ability: 'Umbral Nova', color: '#ff4d6d', cloak: '#2b0a1e', weapon: 'cannon' },
};

// Roster that marches through the campaign. HP carries between maps (half the wounds mend).
export const ROSTER = [
  { id: 'bram', name: 'Bram', cls: 'knight' },
  { id: 'sella', name: 'Sella', cls: 'archer' },
  { id: 'odric', name: 'Odric', cls: 'mage' },
  { id: 'maren', name: 'Maren', cls: 'lancer' },
  { id: 'tova', name: 'Tova', cls: 'healer' },
  { id: 'pip', name: 'Pip', cls: 'scout' },
];

export const MAPS = [
  {
    name: 'Map 1 — The Lanternwood Ford',
    objective: 'Rout the Murk raiders',
    turnLimit: 12,
    rows: [
      '..FF....FF..',
      '.F..HH....F.',
      '....HH..WW..',
      '.FF.....WWF.',
      '....RRBBB...',
      '.S..RR..WW..',
      '....FF..WW#.',
      '.F......F...',
      '..FF.S....F.',
    ],
    playerSpawns: [[1, 7], [2, 8], [0, 6], [3, 7], [1, 8], [4, 8]],
    enemies: [
      { cls: 'brute', x: 9, y: 2 }, { cls: 'skitter', x: 10, y: 4 }, { cls: 'shade', x: 10, y: 1 },
      { cls: 'hexer', x: 8, y: 6 }, { cls: 'brute', x: 10, y: 7 }, { cls: 'skitter', x: 7, y: 3 },
    ],
  },
  {
    name: 'Map 2 — Bridge of Bells',
    objective: 'Cross the bridge and rout the Murk',
    turnLimit: 14,
    rows: [
      '...WW..FF...',
      '.F.WW....H..',
      '...WW.FF....',
      '..HWW....##.',
      '...BBBRR....',
      '.FFWW..RR.S.',
      '...WW.FF....',
      '.S.WW....F..',
      '...WW..FF...',
    ],
    playerSpawns: [[1, 7], [0, 4], [1, 2], [2, 4], [0, 6], [2, 6]],
    enemies: [
      { cls: 'brute', x: 8, y: 4 }, { cls: 'shade', x: 10, y: 2 }, { cls: 'hexer', x: 9, y: 6 },
      { cls: 'skitter', x: 7, y: 3 }, { cls: 'brute', x: 10, y: 7 }, { cls: 'shade', x: 11, y: 5 },
      { cls: 'skitter', x: 8, y: 1 },
    ],
  },
  {
    name: 'Map 3 — The Umbral Warden',
    objective: 'Defeat the Umbral Warden',
    turnLimit: 16,
    rows: [
      '.FF..##..FF.',
      '....#SS#....',
      '.H..#..#.H..',
      '....FFFF....',
      '..WW.BB.WW..',
      '.FF.WW.WW.F.',
      '....FFFF....',
      '.H...RR...H.',
      '..FF.SS.FF..',
    ],
    playerSpawns: [[3, 8], [2, 7], [4, 8], [5, 7], [6, 8], [7, 7]],
    enemies: [
      { cls: 'warden', x: 6, y: 1 }, { cls: 'hexer', x: 4, y: 2 }, { cls: 'shade', x: 8, y: 2 },
      { cls: 'brute', x: 5, y: 3 }, { cls: 'brute', x: 7, y: 3 }, { cls: 'skitter', x: 2, y: 4 },
      { cls: 'skitter', x: 10, y: 4 }, { cls: 'hexer', x: 6, y: 5 },
    ],
  },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return null;
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function terrainCodeAt(map, x, y) {
  if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return '#';
  return map.rows[y][x];
}
