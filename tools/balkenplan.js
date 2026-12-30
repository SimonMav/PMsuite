/* Projektbalkenplan: the structure as a list on the left, the paper sheet on the right, both live.
   The sheet is drawn on a canvas in millimetres, so the picture on screen, the print and every export are the same drawing.
   Bars are dragged on the sheet; the list edits names, dates, links, milestones and colours. */
(() => {
"use strict";
const { L, h } = PM, D = PM.date, { toD, toISO, parts, todayD, isISO } = D, tree = PM.tree, PALETTE = PM.PALETTE;
const DAY = 864e5, p2 = n => String(n).padStart(2, "0");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------------- words ----------------
const I18N = {
de: { quer: "Quer", hoch: "Hoch", paper: "Papier", colorBy: "Farbe nach", byPhase: "Phase", byPerson: "Verantwortung", barLabels: "Termine an den Balken", msNames: "Meilensteinnamen", showWho: "Verantwortlich", showDates: "Start und Ende", showDeps: "Abhängigkeiten", showToday: "Stichtag-Linie",
  chartHint: "Balken ziehen verschiebt, Ränder ziehen ändert Start oder Ende, Doppelklick öffnet den Eintrag.",
  sheet: "Blatt", structure: "Struktur", projData: "Projektdaten", pName: "Projektname", pl: "Projektleitung", ag: "Auftraggeber", prefix: "PSP-Präfix", stand: "Stand (leer = heute)", autoShift: "Nachfolger automatisch verschieben",
  addTask: "Arbeitspaket", addSub: "Unterpunkt", addMs: "Meilenstein", indent: "Einrücken (Alt+→)", outdent: "Ausrücken (Alt+←)", up: "Nach oben (Alt+↑)", down: "Nach unten (Alt+↓)", link: "Verknüpfen", del: "Löschen",
  cCode: "PSP", cName: "Bezeichnung", cStart: "Start", cEnd: "Ende", cDays: "Tage",
  type: "Typ", tTask: "Arbeitspaket", tMs: "Meilenstein", who: "Verantwortlich", pred: "Vorgänger", addPred: "+ Vorgänger …", msEnd: "Meilenstein am Ende", msName: "Name des Meilensteins", progress: "Fortschritt %", color: "Farbe", auto: "Auto", sumHint: "Termine ergeben sich aus den Unterpunkten.",
  keys: "Tastenkürzel",
  linkPick1: "Vorgänger anklicken (Balken oder Zeile)", linkPick2: "Jetzt den Nachfolger von „{a}“ anklicken", linked: "Verknüpft: {a} → {b}", linkBad: "Diese Verknüpfung ist nicht möglich (Kreis oder Ober-/Unterpunkt).", cancel: "Abbrechen",
  deleted: "„{n}“ gelöscht", undoAct: "Rückgängig", newTask: "Neues Arbeitspaket", newMs: "Neuer Meilenstein", exLoad: "Beispiel: Büroumzug",
  keysList: [["Enter", "neue Zeile darunter (im Namensfeld)"], ["Alt + → / ←", "einrücken / ausrücken"], ["Alt + ↑ / ↓", "Eintrag samt Unterpunkten verschieben"], ["Strg + Z / Strg + Y", "rückgängig / wiederholen"], ["Entf", "Eintrag löschen (außerhalb eines Feldes)"], ["↑ / ↓", "Auswahl wechseln (außerhalb eines Feldes)"], ["Esc", "Verknüpfen abbrechen"]],
  sTitle: "Projektbalkenplan", sRun: "Laufzeit", sTo: "bis", sPl: "Projektleitung", sAg: "Auftraggeber", sStand: "Stand", sCode: "PSP-Code", sName: "Arbeitspaket", sWho: "Verantwortlich", sStart: "Start", sEnd: "Ende", cw: "KW", lPhase: "Phase", lSum: "Sammelvorgang", lMs: "Meilenstein", lToday: "Stichtag", lDep: "Abhängigkeit", sPage: "Seite {a} von {b}", sEmpty: "Noch keine Einträge. In der Struktur „+ Arbeitspaket“ wählen.", page: "Seite",
  months: ["Jän", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"] },
en: { quer: "Landscape", hoch: "Portrait", paper: "Paper", colorBy: "Colour by", byPhase: "Phase", byPerson: "Owner", barLabels: "Dates on bars", msNames: "Milestone names", showWho: "Owner", showDates: "Start and end", showDeps: "Dependencies", showToday: "Status line",
  chartHint: "Drag a bar to move it, drag its ends to change start or end, double-click to open the item.",
  sheet: "Sheet", structure: "Structure", projData: "Project details", pName: "Project name", pl: "Project manager", ag: "Sponsor", prefix: "WBS prefix", stand: "Status date (empty = today)", autoShift: "Shift successors automatically",
  addTask: "Work package", addSub: "Sub-item", addMs: "Milestone", indent: "Indent (Alt+→)", outdent: "Outdent (Alt+←)", up: "Move up (Alt+↑)", down: "Move down (Alt+↓)", link: "Link", del: "Delete",
  cCode: "WBS", cName: "Name", cStart: "Start", cEnd: "End", cDays: "Days",
  type: "Type", tTask: "Work package", tMs: "Milestone", who: "Owner", pred: "Predecessors", addPred: "+ predecessor …", msEnd: "Milestone at end", msName: "Milestone name", progress: "Progress %", color: "Colour", auto: "Auto", sumHint: "Dates come from the sub-items.",
  keys: "Keyboard shortcuts",
  linkPick1: "Click the predecessor (bar or row)", linkPick2: "Now click the successor of “{a}”", linked: "Linked: {a} → {b}", linkBad: "That link is not possible (cycle or parent/child).", cancel: "Cancel",
  deleted: "“{n}” deleted", undoAct: "Undo", newTask: "New work package", newMs: "New milestone", exLoad: "Example: office move",
  keysList: [["Enter", "new row below (in the name field)"], ["Alt + → / ←", "indent / outdent"], ["Alt + ↑ / ↓", "move item with its sub-items"], ["Ctrl + Z / Ctrl + Y", "undo / redo"], ["Delete", "delete item (outside a field)"], ["↑ / ↓", "change selection (outside a field)"], ["Esc", "cancel linking"]],
  sTitle: "Project schedule", sRun: "Duration", sTo: "to", sPl: "Project manager", sAg: "Sponsor", sStand: "Status", sCode: "WBS code", sName: "Work package", sWho: "Owner", sStart: "Start", sEnd: "End", cw: "CW", lPhase: "Phase", lSum: "Summary", lMs: "Milestone", lToday: "Status date", lDep: "Dependency", sPage: "Page {a} of {b}", sEmpty: "No items yet. Choose “+ Work package” in the structure.", page: "Page",
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] }
};
const t = (k, vars) => { let s = (I18N[PM.lang] || I18N.de)[k] ?? I18N.de[k] ?? k; if (vars && typeof s === "string") for (const v in vars) s = s.split("{" + v + "}").join(vars[v]); return s; };
const de = () => PM.lang === "de";
const fLong = n => { const q = parts(n); return de() ? p2(q.d) + "." + p2(q.m + 1) + "." + q.y : q.d + " " + I18N.en.months[q.m] + " " + q.y; };
const fShort = n => { const q = parts(n); return de() ? p2(q.d) + "." + p2(q.m + 1) + "." + String(q.y).slice(2) : p2(q.d) + " " + I18N.en.months[q.m] + " " + String(q.y).slice(2); };
const fDM = n => { const q = parts(n); return de() ? p2(q.d) + "." + p2(q.m + 1) + "." : q.d + " " + I18N.en.months[q.m]; };
function isoWeek(n) { const d = new Date(n * DAY), dn = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dn + 3); const f = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return 1 + Math.round(((d - f) / DAY - 3 + ((f.getUTCDay() + 6) % 7)) / 7); }
const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const shade = (hex, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
const shortName = n => { const q = String(n || "").trim().split(/\s+/); return q.length > 1 && q[0] ? q[0][0] + ". " + q.slice(1).join(" ") : (q[0] || ""); };

PM.css("balkenplan", `
.desk.t-balkenplan{padding:0}
.bp{display:grid;grid-template-columns:minmax(0,1fr)}
.bp-s{background:var(--desk);padding:14px max(2vw,14px) 22px}
.bp-e{background:var(--bg);padding:16px max(2vw,16px) 40px}
@media screen and (min-width:1180px){.bp{grid-template-columns:minmax(0,44fr) minmax(0,56fr)}.bp-e{order:1}.bp-s{order:2;min-height:calc(100vh - 68px)}.bp-stick{position:sticky;top:78px}}
.bp-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:10px}
.bp-chk{display:inline-flex;align-items:center;gap:6px;min-height:36px;cursor:pointer;white-space:nowrap;font-size:14px}
.bp-chk input{width:18px;height:18px;margin:0;accent-color:var(--ink)}
.bp-lbl{font-size:13px;color:var(--mute);white-space:nowrap}
select.bp-sel,input.bp-fi{min-height:40px;border:1.5px solid var(--ink);background:var(--bg);border-radius:0;padding:6px 8px;font-size:15px}
.bp-host{position:relative;margin:0 auto}
.bp-paper{position:relative;background:#fff;box-shadow:0 1px 0 rgba(0,0,0,.06),0 10px 26px rgba(0,0,0,.18);margin:0 auto}
.bp-paper canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y pinch-zoom}
.bp-tip{position:absolute;pointer-events:none;background:#111;color:#fff;font-size:12px;font-weight:600;padding:4px 8px;white-space:nowrap;transform:translate(-50%,-130%);z-index:5}
.bp-pager{display:flex;gap:6px;justify-content:center;align-items:center;margin-top:10px;font-size:14px}
.bp-hint{font-size:13px;color:var(--mute);text-align:center;margin:8px 0 0}
.bp-link{background:var(--red);color:#fff;font-weight:700;padding:8px 12px;margin-bottom:10px;display:flex;gap:10px;align-items:center}
.bp-link button{background:#fff;color:#111;border:0;padding:4px 10px;font-weight:700}
.bp-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}
.bp-head h2{font-size:22px;font-weight:800;letter-spacing:-.02em;margin:0 10px 0 0}
.bp-proj{border:1.5px solid var(--line);margin:0 0 12px}
.bp-proj summary{cursor:pointer;font-weight:700;padding:8px 12px;min-height:40px;display:flex;align-items:center}
.bp-pg{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px 12px;padding:4px 12px 12px}
.bp-pg label{display:grid;gap:3px;font-size:13px;color:var(--mute)}
.bp-pg label.bp-chk{display:inline-flex;color:var(--ink);font-size:14px}
.bp-pg input.bp-fi{color:var(--ink)}
.bp-tbar{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.bp-tbar .btn{min-height:36px;padding:4px 9px;font-size:14px}
.bp-tw{overflow-x:auto;border-top:2px solid var(--ink)}
table.bp-g{width:100%;min-width:560px;border-collapse:collapse;table-layout:fixed;font-size:14px}
.bp-g th{text-align:left;font-size:12px;color:var(--mute);font-weight:600;padding:6px 6px;border-bottom:1px solid var(--line);white-space:nowrap}
.bp-g th.r{text-align:right}
.bp-g td{border-bottom:1px solid var(--line);padding:0 4px;height:36px;vertical-align:middle}
.bp-g tr.r:hover td{background:var(--soft)}
.bp-g tr.r.on td{background:var(--sel)}
.bp-g tr.r.pl td{background:color-mix(in srgb,var(--red) 18%,var(--bg))}
.bp-g td.code{font-variant-numeric:tabular-nums;color:var(--mute);font-size:13px;white-space:nowrap;cursor:pointer;padding-left:8px}
.bp-g input{width:100%;border:1px solid transparent;background:transparent;padding:5px 4px;font-size:14px;border-radius:0;min-height:30px}
.bp-g input:hover:not(:disabled){border-color:var(--line)}
.bp-g input:focus{border-color:var(--ink);background:var(--bg);outline:0}
.bp-g input:disabled{color:var(--mute);-webkit-text-fill-color:var(--mute)}
.bp-g input[type=number]{text-align:right;-moz-appearance:textfield;appearance:textfield}
.bp-g input[type=date]{font-size:13px;padding:5px 2px}
.bp-g input[type=number]::-webkit-inner-spin-button,.bp-g input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.bp-g tr.sum input[data-f=name]{font-weight:700}
.bp-g tr.sum.l0 input[data-f=name]{font-weight:800}
.bp-g .nm{display:flex;align-items:center;gap:4px}
.bp-g .dm{color:var(--red);font-size:12px;flex:none}
.bp-g .det td{background:var(--soft);padding:10px 12px 12px;height:auto}
.bp-g .dgrid{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:flex-end}
.bp-g .dgrid label,.bp-g .dgrid .f{display:grid;gap:3px;font-size:12px;color:var(--mute)}
.bp-g .dgrid .f.wide{flex-basis:100%}
.bp-g .dgrid .f.txt{font-size:13px}
.bp-g .dgrid input.bp-fi,.bp-g .dgrid select.bp-sel{color:var(--ink);min-height:36px;font-size:14px;border:1.5px solid var(--line);background:var(--bg);width:auto;padding:6px 8px}
.bp-g .dgrid select.bp-sel.sm{min-height:32px;font-size:13px}
.bp-g .dgrid input.bp-fi:focus{border-color:var(--ink)}
.bp-g .dgrid input[data-f=r],.bp-g .dgrid input[data-f=msName]{width:220px;max-width:100%}
.bp-g .dgrid input[data-f=progress]{width:90px}
.bp-g .dgrid label.bp-chk{display:inline-flex;align-items:center;gap:8px;min-height:36px;color:var(--ink);font-size:14px}
.bp-g input[type=checkbox]{width:18px;height:18px;min-height:0;padding:0;margin:0;accent-color:var(--ink)}
.bp-g .seg{color:var(--ink)}
.bp-g .seg button{min-height:33px;font-size:14px}
.bp-g .chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.bp-g .chip{display:inline-flex;align-items:center;gap:4px;border:1.5px solid var(--ink);padding:2px 4px 2px 8px;font-size:13px;color:var(--ink);background:var(--bg)}
.bp-g .chip button{border:0;background:transparent;font-weight:700;padding:0 4px;min-height:24px}
.bp-g .sw{display:flex;gap:4px;flex-wrap:wrap}
.bp-g .sw button{width:24px;height:24px;border:2px solid transparent;padding:0}
.bp-g .sw button[aria-pressed=true]{border-color:var(--ink);outline:2px solid var(--bg);outline-offset:-4px}
.bp-g .sw .auto{width:auto;padding:0 6px;font-size:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink)}
.bp-g td.none{height:auto;padding:28px 12px;text-align:center;color:var(--mute)}
.bp-g td.none .btn{margin-top:14px;color:var(--ink)}
.bp-keys{margin-top:14px;font-size:13px;color:var(--mute)}
.bp-keys summary{cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center}
.bp-keys table{border-collapse:collapse}.bp-keys td{padding:3px 12px 3px 0;vertical-align:top}.bp-keys td:first-child{white-space:nowrap;font-weight:600;color:var(--ink)}
.t-balkenplan .pn{max-width:none;margin:0;padding:6px max(2vw,16px) 16px;background:var(--bg)}
.t-balkenplan .foot{margin:0;padding:0 0 18px;max-width:none;background:var(--bg)}
.bp-print{display:none}
@media print{
  .t-balkenplan .bp,.t-balkenplan .pn,.t-balkenplan .foot{display:none!important}
  .desk.t-balkenplan{page:bp}
  .bp-print{display:block;line-height:0}
  .bp-print canvas{display:block;break-after:page;break-inside:avoid}
  .bp-print canvas:last-child{break-after:auto}
}
`);

// ---------------- state ----------------
/* Kept while the tool is redrawn: what is selected, which page is shown, a link being made, a bar being dragged. */
let sel = null, page = 0, link = null, geom = null, drag = null, deferEd = false, E = null, watch = null;
/* fresh: built, and about to be put on the page by the core */
const mounted = () => !!(E && (E.fresh || E.root.isConnected));
function commit(fn, msg) { fn(PM.P); PM.commit(null, { quiet: true }); renderAll(); if (msg) PM.toast(msg.text, msg.action, msg.fn); }

// ---------------- the sheet ----------------
const INK = "#161616", SUMC = "#6d6a64", RED = "#e4002b";
const paperDims = v => { const a = v.paper === "A3" ? [420, 297] : [297, 210]; return v.orient === "hoch" ? { W: a[1], H: a[0] } : { W: a[0], H: a[1] }; };

/* Draws one page. k: pixels per millimetre. Returns where the rows and bars ended up, for the mouse. */
function renderSheet(ctx, k, p, o) {
  const v = p.view, { W, H } = paperDims(v), M = v.paper === "A3" ? 12 : 10, port = v.orient === "hoch";
  const F = (pt, w) => ctx.font = (w || 400) + " " + (pt * 0.3528 * k) + "px Archivo, 'Helvetica Neue', Arial, sans-serif";
  const T = (s, x, y, pt, w, c, al) => { F(pt, w); ctx.fillStyle = c || INK; ctx.textAlign = al || "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(s, x * k, y * k); };
  const TW = (s, pt, w) => { F(pt, w); return ctx.measureText(s).width / k; };
  const fit = (s, max, pt, w) => { if (TW(s, pt, w) <= max) return s; while (s.length > 1 && TW(s + "…", pt, w) > max) s = s.slice(0, -1); return s + "…"; };
  const R = (x, y, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x * k, y * k, w * k, hh * k); };
  const Ln = (x1, y1, x2, y2, c, lw, dash) => { ctx.strokeStyle = c; ctx.lineWidth = lw * k; ctx.setLineDash(dash ? dash.map(q => q * k) : []); ctx.beginPath(); ctx.moveTo(x1 * k, y1 * k); ctx.lineTo(x2 * k, y2 * k); ctx.stroke(); ctx.setLineDash([]); };
  const poly = (pts, fill, stroke, lw) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw * k; ctx.stroke(); } };
  const rrect = (x, y, w, hh, r, c) => { r = Math.max(0, Math.min(r, w / 2, hh / 2)); ctx.beginPath(); ctx.moveTo((x + r) * k, y * k); ctx.arcTo((x + w) * k, y * k, (x + w) * k, (y + hh) * k, r * k); ctx.arcTo((x + w) * k, (y + hh) * k, x * k, (y + hh) * k, r * k); ctx.arcTo(x * k, (y + hh) * k, x * k, y * k, r * k); ctx.arcTo(x * k, y * k, (x + w) * k, y * k, r * k); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
  const diamond = (x, y, hh, c) => poly([[x, y - hh], [x + hh, y], [x, y + hh], [x - hh, y]], c, "#ffffff", 0.25);
  const sumBar = (x1, x2, y, c, th, cap) => { R(x1, y - th / 2, Math.max(x2 - x1, 0.4), th, c); poly([[x1, y + th / 2], [x1 + cap, y + th / 2], [x1, y + th / 2 + cap * 0.9]], c); poly([[x2, y + th / 2], [x2 - cap, y + th / 2], [x2, y + th / 2 + cap * 0.9]], c); };

  R(0, 0, W, H, "#ffffff");
  const it = p.items, inf = tree(it, p.prefix);
  const geomOut = { W, H, rows: [], pages: 1, page: 0, cx0: 0, cx1: W - M, dayW: 1, d0: 0 };
  const stand = isISO(p.stand) ? toD(p.stand) : todayD();

  // header
  R(M, 10, W - 2 * M, 0.8, INK);
  T(t("sTitle"), M, 17.8, 14, 800);
  let metaY = 15;
  if (p.pl) { T(t("sPl") + ": " + p.pl, W - M, metaY, 7, 400, "#333", "right"); metaY += 3.6; }
  if (p.ag) { T(t("sAg") + ": " + p.ag, W - M, metaY, 7, 400, "#333", "right"); metaY += 3.6; }
  T(t("sStand") + ": " + fLong(stand), W - M, Math.max(metaY, 22.2), 7, 700, INK, "right");
  if (!it.length) { T(p.name || "", M, 22.8, 7.6, 400, "#444"); T(t("sEmpty"), W / 2, H / 2, 10, 400, "#888", "center"); return geomOut; }

  let dmin = Infinity, dmax = -Infinity; it.forEach(x => { dmin = Math.min(dmin, toD(x.s)); dmax = Math.max(dmax, toD(x.e)); });
  const rmin = dmin, rmax = dmax;
  if (v.today && stand >= dmin - 40 && stand <= dmax + 40) { dmin = Math.min(dmin, stand); dmax = Math.max(dmax, stand); }
  T((p.name || "") + ", " + t("sRun") + " " + fLong(rmin) + " " + t("sTo") + " " + fLong(rmax), M, 22.8, 7.6, 400, "#444");
  const a = parts(dmin), b = parts(dmax);
  const d0 = Math.round(Date.UTC(a.y, a.m, 1) / DAY), d1 = Math.round(Date.UTC(b.y, b.m + 1, 0) / DAY), total = d1 - d0 + 1;
  const kind = i => inf[i].kids ? (it[i].level === 0 ? "phase" : "sum") : (it[i].type === "ms" ? "ms" : "ap");

  // colours
  const people = []; it.forEach(x => { if (x.r && !people.includes(x.r)) people.push(x.r); });
  const tops = []; it.forEach((x, i) => { if (x.level === 0) tops.push(i); });
  const topColor = i => it[i].color || PALETTE[tops.indexOf(i) % PALETTE.length];
  const colorOf = i => {
    if (v.colorBy === "person") return it[i].r ? PALETTE[people.indexOf(it[i].r) % PALETTE.length] : "#8a877f";
    let j = i; while (j >= 0) { if (it[j].color) return it[j].color; if (it[j].level === 0) return topColor(j); j = inf[j].parent; }
    return PALETTE[0];
  };

  // legend
  const legPt = 5.6, items = [];
  items.push({ sw: 6, label: t("lPhase"), draw: (x, y) => sumBar(x, x + 6, y - 0.4, INK, 1.2, 1) });
  if (it.some((x, i) => kind(i) === "sum")) items.push({ sw: 6, label: t("lSum"), draw: (x, y) => sumBar(x, x + 6, y - 0.4, SUMC, 1.2, 1) });
  const leg = v.colorBy === "person" ? people.map((n, q) => [PALETTE[q % PALETTE.length], n]) : tops.filter(i => inf[i].kids || kind(i) === "ap").map(i => [topColor(i), it[i].name]);
  leg.forEach(([c, n]) => items.push({ sw: 5, label: n || "–", draw: (x, y) => rrect(x, y - 1.1, 5, 2.2, 0.45, c) }));
  if (it.some(x => x.type === "ms" || x.msEnd)) items.push({ sw: 3, label: t("lMs"), draw: (x, y) => diamond(x + 1.5, y, 1.4, RED) });
  if (v.today && stand >= d0 && stand <= d1) items.push({ sw: 0.5, label: t("lToday"), draw: (x, y) => Ln(x, y - 1.6, x, y + 1.6, "#2b2b2b", 0.25, [0.6, 0.4]) });
  if (v.deps) items.push({ sw: 5, label: t("lDep"), draw: (x, y) => { Ln(x, y, x + 4.2, y, "#8a877f", 0.18); poly([[x + 5, y], [x + 4.1, y - 0.5], [x + 4.1, y + 0.5]], "#8a877f"); } });
  const pageLabW = TW(t("sPage", { a: 9, b: 9 }), legPt, 600) + 4;
  let lines = 1, lx = M;
  items.forEach(q => { q.w = q.sw + 1.2 + TW(q.label, legPt, 400); if (lx > M && lx + q.w > W - M - pageLabW) { lines++; lx = M; } q.line = lines - 1; q.x = lx; lx += q.w + 4.2; });

  // rows and pages
  const yHead = 26, yAxis = 30.5, yTop = 35, yBot = H - M - 8.2 - (lines - 1) * 4.2, avail = yBot - yTop;
  const minRh = 4.2, maxRh = 9, per = Math.max(1, Math.floor(avail / minRh));
  const pages = it.length <= per ? 1 : Math.ceil(it.length / per);
  const pg = Math.min(Math.max(0, o.page | 0), pages - 1);
  const rh = pages === 1 ? Math.min(maxRh, avail / it.length) : avail / per;
  const i0 = pg * per, i1 = Math.min(it.length, i0 + per);
  const yEnd = yTop + (i1 - i0) * rh;
  geomOut.pages = pages; geomOut.page = pg;
  const tpt = Math.min(7.6, Math.max(6, rh * 1.38)), blPt = Math.min(6.4, Math.max(5, rh * 1.12));
  const bh = Math.min(rh * 0.58, 4.8), sbh = Math.max(1.1, Math.min(rh * 0.26, 2.2)), cap = Math.max(1, Math.min(rh * 0.22, 1.8)), dh = Math.min(2.6, rh * 0.32), rad = Math.min(0.8, rh * 0.1);
  const wOf = i => kind(i) === "phase" ? 700 : kind(i) === "sum" ? 600 : 400;
  const indOf = i => it[i].level * 1.6;
  const wrap2 = rh >= 6;
  const base = (y, pt) => y + pt * 0.3528 * 0.36;

  // columns
  const nameNeed = Math.max(...it.map((x, i) => TW(x.name || "–", tpt, wOf(i)) + indOf(i) + 2.5));
  const extra = v.who || v.dates;
  const cap1 = W * (port ? (extra ? 0.19 : 0.22) : (extra ? 0.17 : 0.19));
  const cols = [{ k: "c", w: Math.max(TW(t("sCode"), 6.2, 700), ...inf.map(q => TW(q.code, tpt, 400))) + 2.5, h: t("sCode") }];
  cols.push({ k: "n", w: Math.min(cap1, Math.max(28, nameNeed)), h: t("sName") });
  if (v.who) cols.push({ k: "r", w: Math.min(W * 0.1, Math.max(TW(t("sWho"), 6.2, 700), ...it.map(x => TW(shortName(x.r), tpt, 400)))) + 2.5, h: t("sWho") });
  if (v.dates) { const dw = Math.max(TW(fShort(d0 + 300), tpt, 700), TW(t("sStart"), 6.2, 700)) + 2.5; cols.push({ k: "s", w: dw, h: t("sStart") }, { k: "e", w: dw, h: t("sEnd") }); }
  let cx = M; cols.forEach(c => { c.x = cx; cx += c.w; });
  const cx0 = cx + 1.5, cx1 = W - M, dayW = (cx1 - cx0) / total;
  const X = d => cx0 + (d - d0) * dayW;
  const cy = i => yTop + (i - i0) * rh + rh / 2;
  Object.assign(geomOut, { cx0, cx1, dayW, d0, yTop, yEnd, rh });

  // bands
  R(M, yHead, W - 2 * M, yTop - yHead, "#efeeea");
  for (let i = i0; i < i1; i++) {
    const y = yTop + (i - i0) * rh;
    if (o.interactive && link && it[i].id === link) R(M, y, W - 2 * M, rh, "#ffd3dc");
    else if (o.interactive && it[i].id === o.sel) R(M, y, W - 2 * M, rh, "#fff2b0");
    else if (kind(i) === "phase") R(M, y, W - 2 * M, rh, "#f2f1ed");
    Ln(M, y + rh, W - M, y + rh, "#e4e3de", 0.12);
  }

  // time axis
  const weekW = 7 * dayW, M_ = t("months");
  let prevM = -1;
  for (let d = d0; d <= d1 + 1; d++) {
    const q = parts(d);
    if (d <= d1 && q.wd === 1) {
      const x = X(d); Ln(x, yAxis, x, yEnd, "#edece8", 0.12);
      if (weekW > 3.2) { const xc = x + 3.5 * dayW; if (xc + 1 < cx1) T(String(isoWeek(d)), xc, 33.7, 4.8, 400, "#666", "center"); }
    }
    if (q.d === 1 || d === d1 + 1) {
      const x = X(d); if (d > d0) Ln(x, yHead, x, yEnd, "#c9c7c1", 0.2);
      if (prevM >= 0) {
        const xa = X(prevM), pq = parts(prevM);
        let lab = M_[pq.m] + " " + pq.y;
        if (TW(lab, 6.2, 700) > x - xa - 1.5) lab = M_[pq.m];
        if (TW(lab, 6.2, 700) > x - xa - 1) lab = M_[pq.m].slice(0, 1);
        if (TW(lab, 6.2, 700) <= x - xa - 0.6) T(lab, (xa + x) / 2, 29.5, 6.2, 700, INK, "center");
        if (weekW <= 3.2 && (pq.m === 0 || prevM === d0)) T(String(pq.y), xa + 0.8, 33.7, 4.8, 600, "#666");
      }
      prevM = d;
    }
  }
  Ln(cx0, yAxis, cx1, yAxis, "#c9c7c1", 0.15);
  if (weekW > 3.2) T(t("cw"), cx0 - 0.8, 33.7, 4.8, 400, "#666", "right");
  cols.forEach(c => T(c.h, c.x + 1, 33.4, 6.2, 700));
  Ln(M, yTop, W - M, yTop, INK, 0.3);
  Ln(cx0 - 0.75, yHead, cx0 - 0.75, yEnd, "#8f8d87", 0.2);

  // status line
  if (v.today && stand >= d0 && stand <= d1) {
    const x = X(stand + 0.5);
    Ln(x, yTop, x, yEnd, "#2b2b2b", 0.25, [0.9, 0.6]);
    T(t("lToday") + " " + fLong(stand), x, yEnd + 2.8, 5.2, 700, "#2b2b2b", "center");
  }

  const isMs = i => kind(i) === "ms";
  const bx1 = i => X(toD(it[i].s)), bx2 = i => X(toD(it[i].e) + 1);
  const startX = i => isMs(i) ? X(toD(it[i].s) + 1) - dh : bx1(i);
  const endX = i => isMs(i) ? X(toD(it[i].s) + 1) + dh : bx2(i);

  // dependencies
  if (v.deps) {
    const byId = {}; it.forEach((x, i) => byId[x.id] = i);
    for (let i = i0; i < i1; i++) (it[i].dep || []).forEach(id => {
      const j = byId[id]; if (j === undefined || j < i0 || j >= i1) return;
      const sx = endX(j), sy = cy(j), tx = startX(i), ty = cy(i);
      const pts = [[sx, sy], [sx + 1, sy]];
      if (tx - 0.8 >= sx + 1) pts.push([sx + 1, ty], [tx, ty]);
      else { const mid = ty + (ty > sy ? -rh / 2 : rh / 2); pts.push([sx + 1, mid], [tx - 1.2, mid], [tx - 1.2, ty], [tx, ty]); }
      ctx.strokeStyle = "#8a877f"; ctx.lineWidth = 0.18 * k; ctx.beginPath();
      pts.forEach(([x, y], n) => n ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k)); ctx.stroke();
      poly([[tx, ty], [tx - 0.9, ty - 0.5], [tx - 0.9, ty + 0.5]], "#8a877f");
    });
  }

  // bars
  for (let i = i0; i < i1; i++) {
    const kd = kind(i), y = cy(i), x1 = bx1(i), x2 = bx2(i);
    const row = { id: it[i].id, i, y0: y - rh / 2, y1: y + rh / 2, cy: y, x1, x2, kind: kd, xd: null };
    if (kd === "phase") sumBar(x1, x2, y, INK, sbh, cap);
    else if (kd === "sum") sumBar(x1, x2, y, SUMC, sbh, cap);
    else if (kd === "ap") {
      const c = colorOf(i), w = Math.max(x2 - x1, 0.6);
      rrect(x1, y - bh / 2, w, bh, rad, c);
      if (it[i].progress > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x1 * k, (y - bh / 2) * k, w * it[i].progress / 100 * k, bh * k); ctx.clip(); rrect(x1, y - bh / 2, w, bh, rad, shade(c, 0.62)); ctx.restore(); }
    }
    if (kd === "ms") row.xd = X(toD(it[i].s) + 1);
    else if (it[i].msEnd) row.xd = x2;
    if (row.xd !== null) diamond(row.xd, y, dh, RED);
    geomOut.rows.push(row);
  }

  // labels on and next to bars
  for (let i = i0; i < i1; i++) {
    const kd = kind(i), y = cy(i), x = it[i], x1 = bx1(i), x2 = bx2(i);
    const hasEndMs = kd !== "ms" && x.msEnd;
    const msTxt = n => fDM(n) + (v.msNames && (kd === "ms" ? x.name : x.msName) ? " " + (kd === "ms" ? x.name : x.msName) : "");
    let usedRight = false;
    if (kd !== "ms" && v.barLabels) {
      const lab = x.s === x.e ? fDM(toD(x.s)) : fDM(toD(x.s)) + "–" + fDM(toD(x.e)), w = TW(lab, blPt, 600);
      const showMsRight = hasEndMs && v.msNames && x.msName;
      if (kd === "ap" && x2 - x1 >= w + 2.4) { const c = colorOf(i); T(lab, x1 + 1.2, base(y, blPt), blPt, 600, lum(c) < 0.2 ? "#ffffff" : INK); }
      else {
        const xr = x2 + (hasEndMs ? dh + 1 : 1.2), xl = x1 - (kd === "ap" ? 1.2 : 0.8);
        if (!showMsRight && xr + w <= cx1) { T(lab, xr, base(y, blPt), blPt, 600, "#333"); usedRight = true; }
        else if (xl - w >= cx0 + 0.5) T(lab, xl, base(y, blPt), blPt, 600, "#333", "right");
        else if (kd !== "ap" && wrap2 && x2 - x1 >= w + 2) T(lab, x1 + 0.2, y - sbh / 2 - 0.7, blPt, 600, "#333");
      }
      if (usedRight && hasEndMs) continue;
      if (hasEndMs && !v.msNames && x2 - x1 >= w + 2.4 && kd === "ap") continue;
    }
    if (kd === "ms" || hasEndMs) {
      const xd = kd === "ms" ? X(toD(x.s) + 1) : x2, n = kd === "ms" ? toD(x.s) : toD(x.e);
      const lab = msTxt(n), room = cx1 - (xd + dh + 0.8);
      if (TW(lab, blPt, 700) <= room) T(lab, xd + dh + 0.8, base(y, blPt), blPt, 700, INK);
      else if (TW(fDM(n), blPt, 700) <= room) T(fit(lab, room, blPt, 700), xd + dh + 0.8, base(y, blPt), blPt, 700, INK);
      else T(fit(lab, Math.max(8, xd - dh - 0.8 - cx0), blPt, 700), xd - dh - 0.8, base(y, blPt), blPt, 700, INK, "right");
    }
  }

  // table text
  for (let i = i0; i < i1; i++) {
    const kd = kind(i), y = cy(i), w = wOf(i), pt = kd === "phase" ? tpt + 0.3 : tpt, one = base(y, pt), ls = pt * 0.3528 * 1.2, x = it[i];
    cols.forEach(c => {
      const val = c.k === "c" ? inf[i].code : c.k === "n" ? (x.name || "–") : c.k === "r" ? shortName(x.r) : c.k === "s" ? fShort(toD(x.s)) : fShort(toD(x.e));
      const pad = c.k === "n" ? indOf(i) : 0, max = c.w - 2 - pad, tx = c.x + 1 + pad;
      if (c.k === "n" && kd === "ms") diamond(tx + 1, y, Math.min(1.1, rh * 0.22), RED);
      const tx2 = c.k === "n" && kd === "ms" ? tx + 2.8 : tx, max2 = c.k === "n" && kd === "ms" ? max - 2.8 : max;
      if (c.k === "n" && wrap2 && TW(val, pt, w) > max2) {
        const words = val.split(" "); let a1 = "";
        while (words.length && TW((a1 ? a1 + " " : "") + words[0], pt, w) <= max2) a1 = (a1 ? a1 + " " : "") + words.shift();
        if (!a1) a1 = words.shift();
        T(fit(a1, max2, pt, w), tx2, one - ls / 2, pt, w);
        T(fit(words.join(" "), max2, pt, w), tx2, one + ls / 2, pt, w);
      } else T(fit(val, max2, pt, w), tx2, one, pt, w);
    });
  }
  Ln(M, yEnd, W - M, yEnd, INK, 0.3);

  // legend + page number
  const ly0 = yEnd + 7.2;
  items.forEach(q => { const ly = ly0 + q.line * 4.2; q.draw(q.x, ly - 1); T(q.label, q.x + q.sw + 1.2, ly, legPt, 400, "#333"); });
  if (pages > 1) T(t("sPage", { a: pg + 1, b: pages }), W - M, ly0, legPt, 600, "#333", "right");
  return geomOut;
}
/* A page as a canvas at a print resolution. */
function pageCanvas(p, pg, dpi) {
  const { W, H } = paperDims(p.view), pw = Math.round(W / 25.4 * dpi), ph = Math.round(H / 25.4 * dpi), c = document.createElement("canvas");
  c.width = pw; c.height = ph; renderSheet(c.getContext("2d"), pw / W, p, { page: pg });
  return c;
}
const pageCount = p => { const { W, H } = paperDims(p.view), c = document.createElement("canvas"); c.width = Math.round(W * 4); c.height = Math.round(H * 4); return renderSheet(c.getContext("2d"), 4, p, { page: 0 }).pages; };

