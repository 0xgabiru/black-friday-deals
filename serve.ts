// A tiny static server for the TRUE FRIDAY app/ folder, for local checks
// and screenshots only. Serves app/ at http://localhost:8080 (or --port N).
// Node 22, standard library only. It refuses any path that escapes app/,
// and it never runs anything else.
import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(fileURLToPath(new URL("./app", import.meta.url)));

const byExt = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function pickPort() {
  const i = process.argv.indexOf("--port");
  const n = i === -1 ? 8080 : Number(process.argv[i + 1]);
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : 8080;
}

createServer((req, res) => {
  const raw = new URL(req.url ?? "/", "http://localhost").pathname;
  let path = raw;
  try {
    path = decodeURIComponent(raw);
  } catch {
    res.writeHead(400).end("bad request");
    return;
  }
  if (path.endsWith("/")) path += "index.html";
  const file = resolve(join(appRoot, path));
  if (file !== appRoot && !file.startsWith(appRoot + sep)) {
    res.writeHead(403).end("forbidden");
    return;
  }
  let body;
  try {
    if (!statSync(file).isFile()) throw new Error("not a file");
    body = readFileSync(file);
  } catch {
    res.writeHead(404).end("not found");
    return;
  }
  res.writeHead(200, {
    "content-type": byExt[extname(file).toLowerCase()] ?? "application/octet-stream",
    "content-length": body.length,
    "cache-control": "no-store",
  });
  res.end(body);
}).listen(pickPort(), "127.0.0.1", () => {
  console.log(`TRUE FRIDAY app/ is on http://localhost:${pickPort()}`);
});
