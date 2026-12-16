// Lantern Lane hand-in program (program/v1).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json using the kit's buildDossier, so the
// judge sees exactly the screenshots and source outline we ship.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output and
// MAKEFUN_INPUT_DIR for the repository root.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const inputDir = process.env.MAKEFUN_INPUT_DIR || here;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
for (const part of ["game", "screenshots"]) {
  const from = join(inputDir, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ in the entry repository`);
  cpSync(from, join(outputDir, part), { recursive: true });
}

// Fail loudly here rather than at the gate if the screenshots drift out
// of spec (3-4 images, each at most 256 KiB, first by name is the cover).
const shots = readdirSync(join(inputDir, "screenshots"))
  .filter((name) => /\.(png|jpe?g)$/i.test(name)).sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
}
for (const name of shots) {
  const bytes = statSync(join(inputDir, "screenshots", name)).size;
  if (bytes > 262144) throw new Error(`screenshot ${name} is ${bytes} bytes, over the 256 KiB cap`);
  console.log(`screenshot ${name}: ${bytes} bytes`);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`Lantern Lane dossier written: ${dossier.length} bytes`);