// ---------------- preview ----------------
function drawPreview(proj) {
  if (!mounted()) return;
  const p = proj || PM.P, { W, H } = paperDims(p.view);
  const wide = window.innerWidth >= 1180, availW = E.host.parentElement.clientWidth; if (!availW) return;
  const top = E.host.getBoundingClientRect().top;
  const availH = wide ? Math.max(320, window.innerHeight - Math.max(top, 140) - 70) : Infinity;
  const w = Math.max(280, Math.min(availW, availH * W / H));
  E.paper.style.width = w + "px"; E.paper.style.height = (w * H / W) + "px";
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  E.cv.width = Math.round(w * dpr); E.cv.height = Math.round(w * H / W * dpr);
  geom = renderSheet(E.cv.getContext("2d"), E.cv.width / W, p, { page, interactive: true, sel });
  if (page !== geom.page) page = geom.page;
  if (geom.pages > 1) {
    E.pager.hidden = false;
    E.pager.innerHTML = '<span class="bp-lbl">' + esc(t("page")) + "</span>" + Array.from({ length: geom.pages }, (_, i) => '<button type="button" class="btn sm' + (i === page ? " pri" : "") + '" data-pg="' + i + '">' + (i + 1) + "</button>").join("");
  } else E.pager.hidden = true;
}

