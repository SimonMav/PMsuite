// Writes site.js from the environment of the host that deploys this copy. Run by Vercel (see vercel.json).
// It also writes a version, a fingerprint of the files the site serves: a page that is still open after an update
// finds a different one there and offers to load the new version (see assets/core.js).
// Outside a deployment, with nothing set, nothing is written: the empty site.js from the repository stays.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const url = v => { v = String(v || "").trim(); if (!v) return ""; if (!/^https:\/\/[^\s"'<>\\]+$/i.test(v)) { console.error("site.mjs: not an https address, ignored: " + v); return ""; } return v; };
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const served = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(f => f.name.startsWith(".") ? [] : f.isDirectory() ? served(d + "/" + f.name) : [d + "/" + f.name]);
const print = createHash("sha256"); for (const f of ["index.html", ...served("assets"), ...served("tools")].sort()) print.update(f + "\n").update(readFileSync(join(root, f)));
const site = { legal: url(process.env.SITE_LEGAL_URL), legalLabel: String(process.env.SITE_LEGAL_LABEL || "").trim().slice(0, 40), source: url(process.env.SITE_SOURCE_URL), version: print.digest("hex").slice(0, 12) };
if (!site.legal && !site.source && !process.env.VERCEL && !process.env.CI) { console.log("site.mjs: not a deployment and no SITE_* variables, site.js left as it is"); process.exit(0); }
const out = join(root, "site.js");
writeFileSync(out, "/* written at deploy time by scripts/site.mjs */\nwindow.PM_SITE = " + JSON.stringify(site) + ";\n");
console.log("site.mjs: wrote site.js", site);
