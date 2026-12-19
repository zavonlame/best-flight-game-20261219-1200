// Kestrel Run hand-in program.
// Copies the finished game and its screenshots beside a fresh dossier,
// resolving every path from this file so the grader's cwd never matters.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(
  "Kestrel Run handed in: game + screenshots copied, dossier " +
    dossier.length + " bytes -> " + outputDir,
);