// ---------------- structure list ----------------
function renderEditor() {
  if (!mounted()) return;
  const P = PM.P, it = P.items, inf = tree(it, P.prefix), gb = E.gb;
  const ae = document.activeElement, focus = ae && ae.dataset && ae.dataset.f && ae.closest && ae.closest("#bp-gb tr") ? { id: ae.closest("tr").dataset.id, f: ae.dataset.f, pos: (() => { try { return [ae.selectionStart, ae.selectionEnd]; } catch (e) { return null; } })() } : null;
  if (!it.length) { gb.innerHTML = '<tr><td colspan="5" class="none">' + esc(t("sEmpty")) + '<div><button type="button" class="btn" data-a="example">' + esc(t("exLoad")) + "</button></div></td></tr>"; return; }
  const byId = {}; it.forEach((x, i) => byId[x.id] = i);
  let out = "";
  it.forEach((x, i) => {
    const sum = inf[i].kids, ms = x.type === "ms", on = x.id === sel;
    const days = toD(x.e) - toD(x.s) + 1;
    out += '<tr class="r' + (sum ? " sum l" + x.level : "") + (on ? " on" : "") + (link === x.id ? " pl" : "") + '" data-id="' + esc(x.id) + '">' +
      '<td class="code">' + esc(inf[i].code) + "</td>" +
      '<td><div class="nm" style="padding-left:' + (x.level * 16) + 'px">' + (ms ? '<span class="dm" aria-hidden="true">◆</span>' : "") + '<input data-f="name" value="' + esc(x.name) + '" aria-label="' + esc(t("cName")) + '"></div></td>' +
      '<td><input type="date" data-f="s" value="' + esc(x.s) + '"' + (sum ? " disabled" : "") + ' aria-label="' + esc(t("cStart")) + '"></td>' +
      '<td><input type="date" data-f="e" value="' + esc(x.e) + '"' + (sum || ms ? " disabled" : "") + ' aria-label="' + esc(t("cEnd")) + '"></td>' +
      '<td><input type="number" min="1" data-f="days" value="' + (ms ? "" : days) + '"' + (sum || ms ? " disabled" : "") + ' aria-label="' + esc(t("cDays")) + '"></td></tr>';
    if (on) {
      const preds = (x.dep || []).map(id => byId[id] !== undefined ? '<span class="chip">' + esc(inf[byId[id]].code + " " + it[byId[id]].name) + '<button type="button" data-a="rmdep" data-dep="' + esc(id) + '" aria-label="×">×</button></span>' : "").join("");
      const opts = it.map((y, j) => (j !== i && PM.canLink(P, y.id, x.id) && !(x.dep || []).includes(y.id)) ? '<option value="' + esc(y.id) + '">' + esc(inf[j].code + " " + y.name) + "</option>" : "").join("");
      const sw = '<div class="sw"><button type="button" class="auto" data-a="color" data-c="" aria-pressed="' + (!x.color) + '">' + esc(t("auto")) + "</button>" + PALETTE.map(c => '<button type="button" data-a="color" data-c="' + c + '" style="background:' + c + '" aria-pressed="' + (x.color === c) + '" aria-label="' + c + '"></button>').join("") + "</div>";
      out += '<tr class="det" data-id="' + esc(x.id) + '"><td colspan="5"><div class="dgrid">' +
        (sum ? '<div class="f txt">' + esc(t("sumHint")) + "</div>" :
          '<div class="f">' + esc(t("type")) + '<div class="seg"><button type="button" data-a="type" data-v="task" aria-pressed="' + !ms + '">' + esc(t("tTask")) + '</button><button type="button" data-a="type" data-v="ms" aria-pressed="' + ms + '">' + esc(t("tMs")) + "</button></div></div>") +
        "<label>" + esc(t("who")) + '<input class="bp-fi" data-f="r" list="pm-who" value="' + esc(x.r) + '"></label>' +
        (!ms && !sum ? "<label>" + esc(t("progress")) + '<input class="bp-fi" type="number" min="0" max="100" step="5" data-f="progress" value="' + (x.progress || 0) + '"></label>' : "") +
        (!ms ? '<label class="bp-chk"><input type="checkbox" data-f="msEnd"' + (x.msEnd ? " checked" : "") + ">" + esc(t("msEnd")) + "</label>" + (x.msEnd ? "<label>" + esc(t("msName")) + '<input class="bp-fi" data-f="msName" value="' + esc(x.msName || "") + '"></label>' : "") : "") +
        '<div class="f wide">' + esc(t("pred")) + '<div class="chips">' + preds + '<select class="bp-sel sm" data-a="adddep"><option value="">' + esc(t("addPred")) + "</option>" + opts + "</select></div></div>" +
        '<div class="f">' + esc(t("color")) + sw + "</div>" +
        "</div></td></tr>";
    }
  });
  gb.innerHTML = out;
  if (focus && focus.id === sel) { const el = gb.querySelector('tr[data-id="' + CSS.escape(focus.id) + '"] [data-f="' + focus.f + '"]'); if (el) { el.focus(); try { if (focus.pos && focus.pos[0] != null && el.setSelectionRange) el.setSelectionRange(focus.pos[0], focus.pos[1]); } catch (e) {} } }
}
function renderChrome() {
  if (!mounted()) return;
  const P = PM.P, v = P.view, q = E.q;
  if (document.activeElement !== q("pName")) q("pName").value = P.name || "";
  q("pPl").value = P.pl || ""; q("pAg").value = P.ag || ""; q("pPrefix").value = P.prefix ?? ""; q("pStand").value = P.stand || ""; q("pAuto").checked = !!P.autoShift;
  q("vPaper").value = v.paper; q("vColor").value = v.colorBy;
  VIEW.forEach(([id, key]) => q(id).checked = !!v[key]);
  E.root.querySelectorAll("#bp-orient button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.o === v.orient)));
  q("linkBar").hidden = link === null;
  if (link !== null) { const it = P.items.find(x => x.id === link); q("linkTxt").textContent = link ? t("linkPick2", { a: it ? it.name : "" }) : t("linkPick1"); }
}
function renderAll() { renderChrome(); if (deferEd) { deferEd = false; setTimeout(renderEditor, 0); } else renderEditor(); drawPreview(); }
const VIEW = [["vBarLab", "barLabels"], ["vMsNames", "msNames"], ["vWho", "who"], ["vDates", "dates"], ["vDeps", "deps"], ["vToday", "today"]];

// ---------------- structure actions ----------------
const selIdx = () => PM.P.items.findIndex(x => x.id === sel);
function focusField(id, f, selectAll) { if (!mounted()) return; const el = E.gb.querySelector('tr[data-id="' + CSS.escape(id) + '"] [data-f="' + f + '"]'); if (el) { el.focus(); if (selectAll && el.select) el.select(); el.scrollIntoView({ block: "nearest" }); } }
function addItem(kind) {
  commit(p => {
    const it = p.items, inf = tree(it, ""), i = it.findIndex(x => x.id === sel);
    let at = it.length, level = 0, s = todayD();
    if (i >= 0) {
      const ref = it[i];
      if (kind === "sub") { at = i + 1; level = ref.level + 1; s = toD(ref.s); }
      else { at = inf[i].end; level = ref.level; s = toD(ref.e) + (ref.type === "ms" ? 0 : 1); }
    } else if (it.length) { level = it[it.length - 1].level; s = toD(it[it.length - 1].e) + 1; }
    const ms = kind === "ms";
    const n = { id: PM.uid(), name: t(ms ? "newMs" : "newTask"), level, type: ms ? "ms" : "task", s: toISO(s), e: toISO(ms ? s : s + 4), r: "", dep: [] };
    it.splice(at, 0, n); sel = n.id;
  });
  focusField(sel, "name", true);
}
function indent(dir) {
  const i = selIdx(); if (i < 0) return;
  commit(p => {
    const it = p.items, inf = tree(it, ""), lv = it[i].level;
    if (dir > 0 && (i === 0 || it[i - 1].level < lv)) return;
    if (dir < 0 && lv === 0) return;
    for (let j = i; j < inf[i].end; j++) it[j].level += dir;
  });
}
function move(dir) {
  const i = selIdx(); if (i < 0) return;
  commit(p => {
    const it = p.items, inf = tree(it, ""), lv = it[i].level, end = inf[i].end;
    if (dir < 0) { let j = i - 1; while (j >= 0 && it[j].level > lv) j--; if (j < 0 || it[j].level < lv) return; const blk = it.splice(i, end - i); it.splice(j, 0, ...blk); }
    else { if (end >= it.length || it[end].level !== lv) return; const e2 = inf[end].end, blk = it.splice(end, e2 - end); it.splice(i, 0, ...blk); }
  });
}
function delSel() {
  const i = selIdx(); if (i < 0) return;
  const name = PM.P.items[i].name;
  commit(p => { const inf = tree(p.items, ""), n = inf[i].end - i; p.items.splice(i, n); const nx = p.items[Math.min(i, p.items.length - 1)]; sel = nx ? nx.id : null; },
    { text: t("deleted", { n: name }), action: t("undoAct"), fn: PM.undo });
}
function setField(id, f, val) {
  commit(p => {
    const x = p.items.find(q => q.id === id); if (!x) return;
    if (f === "name" || f === "r" || f === "msName") x[f] = val;
    else if (f === "s" && isISO(val)) { const dur = toD(x.e) - toD(x.s); x.s = val; x.e = toISO(toD(val) + dur); }
    else if (f === "e" && isISO(val)) x.e = val;
    else if (f === "days") { const d = Math.max(1, Math.round(Number(val) || 1)); x.e = toISO(toD(x.s) + d - 1); }
    else if (f === "progress") x.progress = Number(val) || 0;
    else if (f === "msEnd") x.msEnd = !!val;
  });
}
function linkClick(id) {
  if (link === "") { link = id; sel = id; renderAll(); return; }
  if (link === id) return;
  const P = PM.P, a = link, ok = PM.canLink(P, a, id);
  link = null;
  if (!ok) { renderAll(); PM.toast(t("linkBad")); return; }
  const na = P.items.find(x => x.id === a).name, nb = P.items.find(x => x.id === id).name;
  sel = id;
  commit(p => { const x = p.items.find(q => q.id === id); x.dep = [...(x.dep || []), a]; }, { text: t("linked", { a: na, b: nb }), action: t("undoAct"), fn: PM.undo });
}
function scrollRow() { if (!mounted()) return; const tr = E.gb.querySelector('tr[data-id="' + CSS.escape(sel || "") + '"]'); if (tr && window.innerWidth >= 1180) tr.scrollIntoView({ block: "nearest", behavior: "smooth" }); }

// ---------------- the mouse on the sheet ----------------
function toMM(e) { const r = E.cv.getBoundingClientRect(), { W, H } = paperDims(PM.P.view); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, px: W / r.width }; }
function hit(m) {
  if (!geom) return null;
  const row = geom.rows.find(r => m.y >= r.y0 && m.y < r.y1); if (!row) return null;
  if (m.x < geom.cx0) return { row, zone: "table" };
  const near = Math.max(1, 8 * m.px);
  if (row.kind === "ms") return Math.abs(m.x - row.xd) <= Math.max(2, near) ? { row, zone: "move" } : { row, zone: "row" };
  const w = row.x2 - row.x1;
  if (row.kind === "ap") {
    if (w > 3 * near && Math.abs(m.x - row.x1) <= near) return { row, zone: "start" };
    if (Math.abs(m.x - row.x2) <= near && m.x >= row.x1) return { row, zone: "end" };
  }
  if (m.x >= row.x1 - 0.5 && m.x <= row.x2 + 0.5) return { row, zone: "move" };
  return { row, zone: "row" };
}
function bindSheet() {
  const cv = E.cv, tip = E.q("tip");
  cv.addEventListener("pointermove", e => {
    if (drag) {
      const m = toMM(e), delta = Math.round((m.x - drag.mx) / geom.dayW);
      if (delta === drag.delta) return;
      drag.delta = delta;
      const d = PM.clone(drag.orig), inf = tree(d.items, ""), i = d.items.findIndex(x => x.id === drag.id), x = d.items[i];
      if (drag.zone === "move") PM.shiftAt(d, inf, i, delta);
      else if (drag.zone === "start") x.s = toISO(Math.min(toD(drag.o.e), toD(drag.o.s) + delta));
      else if (drag.zone === "end") x.e = toISO(Math.max(toD(drag.o.s), toD(drag.o.e) + delta));
      PM.fix(d); drag.draft = d;
      drawPreview(d);
      const y = d.items.find(q => q.id === drag.id), days = toD(y.e) - toD(y.s) + 1;
      tip.textContent = y.type === "ms" ? fLong(toD(y.s)) : fDM(toD(y.s)) + " – " + fDM(toD(y.e)) + "  (" + days + " " + t("cDays") + ")";
      const hr = E.paper.getBoundingClientRect();
      tip.style.left = (e.clientX - hr.left) + "px"; tip.style.top = (e.clientY - hr.top) + "px"; tip.hidden = false;
      return;
    }
    const hh = hit(toMM(e));
    cv.style.cursor = link !== null ? (hh ? "crosshair" : "default") : !hh ? "default" : hh.zone === "start" || hh.zone === "end" ? "ew-resize" : hh.zone === "move" ? "grab" : "pointer";
  });
  cv.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    const m = toMM(e), hh = hit(m); if (!hh) return;
    if (link !== null) { linkClick(hh.row.id); return; }
    if (hh.zone === "move" || hh.zone === "start" || hh.zone === "end") {
      const x = PM.P.items.find(q => q.id === hh.row.id);
      drag = { id: hh.row.id, zone: hh.zone, mx: m.x, delta: 0, orig: PM.clone(PM.P), o: { s: x.s, e: x.e }, draft: null };
      cv.setPointerCapture(e.pointerId); cv.style.cursor = hh.zone === "move" ? "grabbing" : "ew-resize";
    } else { sel = hh.row.id; renderAll(); scrollRow(); }
  });
  cv.addEventListener("pointerup", () => {
    if (!drag) return;
    const d = drag; drag = null; tip.hidden = true;
    sel = d.id;
    if (d.draft && d.delta !== 0 && JSON.stringify(d.draft.items) !== JSON.stringify(d.orig.items)) commit(p => { p.items = d.draft.items; });
    else renderAll();
    scrollRow();
  });
  cv.addEventListener("pointercancel", () => { if (drag) { drag = null; tip.hidden = true; renderAll(); } });
  cv.addEventListener("dblclick", e => { const hh = hit(toMM(e)); if (hh) { sel = hh.row.id; renderAll(); focusField(sel, "name", true); } });
}

