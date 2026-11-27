// Screenshot runner for TRUE FRIDAY. Reads shots.json, opens each staged
// view in a real browser, waits for window.__shotReady, and saves a JPEG
// into screenshots/. Prefers Playwright (JPEG straight out); falls back to
// headless Chromium plus a PNG-to-JPEG conversion. The server (node
// serve.ts, port 8080) must already be running before this script runs.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const shots = JSON.parse(readFileSync(join(here, "shots.json"), "utf8"));
const outDir = join(here, "screenshots");
mkdirSync(outDir, { recursive: true });
const base = process.env.SHOT_BASE ?? "http://localhost:8080";

function findChromium() {
  const home = process.env.HOME ?? "";
  const known = [
    join(home, ".cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell"),
    join(home, ".cache/ms-playwright/chromium-1148/chrome-linux/chrome"),
    "/opt/meta-chromium/chrome",
  ];
  for (const p of known) if (existsSync(p)) return p;
  for (const name of ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable"]) {
    const found = spawnSync("which", [name], { encoding: "utf8" });
    if (found.status === 0 && found.stdout.trim()) return found.stdout.trim();
  }
  return null;
}

function convertPngToJpeg(pngPath, jpgPath) {
  // Pillow first, then ImageMagick, then ffmpeg. Returns true on success.
  const tries = [
    ["python3", ["-c", `from PIL import Image; Image.open(${JSON.stringify(pngPath)}).convert("RGB").save(${JSON.stringify(jpgPath)}, "JPEG", quality=82)`]],
    ["convert", [pngPath, "-quality", "82", jpgPath]],
    ["ffmpeg", ["-y", "-i", pngPath, "-q:v", "4", jpgPath]],
  ];
  for (const [cmd, args] of tries) {
    const r = spawnSync(cmd, args, { encoding: "utf8" });
    if (r.status === 0 && existsSync(jpgPath)) return true;
  }
  return false;
}

async function shootWithPlaywright(shot) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: shot.viewport });
  await page.goto(base + shot.path, { waitUntil: "load" });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(outDir, shot.file), type: "jpeg", quality: 82 });
  await browser.close();
}

function shootWithChromium(shot, bin) {
  const tmpPng = join(outDir, shot.file.replace(/\.jpg$/, ".tmp.png"));
  const jpgPath = join(outDir, shot.file);
  // headless_shell is headless by nature and takes no --headless flag.
  const headlessFlag = bin.endsWith("headless_shell") ? [] : ["--headless=new"];
  const args = [
    ...headlessFlag,
    "--disable-gpu",
    "--no-sandbox",
    `--window-size=${shot.viewport.width},${shot.viewport.height}`,
    "--hide-scrollbars",
    "--virtual-time-budget=6000",
    `--screenshot=${tmpPng}`,
    base + shot.path,
  ];
  const r = spawnSync(bin, args, { encoding: "utf8", timeout: 60000 });
  if (r.status !== 0 || !existsSync(tmpPng)) {
    throw new Error(`chromium screenshot failed for ${shot.file}: ${(r.stderr || "").slice(0, 300)}`);
  }
  if (!convertPngToJpeg(tmpPng, jpgPath)) {
    throw new Error(`no PNG-to-JPEG converter found for ${shot.file}`);
  }
  unlinkSync(tmpPng);
}

const playwrightOk = await import("playwright").then(
  () => true,
  () => false,
);
const chromeBin = playwrightOk ? null : findChromium();
if (!playwrightOk && !chromeBin) throw new Error("neither playwright nor a chromium binary was found");

for (const shot of shots) {
  if (playwrightOk) await shootWithPlaywright(shot);
  else shootWithChromium(shot, chromeBin);
  const size = statSync(join(outDir, shot.file)).size;
  console.log(`${shot.file}: ${size} bytes${size > 262144 ? " — OVER 256 KiB, must shrink" : ""}`);
}
console.log(playwrightOk ? "shot with playwright" : `shot with ${chromeBin}`);
