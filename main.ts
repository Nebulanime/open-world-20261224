// SALTROAD VALE — hand-in program for the make.fun open world bounty.
// The playable game lives in game/ as plain static files (index.html plus
// ES modules, canvas, no network, no library). This program copies game/
// and screenshots/ beside it into the output directory and writes
// dossier.json there with the vendored make.fun library, so the judge
// reads exactly the sources and screenshots this repository ships.
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game itself with any static server rooted at game/.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const saltroadRoot = fileURLToPath(new URL('.', import.meta.url));
const saltroadOutput = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer: dossier text budget, at most four screenshots
// of 256 KiB each, and the game tree limits (993 entries, 48 MiB, and
// no path longer than 1000 bytes under game/).
const saltroadCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copySaltroadEntry(): void {
  mkdirSync(saltroadOutput, { recursive: true });
  cpSync(join(saltroadRoot, 'game'), join(saltroadOutput, 'game'), { recursive: true });
  mkdirSync(join(saltroadOutput, 'screenshots'), { recursive: true });
  const shots = join(saltroadRoot, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(saltroadOutput, 'screenshots'), { recursive: true });
  }
}

function writeSaltroadDossier(): void {
  try {
    const dossier = buildDossier(saltroadOutput, saltroadCaps);
    writeFileSync(join(saltroadOutput, 'dossier.json'), dossier);
    console.log(`SALTROAD VALE dossier written (${dossier.length} bytes) to ${saltroadOutput}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`SALTROAD VALE dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copySaltroadEntry();
writeSaltroadDossier();