// ---------------- events of the list and the bars above it ----------------
function bindEditor() {
  const gb = E.gb, q = E.q, P = () => PM.P;
  gb.addEventListener("change", e => {
    const el = e.target, tr = el.closest("tr"); if (!tr) return;
    const id = tr.dataset.id;
    if (el.dataset.a === "adddep") { const a = el.value; if (a && PM.canLink(P(), a, id)) commit(p => { const x = p.items.find(y => y.id === id); x.dep = [...(x.dep || []), a]; }); return; }
    const f = el.dataset.f; if (!f) return;
    deferEd = true;
    setField(id, f, el.type === "checkbox" ? el.checked : el.value);
  });
  gb.addEventListener("click", e => {
    if (e.target.closest('[data-a="example"]')) { PM.loadSample(); return; }
    const tr = e.target.closest("tr"); if (!tr || !tr.dataset.id) return;
    const id = tr.dataset.id, b = e.target.closest("button");
    if (link !== null && tr.classList.contains("r")) { linkClick(id); return; }
    if (b && b.dataset.a === "rmdep") { commit(p => { const x = p.items.find(y => y.id === id); x.dep = x.dep.filter(d => d !== b.dataset.dep); }); return; }
    if (b && b.dataset.a === "type") { commit(p => { const x = p.items.find(y => y.id === id); x.type = b.dataset.v; if (x.type === "ms") x.e = x.s; else if (x.e === x.s) x.e = toISO(toD(x.s) + 4); }); return; }
    if (b && b.dataset.a === "color") { commit(p => { const x = p.items.find(y => y.id === id); if (b.dataset.c) x.color = b.dataset.c; else delete x.color; }); return; }
    if (tr.classList.contains("r") && sel !== id) { sel = id; const f = e.target.dataset && e.target.dataset.f; renderAll(); if (f) focusField(id, f); }
  });
  gb.addEventListener("keydown", e => {
    const el = e.target;
    if (e.key === "Enter" && el.dataset.f === "name") { e.preventDefault(); const id = el.closest("tr").dataset.id; if (el.value !== (P().items.find(x => x.id === id) || {}).name) setField(id, "name", el.value); sel = id; addItem("task"); }
  });
  gb.addEventListener("focusin", e => {
    const tr = e.target.closest("tr.r"); if (!tr || tr.dataset.id === sel || link !== null) return;
    sel = tr.dataset.id; const f = e.target.dataset.f;
    renderChrome(); drawPreview();
    gb.querySelectorAll("tr.r").forEach(r => r.classList.toggle("on", r.dataset.id === sel));
    clearTimeout(gb._t); gb._t = setTimeout(() => { if (sel === tr.dataset.id) { renderEditor(); if (f) focusField(sel, f); } }, 0);
  });
  q("aTask").onclick = () => addItem("task");
  q("aSub").onclick = () => addItem("sub");
  q("aMs").onclick = () => addItem("ms");
  q("aIn").onclick = () => indent(1);
  q("aOut").onclick = () => indent(-1);
  q("aUp").onclick = () => move(-1);
  q("aDown").onclick = () => move(1);
  q("aDel").onclick = delSel;
  q("aLink").onclick = () => { link = ""; renderAll(); };
  q("linkCancel").onclick = () => { link = null; renderAll(); };

  // project fields
  q("pName").addEventListener("input", e => { P().name = e.target.value; PM.showName(P().name); PM.save(); drawPreview(); });
  q("pName").addEventListener("change", () => commit(() => {}));
  q("pPl").addEventListener("change", e => commit(p => p.pl = e.target.value));
  q("pAg").addEventListener("change", e => commit(p => p.ag = e.target.value));
  q("pPrefix").addEventListener("change", e => commit(p => p.prefix = e.target.value.trim()));
  q("pStand").addEventListener("change", e => commit(p => p.stand = e.target.value));
  q("pAuto").addEventListener("change", e => commit(p => p.autoShift = e.target.checked));
  // view
  const setView = (key, val) => commit(p => p.view[key] = val);
  q("vPaper").onchange = e => setView("paper", e.target.value);
  q("vColor").onchange = e => setView("colorBy", e.target.value);
  VIEW.forEach(([id, key]) => q(id).onchange = e => setView(key, e.target.checked));
  E.root.querySelectorAll("#bp-orient button").forEach(b => b.onclick = () => setView("orient", b.dataset.o));
  E.pager.addEventListener("click", e => { const b = e.target.closest("[data-pg]"); if (b) { page = Number(b.dataset.pg); drawPreview(); } });
}

