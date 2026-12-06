// Copies the pinned libraries from test/node_modules into assets/vendor, where the site loads them from.
// `node vendor.mjs` copies, `node vendor.mjs --check` only compares and fails when the served copy differs.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "..");
const files = [
  ["node_modules/jspdf/dist/jspdf.umd.min.js", "assets/vendor/jspdf.umd.min.js"],
  ["node_modules/jspdf/LICENSE", "assets/vendor/jspdf-LICENSE.txt"]
];
const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");
const check = process.argv.includes("--check");
let bad = 0;
for (const [from, to] of files) {
  const src = join(here, from), dst = join(root, to);
  if (!existsSync(src)) { console.error("missing " + from + " (run npm ci in test/ first)"); process.exit(1); }
  if (check) {
    const same = existsSync(dst) && sha(src) === sha(dst);
    console.log((same ? "ok       " : "DIFFERENT ") + to);
    if (!same) bad++;
  } else { copyFileSync(src, dst); console.log("copied   " + to + "  " + sha(dst).slice(0, 16)); }
}
if (bad) { console.error("\nThe served copy does not match the pinned version. Run `npm run vendor` in test/ and commit the result."); process.exit(1); }
