// Ember Clash — the hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html and its ES
// modules, no library and no network request). This program copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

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
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listRefusals(out));
  process.exitCode = 1;
}

/** A short, plain-English list of what buildDossier would refuse, so a local run shows it before submit. */
function listRefusals(dir: string): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const p = join(path, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      entries += 1;
      if (Buffer.byteLength(r) > 1000) found.push(`game/${r}: path over 1000 bytes`);
      if (e.isDirectory()) walk(p, r);
      else if (e.isFile()) bytes += lstatSync(p).size;
      else found.push(`game/${r}: not a plain file or directory`);
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('game/ is missing or not readable');
  }
  if (entries > 993) found.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`game/ files come to ${bytes} bytes (max 50331648)`);
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`screenshots/${name}: bad name`);
      if (lstatSync(join(shotsDir, name)).size > 262144) found.push(`screenshots/${name}: over 256 KiB`);
    }
  } catch {
    found.push('screenshots/ is missing or not readable');
  }
  return found.length > 0 ? found.map((line) => `  ${line}`).join('\n') : '  (no local refusal found; see buildDossier above)';
}
