// Emberwild packaging step for make.fun (Node 22, standard library only).
//
// Copies the static game (game/) and the screenshots (screenshots/) from
// beside this file into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR locally) and writes dossier.json with buildDossier
// from the vendored make.fun library. The caps below are the scorer's own:
// only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse. Running this file twice writes the same bytes.
//
// Before copying, this step pre-flights what buildDossier would refuse
// anyway, with a message that names the problem: game/index.html must
// exist, and screenshots/ must hold 3 or 4 PNG/JPEG renders (the first by
// name is the cover), each at most 262144 bytes. The copy itself walks
// screenshots/ in sorted name order, so the output tree is the same on
// every machine; buildDossier then decides the dossier bytes.

import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
const SHOT_MAX_BYTES = 262144;
const SHOT_NAME = /\.(?:png|jpe?g)$/i;

function refuse(message: string): never {
  console.error('main.ts: ' + message);
  process.exit(1);
}

if (!existsSync(join(gameDir, 'index.html'))) {
  refuse('game/index.html is missing; there is no game to package.');
}

const shotEntries = existsSync(shotsDir)
  ? readdirSync(shotsDir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  : [];
const shotNames = shotEntries.filter((e) => e.isFile() && SHOT_NAME.test(e.name)).map((e) => e.name);
if (shotNames.length < 3 || shotNames.length > 4) {
  refuse(`screenshots/ must hold 3 or 4 PNG/JPEG renders, found ${shotNames.length} (${shotNames.join(', ') || 'none'}).`);
}
for (const name of shotNames) {
  const size = statSync(join(shotsDir, name)).size;
  if (size > SHOT_MAX_BYTES) refuse(`screenshots/${name} is ${size} bytes, over the ${SHOT_MAX_BYTES}-byte cap.`);
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
for (const entry of shotEntries) {
  const from = join(shotsDir, entry.name);
  const to = join(out, 'screenshots', entry.name);
  if (entry.isDirectory()) cpSync(from, to, { recursive: true });
  else if (entry.isFile()) copyFileSync(from, to);
}
console.log(`Screenshots packaged: ${shotNames.join(', ')}`);

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Emberwild packaged into ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}
