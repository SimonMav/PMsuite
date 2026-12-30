// Structure checks that need no browser: every tool file is loaded by index.html and placed in a group,
// nothing loads from another host, and site.js in the repository names no operator.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), read = f => readFileSync(join(root, f), "utf8");
const bad = [], fail = m => bad.push(m);
const files = readdirSync(join(root, "tools")).filter(f => f.endsWith(".js")).map(f => f.slice(0, -3)).sort();
const listed = (read("index.html").match(/var ids = "([^"]+)"/) || [, ""])[1].split(" ").filter(Boolean);
const grouped = [...read("assets/core.js").matchAll(/ids: \[([^\]]+)\]/g)].flatMap(m => m[1].split(",").map(s => s.trim().replace(/"/g, "")));
for (const f of files) if (!listed.includes(f)) fail("tools/" + f + ".js is not loaded by index.html");
for (const id of listed) if (!files.includes(id)) fail("index.html loads tools/" + id + ".js, which does not exist");
for (const id of listed) if (!["home", "handbuch"].includes(id) && !grouped.includes(id)) fail(id + " is in no group in assets/core.js");
for (const id of grouped) if (!files.includes(id)) fail("group lists " + id + ", which has no file");
for (const f of ["index.html", "assets/app.css", "assets/core.js", "assets/export.js", "assets/office.js", "assets/word.js", ...files.map(x => "tools/" + x + ".js")]) {
  const hit = read(f).match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+|url\(\s*["']?https?:\/\/[^)"']+|@import\s+[^;]*https?:|fetch\(\s*["']https?:\/\/[^"']+/);
  if (hit) fail(f + " loads from another host: " + hit[0].slice(0, 80));
}
if (!/window\.PM_SITE = \{ legal: "", legalLabel: "", source: "" \};/.test(read("site.js"))) fail("site.js must stay empty in the repository: operator details come from the host, see scripts/site.mjs");
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log("ok: " + files.length + " tool files, all loaded and grouped; no outside hosts; site.js is neutral");