// one set of listeners for the page, whatever is drawn at the moment
document.addEventListener("keydown", e => {
  if (!mounted()) return;
  const inField = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable;
  if (e.key === "Escape") { if (link !== null) { link = null; renderAll(); } return; }
  if (e.altKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) && sel && (!inField || e.target.closest("#bp-gb"))) {
    e.preventDefault(); if (inField) e.target.blur();
    const keep = inField ? e.target.dataset.f : null;
    ({ ArrowLeft: () => indent(-1), ArrowRight: () => indent(1), ArrowUp: () => move(-1), ArrowDown: () => move(1) })[e.key]();
    if (keep) focusField(sel, keep); return;
  }
  if (inField || e.metaKey || e.ctrlKey) return;
  const free = e.target === document.body || e.target === E.cv || (e.target.closest && e.target.closest("#bp-gb"));
  if (!free) return;
  if ((e.key === "Delete" || e.key === "Backspace") && sel) { e.preventDefault(); delSel(); return; }
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && PM.P.items.length) {
    e.preventDefault(); const i = selIdx(), j = Math.max(0, Math.min(PM.P.items.length - 1, i < 0 ? 0 : i + (e.key === "ArrowDown" ? 1 : -1)));
    sel = PM.P.items[j].id; renderAll();
    const tr = E.gb.querySelector('tr[data-id="' + CSS.escape(sel) + '"]'); if (tr) tr.scrollIntoView({ block: "nearest" });
  }
});
window.addEventListener("resize", () => drawPreview());
/* On paper the sheet is the page: every page of the plan at its own size, without margins. */
const pageRule = document.createElement("style"); document.head.append(pageRule);
window.addEventListener("beforeprint", () => {
  if (!mounted()) return;
  const P = PM.P, { W, H } = paperDims(P.view), n = pageCount(P);
  pageRule.textContent = "@page bp{size:" + W + "mm " + H + "mm;margin:0}";
  /* a hair smaller than the page, so that rounding never pushes a sheet onto a second one */
  E.print.replaceChildren(...Array.from({ length: n }, (_, i) => { const c = pageCanvas(P, i, 200); c.style.width = (W - 0.3) + "mm"; c.style.height = (H - 0.3) + "mm"; return c; }));
});
window.addEventListener("afterprint", () => { if (E) E.print.replaceChildren(); });

