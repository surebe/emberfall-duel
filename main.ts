// Emberfall Duel, handed in. This program (Node 22, standard library only) copies the
// game — plain static files under game/ that a desktop browser plays offline — and its
// screenshots into /output, then writes /output/dossier.json with the vendored make.fun
// library: the summary of screenshots and source the judge reads. It writes nothing else
// and touches no network, so the grader's two runs produce byte-identical output.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, mirrored so a local run refuses anything the gate would:
// at most 4 screenshots of at most 256 KiB, at most 993 entries and 48 MiB under game/,
// no path under game/ longer than 1,000 bytes, and the source text the dossier carries
// capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The dossier builder names the file and the cap it broke; surface both and fail the
  // run, because a dossier the gate would refuse is worse than no run at all.
  console.error(`dossier refused: ${err.message}${err.limit ? ` (cap: ${err.limit})` : ''}`);
  process.exitCode = 1;
}
