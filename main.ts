// Hand-in program: copy game/ and screenshots/ to the output directory and
// write dossier.json with the kit library. Node 22, standard library only.
// Deterministic: sorted walks, no timestamps, byte-identical repeat runs.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTreeSorted(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let copied = 0;
  const entries = readdirSync(from, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) copied += copyTreeSorted(source, target);
    else if (entry.isFile()) { cpSync(source, target); copied++; }
    else throw new Error(`refusing non-regular file in entry: ${source}`);
  }
  return copied;
}

function main(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTreeSorted(join(repoRoot, 'game'), join(outputDir, 'game'));
  const shotFiles = copyTreeSorted(
    join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`handed in ${gameFiles} game files, ${shotFiles} screenshots, `
    + `dossier.json ${dossier.byteLength} bytes -> ${outputDir}`);
}

main();