// ---------------- the tool ----------------
function build(main) {
  const btn = (id, key, o = {}) => '<button type="button" class="btn' + (o.q ? " q" : "") + '" id="bp-' + id + '"' + (o.title ? ' title="' + esc(t(o.title)) + '" aria-label="' + esc(t(o.title)) + '"' : "") + ">" + (o.txt || (o.plus ? "+ " : "") + esc(t(key))) + "</button>";
  const chk = (id, key) => '<label class="bp-chk"><input type="checkbox" id="bp-' + id + '"><span>' + esc(t(key)) + "</span></label>";
  const fld = (id, key, attr) => "<label><span>" + esc(t(key)) + '</span><input class="bp-fi" id="bp-' + id + '"' + (attr || "") + "></label>";
  const root = h("div.bp");
  root.innerHTML =
    '<section class="bp-s" aria-label="' + esc(t("sheet")) + '"><div class="bp-stick">' +
      '<div class="bp-bar">' +
        '<select class="bp-sel" id="bp-vPaper" aria-label="' + esc(t("paper")) + '"><option value="A4">A4</option><option value="A3">A3</option></select>' +
        '<span class="seg" id="bp-orient"><button type="button" data-o="quer">' + esc(t("quer")) + '</button><button type="button" data-o="hoch">' + esc(t("hoch")) + "</button></span>" +
        '<label class="bp-lbl" for="bp-vColor">' + esc(t("colorBy")) + '</label><select class="bp-sel" id="bp-vColor"><option value="phase">' + esc(t("byPhase")) + '</option><option value="person">' + esc(t("byPerson")) + "</option></select>" +
        chk("vBarLab", "barLabels") + chk("vMsNames", "msNames") + chk("vWho", "showWho") + chk("vDates", "showDates") + chk("vDeps", "showDeps") + chk("vToday", "showToday") +
      "</div>" +
      '<div class="bp-link" id="bp-linkBar" hidden><span id="bp-linkTxt"></span><button type="button" id="bp-linkCancel">' + esc(t("cancel")) + "</button></div>" +
      '<div class="bp-host" id="bp-host"><div class="bp-paper" id="bp-paper"><canvas id="bp-cv"></canvas><div class="bp-tip" id="bp-tip" hidden></div></div></div>' +
      '<div class="bp-pager" id="bp-pager" hidden></div>' +
      '<p class="bp-hint">' + esc(t("chartHint")) + "</p>" +
    "</div></section>" +
    '<section class="bp-e" aria-label="' + esc(t("structure")) + '">' +
      '<div class="bp-head"><h2>' + esc(t("structure")) + "</h2></div>" +
      '<details class="bp-proj"><summary>' + esc(t("projData")) + '</summary><div class="bp-pg">' +
        fld("pName", "pName", ' spellcheck="false"') + fld("pPl", "pl", ' list="pm-who"') + fld("pAg", "ag") + fld("pPrefix", "prefix", ' placeholder="1"') + fld("pStand", "stand", ' type="date"') + chk("pAuto", "autoShift") +
      "</div></details>" +
      '<div class="bp-tbar">' + btn("aTask", "addTask", { plus: 1 }) + btn("aSub", "addSub", { plus: 1 }) + btn("aMs", "addMs", { plus: 1 }) +
        btn("aOut", "", { q: 1, txt: "←", title: "outdent" }) + btn("aIn", "", { q: 1, txt: "→", title: "indent" }) + btn("aUp", "", { q: 1, txt: "↑", title: "up" }) + btn("aDown", "", { q: 1, txt: "↓", title: "down" }) +
        btn("aLink", "link", { q: 1 }) + btn("aDel", "del", { q: 1 }) + "</div>" +
      '<div class="bp-tw"><table class="bp-g"><colgroup><col style="width:58px"><col><col style="width:122px"><col style="width:122px"><col style="width:56px"></colgroup>' +
        "<thead><tr><th>" + esc(t("cCode")) + "</th><th>" + esc(t("cName")) + "</th><th>" + esc(t("cStart")) + "</th><th>" + esc(t("cEnd")) + '</th><th class="r">' + esc(t("cDays")) + '</th></tr></thead><tbody id="bp-gb"></tbody></table></div>' +
      '<details class="bp-keys"><summary>' + esc(t("keys")) + "</summary><table>" + t("keysList").map(([a, b]) => "<tr><td>" + esc(a) + "</td><td>" + esc(b) + "</td></tr>").join("") + "</table></details>" +
    "</section>";
  const print = h("div.bp-print"), q = id => root.querySelector("#bp-" + id);
  main.append(root, print);
  const pn = PM.pager("balkenplan"); if (pn) main.append(pn);
  const me = E = { root, print, q, cv: q("cv"), gb: q("gb"), host: q("host"), paper: q("paper"), pager: q("pager"), fresh: true };
  setTimeout(() => { me.fresh = false; }, 0);
  if (sel && !PM.P.items.some(x => x.id === sel)) sel = null;
  if (link && !PM.P.items.some(x => x.id === link)) link = null;
  drag = null; geom = null;
  bindEditor(); bindSheet();
  renderChrome(); renderEditor();
  /* the sheet takes its size from the room it gets: drawn once the tool is on the page, and again when that room changes */
  if (watch) watch.disconnect();
  let lastW = 0;
  watch = new ResizeObserver(() => { const w = E.host.parentElement.clientWidth; if (w !== lastW) { lastW = w; drawPreview(); } });
  watch.observe(E.host.parentElement);
  if (document.fonts && document.fonts.load) Promise.all(["400", "600", "700", "800"].map(w => document.fonts.load(w + " 12px Archivo"))).then(() => drawPreview(), () => drawPreview());
}

