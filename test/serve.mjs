// A static server that behaves like the Vercel project: the headers from vercel.json, and a slash after folders.
// `node serve.mjs [port]` serves the repository root; smoke.mjs imports serve() for its checks.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png" };

export function serve(port = 0) {
  const cfg = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
  const rules = (cfg.headers || []).map(r => [new RegExp("^" + r.source + "$"), r.headers]);
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = normalize(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    const head = {};
    for (const [rx, hs] of rules) if (rx.test(path)) for (const h of hs) if (h.key !== "Strict-Transport-Security") head[h.key] = h.value;
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (cfg.trailingSlash && !path.endsWith("/")) { res.writeHead(308, { ...head, Location: path + "/" }).end(); return; }
      file = join(file, "index.html");
    }
    if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, { ...head, "Content-Type": "text/plain" }).end("404"); return; }
    res.writeHead(200, { ...head, "Content-Type": TYPES[extname(file)] || "application/octet-stream" }).end(readFileSync(file));
  });
  return new Promise(ok => server.listen(port, "127.0.0.1", () => ok({ server, url: "http://127.0.0.1:" + server.address().port })));
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) serve(Number(process.argv[2]) || 8765).then(s => console.log(s.url + "/"));
