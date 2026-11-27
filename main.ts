// TRUE FRIDAY hand-in (Node 22, standard library only). The site is plain
// static files under app/ plus the screenshots/ this session took of it.
// This program copies both into /output (or MAKEFUN_OUTPUT_DIR outside the
// grader) and writes /output/dossier.json with the vendored make.fun
// library, which the sealed scorer re-builds byte for byte. The vendor
// library itself is the kit's copy, unchanged.
//
// Run it twice: both runs must write identical bytes.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function handIn() {
  mkdirSync(destination, { recursive: true });
  cpSync(join(repoRoot, "app"), join(destination, "app"), { recursive: true });
  const shotDir = join(destination, "screenshots");
  mkdirSync(shotDir, { recursive: true });
  if (existsSync(join(repoRoot, "screenshots"))) {
    cpSync(join(repoRoot, "screenshots"), shotDir, { recursive: true });
  }
}

handIn();

// The dossier caps mirror the sealed scorer's own limits: at most 4
// screenshots of 256 KiB each, app/ within 993 files and 16 MiB, and the
// dossier text capped at 160 KiB. An entry past any of them is refused by
// the scorer, so the hand-in refuses it here first.
writeFileSync(
  join(destination, "dossier.json"),
  buildDossier(destination, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