PM.register({
  id: "balkenplan", phb: "1.12", land: true, raw: true,
  title: () => L("Projektbalkenplan", "Bar chart"),
  fill: P => { const a = PM.aps(P); return a.length ? Math.min(1, a.filter(r => r.it.e > r.it.s || r.it.dep.length).length / a.length) : 0; },
  /* in the handbook the plan is one drawing among the others; on its own page it is the editor */
  render(ctx, main) { if (ctx.handbook) return PM.ganttPages(PM.P, { row: 21, labW: 300 }); build(main); },
  /* in portrait the handbook draws the chart anew: narrower, with rows that use the height */
  hoch(sheet) {
    const old = [...sheet.querySelectorAll(".gantt")]; if (!old.length) return;
    old[0].before(...PM.ganttPages(PM.P, { row: Math.max(21, Math.min(26, 880 / PM.P.items.length)), w: 700, labW: 250 }, 915)); old.forEach(g => g.remove());
  },
  xp: {
    pages: () => {
      const P = PM.P, { W, H } = paperDims(P.view), n = pageCount(P);
      return Array.from({ length: n }, (_, k) => ({ W, H, name: "Balkenplan " + P.view.paper + " " + P.view.orient + (n > 1 ? " S" + (k + 1) : ""), draw: dpi => pageCanvas(P, k, dpi), paint: (ctx, unit) => renderSheet(ctx, unit, P, { page: k }) }));
    },
    current: () => page,
    csv: () => PM.exp.structureCSV(PM.P)
  }
});
})();
