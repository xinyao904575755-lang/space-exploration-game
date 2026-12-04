// Starfall Survey — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${countFiles(join(out, 'game'))} game files, ${countShots(join(out, 'screenshots'))} screenshots`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(checkOutput(out));
  process.exitCode = 1;
}

// Count the plain files under a directory, at any depth.
function countFiles(dir) {
  let total = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) total += 1;
    }
  }
  return total;
}

// Count the screenshots that buildDossier would read.
function countShots(dir) {
  if (!existsSync(dir)) return 0;
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.')).length;
}

// A short pre-flight report when buildDossier refuses, so a local run
// shows what is wrong before anything is submitted.
function checkOutput(dir) {
  const problems = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  if (!existsSync(join(dir, 'screenshots'))) problems.push('screenshots/ is missing');
  else {
    for (const entry of readdirSync(join(dir, 'screenshots'), { withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(entry.name)) {
        problems.push(`screenshots/${entry.name}: bad name (letters, digits and . _ - only)`);
      }
      if (statSync(join(dir, 'screenshots', entry.name)).size > 262144) {
        problems.push(`screenshots/${entry.name}: over 256 KiB`);
      }
    }
  }
  return problems.length > 0
    ? `pre-flight: ${problems.join('; ')}`
    : 'pre-flight: game/ and screenshots/ look fine — see buildDossier’s message above';
}
