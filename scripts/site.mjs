// Writes site.js from the environment of the host that deploys this copy. Run by Vercel (see vercel.json).
// Nothing set means nothing written: the empty site.js from the repository stays.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const url = v => { v = String(v || "").trim(); if (!v) return ""; if (!/^https:\/\/[^\s"'<>\\]+$/i.test(v)) { console.error("site.mjs: not an https address, ignored: " + v); return ""; } return v; };
const site = { legal: url(process.env.SITE_LEGAL_URL), legalLabel: String(process.env.SITE_LEGAL_LABEL || "").trim().slice(0, 40), source: url(process.env.SITE_SOURCE_URL) };
if (!site.legal && !site.source) { console.log("site.mjs: no SITE_* variables, site.js left as it is"); process.exit(0); }
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "site.js");
writeFileSync(out, "/* written at deploy time by scripts/site.mjs */\nwindow.PM_SITE = " + JSON.stringify(site) + ";\n");
console.log("site.mjs: wrote site.js", site);
