// Monsoon Cup — entry program (Node 22, standard library only).
// Hands in the static rooftop soccer game in game/ plus its screenshots:
// both are copied beside this file into /output (MAKEFUN_OUTPUT_DIR when
// running locally) and dossier.json is written with the vendored make.fun
// library, exactly as the scorer recomputes it from the same files.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const part of ['game', 'screenshots']) {
  if (!existsSync(join(here, part))) {
    console.error(`monsoon-cup: ${part}/ is missing beside main.ts, nothing handed in`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps: dossier text, at most 4 screenshots of 256 KiB each,
// and the game tree limits the gate enforces.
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
  console.log(`monsoon-cup: game, screenshots and dossier.json (${dossier.length} bytes) written to ${out}`);
  console.log('monsoon-cup: two minutes, five a side, winner takes the roof — entry ready');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`monsoon-cup: dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
