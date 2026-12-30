// Opens the site in headless Chrome behind the real response headers and checks that it works:
// every plan renders, nothing breaks the content policy, the bar chart edits and prints, and every
// export can be opened again. No dependencies: Chrome is driven over its debugging port.
//   node smoke.mjs            run the checks
//   OUT=dir node smoke.mjs    also keep the exported files and screenshots in dir
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { serve } from "./serve.mjs";

const CHROME = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => p && existsSync(p));
if (!CHROME) { console.error("No Chrome found. Set CHROME_BIN."); process.exit(2); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const work = mkdtempSync(join(tmpdir(), "smoke-")), profile = join(work, "profile"), downloads = process.env.OUT || join(work, "out");
mkdirSync(downloads, { recursive: true });
const { server, url } = await serve(0);
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-gpu", "--no-sandbox", "--window-size=1500,1000", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const port = await new Promise((ok, no) => { let buf = ""; chrome.stderr.on("data", d => { buf += d; const m = buf.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//); if (m) ok(m[1]); }); setTimeout(() => no(new Error("Chrome did not start")), 20000); });
let target;
for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch("http://127.0.0.1:" + port + "/json")).json()).find(t => t.type === "page"); } catch {} if (!target) await sleep(200); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(), problems = [], fails = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return; }
  if (d.method === "Runtime.exceptionThrown") problems.push("exception: " + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 400));
  if (d.method === "Log.entryAdded" && ["error", "warning"].includes(d.params.entry.level)) problems.push("log " + d.params.entry.level + ": " + d.params.entry.text.slice(0, 300) + " " + (d.params.entry.url || "").slice(0, 120));
  if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) problems.push("console " + d.params.type + ": " + d.params.args.map(a => a.value ?? a.description).join(" ").slice(0, 400));
  if (d.method === "Network.responseReceived" && d.params.response.status >= 400) problems.push("http " + d.params.response.status + " " + d.params.response.url);
  if (d.method === "Network.requestWillBeSent" && !/^(http:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(d.params.request.url)) problems.push("request to another host: " + d.params.request.url.slice(0, 120));
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error("in page: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text) + "\n   " + expr.slice(0, 160)); return r.result?.result?.value; };
const check = (name, ok, detail) => { console.log((ok ? "  ok    " : "  FAIL  ") + name + (detail !== undefined ? "  " + detail : "")); if (!ok) fails.push(name); };
const nav = async hash => { await ev("location.hash = " + JSON.stringify(hash)); await sleep(350); };
const files = () => readdirSync(downloads).filter(f => !f.endsWith(".crdownload"));
const exported = async (fmt, ms = 20000) => { const before = new Set(files()); await ev("PM.exp.run(" + JSON.stringify(fmt) + ")"); for (let t = 0; t < ms; t += 150) { const f = files().find(x => !before.has(x)); if (f) { await sleep(250); return f; } await sleep(150); } return null; };
const reopen = async file => ev("(async () => { const b = Uint8Array.from(atob(" + JSON.stringify(readFileSync(join(downloads, file)).toString("base64")) + "), c => c.charCodeAt(0)); const p = await PM.exp.read(new File([b], " + JSON.stringify(file) + ")); return p ? { name: p.name, items: (p.items || []).length, keys: Object.keys(p).length } : null; })()");
/* the parts of a Word file: { name: bytes } */
const unzipped = file => { const b = readFileSync(join(downloads, file)), out = {}; let o = b.readUInt32LE(b.length - 6); for (let n = b.readUInt16LE(b.length - 12); n > 0; n--) { const how = b.readUInt16LE(o + 10), size = b.readUInt32LE(o + 20), nl = b.readUInt16LE(o + 28), at = b.readUInt32LE(o + 42), d = b.subarray(at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28)).subarray(0, size); out[b.toString("utf8", o + 46, o + 46 + nl)] = how ? inflateRawSync(d) : d; o += 46 + nl + b.readUInt16LE(o + 30) + b.readUInt16LE(o + 32); } return out; };
/* every XML part parses, and every part that is referred to is there */
const sound = async parts => { const bad = []; for (const [n, d] of Object.entries(parts)) { if (!/\.(xml|rels)$/.test(n)) continue; if (await ev("new DOMParser().parseFromString(" + JSON.stringify(d.toString("utf8")) + ", 'application/xml').querySelector('parsererror') !== null")) bad.push(n); if (/\.rels$/.test(n)) { const base = n.replace(/_rels\/[^/]+$/, ""); for (const [, t] of d.toString("utf8").matchAll(/Target="([^"]+)"/g)) { const p = new URL(t, "http://x/" + base).pathname.slice(1); if (!parts[p]) bad.push(n + " -> " + t); } } } return bad; };
const shot = async name => { if (!process.env.OUT) return; const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(downloads, name), Buffer.from(r.result.data, "base64")); };

try {
  for (const d of ["Runtime", "Log", "Page", "Network"]) await send(d + ".enable");
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: 'window.__csp=[];document.addEventListener("securitypolicyviolation",e=>window.__csp.push(e.violatedDirective+" | "+(e.blockedURI||"inline")+" | "+(e.sourceFile||"")+":"+e.lineNumber));' });
  await send("Page.navigate", { url: url + "/" }); await sleep(1500);

  console.log("start");
  check("page starts", await ev("typeof PM === 'object' && !!PM.P && document.querySelector('.appbar') !== null"));
  const ids = await ev("PM.tools().map(t => t.id)");
  check("28 tools registered", ids.length === 28, ids.length);
  check("font loaded", await ev("document.fonts.ready.then(() => document.fonts.check('16px Archivo'))"));
  check("first visit is an empty project", await ev("PM.P.blank === true && PM.P.items.length === 0"));
  check("no operator links without site.js values", await ev("document.querySelector('.foot') === null"));

  console.log("every plan, empty and with the example");
  for (const t of ["home", "handbuch", ...ids]) { await nav("#/" + t); }
  await ev("PM.loadSample()"); await sleep(400);
  const items = await ev("PM.P.items.length");
  for (const t of ["home", "handbuch", ...ids]) { await nav("#/" + t); const n = await ev("document.querySelectorAll('main.desk > *').length"); if (!n) check("renders " + t, false); }
  check("all routes render", true, ids.length + 2 + " routes");

  console.log("bar chart");
  await nav("#/balkenplan"); await sleep(600);
  check("list shows every row", await ev("document.querySelectorAll('#bp-gb tr.r').length") === items, items + " rows");
  check("sheet is drawn", await ev("(() => { const c = document.querySelector('#bp-cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] < 200) ink++; return c.width > 300 && ink > 50; })()"));
  await shot("screen-balkenplan.png");
  await ev("document.querySelector('#bp-gb tr.r:nth-child(3)').click()"); await sleep(150);
  check("selecting a row opens its details", await ev("document.querySelectorAll('#bp-gb tr.det').length") === 1);
  await ev("document.querySelector('#bp-aTask').click()"); await sleep(250);
  check("a work package can be added", await ev("PM.P.items.length") === items + 1);
  await ev("PM.undo()"); await sleep(250);
  check("and undone", await ev("PM.P.items.length") === items && await ev("document.querySelectorAll('#bp-gb tr.r').length") === items);
  const moved = await ev("(async () => { const c = document.querySelector('#bp-cv'), r = c.getBoundingClientRect(), P = PM.P, it = P.items.find(x => x.type !== 'ms' && !P.items.some((y, j) => j > P.items.indexOf(x) && y.level > x.level && j === P.items.indexOf(x) + 1)); const before = it.s; const idx = P.items.indexOf(it); const rows = document.querySelectorAll('#bp-gb tr.r'); rows[idx].click(); await new Promise(q => setTimeout(q, 100)); const inp = document.querySelector('#bp-gb tr.r.on input[data-f=s]'); const d = new Date(before + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 7); inp.value = d.toISOString().slice(0, 10); inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(q => setTimeout(q, 200)); return PM.P.items[idx].s !== before; })()");
  check("a start date can be changed in the list", moved);
  await ev("PM.undo()"); await sleep(200);
  const pdf = await send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true });
  const pdfBytes = Buffer.from(pdf.result.data, "base64"), pageN = (pdfBytes.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length, box = pdfBytes.toString("latin1").match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/);
  if (process.env.OUT) writeFileSync(join(downloads, "print-balkenplan.pdf"), pdfBytes);
  check("prints as one landscape A4 page", pageN === 1 && box && Math.abs(box[1] - 841.9) < 2 && Math.abs(box[2] - 595.3) < 2, pageN + " page(s), " + (box ? box[1] + " x " + box[2] + " pt" : "no size"));

  console.log("exports from the bar chart, and back in");
  for (const fmt of ["png", "jpg", "pdf", "docx", "json", "csv"]) {
    const f = await exported(fmt); check("export " + fmt, !!f, f || "no file");
    if (f) { const p = await reopen(f); check("  opens again", !!p && p.items === items, p ? p.items + " rows" + (fmt === "csv" ? "" : ", " + p.keys + " keys") : "nothing read"); }
  }

  console.log("exports from an ordinary sheet");
  await nav("#/stakeholder"); await sleep(300);
  await shot("screen-stakeholder.png");
  for (const fmt of ["png", "pdf", "docx", "csv"]) {
    const f = await exported(fmt, 40000); check("export " + fmt, !!f, f || "no file");
    if (f && fmt !== "csv") { const p = await reopen(f); check("  opens again", !!p && p.items === items); }
  }
  const ink = await ev("(async () => { const pages = await PM.exp.pages(), c = await pages[0].draw(72), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 4 * 53) if (d[i] < 160) ink++; return { pages: pages.length, w: c.width, h: c.height, ink }; })()");
  check("the picture of a sheet has content", ink.ink > 80, JSON.stringify(ink));

  const alike = await ev("(async () => { const one = async v => { PM.exp.slip(v); const c = await (await PM.exp.pages())[0].draw(96), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, rows = []; for (let y = 0; y < c.height; y += 8) { let n = 0; for (let k = 0; k < 8 && y + k < c.height; k++) for (let x = 0; x < c.width; x++) if (d[((y + k) * c.width + x) * 4] < 160) n++; rows.push(n); } return rows; }; const a = await one(false), b = await one(true); PM.exp.slip(false); const all = a.reduce((p, q) => p + q, 0); return { ink: all, off: Math.round(a.reduce((p, q, i) => p + Math.abs(q - b[i]), 0) / all * 100) }; })()");
  check("the way round Safari's fault draws the same sheet", alike.ink > 500 && alike.off < 15, JSON.stringify(alike));

  console.log("handbook as one PDF");
  await nav("#/handbuch"); await sleep(500);
  const hb = await exported("pdf", 120000); check("export pdf", !!hb, hb || "no file");
  if (hb) { const s = readFileSync(join(downloads, hb)).toString("latin1"), n = (s.match(/\/Type\s*\/Page[^s]/g) || []).length; check("  has a page for every plan", n >= 17, n + " pages"); const p = await reopen(hb); check("  opens again", !!p && p.items === items); }

  console.log("handbook as one Word file, from another plan");
  await nav("#/home"); const had = new Set(files()); await ev("PM.exp.run('docx', true)");
  let wd = null; for (let t = 0; t < 60 && !wd; t++) { wd = files().find(f => !had.has(f) && f.endsWith(".docx")); await sleep(100); }
  check("export docx", !!wd, wd || "no file");
  if (wd) {
    const parts = unzipped(wd), doc = parts["word/document.xml"].toString("utf8"), bad = await sound(parts), n = rx => (doc.match(rx) || []).length;
    check("  every part is sound", bad.length === 0, bad.join(", ") || Object.keys(parts).length + " parts");
    check("  has a heading for every plan", n(/w:pStyle w:val="Heading1"/g) === 17, n(/w:pStyle w:val="Heading1"/g) + " headings");
    check("  charts are charts with their numbers", n(/<c:chart /g) === 3 && Object.keys(parts).filter(p => /embeddings\/.*xlsx$/.test(p)).length === 3, n(/<c:chart /g) + " charts");
    check("  drawings are shapes", n(/<wpg:wgp>/g) >= 6, n(/<wpg:wgp>/g) + " drawings, " + n(/<wps:wsp>/g) + " shapes");
    const far = Math.max(0, ...[...doc.matchAll(/<w:ind w:left="(\d+)"/g)].map(m => Number(m[1])));
    check("  no text is pushed out of its cell", far < 3000, "largest indent " + far);
    check("  texts in drawings keep their side", !/wrap="none"/.test(doc));
    check("  is in portrait throughout", n(/<w:pgSz /g) === 18 && n(/w:orient="landscape"/g) === 0, n(/<w:pgSz /g) + " sections");
    const p = await reopen(wd); check("  opens again", !!p && p.items === items);
  }

  console.log("portrait, or landscape where needed");
  const shapes = "PM.exp.pages().then(ps => ps.map(p => p.W < p.H ? 'p' : 'l').join(''))";
  await nav("#/stakeholder"); const up = await ev(shapes);
  await ev("PM.P.view.sheets = 'quer'; PM.save()"); const across = await ev(shapes); await ev("PM.P.view.sheets = 'hoch'; PM.save()");
  check("a landscape plan follows the switch", /^p+$/.test(up) && /^l+$/.test(across), up + " / " + across);
  const wideOnes = await ev("(async () => { const out = []; for (const b of PM.handbook()) { const s = await PM.exp.kit.laid(b, 'handbuch', true); s.body.querySelectorAll('table,svg,.bt,.organigramm-w').forEach(e => { const r = e.getBoundingClientRect(), o = s.body.getBoundingClientRect(); if (r.right > o.right + 1.5) out.push(b.id + ' ' + e.className); }); s.done(); } return out; })()");
  check("nothing sticks out of a portrait page", wideOnes.length === 0, wideOnes.join(", "));

  console.log("a long bar chart in the handbook");
  const long = await ev("(() => { const P = PM.clone(PM.P), one = P.items; P.items = [0, 1, 2].flatMap(k => one.map(x => ({ ...x, id: x.id + k, dep: [] }))); const all = PM.ganttPages(P, { row: 21, labW: 300 }), short = PM.ganttPages(PM.P, { row: 21, labW: 300 }); return { rows: P.items.length, parts: all.length, high: Math.max(...all.concat(short).map(g => g.viewBox.baseVal.height)), names: all.reduce((a, g) => a + g.querySelectorAll('.gt').length, 0), short: short.length }; })()");
  check("is split into drawings that fit on a page", long.parts > 1 && long.high <= 590 && long.short === 1, JSON.stringify(long));
  check("and keeps every row", long.names === long.rows);

  console.log("a newer version of the page");
  const quiet = await ev("(async () => { const f = window.fetch; let n = 0; window.fetch = (...a) => { n++; return f(...a); }; await PM.checkVersion(0); window.fetch = f; return n; })()");
  check("a copy without a version does not ask", quiet === 0);
  const told = await ev("(async () => { const f = window.fetch, say = v => { window.fetch = async () => new Response('window.PM_SITE = {\"version\":\"' + v + '\"};'); }; PM.site.version = 'one'; say('one'); await PM.checkVersion(0); const same = !!document.querySelector('.upd'); say('two'); await PM.checkVersion(0); window.fetch = f; return { same, other: !!document.querySelector('.upd') }; })()");
  check("it is offered when the version has changed, not before", !told.same && told.other, JSON.stringify(told));
  await shot("screen-update.png");
  const before = await ev("({ name: PM.P.name, n: PM.P.items.length })"); await ev("window.__old = 1; document.querySelector('.upd button').click()"); await sleep(1500);
  const after = await ev("({ old: window.__old === 1, name: PM.P.name, n: PM.P.items.length })");
  check("reloading keeps the project", !after.old && after.name === before.name && after.n === before.n, JSON.stringify(after));

  console.log("policy and console");
  const csp = await ev("window.__csp");
  check("no content policy violations", csp.length === 0, csp.join("; "));
  check("no errors, warnings or failed requests", problems.length === 0, [...new Set(problems)].join("\n          "));
} catch (e) { console.error(e); fails.push("crashed: " + e.message); }
finally {
  ws.close(); chrome.kill(); server.close();
  await sleep(300);
  try { rmSync(process.env.OUT ? profile : work, { recursive: true, force: true }); } catch {}
}
console.log(fails.length ? "\n" + fails.length + " check(s) failed" : "\nall checks passed");
process.exit(fails.length ? 1 : 0);
