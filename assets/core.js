/* Core: storage, routing, sheet frame and the editing components every tool is built from.
   Storage keys (bp.index, bp.p.<id>) and the project format go back to Balkenplan, the first tool,
   and are kept so that files and projects made with it still open. */
(() => {
"use strict";
const PM = window.PM = {};
/* The name on the bar, in titles and in file names. */
const NAME = PM.NAME = "PMsuite";
/* What only the person running a copy knows (site.js): { legal, legalLabel, source }, links must be http(s). The deploy step adds a version. */
const SITE = PM.site = (() => { const s = window.PM_SITE && typeof window.PM_SITE === "object" ? window.PM_SITE : {}, url = v => typeof v === "string" && /^https?:\/\//i.test(v) ? v : ""; return { legal: url(s.legal), legalLabel: typeof s.legalLabel === "string" ? s.legalLabel.slice(0, 40) : "", source: url(s.source), version: typeof s.version === "string" && /^[\w.-]{1,40}$/.test(s.version) ? s.version : "" }; })();
const DAY = 864e5;

// ---------------- language ----------------
const LS = (() => { try { const k = "__pm"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
let lang = "de";
try { const l = LS && LS.getItem("bp.lang"); lang = l === "en" || l === "de" ? l : (navigator.language || "de").toLowerCase().startsWith("de") ? "de" : "en"; } catch (e) {}
const L = PM.L = (de, en) => lang === "de" ? de : (en ?? de);
Object.defineProperty(PM, "lang", { get: () => lang });
const MONTHS = { de: ["Jän", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };

// ---------------- small utilities ----------------
const p2 = n => String(n).padStart(2, "0");
const uid = PM.uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clone = PM.clone = o => JSON.parse(JSON.stringify(o));
const isISO = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
const toD = iso => { const [y, m, d] = iso.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
const toISO = n => { const d = new Date(n * DAY); return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate()); };
const parts = n => { const d = new Date(n * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; };
const todayD = () => { const x = new Date(); return Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY); };
PM.date = { isISO, toD, toISO, parts, todayD, today: () => toISO(todayD()), add: (iso, n) => toISO(toD(iso) + n), diff: (a, b) => toD(b) - toD(a), months: () => MONTHS[lang] };
const nf = d => new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-GB", { minimumFractionDigits: 0, maximumFractionDigits: d });
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
PM.num = num;
PM.sum = (arr, fn) => arr.reduce((a, x, i) => a + num(fn ? fn(x, i) : x), 0);
PM.fmt = {
  d: iso => { if (!isISO(iso)) return ""; const q = parts(toD(iso)); return lang === "de" ? p2(q.d) + "." + p2(q.m + 1) + "." + q.y : q.d + " " + MONTHS.en[q.m] + " " + q.y; },
  ds: iso => { if (!isISO(iso)) return ""; const q = parts(toD(iso)); return lang === "de" ? p2(q.d) + "." + p2(q.m + 1) + "." + String(q.y).slice(2) : p2(q.d) + " " + MONTHS.en[q.m] + " " + String(q.y).slice(2); },
  dm: iso => { if (!isISO(iso)) return ""; const q = parts(toD(iso)); return lang === "de" ? p2(q.d) + "." + p2(q.m + 1) + "." : q.d + " " + MONTHS.en[q.m]; },
  n: (v, d = 0) => nf(d).format(num(v)),
  eur: v => "€\u00a0" + nf(0).format(Math.round(num(v))),
  pt: v => nf(1).format(num(v)) + " " + L("PT", "PD"),
  pct: v => nf(0).format(num(v)) + " %"
};

// ---------------- DOM builders ----------------
function build(el, attrs, kids) {
  if (attrs != null && (typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  const svg = el instanceof SVGElement;
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.setAttribute("class", ((el.getAttribute("class") || "") + " " + v).trim());
    else if (k === "style" && typeof v === "object") { for (const sk in v) { if (v[sk] == null) continue; if (sk.startsWith("--")) el.style.setProperty(sk, v[sk]); else el.style[sk] = v[sk]; } }
    else if (k === "text") el.textContent = v;
    else if (!svg && k in el && !k.startsWith("aria") && k !== "list" && k !== "role" && k !== "style") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  const add = c => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c instanceof Node ? c : String(c)); };
  kids.forEach(add);
  return el;
}
function sel(spec, make) {
  const m = spec.split("."), el = make(m[0] || "div");
  if (m.length > 1) el.setAttribute("class", m.slice(1).join(" "));
  return el;
}
/* h("td.num", {onclick}, child, [children]) */
const h = PM.h = (spec, attrs, ...kids) => build(sel(spec, t => document.createElement(t)), attrs, kids);
const svg = PM.svg = (spec, attrs, ...kids) => build(sel(spec, t => document.createElementNS("http://www.w3.org/2000/svg", t)), attrs, kids);

// ---------------- project model (shared with Balkenplan) ----------------
/* One project = one JSON object. Balkenplan owns the first block, each tool owns one slice below it.
   name, pl (project manager), ag (project owner), prefix, stand (as-of date), autoShift, view
   items: [{ id, name, level, type: "task"|"ms", s, e, r (responsible), dep: [ids], progress, msEnd?, msName?, color?,
             spec?: { inhalt: [], nicht: [], ergebnis: [], messung: [] }      work package specification
             fn?:   { [roleId]: "V"|"M"|"I"|"E" }                             function chart
             pt?:   { [resourceId]: days }, cost?: { material, fremd, sonst } resources and costs
             base?: iso, ist?: iso                                            milestone baseline and actual date
             weight?: number }]
   auftrag:   { startEvent, startDate, endEvent, endEventFormal, endDate, res: { pt, personal, material, fremd, sonst }, signed }
   ziele:     { haupt: [{ id, text, kpi }], zusatz: [{ id, text, kpi }], nicht: [{ id, text }] }
   org:       { pagRole, plRole, team: [{ id, title, name, tasks }], staff: [...], pla: [...] }   names of owner and manager are P.ag and P.pl
   ressourcen:[{ id, name, satz }]
   everything else is defined by the tool that owns it (see tools/*.js) */
const PALETTE = PM.PALETTE = ["#2563a8", "#d18f00", "#12857a", "#7b5aa6", "#c2410c", "#66727f", "#0e7490", "#a3367d", "#4d7c0f", "#8a5a2b"];
const DEFAULT_VIEW = { paper: "A4", orient: "quer", colorBy: "phase", barLabels: true, msNames: false, who: false, dates: false, deps: false, today: true, dpi: 300, sheets: "hoch" };
function tree(items, prefix) {
  const n = items.length, info = new Array(n), cnt = [], lastAt = [];
  for (let i = 0; i < n; i++) {
    const lv = items[i].level; cnt.length = lv + 1; cnt[lv] = (cnt[lv] || 0) + 1; lastAt[lv] = i; lastAt.length = lv + 1;
    let j = i + 1; while (j < n && items[j].level > lv) j++;
    info[i] = { code: (prefix ? prefix + "." : "") + cnt.join("."), parent: lv > 0 ? lastAt[lv - 1] : -1, kids: i + 1 < n && items[i + 1].level > lv, end: j };
  }
  return info;
}
PM.tree = tree;
function rollup(p) {
  const it = p.items, inf = tree(it, "");
  for (let i = it.length - 1; i >= 0; i--) {
    if (!inf[i].kids) continue;
    let s = Infinity, e = -Infinity;
    for (let j = i + 1; j < inf[i].end; j++) { s = Math.min(s, toD(it[j].s)); e = Math.max(e, toD(it[j].e)); }
    it[i].s = toISO(s); it[i].e = toISO(e); it[i].type = "task";
  }
  return inf;
}
/* Moves row i by delta days; a group moves all its rows. */
function shiftAt(p, inf, i, delta) {
  const it = p.items, move = x => { x.s = toISO(toD(x.s) + delta); x.e = toISO(toD(x.e) + delta); };
  if (inf[i].kids) { for (let j = i + 1; j < inf[i].end; j++) if (!inf[j].kids) move(it[j]); } else move(it[i]);
}
PM.shiftAt = shiftAt;
function schedule(p) {
  if (!p.autoShift) return;
  const it = p.items, byId = {}; it.forEach((x, i) => byId[x.id] = i);
  const inf = rollup(p);
  for (let pass = 0; pass < it.length * 2 + 4; pass++) {
    let changed = false;
    for (let i = 0; i < it.length; i++) {
      const x = it[i]; if (!x.dep || !x.dep.length) continue;
      let need = -Infinity;
      x.dep.forEach(id => { const j = byId[id]; if (j === undefined) return; const q = it[j], qe = toD(q.e); need = Math.max(need, (q.type === "ms" || x.type === "ms") ? qe : qe + 1); });
      const s = toD(x.s);
      if (need > s) { shiftAt(p, inf, i, need - s); rollup(p); changed = true; }
    }
    if (!changed) break;
  }
}
/* Which links can be met at all. Nodes: 2i = start of row i, 2i + 1 = its end. A group starts with its rows and
   ends with them, a link runs from the end of the predecessor to the start of the successor.
   reach(a, b): is there a path from node a to node b? */
function depGraph(it, inf) {
  const out = Array.from({ length: it.length * 2 }, () => []), at = {};
  it.forEach((x, i) => {
    at[x.id] = i;
    if (!inf[i].kids) out[2 * i].push(2 * i + 1);
    const p = inf[i].parent; if (p >= 0) { out[2 * p].push(2 * i); out[2 * i + 1].push(2 * p + 1); }
  });
  const reach = (from, to) => { const seen = new Set([from]), st = [from]; while (st.length) { const a = st.pop(); if (a === to) return true; for (const b of out[a]) if (!seen.has(b)) { seen.add(b); st.push(b); } } return false; };
  return { out, at, reach };
}
/* Drops links that would close a circle: a row linked to its own group, or a chain that comes back to itself.
   Such a link can never be met and would push the dates further out with every change. */
function cleanDeps(it, inf) {
  if (!it.some(x => x.dep.length)) return;
  const g = depGraph(it, inf);
  it.forEach((x, i) => { x.dep = x.dep.filter(id => { const j = g.at[id]; if (g.reach(2 * i, 2 * j + 1)) return false; g.out[2 * j + 1].push(2 * i); return true; }); });
}
/* Can row a be a predecessor of row b? */
PM.canLink = (p, aId, bId) => {
  if (aId === bId) return false;
  const it = p.items, g = depGraph(it, tree(it, "")), ia = g.at[aId], ib = g.at[bId];
  if (ia === undefined || ib === undefined) return false;
  it.forEach((x, i) => (x.dep || []).forEach(id => { const j = g.at[id]; if (j !== undefined) g.out[2 * j + 1].push(2 * i); }));
  return !g.reach(2 * ib, 2 * ia + 1);
};
function fix(p) {
  p.app = p.app || "balkenplan"; p.v = p.v || 1; p.id = p.id || uid();
  p.name = String(p.name ?? ""); p.pl = String(p.pl ?? ""); p.ag = String(p.ag ?? ""); p.stand = isISO(p.stand) ? p.stand : "";
  p.view = { ...DEFAULT_VIEW, ...(p.view || {}) };
  if (typeof p.autoShift !== "boolean") p.autoShift = true;
  if (typeof p.prefix !== "string") p.prefix = "1";
  const it = p.items = (Array.isArray(p.items) ? p.items : []).filter(x => x && typeof x === "object");
  const seen = new Set();
  it.forEach((x, i) => {
    if (!x.id || seen.has(x.id)) x.id = uid(); seen.add(x.id);
    x.name = String(x.name ?? ""); x.r = String(x.r ?? "");
    const max = i === 0 ? 0 : it[i - 1].level + 1; x.level = Math.max(0, Math.min(Number(x.level) | 0, max));
    if (!isISO(x.s)) x.s = toISO(todayD()); if (!isISO(x.e)) x.e = x.s;
    if (x.type !== "ms") x.type = "task"; if (x.type === "ms") x.e = x.s;
    if (toD(x.e) < toD(x.s)) x.e = x.s;
    x.progress = Math.max(0, Math.min(100, Number(x.progress) || 0));
    if (x.color && !/^#[0-9a-f]{6}$/i.test(x.color)) delete x.color;
  });
  const inf = tree(it, "");
  it.forEach((x, i) => { if (inf[i].kids && x.type === "ms") x.type = "task"; });
  const ids = new Set(it.map(x => x.id));
  it.forEach(x => { x.dep = [...new Set((Array.isArray(x.dep) ? x.dep : []).filter(d => ids.has(d) && d !== x.id))]; });
  cleanDeps(it, inf);
  rollup(p); schedule(p);
  return p;
}
PM.fix = fix;
PM.DEFAULT_VIEW = DEFAULT_VIEW;

/* Work breakdown rows with everything a tool needs: code, kind, phase colour.
   kind: "phase" (top level with children) | "sum" (deeper group) | "ap" (work package) | "ms" (milestone) */
PM.wbs = (p = P) => {
  const it = p.items, inf = tree(it, p.prefix), tops = [];
  it.forEach((x, i) => { if (x.level === 0) tops.push(i); });
  let top = -1;
  return it.map((x, i) => {
    if (x.level === 0) top = i;
    const kind = inf[i].kids ? (x.level === 0 ? "phase" : "sum") : x.type === "ms" ? "ms" : "ap";
    return { it: x, i, id: x.id, code: inf[i].code, level: x.level, kids: inf[i].kids, parent: inf[i].parent, end: inf[i].end, top, kind, color: it[top].color || PALETTE[tops.indexOf(top) % PALETTE.length] };
  });
};
PM.aps = p => PM.wbs(p).filter(r => r.kind === "ap");
PM.phases = p => PM.wbs(p).filter(r => r.level === 0);
/* Milestones: milestone rows plus work packages whose end is marked as a milestone in Balkenplan. */
PM.milestones = p => PM.wbs(p).filter(r => r.kind === "ms" || (r.it.msEnd && !r.kids))
  .map(r => ({ ...r, name: r.kind === "ms" ? r.it.name : (r.it.msName || r.it.name), date: r.kind === "ms" ? r.it.s : r.it.e }))
  .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.i - b.i);
PM.span = (p = P) => { if (!p.items.length) return null; let s = Infinity, e = -Infinity; p.items.forEach(x => { s = Math.min(s, toD(x.s)); e = Math.max(e, toD(x.e)); }); return { s: toISO(s), e: toISO(e), days: e - s + 1 }; };
/* Overall progress: duration-weighted mean of work package progress, or item.weight where set. */
PM.progress = (p = P) => { let w = 0, a = 0; PM.aps(p).forEach(r => { const g = num(r.it.weight) || (toD(r.it.e) - toD(r.it.s) + 1); w += g; a += g * num(r.it.progress); }); return w ? a / w : 0; };
/* Person days and costs per work package and in total.
   item.pt = { [resourceId]: days }, P.ressourcen = [{ id, name, satz }] (day rate), item.cost = { material, fremd, sonst } */
PM.costOf = (it, p = P) => {
  const rate = {}; (Array.isArray(p.ressourcen) ? p.ressourcen : []).forEach(r => rate[r.id] = num(r.satz));
  let pt = 0, personal = 0; for (const k in it.pt || {}) if (k in rate) { pt += num(it.pt[k]); personal += num(it.pt[k]) * rate[k]; }
  const c = it.cost || {}, material = num(c.material), fremd = num(c.fremd), sonst = num(c.sonst);
  return { pt, personal, material, fremd, sonst, total: personal + material + fremd + sonst };
};
PM.costs = (p = P) => {
  const z = () => ({ pt: 0, personal: 0, material: 0, fremd: 0, sonst: 0, total: 0 }), tot = z(), byPhase = [];
  let cur = null;
  PM.wbs(p).forEach(r => {
    if (r.level === 0) { cur = { row: r, ...z() }; byPhase.push(cur); }
    if (r.kids) return;
    const c = PM.costOf(r.it, p); for (const k in c) { tot[k] += c[k]; if (cur) cur[k] += c[k]; }
  });
  return { ...tot, byPhase };
};
PM.ziele = (p = P) => { const z = PM.def(p, "ziele", {}); ["haupt", "zusatz", "nicht"].forEach(k => PM.def(z, k, [])); return z; };
PM.org = (p = P) => { const o = PM.def(p, "org", {}); ["team", "staff", "pla"].forEach(k => PM.def(o, k, [])); return o; };
/* get-or-create a slice of the project: PM.def(P, "risiken", []) */
PM.def = (obj, key, val) => { if (obj[key] == null || typeof obj[key] !== typeof val || Array.isArray(obj[key]) !== Array.isArray(val)) obj[key] = val; return obj[key]; };

// ---------------- storage ----------------
let P = null, lastJSON = "", undoS = [], redoS = [], lastSaveT = 0, savedAt = 0, saveT = 0, fileHandle = null, fileT = 0;
Object.defineProperty(PM, "P", { get: () => P });
const idxGet = () => { try { return JSON.parse(LS.getItem("bp.index")) || { ids: [], meta: {}, current: null }; } catch (e) { return { ids: [], meta: {}, current: null }; } };
const idxSet = x => { try { LS.setItem("bp.index", JSON.stringify(x)); } catch (e) {} };
const snap = () => { const u = P.updated; delete P.updated; const s = JSON.stringify(P); P.updated = u; return s; };
function persist(force) {
  clearTimeout(saveT); saveT = 0;
  if (!P) return;
  let json = snap(); const now = Date.now();
  if (json === lastJSON) return;
  if (P.blank) { delete P.blank; json = snap(); }
  if (lastJSON && (force || now - lastSaveT > 1500)) { undoS.push(lastJSON); if (undoS.length > 150) undoS.shift(); }
  redoS = []; lastJSON = json; lastSaveT = now;
  write();
}
function write() {
  P.updated = Date.now();
  if (LS) try {
    LS.setItem("bp.p." + P.id, JSON.stringify(P));
    const x = idxGet(); if (!x.ids.includes(P.id)) x.ids.push(P.id); x.meta[P.id] = { name: P.name, updated: P.updated }; x.current = P.id; idxSet(x);
    savedAt = Date.now();
  } catch (e) { savedAt = 0; }
  paintSave();
  if (fileHandle) { clearTimeout(fileT); fileT = setTimeout(writeFile, 800); }
}
function paintSave() {
  const el = document.getElementById("saveState"); if (!el) return;
  const d = new Date(savedAt), day = d.toDateString() === new Date().toDateString() ? "" : p2(d.getDate()) + "." + p2(d.getMonth() + 1) + ". ";
  el.textContent = !LS || !savedAt ? L("Nicht gespeichert", "Not saved") : (fileHandle ? fileHandle.name + " · " : L("Gespeichert ", "Saved ")) + day + p2(d.getHours()) + ":" + p2(d.getMinutes());
  const u = document.getElementById("bUndo"), r = document.getElementById("bRedo");
  if (u) u.disabled = !undoS.length; if (r) r.disabled = !redoS.length;
}
/* Call after changing a value while the user keeps typing: saves soon, refreshes live() nodes, no re-render. */
PM.save = () => { if (!saveT) saveT = setTimeout(persist, 300); refreshLives(); };
/* Call after a structural change (row added, removed, moved): saves now and re-renders the current tool.
   A tool that redraws itself passes { quiet: true }: saved as one undo step, no re-render. */
PM.commit = (fn, o) => { if (fn) fn(P); fix(P); persist(true); if (!(o && o.quiet)) render(); };
/* Write pending changes now, before something reads the project as a whole. */
PM.persist = () => persist();
PM.undo = () => { persist(); if (!undoS.length) return; redoS.push(lastJSON); P = fix(JSON.parse(undoS.pop())); lastJSON = snap(); write(); render(); };
PM.redo = () => { persist(); if (!redoS.length) return; undoS.push(lastJSON); P = fix(JSON.parse(redoS.pop())); lastJSON = snap(); write(); render(); };
function forget(id) {
  try { LS && LS.removeItem("bp.p." + id); } catch (e) {}
  const x = idxGet(); x.ids = x.ids.filter(i => i !== id); delete x.meta[id]; if (x.current === id) x.current = x.ids[0] || null; idxSet(x);
}
function open(p, keepHandle) {
  persist();
  if (fileT) writeFile();
  const left = P && P.blank && P.id !== p.id ? P.id : null;
  P = fix(p); undoS = []; redoS = []; lastJSON = ""; if (!keepHandle) fileHandle = null;
  lastJSON = snap(); write(); if (left) forget(left); render();
}
const loadP = id => { try { const s = LS && LS.getItem("bp.p." + id); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
PM.projects = () => { const x = LS ? idxGet() : { ids: [], meta: {} }; return x.ids.map(id => ({ id, name: id === P.id ? P.name : (x.meta[id] || {}).name || "–", updated: (x.meta[id] || {}).updated || 0 })).sort((a, b) => a.name.localeCompare(b.name)); };
PM.openId = id => { const p = loadP(id); if (p) open(p); };
/* A new project is empty. It carries the mark "blank" until the first change; a blank project that is left is not kept. */
PM.blank = name => ({ app: "balkenplan", v: 1, id: uid(), name: name || L("Neues Projekt", "New project"), pl: "", ag: "", prefix: "1", stand: "", autoShift: true, items: [], blank: true });
PM.newProject = () => open(PM.blank());
PM.duplicate = () => { const p = clone(P); p.id = uid(); p.name = P.name + L(" (Kopie)", " (copy)"); open(p); };
PM.remove = () => {
  persist();
  const old = P; forget(P.id);
  const x = idxGet(), next = x.current && loadP(x.current);
  open(next || PM.blank());
  toast(L("Projekt gelöscht", "Project deleted"), L("Rückgängig", "Undo"), () => open(old));
};

// ---------------- files ----------------
const slug = PM.slug = s => (String(s || "Projekt").normalize("NFKD").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_") || "Projekt");
const fileBlob = PM.fileBlob = () => new Blob([JSON.stringify(P, null, 1)], { type: "application/json" });
const fileName = PM.fileName = () => slug(P.name) + "." + NAME.toLowerCase() + ".json";
const FILES = ".json,.jpg,.jpeg,.png,.pdf,.docx,.csv,.txt";
/* Handle and content are taken when the call is made: the project may change while the file is being written. */
async function writeFile() {
  clearTimeout(fileT); fileT = 0;
  const fh = fileHandle; if (!fh) return false;
  const blob = fileBlob();
  try { const w = await fh.createWritable(); await w.write(blob); await w.close(); paintSave(); return true; }
  catch (e) { if (fileHandle === fh) { fileHandle = null; paintSave(); } toast(L("Datei nicht mehr erreichbar. Bitte neu speichern.", "File is out of reach. Please save again.")); return false; }
}
PM.saveFile = async () => {
  persist();
  const name = fileName();
  if (window.showSaveFilePicker) {
    try {
      fileHandle = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: NAME, accept: { "application/json": [".json"] } }] });
      if (await writeFile()) toast(L("Änderungen gehen ab jetzt auch in diese Datei.", "Changes are now written to this file too.")); return;
    } catch (e) { if (e && e.name === "AbortError") return; }
  }
  const a = h("a", { href: URL.createObjectURL(fileBlob()), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
/* Opens a project from any file that carries one: the JSON file, an exported JPG, PNG, PDF or Word file, or a CSV table.
   Only a JSON file stays connected for writing. */
async function importFile(file, handle) {
  const none = () => toast(L("In dieser Datei ist kein Projekt.", "This file holds no project."));
  let p = null;
  try { p = PM.exp ? await PM.exp.read(file) : JSON.parse(await file.text()); } catch (e) { p = null; }
  if (!p || !Array.isArray(p.items)) return none();
  const local = p.id && loadP(p.id);
  open(p); fileHandle = handle && /\.json$/i.test(file.name || "") ? handle : null; paintSave();
  toast(L("Geöffnet: ", "Opened: ") + P.name, local ? L("Vorherigen Stand zurückholen", "Restore previous version") : null, local ? () => open(local) : null);
}
PM.importFile = importFile;
PM.openFile = async () => {
  if (window.showOpenFilePicker) {
    try { const [fh] = await window.showOpenFilePicker({ types: [{ description: NAME, accept: { "application/json": [".json"], "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "application/pdf": [".pdf"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"], "text/csv": [".csv"] } }] }); await importFile(await fh.getFile(), fh); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  const inp = h("input", { type: "file", accept: FILES, hidden: true, onchange: async () => { const f = inp.files[0]; inp.remove(); if (f) importFile(f); } });
  inp.addEventListener("cancel", () => inp.remove()); document.body.append(inp); inp.click();
};
window.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
window.addEventListener("drop", e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); importFile(f); });
window.addEventListener("storage", e => {
  if (!P || e.key !== "bp.p." + P.id || !e.newValue || saveT) return;
  try { const p = JSON.parse(e.newValue); if ((p.updated || 0) > (P.updated || 0)) { P = fix(p); lastJSON = snap(); savedAt = P.updated; undoS = []; redoS = []; render(); } } catch (err) {}
});
/* The same project may be open in another tab: pick up its changes when this page comes back. */
function syncFromStore() {
  if (!LS || !P || saveT) return;
  try { const p = JSON.parse(LS.getItem("bp.p." + P.id) || "null"); if (p && (p.updated || 0) > (P.updated || 0)) { P = fix(p); lastJSON = snap(); savedAt = P.updated; undoS = []; redoS = []; render(); } } catch (e) {}
}
window.addEventListener("pageshow", e => { if (e.persisted) syncFromStore(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncFromStore(); });
const flush = () => { persist(); if (fileT) writeFile(); };
window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

// ---------------- tools registry ----------------
const tools = {};
/* id lists fix the order on the overview and in the handbook, independent of script order */
const GROUPS = PM.groups = [
  { id: "start", de: "Abgrenzung", en: "Scope", ids: ["auftrag", "ziele", "zeitkontext", "stakeholder", "sachkontext"] },
  { id: "org", de: "Organisation", en: "Organisation", ids: ["organigramm", "funktionen", "kommunikation", "regeln"] },
  { id: "plan", de: "Planung", en: "Planning", ids: ["ergebnisse", "psp", "ap", "meilensteine", "balkenplan", "personal", "kosten", "risiken"] },
  { id: "ctrl", de: "Controlling", en: "Controlling", ids: ["todos", "protokoll", "board", "bericht", "mta"] },
  { id: "close", de: "Abschluss", en: "Closing", ids: ["abschluss", "lessons"] },
  { id: "kit", de: "Werkzeugkasten", en: "Toolbox", ids: ["wuerdigkeit", "schaetzung", "nutzwert", "arbeitstage"] }
];
/* PM.register({ id, title: () => L(..), phb: "1.4"?, land?, wide?, raw?, render(ctx), fill(P)?, sample(P, D)?, xp?, hoch(sheet)? })
   land, wide: the sheet is landscape. An export in portrait gives its copy the class "hoch" instead, for rules of its own,
   and hands it to hoch(sheet) where that is not enough. A drawing with svg.narrow = () => svg is replaced by that one.
   raw: the tool lays out the whole desk itself. xp: its own export, see assets/export.js. */
PM.register = def => { tools[def.id] = def; };
PM.tools = () => GROUPS.flatMap((g, gi) => g.ids.filter(id => tools[id]).map((id, ti) => ({ ...tools[id], def: tools[id], group: g, code: "1." + (gi + 1) + "." + (ti + 1) })));
PM.tool = id => PM.tools().find(t => t.id === id);
PM.fillOf = t => { try { return Math.max(0, Math.min(1, num(t.def.fill ? t.def.fill(P) : 0))); } catch (e) { return 0; } };

// ---------------- sample project ----------------
PM.sample = () => {
  const de = lang === "de", t0 = todayD(), d0 = t0 + (8 - parts(t0).wd) % 7, D = n => toISO(d0 + n), N = (a, b) => de ? a : b;
  const R = { pl: N("Projektleitung", "Project lead"), fm: "Facility", it: "IT", hr: N("Personal", "HR"), ek: N("Einkauf", "Purchasing") };
  const rows = [
    ["1.1", N("Projektmanagement", "Project management")],
    ["1.1.1", N("Projekt gestartet", "Project started"), 0, 0, R.pl, [], 1],
    ["1.1.2", N("Projektstart durchführen", "Run project start"), 0, 4, R.pl, ["1.1.1"]],
    ["1.1.3", N("Projekt koordinieren", "Coordinate project"), 7, 88, R.pl, ["1.1.2"]],
    ["1.1.4", N("Projektcontrolling durchführen", "Run project controlling"), 7, 88, R.pl, ["1.1.2"]],
    ["1.1.5", N("Projektabschluss durchführen", "Run project closing"), 91, 95, R.pl, ["1.4.4"]],
    ["1.1.6", N("Projekt abgeschlossen", "Project closed"), 95, 95, R.pl, ["1.1.5"], 1],
    ["1.2", N("Planung", "Planning")],
    ["1.2.1", N("Flächenbedarf und Budget festlegen", "Define space needs and budget"), 0, 11, R.fm, ["1.1.1"]],
    ["1.2.2", N("Standorte besichtigen und auswählen", "View and select premises"), 14, 25, R.fm, ["1.2.1"], 0, N("Mietvertrag unterzeichnet", "Lease signed")],
    ["1.3", N("Ausbau", "Fit-out")],
    ["1.3.1", N("Raum- und Belegungsplan erstellen", "Draw up floor and seating plan"), 28, 39, R.fm, ["1.2.2"]],
    ["1.3.2", N("Umbau und Malerarbeiten durchführen", "Carry out renovation and painting"), 42, 67, R.fm, ["1.3.1"], 0, N("Umbau abgenommen", "Fit-out accepted")],
    ["1.3.3", N("Möbel bestellen und liefern", "Order and deliver furniture"), 42, 74, R.ek, ["1.3.1"]],
    ["1.3.4", N("IT und Netzwerk einrichten", "Set up IT and network"), 70, 74, R.it, ["1.3.2"]],
    ["1.4", N("Umzug", "Move")],
    ["1.4.1", N("Umzugsfirma beauftragen", "Hire movers"), 28, 32, R.ek, ["1.2.2"]],
    ["1.4.2", N("Packen und beschriften", "Pack and label"), 77, 80, R.hr, ["1.4.1"]],
    ["1.4.3", N("Umzug erfolgt", "Move completed"), 81, 81, R.fm, ["1.4.2", "1.3.3", "1.3.4"], 1],
    ["1.4.4", N("Auspacken und einrichten", "Unpack and set up"), 84, 88, R.hr, ["1.4.3"]],
    ["1.5", N("Übergabe", "Handover")],
    ["1.5.1", N("Neue Adresse bekannt geben", "Announce the new address"), 84, 88, R.hr, ["1.4.3"]],
    ["1.5.2", N("Alte Räume übergeben", "Hand over the old premises"), 91, 94, R.fm, ["1.4.4"], 0, N("Alte Räume übergeben", "Old premises handed over")]
  ];
  const map = {};
  const items = rows.map(([c, name, s, e, r, dep, ms, msName]) => {
    const it = { id: uid(), name, level: c.split(".").length - 2, type: ms ? "ms" : "task", s: D(s || 0), e: D(e || 0), r: r || "", dep: dep || [] };
    if (msName) { it.msEnd = true; it.msName = msName; }
    return map[c] = it;
  });
  items.forEach(it => it.dep = it.dep.map(c => map[c] && map[c].id).filter(Boolean));
  const p = fix({ app: "balkenplan", v: 1, id: uid(), name: N("Beispiel: Büroumzug", "Example: office move"), pl: "", ag: "", prefix: "1", stand: "", autoShift: true, items });
  /* each tool adds its own slice; S gives sample helpers */
  const S = { D, N, R, code: c => map[c], de };
  GROUPS.flatMap(g => g.ids).map(id => tools[id]).forEach(t => { if (t && t.sample) try { t.sample(p, S); } catch (e) { console.error("sample", t.id, e); } });
  return fix(p);
};
PM.loadSample = () => open(PM.sample());

/* Tool-specific styles, added once: PM.css("risiken", ".rk-matrix{...}") */
PM.css = (id, css) => { if (document.getElementById("css-" + id)) return; const el = h("style", css); el.id = "css-" + id; document.head.append(el); };

// ---------------- live nodes, focus keys ----------------
let lives = [], fkN = 0, liveRAF = 0;
/* A region that recomputes after every change: PM.live(() => PM.fmt.eur(total())) or with a tag: PM.live("td.num", fn) */
PM.live = (a, b) => {
  const fn = b || a, el = b ? h(a) : h("span.live");
  const run = () => { let v; try { v = fn(); } catch (e) { console.error(e); v = "–"; } el.replaceChildren(...[].concat(v).filter(x => x != null).map(x => x instanceof Node ? x : String(x))); };
  run(); lives.push({ el, run }); return el;
};
function refreshLives() {
  if (liveRAF) return;
  liveRAF = requestAnimationFrame(() => { liveRAF = 0; const a = document.activeElement; lives = lives.filter(l => l.el.isConnected); lives.forEach(l => { if (!(a && l.el.contains(a) && a !== document.body)) l.run(); }); });
}
const fk = el => { el.dataset.fk = String(fkN++); return el; };

// ---------------- editing components ----------------
const ui = PM.ui = {};
/* Text bound to obj[key]. Wraps and prints like normal text. o: { ph, single, cls, label, oninput, onenter, commit } */
ui.text = (obj, key, o = {}) => {
  const el = h("div.ed" + (o.single ? ".one" : ""), { class: o.cls, role: "textbox", "aria-label": o.label || o.ph || null, "aria-multiline": o.single ? null : "true", "data-ph": o.ph || null, spellcheck: false, tabIndex: 0 });
  el.contentEditable = "plaintext-only"; if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";
  el.textContent = obj[key] ?? ""; fk(el);
  el.addEventListener("input", () => {
    let v = el.innerText.replace(/ /g, " ").replace(/\n$/, ""); if (o.single) v = v.replace(/\s*\n\s*/g, " ");
    if (!v.trim() && el.firstChild) el.textContent = ""; obj[key] = v.trim() ? v : ""; if (o.oninput) o.oninput(obj[key]); PM.save();
  });
  el.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing && (o.single || e.metaKey || e.ctrlKey)) { e.preventDefault(); if (o.onenter) o.onenter(e); else el.blur(); }
    if (o.onkey) o.onkey(e, el);
  });
  el.addEventListener("paste", e => { if (el.contentEditable === "plaintext-only" && !o.onpaste) return; e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData("text"); if (o.onpaste && o.onpaste(t, e)) return; document.execCommand("insertText", false, o.single ? t.replace(/\s*\n\s*/g, " ") : t); });
  if (o.commit) el.addEventListener("blur", () => { if (snap() !== lastJSON) PM.commit(); });
  return el;
};
/* Number bound to obj[key]. o: { unit: "€"|"PT"|"%"|text, digits, w, ph, min, max, commit, oninput } */
ui.num = (obj, key, o = {}) => {
  const dig = o.digits ?? (o.unit === "PT" ? 1 : 0);
  const show = () => obj[key] == null || obj[key] === "" ? "" : nf(dig).format(num(obj[key]));
  const el = fk(h("input.num", { type: "text", inputMode: "decimal", value: show(), placeholder: o.ph ?? "", "aria-label": o.label || null, style: { width: o.w || "7ch" }, autocomplete: "off" }));
  const parse = s => {
    s = String(s).trim().replace(/[^\d,.\-]/g, ""); if (!s) return null;
    const dec = lang === "de" ? "," : ".", grp = lang === "de" ? "." : ",", body = s.replace(/^-/, "");
    if (body.includes(dec) || /^\d{1,3}([.,]\d{3})+$/.test(body)) s = s.split(grp).join("").replace(dec, "."); else s = s.replace(grp, ".");
    let n = parseFloat(s); if (!Number.isFinite(n)) return null; if (o.min != null) n = Math.max(o.min, n); if (o.max != null) n = Math.min(o.max, n); return n;
  };
  el.addEventListener("focus", () => { if (obj[key] != null && obj[key] !== "") el.value = String(obj[key]).replace(".", lang === "de" ? "," : "."); el.select(); });
  el.addEventListener("input", () => { obj[key] = parse(el.value); if (o.oninput) o.oninput(obj[key]); PM.save(); });
  el.addEventListener("blur", () => { el.value = show(); if (o.commit && snap() !== lastJSON) PM.commit(); });
  el.addEventListener("keydown", e => { if (e.key === "Enter") el.blur(); });
  if (!o.unit) return el;
  return h("span.numu", el, h("span.unit", o.unit === "PT" ? L("PT", "PD") : o.unit));
};
ui.date = (obj, key, o = {}) => {
  const el = fk(h("input.dt", { type: "date", value: isISO(obj[key]) ? obj[key] : "", "aria-label": o.label || null, min: o.min || null, max: o.max || null }));
  const mark = () => el.classList.toggle("nil", !el.value); mark();
  el.addEventListener("change", () => { obj[key] = el.value || ""; mark(); if (o.onchange) o.onchange(obj[key]); if (o.commit) PM.commit(); else PM.save(); });
  return el;
};
/* opts: ["a","b"] or [["value","Label"], ...] */
ui.select = (obj, key, opts, o = {}) => {
  const el = fk(h("select.sl", { "aria-label": o.label || null }, (o.none != null ? [["", o.none]] : []).concat(opts.map(x => Array.isArray(x) ? x : [x, x])).map(([v, l]) => h("option", { value: v, selected: String(obj[key] ?? "") === String(v) }, l))));
  el.addEventListener("change", () => { obj[key] = el.value; if (o.onchange) o.onchange(el.value); if (o.commit) PM.commit(); else PM.save(); });
  return el;
};
ui.check = (obj, key, o = {}) => {
  const el = fk(h("input.ck", { type: "checkbox", checked: !!obj[key], "aria-label": o.label || null }));
  el.addEventListener("change", () => { obj[key] = el.checked; if (o.onchange) o.onchange(el.checked); if (o.commit) PM.commit(); else PM.save(); });
  return o.text ? h("label.ckl", el, h("span", o.text)) : el;
};
/* Segmented choice. opts: [["value","Label","title"?], ...]; o.toggle lets a second click clear the value. */
ui.seg = (obj, key, opts, o = {}) => {
  const box = h("span.seg" + (o.cls ? "." + o.cls : ""), { role: "group", "aria-label": o.label || null });
  opts.forEach(([v, l, title]) => box.append(fk(h("button", { type: "button", "aria-pressed": String(obj[key] === v), title: title || null, "data-v": String(v), onclick: () => {
    obj[key] = o.toggle && obj[key] === v ? (o.off ?? "") : v;
    [...box.children].forEach(b => b.setAttribute("aria-pressed", String(String(obj[key]) === b.dataset.v)));
    if (o.onchange) o.onchange(obj[key]); if (o.commit) PM.commit(); else PM.save();
  } }, l))));
  return box;
};
/* Traffic light: "g" on plan, "y" in difficulty, "r" in crisis */
ui.ampel = (obj, key, o = {}) => ui.seg(obj, key, [["g", "", L("im Plan", "on plan")], ["y", "", L("in Schwierigkeiten", "in difficulty")], ["r", "", L("in der Krise", "in crisis")]], { ...o, cls: "ampel", label: o.label || L("Status", "Status") });
ui.ampelDot = v => h("span.dot." + (v === "g" || v === "y" || v === "r" ? v : "n"));
/* Free text with suggestions from the project organisation (roles and names). */
ui.who = (obj, key, o = {}) => {
  const el = fk(h("input.who", { type: "text", value: obj[key] ?? "", list: "pm-who", placeholder: o.ph ?? "", "aria-label": o.label || L("Wer", "Who"), autocomplete: "off", style: o.w ? { width: o.w } : null }));
  el.addEventListener("input", () => { obj[key] = el.value; PM.save(); });
  return el;
};
PM.people = () => {
  const s = new Set(), o = P.org || {};
  if (P.pl) s.add(P.pl);
  ["team", "staff", "pla"].forEach(k => (Array.isArray(o[k]) ? o[k] : []).forEach(r => { if (r && (r.name || r.title)) s.add(r.name || r.title); }));
  P.items.forEach(x => { if (x.r) s.add(x.r); });
  return [...s];
};
/* Pick a work package or phase by PSP code. o.kind: "ap" (default) | "phase" | "all" */
ui.psp = (obj, key, o = {}) => ui.select(obj, key, PM.wbs().filter(r => o.kind === "all" ? true : o.kind === "phase" ? r.level === 0 : r.kind === "ap" || r.kind === "ms").map(r => [r.id, r.code + " " + r.it.name]), { none: o.none ?? "–", ...o });
/* Tools that list the structure without owning it can still add to it and rename it, so each of them works on its own.
   PM.addItem("ap" | "ms" | "phase", extra?) appends a row after the last one. */
PM.addItem = (kind, extra) => {
  const it = P.items, last = it[it.length - 1], ms = kind === "ms", s = last ? toD(last.e) + (ms || last.type === "ms" ? 0 : 1) : todayD();
  const x = { id: uid(), name: "", level: kind === "phase" || !last ? 0 : Math.min(1, last.level), type: ms ? "ms" : "task", s: toISO(s), e: toISO(ms ? s : s + 6), r: "", dep: [], ...(extra || {}) };
  it.push(x); PM.commit(); return x;
};
const itemLabel = kind => kind === "ms" ? L("Meilenstein", "Milestone") : kind === "phase" ? L("Phase", "Phase") : L("Arbeitspaket", "Work package");
/* focus the name of a row inside the sheet the user is working in (the handbook shows a row in several plans) */
PM.focusItem = (id, from) => { const k = from ? [...document.querySelectorAll(".sheet")].indexOf(from.closest(".sheet")) : -1; requestAnimationFrame(() => caretEnd((document.querySelectorAll(".sheet")[k] || document).querySelector('[data-item="' + CSS.escape(id) + '"]'))); };
ui.addItem = (kind, label, extra) => h("button.add.np", { type: "button", onclick: e => { const from = e.currentTarget, x = PM.addItem(kind, extra); PM.focusItem(x.id, from); } }, "+ " + (label || itemLabel(kind)));
/* Name of a structure row (r from PM.wbs). Backspace in an empty name removes a row that has nothing below it. */
ui.item = (r, o = {}) => {
  const it = r.it, el = ui.text(it, o.key || "name", { single: true, ph: itemLabel(r.kind === "ms" ? "ms" : r.level === 0 && o.phase ? "phase" : "ap"), label: L("Bezeichnung", "Name"), ...o,
    onkey: e => { if (e.key !== "Backspace" || it[o.key || "name"] || r.kids || o.key) return; e.preventDefault(); const i = P.items.indexOf(it); if (i < 0) return; P.items.splice(i, 1); PM.commit(); toast(L("Zeile gelöscht", "Row deleted"), L("Rückgängig", "Undo"), PM.undo); } });
  el.dataset.item = it.id; return el;
};
/* A milestone's current date as a bindable value; setting it writes back to the schedule. */
PM.msDate = m => ({ get v() { return m.kind === "ms" ? m.it.s : m.it.e; }, set v(val) { if (!isISO(val)) return; if (m.kind === "ms") { m.it.s = val; m.it.e = val; } else { m.it.e = val; if (m.it.s > val) m.it.s = val; } } });
PM.codeOf = id => { const r = PM.wbs().find(x => x.id === id); return r ? r.code : ""; };
ui.btn = (label, onclick, o = {}) => h("button.btn" + (o.pri ? ".pri" : "") + (o.q ? ".q" : "") + (o.sm ? ".sm" : ""), { type: "button", onclick, title: o.title || null, disabled: !!o.disabled, "aria-label": o.aria || null }, label);
ui.field = (label, control, o = {}) => h("div.fld" + (o.cls ? "." + o.cls : ""), { style: o.w ? { flexBasis: o.w } : null }, h("div.lab", label), control);
ui.h2 = (text, ...right) => h("h2.h2", h("span", text), right.length ? h("span.h2r.np", right) : null);
ui.note = text => h("p.note.np", text);
ui.empty = (text, btn) => h("div.empty.np", h("div", text), btn || null);

/* Bullet list bound to arr. Enter adds a line, Backspace on an empty line removes it.
   Plain strings by default; with o.key the rows are objects: ui.list(P.ziele.haupt, { key: "text", make: () => ({ id: PM.uid(), text: "" }) })
   o: { ph, cls, key, make } */
ui.list = (arr, o = {}) => {
  const box = h("ul.bl" + (o.cls ? "." + o.cls : "")), K = o.key;
  const mk = () => K ? (o.make ? o.make() : { id: uid(), [K]: "" }) : "";
  const val = i => K ? arr[i][K] : arr[i];
  const draw = focusI => {
    if (!arr.length) arr.push(mk());
    box.replaceChildren(...arr.map((_, i) => {
      const ed = ui.text(K ? arr[i] : arr, K || i, { ph: i === 0 ? o.ph : "", single: true, label: o.label || o.ph,
        onenter: () => { arr.splice(i + 1, 0, mk()); PM.save(); draw(i + 1); },
        onkey: e => {
          if (e.key === "Backspace" && !val(i) && arr.length > 1) { e.preventDefault(); arr.splice(i, 1); PM.save(); draw(Math.max(0, i - 1)); }
          else if (e.key === "ArrowDown" && i < arr.length - 1 && (e.altKey || !val(i))) { e.preventDefault(); caretEnd(box.children[i + 1].firstChild); }
          else if (e.key === "ArrowUp" && i > 0 && (e.altKey || !val(i))) { e.preventDefault(); caretEnd(box.children[i - 1].firstChild); }
        },
        onpaste: t => { const ls = t.split(/\r?\n/).map(x => x.replace(/^\s*[-–•▪*]\s*/, "").trim()).filter(Boolean); if (ls.length < 2) return false; arr.splice(i, val(i) ? 0 : 1, ...ls.map(x => { if (!K) return x; const r = mk(); r[K] = x; return r; })); PM.save(); draw(Math.min(arr.length - 1, i + ls.length - 1)); return true; } });
      return h("li", ed);
    }));
    if (focusI != null) caretEnd(box.children[focusI].firstChild);
  };
  draw(); return box;
};
/* Read-only bullet list that follows the data: ui.items(() => PM.phases().map(r => r.it.name)) */
ui.items = fn => PM.live("ul.bl.ro", () => fn().filter(Boolean).map(t => h("li", h("div.ed.ro", t))));
function caretEnd(el) { if (!el) return; el.focus(); if (el.isContentEditable) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }
PM.focus = caretEnd;

/* Editable table bound to an array of row objects.
   cols: [{ k, l, t, w, a, ph, opts, o, get(row,i), calc(row,i), cls }]
     t: "text" (default, wraps) | "line" (single line) | "num" | "eur" | "pt" | "pct" | "date" | "select" | "seg" | "check" | "who" | "psp" | "calc" (live, read-only) | "node" (get returns a node)
   o: { add: () => newRow, addLabel, foot: () => [td, ...], del (default true), move (default true), empty, cls, rowCls(row), onremove(row) } */
ui.table = (rows, cols, o = {}) => {
  const canMove = o.move !== false && !!o.add, canDel = o.del !== false && !!o.add;
  const cell = (c, row, i) => {
    const t = c.t || "text"; let n;
    if (t === "node") n = c.get(row, i);
    else if (t === "calc") n = PM.live(() => c.calc(row, i));
    else if (t === "text" || t === "line") n = ui.text(row, c.k, { ph: c.ph, single: t === "line", label: c.l, ...(c.o || {}) });
    else if (t === "num" || t === "eur" || t === "pt" || t === "pct") n = ui.num(row, c.k, { unit: t === "eur" ? "€" : t === "pt" ? "PT" : t === "pct" ? "%" : null, w: c.iw, label: c.l, ph: c.ph, ...(c.o || {}) });
    else if (t === "date") n = ui.date(row, c.k, { label: c.l, ...(c.o || {}) });
    else if (t === "select") n = ui.select(row, c.k, typeof c.opts === "function" ? c.opts(row) : c.opts, { label: c.l, ...(c.o || {}) });
    else if (t === "seg") n = ui.seg(row, c.k, c.opts, { label: c.l, ...(c.o || {}) });
    else if (t === "check") n = ui.check(row, c.k, { label: c.l, ...(c.o || {}) });
    else if (t === "who") n = ui.who(row, c.k, { label: c.l, ph: c.ph, ...(c.o || {}) });
    else if (t === "psp") n = ui.psp(row, c.k, { label: c.l, ...(c.o || {}) });
    const numeric = ["num", "eur", "pt", "pct"].includes(t) || c.a === "r";
    return h("td" + (numeric ? ".r" : c.a === "c" ? ".c" : "") + (t === "calc" ? ".calc" : "") + (c.cls ? "." + c.cls : ""), n);
  };
  const tb = h("tbody");
  let dragI = -1;
  rows.forEach((row, i) => {
    const tr = h("tr", { class: o.rowCls ? o.rowCls(row, i) : null }, cols.map(c => cell(c, row, i)));
    if (canMove || canDel) tr.append(h("td.rc.np",
      canMove ? h("span.grip", { role: "button", tabIndex: 0, title: L("Ziehen zum Verschieben, ↑ ↓ mit der Tastatur", "Drag to move, ↑ ↓ on the keyboard"), "aria-label": L("Verschieben", "Move"), draggable: true,
        ondragstart: e => { dragI = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); tr.classList.add("drag"); },
        ondragend: () => { tr.classList.remove("drag"); dragI = -1; },
        onkeydown: e => { const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0; if (!d || i + d < 0 || i + d >= rows.length) return; e.preventDefault(); rows.splice(i + d, 0, rows.splice(i, 1)[0]); PM.commit(); } }, "⋮⋮") : null,
      canDel ? h("button.x", { type: "button", title: L("Zeile löschen", "Delete row"), "aria-label": L("Zeile löschen", "Delete row"), onclick: () => { const at = rows.indexOf(row); rows.splice(at, 1); if (o.onremove) o.onremove(row); PM.commit(); toast(L("Zeile gelöscht", "Row deleted"), L("Rückgängig", "Undo"), PM.undo); } }, "×") : null));
    if (canMove) {
      tr.addEventListener("dragover", e => { if (dragI < 0 || dragI === i) return; e.preventDefault(); tr.classList.add(dragI < i ? "dropB" : "dropA"); });
      tr.addEventListener("dragleave", () => tr.classList.remove("dropA", "dropB"));
      tr.addEventListener("drop", e => { if (dragI < 0) return; e.preventDefault(); const from = dragI; dragI = -1; rows.splice(i, 0, rows.splice(from, 1)[0]); PM.commit(); });
    }
    tb.append(tr);
  });
  const span = cols.length + (canMove || canDel ? 1 : 0);
  const none = typeof o.empty === "function" ? o.empty() : !rows.length && o.empty;
  if (none) tb.append(h("tr.np", h("td.emptyrow", { colSpan: span }, none)));
  const tbl = h("table.tb" + (o.cls ? "." + o.cls : ""),
    h("colgroup", cols.map(c => h("col", { style: c.w ? { width: c.w } : null })), canMove || canDel ? h("col.rcc") : null),
    h("thead", h("tr", cols.map(c => h("th" + (["num", "eur", "pt", "pct"].includes(c.t) || c.a === "r" ? ".r" : c.a === "c" ? ".c" : ""), { title: c.title || null }, c.l || "")), canMove || canDel ? h("th.np") : null)),
    tb,
    o.foot ? h("tfoot", h("tr", o.foot(), canMove || canDel ? h("td.np") : null)) : null);
  const add = o.add ? h("button.add.np", { type: "button", onclick: () => {
    const r = o.add(); if (!r) return; rows.push(r); PM.commit();
    requestAnimationFrame(() => { const t = [...document.querySelectorAll(".tb")].find(x => x.dataset.tk === key); caretEnd(t && t.querySelector("tbody tr:last-child [data-fk]")); });
  } }, "+ " + (o.addLabel || L("Zeile", "Row"))) : null;
  const key = o.key || cols.map(c => c.k || c.l).join("|"); tbl.dataset.tk = key;
  return h("div.tbw", tbl, add);
};

/* Outline editor for rows with .level (work breakdown, deliverables). Tab indents, Shift+Tab outdents, Enter adds a row below.
   o: { prefix, make(level) => row, maxLevel, cols: [same as table], kindCls(row,i,info), after(row,i,info) => node } */
ui.outline = (items, o = {}) => {
  const inf = tree(items, o.prefix ?? ""), cols = o.cols || [], maxL = o.maxLevel ?? 6;
  const ins = (at, level) => { const r = o.make(level); r.level = level; items.splice(at, 0, r); PM.commit(); focusRow(at); };
  const focusRow = at => requestAnimationFrame(() => { const el = document.querySelector('.ol[data-ok="' + okey + '"] tr[data-i="' + at + '"] .ed'); caretEnd(el); });
  const okey = o.key || "o";
  const shift = (i, d) => { const end = inf[i].end, lv = items[i].level + d; if (lv < 0 || lv > maxL || (d > 0 && (i === 0 || lv > items[i - 1].level + 1))) return; for (let j = i; j < end; j++) items[j].level += d; PM.commit(); focusRow(i); };
  const moveBlock = (i, dir) => {
    const end = inf[i].end, lv = items[i].level;
    if (dir < 0) { let j = i - 1; while (j >= 0 && items[j].level > lv) j--; if (j < 0 || items[j].level < lv) return; const blk = items.splice(i, end - i); items.splice(j, 0, ...blk); PM.commit(); focusRow(j); }
    else { if (end >= items.length || items[end].level < lv) return; const nEnd = inf[end].end, blk = items.splice(i, end - i); items.splice(i + (nEnd - end), 0, ...blk); PM.commit(); focusRow(i + (nEnd - end)); }
  };
  const del = i => { const end = inf[i].end; items.splice(i, end - i); PM.commit(); toast(end - i > 1 ? L(end - i + " Zeilen gelöscht", end - i + " rows deleted") : L("Zeile gelöscht", "Row deleted"), L("Rückgängig", "Undo"), PM.undo); focusRow(Math.max(0, i - 1)); };
  const tb = h("tbody");
  items.forEach((row, i) => {
    const name = ui.text(row, o.nameKey || "name", { single: true, ph: o.ph || "", label: L("Bezeichnung", "Name"),
      onenter: () => ins(inf[i].kids ? i + 1 : inf[i].end, inf[i].kids ? row.level + 1 : row.level),
      onkey: e => {
        if (e.key === "Tab") { e.preventDefault(); shift(i, e.shiftKey ? -1 : 1); }
        else if (e.altKey && e.key === "ArrowUp") { e.preventDefault(); moveBlock(i, -1); }
        else if (e.altKey && e.key === "ArrowDown") { e.preventDefault(); moveBlock(i, 1); }
        else if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); focusRowNow(i - 1); }
        else if (e.key === "ArrowDown" && i < items.length - 1) { e.preventDefault(); focusRowNow(i + 1); }
        else if (e.key === "Backspace" && !row[o.nameKey || "name"] && !inf[i].kids && items.length > 1) { e.preventDefault(); del(i); }
      } });
    const tr = h("tr", { "data-i": String(i), class: "l" + Math.min(row.level, 3) + (inf[i].kids ? " grp" : "") + (o.kindCls ? " " + (o.kindCls(row, i, inf[i]) || "") : "") },
      h("td.code", inf[i].code),
      h("td.nm", h("div.ind", { style: { paddingLeft: row.level * 20 + "px" } }, o.mark ? o.mark(row, i, inf[i]) : null, name)),
      cols.map(c => h("td" + (c.a === "r" || ["num", "eur", "pt", "pct"].includes(c.t) ? ".r" : "") + (c.cls ? "." + c.cls : ""), c.get ? c.get(row, i, inf[i]) : c.t === "who" ? ui.who(row, c.k) : c.t === "date" ? ui.date(row, c.k, c.o) : ui.text(row, c.k, { single: true, ...(c.o || {}) }))),
      h("td.rc.np",
        h("button.x", { type: "button", title: L("Ausrücken", "Outdent") + " (Shift+Tab)", "aria-label": L("Ausrücken", "Outdent"), onclick: () => shift(i, -1) }, "←"),
        h("button.x", { type: "button", title: L("Einrücken", "Indent") + " (Tab)", "aria-label": L("Einrücken", "Indent"), onclick: () => shift(i, 1) }, "→"),
        h("button.x", { type: "button", title: L("Löschen", "Delete"), "aria-label": L("Löschen", "Delete"), onclick: () => del(i) }, "×")));
    tb.append(tr);
  });
  const focusRowNow = at => caretEnd(tb.querySelector('tr[data-i="' + at + '"] .ed'));
  return h("div.tbw",
    h("table.tb.ol", { "data-ok": okey },
      h("thead", h("tr", h("th", o.codeLabel || L("PSP-Code", "WBS code")), h("th", o.nameLabel || L("Bezeichnung", "Name")), cols.map(c => h("th" + (c.a === "r" ? ".r" : c.cls === "c" ? ".c" : ""), { style: c.w ? { width: c.w } : null }, c.l || "")), h("th.np"))), tb),
    h("button.add.np", { type: "button", onclick: () => ins(items.length, items.length ? Math.min(1, items[items.length - 1].level) : 0) }, "+ " + (o.addLabel || L("Zeile", "Row"))));
};

/* Box chart: one root, first level side by side, deeper levels as lists below (the classic work breakdown picture).
   node: { code, label, sub, kids: [], color, cls, href, onclick, fill (0..1), mark } */
ui.boxtree = (root, o = {}) => {
  const box = (n, lv) => {
    const tag = n.href ? "a" : n.onclick ? "button" : "div";
    return h(tag + ".bx.lv" + lv + (n.cls ? "." + n.cls : ""), { href: n.href || null, type: tag === "button" ? "button" : null, onclick: n.onclick || null, title: n.title || null, style: n.color ? { "--c": n.color } : null },
      n.code ? h("span.bxc", n.code) : null, h("span.bxl", n.label), n.sub ? h("span.bxs", n.sub) : null,
      n.mark || null, n.fill != null ? h("i.bxf", { style: { width: Math.round(n.fill * 100) + "%" } }) : null);
  };
  const sub = (n, lv) => h("li", box(n, lv), n.kids && n.kids.length ? h("ul.bxsub", n.kids.map(k => sub(k, lv + 1))) : null);
  return h("div.bt" + (o.cls ? "." + o.cls : ""),
    h("div.btroot", box(root, 0)),
    h("div.btcols", { style: { "--n": (root.kids || []).length } }, (root.kids || []).map(k => h("div.btcol", box(k, 1), k.kids && k.kids.length ? h("ul.btlist", k.kids.map(c => sub(c, 2))) : null))));
};

/* Bar chart of the schedule as SVG. o: { level: "phase" | "all", w, row, labels, today, from, to } from and to pick the rows */
PM.gantt = (p = P, o = {}) => {
  const rows = PM.wbs(p).filter(r => o.level === "phase" ? r.level === 0 : true).slice(o.from || 0, o.to), sp = PM.span(p);
  if (!sp || !rows.length) return h("div.empty", L("Noch keine Termine", "No dates yet"));
  const mss = o.ms ? PM.milestones(p) : [];
  const W = o.w || 1000, rh = o.row || 22, lab = o.labels === false ? 0 : (o.labW || 250), top = 26 + (mss.length ? rh : 0), s0 = toD(sp.s), e0 = toD(sp.e) + 1, pad = 10;
  const x = d => lab + pad + (W - lab - pad * 2) * (d - s0) / Math.max(1, e0 - s0), H = top + rows.length * rh + 8;
  const g = svg("svg.gantt", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Balkenplan", "Bar chart") });
  let m = parts(s0), md = toD(m.y + "-" + p2(m.m + 1) + "-01");
  while (md < e0) {
    const q = parts(md), next = toD((q.m === 11 ? q.y + 1 : q.y) + "-" + p2(q.m === 11 ? 1 : q.m + 2) + "-01"), xa = Math.max(x(md), lab + pad), xb = Math.min(x(next), W - pad);
    if (md > s0) g.append(svg("line.gl", { x1: xa, x2: xa, y1: 18, y2: H - 4 }));
    if (xb - xa > 34) g.append(svg("text.gm", { x: xa + 5, y: 13 }, MONTHS[lang][q.m] + (q.m === 0 || md <= s0 ? " " + q.y : "")));
    md = next;
  }
  g.append(svg("line.gax", { x1: 0, x2: W, y1: 18, y2: 18 }));
  if (mss.length) {
    if (lab) g.append(svg("text.gt", { x: 0, y: 26 + rh / 2 + 4 }, L("Meilensteine", "Milestones")));
    mss.forEach(m => g.append(svg("g", svg("title", PM.fmt.d(m.date) + " " + m.name), dia(x(toD(m.date) + (m.kind === "ms" ? 0 : 1)), 26 + rh / 2, 6))));
  }
  rows.forEach((r, k) => {
    const y = top + k * rh, a = x(toD(r.it.s)), b = x(toD(r.it.e) + 1), mid = y + rh / 2;
    if (lab) g.append(svg("text.gt" + (r.kids ? ".b" : ""), { x: r.level * 12, y: mid + 4 }, clip((o.codes === false ? "" : r.code + "  ") + r.it.name, Math.floor((lab - r.level * 12) / 6.1))));
    if (r.kind === "ms") g.append(dia(a, mid, 6));
    else if (r.kids && o.level === "phase") g.append(svg("rect", { x: a, y: mid - 7, width: Math.max(2, b - a), height: 14, fill: r.color }));
    else if (r.kids) g.append(svg("path.gs", { d: "M" + a + " " + (mid - 4) + "H" + b + "V" + (mid + 5) + "L" + (b - 5) + " " + mid + "H" + (a + 5) + "L" + a + " " + (mid + 5) + "Z" }));
    else {
      g.append(svg("rect", { x: a, y: mid - 6, width: Math.max(2, b - a), height: 12, fill: r.color, rx: 1.5 }));
      if (num(r.it.progress) > 0) g.append(svg("rect.gp", { x: a, y: mid - 1.5, width: Math.max(1, (b - a) * num(r.it.progress) / 100), height: 3 }));
      if (r.it.msEnd) g.append(dia(b, mid, 6));
    }
  });
  const t = todayD(), ts = isISO(p.stand) ? toD(p.stand) : t;
  if (o.today !== false && ts >= s0 && ts <= e0) g.append(svg("line.gtd", { x1: x(ts), x2: x(ts), y1: 18, y2: H - 4 }));
  return g;
};
/* The whole bar chart in drawings that each fit on a landscape page: rows get a little closer first, then the chart
   goes on in a second drawing with its own time axis. room: height of one drawing in its own units. */
PM.ganttPages = (p = P, o = {}, room = 580) => {
  const rows = PM.wbs(p), n = rows.length, cap = rh => Math.floor((room - 34) / rh), full = o.row || 22;
  let row = full; while (cap(row) < n && row > 16) row -= 0.5;
  if (cap(row) >= n) return [PM.gantt(p, { ...o, level: "all", row })];
  const per = Math.ceil(n / Math.ceil(n / cap(full))), out = [];
  for (let a = 0; a < n;) {
    let b = Math.min(n, a + per);
    while (b < n && b > a + 1 && rows[b - 1].kids) b--;   /* a group does not end a page without its rows */
    out.push(PM.gantt(p, { ...o, level: "all", row: full, from: a, to: b })); a = b;
  }
  return out;
};
/* A box chart a little taller than the page is drawn smaller, so that it stays in one piece.
   room: height left for it in px. from: size to start with */
PM.fitTree = (el, room, from = 1) => {
  const a = h("div"), b = h("div"), tall = () => b.getBoundingClientRect().top - a.getBoundingClientRect().top;
  el.before(a); el.after(b);
  let z = from; if (z < 1) el.style.zoom = z.toFixed(2);
  while (tall() > room && z > 0.58) { z -= 0.04; el.style.zoom = z.toFixed(2); }
  if (tall() > room) { z = from; el.style.zoom = z < 1 ? z.toFixed(2) : ""; }
  a.remove(); b.remove(); return z;
};
const dia = PM.dia = (x, y, r) => svg("path.dia", { d: "M" + x + " " + (y - r) + "L" + (x + r) + " " + y + "L" + x + " " + (y + r) + "L" + (x - r) + " " + y + "Z" });
const clip = (s, n) => s.length > n ? s.slice(0, Math.max(1, n - 1)).trimEnd() + "…" : s;
PM.clip = clip;

/* On paper some fields are replaced by text: a date field prints in the browser's own format (mm/dd/yyyy on an American
   system), a name or a choice is cut off where the column is narrow. */
const AS_TEXT = PM.AS_TEXT = "input.dt,input.who,td>select.sl";
PM.asText = el => h("span.dtp", el.matches(".dt") ? PM.fmt.d(el.value) : el.matches(".sl") ? (el.selectedOptions[0] || {}).textContent || "" : el.value);
/* Landscape paper: 271 x 186 mm inside the margins. The sheet's head takes the rest of the height. */
const LAND = { w: 1024, room: 605 };
window.addEventListener("beforeprint", () => {
  document.querySelectorAll(AS_TEXT).forEach(el => { const nx = el.nextElementSibling; if (!nx || !nx.classList.contains("dtp")) el.after(PM.asText(el)); });
  /* box charts are measured at the width of the paper; on a narrow window they are laid out differently and stay as they are */
  if (window.matchMedia("(max-width:1000px)").matches) return;
  document.querySelectorAll(".sheet .bt").forEach(el => {
    const c = el.cloneNode(true), box = h("div", { style: { position: "absolute", left: "0", top: "0", width: LAND.w + "px", visibility: "hidden" } }, c);
    el.closest(".desk").append(box); const z = PM.fitTree(c, LAND.room); box.remove(); if (z < 1) el.style.zoom = z.toFixed(2);
  });
});
window.addEventListener("afterprint", () => { document.querySelectorAll(".dtp").forEach(el => el.remove()); document.querySelectorAll(".sheet .bt").forEach(el => { el.style.zoom = ""; }); });

// ---------------- toast, menu ----------------
let toastT = 0;
function toast(text, action, fn) {
  let el = document.getElementById("toast"); if (!el) { el = h("div.toast.np", { role: "status" }); el.id = "toast"; document.body.append(el); }
  el.replaceChildren(h("span", text)); if (action) el.append(h("button", { type: "button", onclick: () => { el.hidden = true; fn(); } }, action));
  el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, action ? 7000 : 3200);
}
PM.toast = toast;
/* A page that stays open does not notice an update. It looks for the version in site.js now and then: when it comes back
   to the front, every quarter of an hour, and before an export. A copy without a version never asks. */
let askedAt = Date.now(), newer = false;
PM.checkVersion = async (wait = 3e5) => {
  if (!SITE.version || newer || !/^http/.test(location.protocol) || Date.now() - askedAt < wait) return newer;
  askedAt = Date.now();
  try { const r = await fetch("site.js", { cache: "no-store" }), m = r.ok ? (await r.text()).match(/"version":"([\w.-]{1,40})"/) : null; newer = !!m && m[1] !== SITE.version; } catch (e) {}
  if (newer) {
    const box = h("div.toast.upd.np", { role: "status" }, h("span", h("span.mkd"), L("Neue Version verfügbar", "New version available")),
      h("button", { type: "button", onclick: async () => {
        persist(); if (fileT) await writeFile();
        /* only what is stored in the browser survives a reload */
        if (LS && savedAt) location.reload(); else toast(L("Bitte zuerst als Datei speichern.", "Please save as a file first."));
      } }, L("Neu laden", "Reload")),
      h("button.x", { type: "button", title: L("Später", "Later"), "aria-label": L("Später", "Later"), onclick: () => box.remove() }, "×"));
    document.body.append(box);
  }
  return newer;
};
document.addEventListener("visibilitychange", () => { if (!document.hidden) PM.checkVersion(); });
window.addEventListener("focus", () => PM.checkVersion());
setInterval(() => { if (!document.hidden) PM.checkVersion(); }, 9e5);
let popEl = null;
function closePop() { if (!popEl) return; const done = popEl._done; popEl.remove(); popEl = null; document.removeEventListener("pointerdown", popOut, true); document.removeEventListener("keydown", popKey, true); if (done) done(); }
function popOut(e) { if (popEl && !popEl.contains(e.target) && !(popEl._a && popEl._a.contains(e.target))) closePop(); }
function popKey(e) { if (e.key === "Escape") { const a = popEl && popEl._a; closePop(); if (a) a.focus(); } }
/* Popover under an anchor. content: node. */
PM.pop = (anchor, content, o = {}) => {
  if (popEl && popEl._a === anchor) { closePop(); return; }
  closePop();
  popEl = h("div.pop.np" + (o.cls ? "." + o.cls : ""), { role: "dialog" }, content); popEl._a = anchor; popEl._done = o.onclose || null;
  document.body.append(popEl);
  const r = anchor.getBoundingClientRect(), w = popEl.offsetWidth;
  popEl.style.top = Math.round(r.bottom + window.scrollY + 6) + "px";
  popEl.style.left = Math.round(Math.max(8, Math.min(o.right ? r.right - w : r.left, window.innerWidth - w - 8)) + window.scrollX) + "px";
  document.addEventListener("pointerdown", popOut, true); document.addEventListener("keydown", popKey, true);
  const f = popEl.querySelector("button,a,input,[contenteditable]"); if (f) caretEnd(f);
};
PM.closePop = closePop;

// ---------------- chrome ----------------
const route = () => (location.hash.replace(/^#\/?/, "").split("?")[0] || "home");
PM.go = id => { location.hash = id === "home" ? "#/" : "#/" + id; };
PM.print = () => { persist(); window.print(); };
function projectMenu(anchor) {
  const item = (label, fn, o = {}) => h("button", { type: "button", "aria-current": o.cur ? "true" : null, onclick: () => { closePop(); fn(); } }, label, o.sub ? h("small", o.sub) : null);
  const stamp = u => { if (!u) return ""; const d = new Date(u); return p2(d.getDate()) + "." + p2(d.getMonth() + 1) + "." + d.getFullYear() + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()); };
  PM.pop(anchor, [
    h("div.plist", PM.projects().map(q => item(q.name, () => PM.openId(q.id), { cur: q.id === P.id, sub: stamp(q.updated) }))),
    h("div.pgrid",
      item(L("Neu", "New"), PM.newProject), item(L("Beispiel", "Example"), PM.loadSample), item(L("Duplizieren", "Duplicate"), PM.duplicate),
      item(L("Datei öffnen", "Open file"), PM.openFile), item(L("Als Datei speichern", "Save as file"), PM.saveFile), item(L("Löschen", "Delete"), PM.remove)),
    h("p", LS ? L("Projekte liegen in diesem Browser. Die Datei enthält alle Pläne und lässt sich überall wieder öffnen.", "Projects live in this browser. The file holds every plan and opens anywhere.") : L("Dieser Browser speichert nichts. Bitte als Datei speichern.", "This browser stores nothing. Please save as a file."))
  ], { cls: "pmenu" });
}
function toolMenu(anchor) {
  const cur = route();
  PM.pop(anchor, h("div.tmenu", GROUPS.map((g, gi) => h("div", h("div.tmh", h("span.c", "1." + (gi + 1)), L(g.de, g.en)),
    PM.tools().filter(t => t.group === g).map(t => h("a", { href: "#/" + t.id, "aria-current": t.id === cur ? "page" : null, onclick: closePop }, h("span.c", t.code), t.title()))))), { cls: "tpop" });
}
function appbar(tool) {
  const t = tool && tool.id !== "home" ? PM.tool(tool.id) : null;
  return h("header.appbar.np", h("div.in",
    h("a.brand", { href: "#/", title: L("Übersicht", "Overview") }, h("span.bd", { "aria-hidden": "true" }), NAME),
    h("button.crumb", { type: "button", onclick: e => projectMenu(e.currentTarget), "aria-haspopup": "true", title: L("Projekte", "Projects") }, h("span.cn", P.name || L("Projekt", "Project")), h("span.car", "▾")),
    h("button.crumb.tool", { type: "button", onclick: e => toolMenu(e.currentTarget), "aria-haspopup": "true" }, t ? [h("span.c", t.code), h("span.cn", t.title())] : tool && tool.id !== "home" ? h("span.cn", tool.title()) : h("span.cn", L("Pläne", "Plans")), h("span.car", "▾")),
    h("span.sp"),
    h("span.status", { id: "saveState" }),
    h("button.btn.q.ic", { type: "button", id: "bUndo", onclick: PM.undo, title: L("Rückgängig", "Undo") + " (⌘Z)", "aria-label": L("Rückgängig", "Undo") }, "↶"),
    h("button.btn.q.ic", { type: "button", id: "bRedo", onclick: PM.redo, title: L("Wiederholen", "Redo") + " (⇧⌘Z)", "aria-label": L("Wiederholen", "Redo") }, "↷"),
    h("button.btn", { type: "button", onclick: PM.openFile }, L("Öffnen", "Open")),
    h("button.btn", { type: "button", onclick: PM.saveFile }, L("Speichern", "Save")),
    PM.exp ? h("button.btn", { type: "button", onclick: e => PM.exp.menu(e.currentTarget), "aria-haspopup": "true" }, L("Exportieren", "Export")) : null,
    h("button.btn.pri", { type: "button", onclick: PM.print }, L("Drucken", "Print")),
    h("span.seg", { role: "group", "aria-label": L("Sprache", "Language") }, ["de", "en"].map(l => h("button", { type: "button", "aria-pressed": String(lang === l), onclick: () => { lang = l; try { LS && LS.setItem("bp.lang", l); } catch (e) {} document.documentElement.lang = l; render(); } }, l.toUpperCase())))));
}
/* The project name is shown in the bar and on every sheet: keep them in step while one of them is edited. */
function showName(v) {
  const c = document.querySelector(".appbar .crumb .cn"); if (c) c.textContent = v || L("Projekt", "Project");
  document.querySelectorAll(".shp").forEach(x => { if (x !== document.activeElement) x.textContent = v; });
}
PM.showName = showName;
/* Sheet frame shared by every plan. */
function sheet(title, o = {}) {
  const sp = PM.span(), body = h("div.sb");
  const el = h("article.sheet" + (o.land ? ".land" : "") + (o.wide ? ".wide" : ""), { id: o.id || null },
    h("header.sh", h("div", h("h1", o.no ? h("span.shn", o.no) : null, title), h("div.shs", ui.text(P, "name", { single: true, cls: "shp", ph: L("Projektname", "Project name"), oninput: showName }), sp ? h("span", " · " + PM.fmt.d(sp.s) + " – " + PM.fmt.d(sp.e)) : null)),
      h("div.shr", L("Stand ", "As of ") + PM.fmt.d(P.stand || PM.date.today()))),
    body);
  return { el, body };
}
PM.sheet = sheet;
/* Render one tool into a container. Returns the sheets it produced. */
function mount(t, into, o = {}) {
  const bar = h("div.bar.np"), sheets = [];
  const first = sheet(t.title(), { land: t.land, wide: t.wide, no: o.no, id: o.id });
  sheets.push(first);
  const ctx = {
    P, handbook: !!o.handbook,
    bar: (...n) => { if (!o.handbook) n.flat().forEach(x => x && bar.append(x)); },
    sheet: (title, so = {}) => { const s = sheet(title, { land: so.land ?? t.land, wide: so.wide ?? t.wide, no: o.no }); sheets.push(s); return s.body; }
  };
  let out; try { out = t.render(ctx, first.body); } catch (e) { console.error(t.id, e); out = h("div.empty", String(e && e.message || e)); }
  if (out) [].concat(out).forEach(n => n && first.body.append(n));
  if (bar.childNodes.length) into.append(bar);
  sheets.forEach(s => into.append(s.el));
  return sheets;
}
PM.mount = mount;

/* Previous and next plan, in the order of the overview. */
PM.pager = id => {
  const all = PM.tools(), i = all.findIndex(t => t.id === id); if (i < 0) return null;
  return h("nav.pn.np",
    i > 0 ? h("a", { href: "#/" + all[i - 1].id }, "← ", h("span.c", all[i - 1].code), " ", all[i - 1].title()) : h("a", { href: "#/" }, "← ", L("Übersicht", "Overview")),
    i < all.length - 1 ? h("a", { href: "#/" + all[i + 1].id }, h("span.c", all[i + 1].code), " ", all[i + 1].title(), " →") : h("a", { href: "#/" }, L("Übersicht", "Overview"), " →"));
};
/* Links that belong to this copy of the site, not to the software: shown only where site.js names them. */
function footer() {
  if (!SITE.legal && !SITE.source) return null;
  return h("footer.foot.np",
    SITE.legal ? h("a", { href: SITE.legal, rel: "noopener" }, SITE.legalLabel || L("Impressum", "Legal notice")) : null,
    SITE.source ? h("a", { href: SITE.source, rel: "noopener" }, L("Quellcode", "Source")) : null);
}

let lastRoute = null;
PM.route = () => route();
function render() {
  if (!P) return;
  closePop();
  const id = route(), def = tools[id] || tools.home, same = lastRoute === id, y = window.scrollY;
  const a = document.activeElement, fkA = a && a.dataset ? a.dataset.fk : null;
  lives = []; fkN = 0; lastRoute = id;
  const root = document.getElementById("app"), main = h("main.desk." + "t-" + def.id);
  document.documentElement.lang = lang;
  document.title = (def.id === "home" ? "" : def.title() + " · ") + (P.name || NAME) + (def.id === "home" ? " · " + NAME : "");
  let dl = document.getElementById("pm-who"); if (!dl) { dl = h("datalist"); dl.id = "pm-who"; document.body.append(dl); }
  dl.replaceChildren(...PM.people().map(n => h("option", { value: n })));
  if (def.raw) { try { def.render({ P, bar: () => {} }, main); } catch (e) { console.error(e); main.append(h("div.empty", String(e.message || e))); } }
  else { mount(def, main); const pn = PM.pager(def.id); if (pn) main.append(pn); }
  const foot = footer(); if (foot) main.append(foot);
  root.replaceChildren(appbar(def), main);
  /* defaults a tool creates while rendering are not a user change: keep them out of undo */
  if (!saveT) lastJSON = snap();
  paintSave();
  if (same) { window.scrollTo(0, y); if (fkA != null) { const el = root.querySelector('[data-fk="' + fkA + '"]'); if (el && el !== document.activeElement) caretEnd(el); } }
  else window.scrollTo(0, 0);
}
PM.render = render;
window.addEventListener("hashchange", () => { persist(); render(); });
document.addEventListener("keydown", e => {
  const mod = e.metaKey || e.ctrlKey, t = e.target, inField = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (mod && (e.key === "s" || e.key === "S")) { e.preventDefault(); if (fileHandle) { persist(); writeFile().then(ok => { if (ok) toast(L("Gespeichert", "Saved")); }); } else PM.saveFile(); }
  else if (mod && (e.key === "p" || e.key === "P")) { e.preventDefault(); PM.print(); }
  else if (mod && !inField && (e.key === "z" || e.key === "Z")) { e.preventDefault(); e.shiftKey ? PM.redo() : PM.undo(); }
  else if (mod && !inField && (e.key === "y" || e.key === "Y")) { e.preventDefault(); PM.redo(); }
});

PM.start = () => {
  const x = LS ? idxGet() : null;
  let p = x && x.current ? loadP(x.current) : null;
  if (!p && x && x.ids.length) p = loadP(x.ids[0]);
  P = fix(p || PM.blank()); lastJSON = snap(); if (p) savedAt = P.updated || Date.now(); else write();
  render();
};
})();
