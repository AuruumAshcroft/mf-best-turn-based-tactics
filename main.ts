// Gloamwick Command — make.fun entry builder (Node 22, standard library only).
// Pre-flight validates every required file, copies game/ + screenshots/ to
// MAKEFUN_OUTPUT_DIR (or /output), writes dossier.json via the vendored library,
// and prints a short summary. Deterministic: same input tree, same output bytes.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const TITLE = 'Gloamwick Command';
const PAYOUT_WALLET = '4jHD872LEu2ktDrjx9DgmJ3yGdwe7kuFAt71UfT2vM4U';
const REQUIRED = [
  'game/index.html',
  'game/src/config.js',
  'game/src/units.js',
  'game/src/combat.js',
  'game/src/ai.js',
  'game/src/render.js',
  'game/src/input.js',
  'game/src/shots.js',
  'game/src/audio.js',
  'game/src/main.js',
  'screenshots/1-battle.jpg',
  'screenshots/2-enemy-phase.jpg',
  'screenshots/3-boss-map.jpg',
  'screenshots/4-victory.jpg',
];

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function preflight(): string[] {
  const problems: string[] = [];
  for (const rel of REQUIRED) {
    const path = join(here, rel);
    if (!existsSync(path)) problems.push(`missing required file: ${rel}`);
    else if (statSync(path).size === 0) problems.push(`empty required file: ${rel}`);
  }
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ must hold 3-4 images, found ${shots.length}`);
  for (const name of shots) {
    const bytes = statSync(join(here, 'screenshots', name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
  }
  return problems;
}

const problems = preflight();
if (problems.length) {
  console.error(`${TITLE}: pre-flight failed:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const gameFiles = readdirSync(join(here, 'game', 'src')).length + 1;
  console.log(`${TITLE}: built OK`);
  console.log(`  game files: ${gameFiles} (index.html + src modules)`);
  console.log(`  screenshots: ${REQUIRED.filter((r) => r.startsWith('screenshots/')).join(', ')}`);
  console.log(`  dossier.json: ${Buffer.byteLength(dossier)} bytes`);
  console.log(`  payout wallet: ${PAYOUT_WALLET}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`${TITLE}: dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
