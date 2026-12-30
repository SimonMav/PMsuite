/* Export and import, shared by every tool.
   Out: the sheet in view as JPG or PNG, all sheets of the current plan or of the handbook as PDF or Word (assets/word.js),
        the project as JSON, tables as CSV.
   In:  any of those files again. JPG, PNG, PDF and Word files carry the whole project inside them.
   A plan made of ordinary sheets needs nothing for this: its sheets are drawn from the page as they would print.
   A tool that draws its own paper registers  xp: { pages(dpi) => [{ W, H, name, draw() => canvas }], current() => index, csv() => text }
   with W and H in millimetres. */
(() => {
"use strict";
const { L, h, ui } = PM, D = PM.date, { toD, toISO, todayD } = D;
const MM = 96 / 25.4, p2 = n => String(n).padStart(2, "0");
const enc = new TextEncoder(), dec = new TextDecoder();

// ---------------- the project inside a file ----------------
/* The marker and the PNG chunk name are those of Balkenplan, so its older exports still open. */
const MAGIC = enc.encode("BALKENPLAN");
async function zip(bytes, mode) { if (!window.CompressionStream) return null; try { const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream(mode)); return new Uint8Array(await new Response(s).arrayBuffer()); } catch (e) { return null; } }
async function unzip(bytes, mode) { const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(mode)); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function pack(p) { const raw = enc.encode(JSON.stringify(p)), z = await zip(raw, "deflate-raw"); return z ? { flag: 1, data: z } : { flag: 0, data: raw }; }
async function unpack(flag, data) { const raw = flag === 1 ? await unzip(data, "deflate-raw") : data; return JSON.parse(dec.decode(raw)); }
const cat = arrs => { const n = arrs.reduce((a, b) => a + b.length, 0), out = new Uint8Array(n); let o = 0; arrs.forEach(a => { out.set(a, o); o += a.length; }); return out; };
const u16 = n => new Uint8Array([n >> 8 & 255, n & 255]);
const u32 = n => new Uint8Array([n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255]);
const startsWith = (b, o, m) => m.every((v, i) => b[o + i] === v);
const CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = tb[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
const b64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function jpegWithData(blob, dpi, p) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let ins = 2;
  if (b[2] === 0xFF && b[3] === 0xE0 && startsWith(b, 6, [0x4A, 0x46, 0x49, 0x46])) { b[13] = 1; b[14] = dpi >> 8; b[15] = dpi & 255; b[16] = dpi >> 8; b[17] = dpi & 255; ins = 4 + (b[4] << 8 | b[5]); }
  const { flag, data } = await pack(p), max = 65533 - 14, n = Math.ceil(data.length / max), segs = [];
  if (n > 255) return new Blob([b], { type: "image/jpeg" });
  for (let i = 0; i < n; i++) { const chunk = data.subarray(i * max, (i + 1) * max), body = cat([MAGIC, new Uint8Array([1, flag, i, n]), chunk]); segs.push(new Uint8Array([0xFF, 0xEF]), u16(body.length + 2), body); }
  return new Blob([b.subarray(0, ins), ...segs, b.subarray(ins)], { type: "image/jpeg" });
}
async function jpegRead(b) {
  let o = 2; const parts = []; let flag = 0, count = 0;
  while (o + 4 <= b.length) {
    if (b[o] !== 0xFF) { o++; continue; }
    const mk = b[o + 1]; if (mk === 0xDA || mk === 0xD9) break;
    if (mk === 0xD8 || (mk >= 0xD0 && mk <= 0xD7) || mk === 0x01 || mk === 0xFF) { o += mk === 0xFF ? 1 : 2; continue; }
    const len = b[o + 2] << 8 | b[o + 3];
    if (mk === 0xEF && startsWith(b, o + 4, Array.from(MAGIC))) { const q = o + 4 + MAGIC.length; flag = b[q + 1]; count = b[q + 3]; parts[b[q + 2]] = b.subarray(q + 4, o + 2 + len); }
    o += 2 + len;
  }
  if (!count || parts.length !== count) return null;
  for (let i = 0; i < count; i++) if (!parts[i]) return null;
  return unpack(flag, cat(parts));
}
const pngChunk = (type, data) => { const td = cat([enc.encode(type), data]); return cat([u32(data.length), td, u32(CRC(td))]); };
async function pngWithData(blob, dpi, p) {
  const b = new Uint8Array(await blob.arrayBuffer()), ihdrEnd = 8 + 8 + 13 + 4, ppm = Math.round(dpi / 0.0254);
  const hasPhys = (() => { let o = 8; while (o + 8 <= b.length) { const len = (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0, ty = dec.decode(b.subarray(o + 4, o + 8)); if (ty === "pHYs") return true; if (ty === "IDAT" || ty === "IEND") return false; o += 12 + len; } return false; })();
  const phys = hasPhys ? new Uint8Array(0) : pngChunk("pHYs", cat([u32(ppm), u32(ppm), new Uint8Array([1])]));
  const { flag, data } = await pack(p), own = pngChunk("bpLn", cat([MAGIC, new Uint8Array([1, flag]), data])), iend = b.length - 12;
  return new Blob([b.subarray(0, ihdrEnd), phys, b.subarray(ihdrEnd, iend), own, b.subarray(iend)], { type: "image/png" });
}
async function pngRead(b) {
  let o = 8;
  while (o + 8 <= b.length) {
    const len = (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0, type = dec.decode(b.subarray(o + 4, o + 8));
    if (type === "bpLn") { const d = b.subarray(o + 8, o + 8 + len); if (startsWith(d, 0, Array.from(MAGIC))) return unpack(d[MAGIC.length + 1], d.subarray(MAGIC.length + 2)); }
    if (type === "IEND") break;
    o += 12 + len;
  }
  return null;
}
async function pdfRead(b) {
  const m = new TextDecoder("latin1").decode(b).match(/BALKENPLAN1:([01]):([A-Za-z0-9+\/=]+)/);
  return m ? unpack(Number(m[1]), unb64(m[2])) : null;
}

// ---------------- CSV of the structure ----------------
const CSVH = () => L(
  { code: "PSP-Code", level: "Ebene", name: "Bezeichnung", type: "Typ", start: "Start", end: "Ende", days: "Dauer (Tage)", who: "Verantwortlich", pred: "Vorgänger", msEnd: "Meilenstein am Ende", msName: "Meilenstein-Name", progress: "Fortschritt %", task: "Arbeitspaket", ms: "Meilenstein", yes: "ja" },
  { code: "WBS code", level: "Level", name: "Name", type: "Type", start: "Start", end: "End", days: "Duration (days)", who: "Owner", pred: "Predecessors", msEnd: "Milestone at end", msName: "Milestone name", progress: "Progress %", task: "Work package", ms: "Milestone", yes: "yes" });
const csvText = rows => { const sep = PM.lang === "de" ? ";" : ",", q = v => { v = String(v ?? ""); return /[";,\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return "﻿" + rows.map(r => r.map(q).join(sep)).join("\r\n"); };
/* Every row of the work breakdown with its dates. This table opens again as a project. */
function structureCSV(p) {
  const de = PM.lang === "de", H = CSVH(), inf = PM.tree(p.items, p.prefix), codeOf = {}; p.items.forEach((x, i) => codeOf[x.id] = inf[i].code);
  const fd = iso => { if (!de) return iso; const [y, m, d] = iso.split("-"); return d + "." + m + "." + y; };
  const rows = [[H.code, H.level, H.name, H.type, H.start, H.end, H.days, H.who, H.pred, H.msEnd, H.msName, H.progress]];
  p.items.forEach((x, i) => rows.push([inf[i].code, x.level + 1, x.name, x.type === "ms" ? H.ms : H.task, fd(x.s), fd(x.e), toD(x.e) - toD(x.s) + 1, x.r, (x.dep || []).map(id => codeOf[id]).filter(Boolean).join(" "), x.msEnd ? H.yes : "", x.msName || "", x.progress || ""]));
  return csvText(rows);
}
function parseCSV(text) {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const sep = [";", "\t", ","].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += c; }
    else if (c === '"') inQ = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(x => x.trim().toLowerCase());
  const find = keys => head.findIndex(x => keys.some(k => x === k || x.startsWith(k)));
  const C = { code: find(["psp", "wbs", "code", "nr"]), level: find(["ebene", "level", "stufe"]), name: find(["bezeichnung", "name", "arbeitspaket", "task", "vorgang", "aufgabe", "work package"]), type: find(["typ", "type", "art"]),
    s: find(["start", "beginn", "anfang", "von"]), e: find(["ende", "end", "finish", "bis"]), days: find(["dauer", "duration", "tage", "days"]), r: find(["verantwortlich", "owner", "resp", "zuständig", "person"]),
    dep: find(["vorgänger", "predecessor", "abhängig", "depends"]), msEnd: find(["meilenstein am ende", "milestone at end"]), msName: find(["meilenstein-name", "milestone name"]), prog: find(["fortschritt", "progress", "%"]) };
  if (C.name < 0 || C.s < 0) return null;
  const pdate = v => { v = String(v || "").trim(); let m;
    if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + "-" + p2(m[2]) + "-" + p2(m[3]);
    if ((m = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/))) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + p2(m[2]) + "-" + p2(m[1]);
    if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return PM.lang === "en" ? y + "-" + p2(m[1]) + "-" + p2(m[2]) : y + "-" + p2(m[2]) + "-" + p2(m[1]); }
    return null; };
  const items = [], byCode = {};
  rows.filter(r => r.some(c => c.trim())).forEach(r => {
    const g = i => i >= 0 ? (r[i] || "").trim() : "";
    const code = g(C.code), s = pdate(g(C.s)); if (!s && !g(C.name)) return;
    let e = pdate(g(C.e)); if (!e && C.days >= 0 && Number(g(C.days)) > 0) e = toISO(toD(s || toISO(todayD())) + Number(g(C.days)) - 1);
    const isMs = /meilenstein|milestone|^ms$/.test(g(C.type).toLowerCase());
    const lvl = C.level >= 0 && g(C.level) ? Number(g(C.level)) - 1 : code ? code.split(".").length - 1 : 0;
    const x = { id: PM.uid(), name: g(C.name), level: Math.max(0, lvl | 0), type: isMs ? "ms" : "task", s: s || toISO(todayD()), e: e || s || toISO(todayD()), r: g(C.r), dep: [], _dep: g(C.dep), msEnd: /^(ja|yes|x|1|true|wahr)$/i.test(g(C.msEnd)), msName: g(C.msName), progress: Number(g(C.prog).replace("%", "")) || 0, _code: code };
    items.push(x); if (code) byCode[code] = x.id;
  });
  if (!items.length) return null;
  const minL = Math.min(...items.map(x => x.level)); items.forEach(x => x.level -= minL);
  if (C.level < 0 && items.every(x => x._code)) { const d = Math.min(...items.map(x => x._code.split(".").length)); items.forEach(x => x.level = x._code.split(".").length - d); }
  items.forEach(x => { x.dep = x._dep ? x._dep.split(/[\s,;]+/).map(c => byCode[c]).filter(Boolean) : []; delete x._dep; delete x._code; });
  const codes = Object.keys(byCode);
  let prefix = "1";
  if (codes.length) { const md = Math.min(...codes.map(c => c.split(".").length)); prefix = md > 1 ? codes[0].split(".").slice(0, md - 1).join(".") : ""; }
  return { app: "balkenplan", v: 1, id: PM.uid(), name: "CSV", pl: "", ag: "", prefix, stand: "", autoShift: false, items };
}
/* The first Balkenplan files listed rows by code. */
function fromLegacy(d) {
  const map = {}, items = d.rows.map(r => { const it = { id: PM.uid(), name: r.n || "", level: Math.max(0, String(r.c || "").split(".").length - 2), type: r.m ? "ms" : "task", s: r.s, e: r.e, r: r.r || "", dep: r.dep || [], color: r.color }; map[r.c] = it; return it; });
  items.forEach(it => it.dep = (Array.isArray(it.dep) ? it.dep : []).map(c => map[c] && map[c].id).filter(Boolean));
  (d.milestones || []).forEach(m => { const it = map[m.c]; if (it && it.type !== "ms") { it.msEnd = true; it.msName = m.n || ""; } });
  return { app: "balkenplan", v: 1, id: PM.uid(), name: d.project || "Projekt", pl: d.pl || "", ag: d.ag || "", prefix: "1", stand: d.stand || "", autoShift: true, view: d.view, items };
}
/* The project a file carries, or null. */
async function read(file) {
  const b = new Uint8Array(await file.arrayBuffer()), name = file.name || "";
  if (b[0] === 0xFF && b[1] === 0xD8) return jpegRead(b);
  if (b[0] === 0x89 && b[1] === 0x50) return pngRead(b);
  if (b[0] === 0x25 && b[1] === 0x50) return pdfRead(b);
  if (b[0] === 0x50 && b[1] === 0x4B) return PM.word.read(b);
  const txt = dec.decode(b).replace(/^﻿/, "");
  if (/^\s*[{[]/.test(txt)) { const j = JSON.parse(txt); return j && Array.isArray(j.items) ? j : j && Array.isArray(j.rows) ? fromLegacy(j) : j && j.project && Array.isArray(j.project.items) ? j.project : null; }
  const p = parseCSV(txt); if (p) p.name = name.replace(/\.[^.]+$/, "") || "CSV"; return p;
}

// ---------------- CSV of what the sheet shows ----------------
const clean = s => String(s ?? "").replace(/\u00ad/g, "").replace(/ /g, " ").replace(/\s*\n\s*/g, " ").trim();
function cellText(td) {
  const out = [];
  const walk = n => {
    if (n.nodeType === 3) { out.push(n.nodeValue); return; }
    if (n.nodeType !== 1 || n.classList.contains("np") || n.classList.contains("dtp")) return;
    if (n instanceof HTMLInputElement) { out.push(n.type === "checkbox" ? (n.checked ? "x" : "") : n.type === "date" ? PM.fmt.d(n.value) : n.value); return; }
    if (n instanceof HTMLSelectElement) { const o = n.selectedOptions[0]; out.push(o && o.value !== "" ? o.textContent : ""); return; }
    if (n.classList.contains("seg")) { const b = n.querySelector('[aria-pressed="true"]'); out.push(b ? (b.textContent || b.title || b.dataset.v || "") : ""); return; }
    if (n.classList.contains("unit")) return;
    n.childNodes.forEach(walk); if (/^(DIV|LI|P|BR)$/.test(n.tagName)) out.push(" ");
  };
  walk(td); return clean(out.join(""));
}
const sheetBlocks = () => [...document.querySelectorAll("main.desk > .sheet, main.desk > .map")];
function tablesCSV() {
  const rows = [];
  sheetBlocks().forEach(sh => sh.querySelectorAll("table.tb").forEach(tb => {
    let cap = "", el = tb.closest(".tbw") || tb;
    for (let n = el.previousElementSibling; n; n = n.previousElementSibling) if (n.classList.contains("h2")) { cap = clean(n.firstElementChild ? n.firstElementChild.textContent : n.textContent); break; }
    const title = clean((sh.querySelector(".sh h1") || {}).textContent);
    if (rows.length) rows.push([]);
    if (title || cap) rows.push([[title, cap].filter(Boolean).join(" · ")]);
    tb.querySelectorAll("tr").forEach(tr => { if (tr.classList.contains("np")) return; const r = [...tr.children].filter(c => !c.classList.contains("np") && !c.classList.contains("rc")).map(cellText); if (r.some(Boolean)) rows.push(r); });
  }));
  return rows.length ? csvText(rows) : null;
}

// ---------------- sheets as pictures ----------------
/* Paper as the print stylesheet sets it: A4, upright or landscape, with the same margins. */
const PAPER = land => land ? { W: 297, H: 210, mt: 11, mx: 13, mb: 13 } : { W: 210, H: 297, mt: 13, mx: 14, mb: 15 };
const blobURL = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r(""); fr.readAsDataURL(blob); });
/* The page's own styles, rewritten for a drawing that has no window: print rules apply, rules for narrow screens do
   not, and the font travels inside. */
let cssP = null;
function pageCSS() {
  if (cssP) return cssP;
  return cssP = (async () => {
    const out = [], fonts = [];
    const walk = (r, base) => {
      if (r instanceof CSSFontFaceRule) { fonts.push([r.cssText, base]); return; }
      if (window.CSSPageRule && r instanceof CSSPageRule) return;
      if (r instanceof CSSMediaRule) {
        const m = r.conditionText || r.media.mediaText;
        if (/\bprint\b/.test(m)) { [...r.cssRules].forEach(c => walk(c, base)); return; }
        if (/\bscreen\b|width|height/.test(m)) return;
      }
      out.push(r.cssText);
    };
    for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } [...rules].forEach(r => walk(r, sh.href || location.href)); }
    if (!out.length) throw new Error("no styles");
    const got = {};
    const face = await Promise.all(fonts.map(async ([text, base]) => {
      const urls = [...text.matchAll(/url\((["']?)([^"')]+)\1\)/g)].map(m => m[2]); let ok = true;
      for (const u of new Set(urls)) { if (u.startsWith("data:")) continue; const abs = new URL(u, base).href; if (!(abs in got)) { try { const res = await fetch(abs); got[abs] = res.ok ? await blobURL(await res.blob()) : ""; } catch (e) { got[abs] = ""; } } if (!got[abs]) ok = false; text = text.split(u).join(got[abs]); }
      return ok ? text : "";
    }));
    return { face: face.join("\n"), rules: out.join("\n") };
  })().catch(e => { cssP = null; throw e; });
}
const X_VARS = "--bg:#fff;--ink:#111;--mute:#5d5b57;--line:#dcdad5;--soft:#f4f3ef;--desk:#e2e1dd;--sel:#fff1a8;--red:#e4002b;--green:#16864f;--amber:#e3a008";
const cssFor = (css, w, pageH) => css.face + "\n" + css.rules.replace(/(\d*\.?\d+)v([wh])\b/g, (m, n, d) => (Number(n) * (d === "w" ? w : pageH) / 100).toFixed(2) + "px") +
  "\n.xbody{" + X_VARS + ";color-scheme:light;display:flow-root;width:" + w + "px;margin:0;background:#fff;color:#111;font:10.5pt/1.45 Archivo,'Helvetica Neue',Arial,sans-serif;text-align:left}" +
  "\n.xbody.whole *{hyphens:manual!important;-webkit-hyphens:manual!important}\n.xbody .desk{padding:0;min-height:0;background:#fff}\n.xbody *{animation:none!important;transition:none!important}\n.xbody .map{margin:0;max-width:none}";
/* A copy of a sheet that shows what its fields hold, without the controls around them. */
function copyOf(block) {
  const c = block.cloneNode(true), src = [block, ...block.querySelectorAll("*")], dst = [c, ...c.querySelectorAll("*")];
  src.forEach((s, i) => {
    const d = dst[i];
    if (s instanceof HTMLInputElement) {
      if (s.type === "checkbox" || s.type === "radio") { if (s.checked) d.setAttribute("checked", ""); else d.removeAttribute("checked"); }
      else d.setAttribute("value", s.value);
    } else if (s instanceof HTMLSelectElement) [...d.options].forEach((o, k) => { if (k === s.selectedIndex) o.setAttribute("selected", ""); else o.removeAttribute("selected"); });
    else if (s instanceof HTMLTextAreaElement) d.textContent = s.value;
    else if (s instanceof HTMLCanvasElement) { try { const im = h("img", { src: s.toDataURL("image/png") }); im.style.cssText = "display:block;width:" + s.clientWidth + "px;height:" + s.clientHeight + "px"; d.replaceWith(im); } catch (e) {} }
    if (s.chart) d.chart = s.chart; if (s.shapes) d.shapes = s.shapes; if (s.narrow) d.narrow = s.narrow;
    if (s.matches(PM.AS_TEXT)) { const nx = s.nextElementSibling; if (!nx || !nx.classList.contains("dtp")) d.after(PM.asText(s)); }
    ["contenteditable", "tabindex", "spellcheck", "draggable", "list"].forEach(a => d.removeAttribute && d.removeAttribute(a));
  });
  c.querySelectorAll(".np").forEach(x => x.remove());
  c.removeAttribute("id");
  return c;
}
/* Cuts a sheet into pages: not through a table row, a field, a box, a drawing or whatever else the styles keep together,
   not right under a heading or a group row, and not between the last row and the total. A table that goes on repeats its
   head. Returns [{ y0, y1, head: [top, bottom] | null }]. */
function cuts(box, total, pageH) {
  const top = box.getBoundingClientRect().top, SEL = "tr,li,.fld,.bx,.h2,svg,.fig,p,.sigs,.big";
  const at = el => { const r = el.getBoundingClientRect(); return [r.top - top, r.bottom - top]; }, fits = ([a, b]) => b - a > 1 && b - a < pageH * 0.9;
  const leaf = [...box.querySelectorAll(SEL)].filter(el => !el.querySelector(SEL)), kept = [...box.querySelectorAll("*")].filter(el => !(el instanceof SVGElement) && getComputedStyle(el).breakInside === "avoid");
  const iv = [...new Set([...leaf, ...kept])].map(at).filter(fits);
  const stick = [...box.querySelectorAll(".h2,.ap-h,.tb thead,.tb tr.grp,.tb tbody:has(+tfoot)>tr:last-child")].map(el => [...at(el), el.matches(".h2,.ap-h") ? 16 : 3]).filter(fits);
  const heads = [...box.querySelectorAll(".tb")].filter(t => t.tHead).map(t => ({ h: at(t.tHead), end: at(t)[1] })).filter(t => t.h[1] - t.h[0] > 1);
  const out = []; let y0 = 0, head = null;
  while (total - y0 > 0.5) {
    const room = pageH - (head ? head[1] - head[0] : 0);
    if (total - y0 <= room + 0.5) { out.push({ y0, y1: total, head }); break; }
    let y = y0 + room;
    for (let moved = true, n = 0; moved && n < 80; n++) {
      moved = false;
      for (const [a, b] of iv) if (a > y0 + 1 && a < y - 0.5 && b > y + 0.5) { y = a; moved = true; }
      for (const [a, b, gap] of stick) if (a > y0 + 1 && b <= y + 0.5 && y - b < gap) { y = a; moved = true; }
    }
    if (y < y0 + room * 0.3) y = y0 + room;
    y = Math.max(y0 + 1, Math.floor(y)); out.push({ y0, y1: y, head });
    const t = heads.find(t => y > t.h[1] + 1 && y < t.end - 1); head = t ? t.h : null; y0 = y;
  }
  return out;
}
const xmlSafe = s => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
const svgImage = async text => {
  const img = new Image(); img.decoding = "sync";
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("svg")); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text); });
  if (img.decode) await img.decode().catch(() => {});
  return img;
};
/* Safari forgets the scale of an svg for every element in it that has a position (a list mark, a box chart): it is drawn
   small and in the wrong place. A black square with a position shows whether this browser does that. */
let slipP = null;
const slips = () => slipP || (slipP = (async () => {
  try {
    const cv = h("canvas", { width: 16, height: 16 }), g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(await svgImage('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 4 4"><foreignObject x="0" y="0" width="4" height="4"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:4px;height:4px;background:#000"></div></foreignObject></svg>'), 0, 0, 16, 16);
    return g.getImageData(13, 13, 1, 1).data[3] < 128;
  } catch (e) { return false; }
})());
/* One sheet of the page laid out on paper, out of sight. body can be measured until done() is called;
   part() draws any piece of it (in px) onto a canvas context, also later. hoch: a landscape sheet is set in portrait.
   whole: no hyphens, for Word, which does not set them itself */
async function laid(block, id, hoch, whole) {
  const wide = block.matches(".land,.wide,.map"), turned = wide && hoch && !block.dataset.own, land = wide && !turned, pp = PAPER(land), w = Math.round((pp.W - 2 * pp.mx) * MM), pageH = (pp.H - pp.mt - pp.mb) * MM;
  const css = cssFor(await pageCSS(), w, pageH);
  const host = h("div"); host.style.cssText = "position:fixed;left:-30000px;top:0;width:" + w + "px;visibility:hidden;pointer-events:none;contain:layout";
  const copy = copyOf(block);
  if (turned) {
    copy.classList.remove("land", "wide"); copy.classList.add("hoch");
    copy.querySelectorAll("svg").forEach(g => { if (g.narrow) g.replaceWith(g.narrow()); });
    const t = PM.tool(block.id.startsWith("hb-") ? block.id.slice(3) : id); if (t && t.def.hoch) t.def.hoch(copy);
  }
  const root = host.attachShadow({ mode: "open" }), body = h("div.xbody" + (whole ? ".whole" : ""), { lang: PM.lang }, h("main.desk.t-" + id, copy));   /* words are hyphenated by language */
  root.append(h("style", css), body); document.body.append(host);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  body.querySelectorAll(".bt").forEach(el => PM.fitTree(el, pageH - (el.getBoundingClientRect().top - body.getBoundingClientRect().top) - 2,
    /* in portrait a chart with many columns starts smaller, so that words still fit into its boxes */
    turned ? Math.min(1, w / (125 * Math.max(1, el.querySelectorAll(":scope > .btcols > .btcol").length))) : 1));
  const total = Math.ceil(body.getBoundingClientRect().height), xhtml = xmlSafe(new XMLSerializer().serializeToString(body));
  const style = "<style>" + css.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</style>";
  const h1 = block.querySelector(".sh h1"), title = clean(h1 ? h1.lastChild.textContent : (block.querySelector(".cvk span") || {}).textContent);
  return { block, body, land, pp, w, pageH, total, title, done: () => host.remove(),
    async part(g, x, y, pw, ph, dx, dy, s) {
      const W = Math.max(1, Math.round(pw * s)), H = Math.max(1, Math.round(ph * s));
      const open = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"', wide = '<foreignObject x="0" y="0" width="';
      /* where the scale is forgotten, it goes into the layout: larger text on a larger sheet, moved up to the part that is wanted */
      const svg = await slips()
        ? open + ">" + style + wide + W + '" height="' + H + '"><div xmlns="http://www.w3.org/1999/xhtml" style="zoom:' + s + ";width:" + w + "px;margin:" + -y + "px 0 0 " + -x + 'px">' + xhtml + "</div></foreignObject></svg>"
        : open + ' viewBox="' + [x, y, pw, ph].join(" ") + '">' + style + wide + w + '" height="' + total + '">' + xhtml + "</foreignObject></svg>";
      g.drawImage(await svgImage(svg), dx, dy, W, H);
    } };
}
/* The pages of a sheet: [{ W, H, name, draw(dpi) }]. paged: false gives one page as long as the sheet. */
async function drawn(block, id, paged) {
  const sh = await laid(block, id, paged && portrait()), { pp, w, total } = sh, ps = paged ? cuts(sh.body, total, sh.pageH) : [{ y0: 0, y1: total, head: null }];
  sh.done();
  return ps.map(({ y0, y1, head }) => {
    const hh = head ? head[1] - head[0] : 0, H = paged ? pp.H : Math.max(40, (y1 - y0) / MM + pp.mt + pp.mb);
    return { W: pp.W, H, name: sh.title, async draw(dpi) {
      let s = dpi / 96; const lim = 15000 / Math.max(pp.W * MM, H * MM); if (s > lim) s = lim;
      const cv = document.createElement("canvas"); cv.width = Math.round(pp.W * MM * s); cv.height = Math.round(H * MM * s);
      const g = cv.getContext("2d"), x = Math.round(pp.mx * MM * s), y = Math.round(pp.mt * MM * s); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
      if (head) await sh.part(g, 0, head[0], w, hh, x, y, s);
      await sh.part(g, 0, y0, w, y1 - y0, x, y + Math.round(hh * s), s);
      return cv;
    } };
  });
}
/* The sheet that takes up most of the window. */
function inView(blocks) {
  let best = 0, area = -1;
  blocks.forEach((b, i) => { const r = b.getBoundingClientRect(), a = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)); if (a > area) { area = a; best = i; } });
  return best;
}

// ---------------- the export itself ----------------
/* PDF and Word come in portrait unless the project says otherwise. A picture keeps the shape of its sheet. */
const portrait = () => (PM.P.view || {}).sheets !== "quer";
const cur = () => { const t = PM.tool(PM.route()); return t ? t.def : null; };
const xpOf = () => { const d = cur(); return d && d.xp ? d.xp : null; };
function download(name, blob) {
  const u = URL.createObjectURL(blob), a = h("a", { href: u, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 8000); PM.toast(L("Gespeichert: ", "Saved: ") + name);
}
let pdfP = null;
function loadPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  return pdfP || (pdfP = new Promise((res, rej) => { const s = h("script", { src: "assets/vendor/jspdf.umd.min.js" }); s.onload = () => window.jspdf ? res(window.jspdf) : rej(new Error("jspdf")); s.onerror = () => { pdfP = null; s.remove(); rej(new Error("jspdf")); }; document.head.append(s); }));
}
const toBlob = (cv, type) => new Promise((res, rej) => { try { cv.toBlob(b => b ? res(b) : rej(new Error("canvas")), type, 0.93); } catch (e) { rej(e); } });
let busy = false;
/* all: the whole handbook, whatever plan is open */
async function run(fmt, all) {
  if (busy) return; busy = true;
  PM.persist();
  all = all || PM.route() === "handbuch" && (fmt === "pdf" || fmt === "docx");
  const P = PM.P, def = all ? null : cur(), xp = all ? null : xpOf(), id = all ? "handbuch" : PM.route(), dpi = Number(P.view && P.view.dpi) || 300;
  const sl = s => s ? PM.slug(s) : "", base = PM.slug(P.name), plan = all ? sl(L("Projekthandbuch", "Project handbook")) : def ? sl(def.title()) : "";
  const sheets = () => all ? PM.handbook() : sheetBlocks();
  const named = (pg, ext, extra) => [base, sl(pg && pg.name) || plan, extra].filter(Boolean).join("_") + "." + ext;
  try {
    if (fmt === "json") { download(PM.fileName(), PM.fileBlob()); return; }
    if (fmt === "csv") {
      const txt = xp && xp.csv ? xp.csv() : tablesCSV();
      if (!txt) { PM.toast(L("Auf diesem Blatt steht keine Tabelle.", "There is no table on this sheet.")); return; }
      download([base, plan].filter(Boolean).join("_") + ".csv", new Blob([txt], { type: "text/csv" })); return;
    }
    PM.toast(fmt === "pdf" ? L("PDF wird erstellt …", "Building PDF …") : fmt === "docx" ? L("Word-Datei wird erstellt …", "Building Word file …") : L("Datei wird erstellt …", "Building file …"));
    await new Promise(r => setTimeout(r, 30));
    if (fmt === "jpg" || fmt === "png") {
      let pg;
      if (xp && xp.pages) { const all = await xp.pages(); pg = all[Math.min(all.length - 1, Math.max(0, xp.current ? xp.current() : 0))]; }
      else { const blocks = sheetBlocks(); if (!blocks.length) throw new Error("nothing"); pg = (await drawn(blocks[inView(blocks)], id, false))[0]; }
      const raw = await toBlob(await pg.draw(dpi), fmt === "jpg" ? "image/jpeg" : "image/png");
      download(named(pg, fmt, dpi + "dpi"), fmt === "jpg" ? await jpegWithData(raw, dpi, P) : await pngWithData(raw, dpi, P)); return;
    }
    if (fmt === "docx") {
      const blocks = xp && xp.pages ? [await PM.word.sheetOf(def, await xp.pages())] : sheets(); if (!blocks.length) throw new Error("nothing");
      download([base, plan].filter(Boolean).join("_") + ".docx", await PM.word.build(blocks, id, { hoch: portrait(), title: P.name || PM.NAME, subject: def ? def.title() : L("Projekthandbuch", "Project handbook") })); return;
    }
    if (fmt === "pdf") {
      let lib; try { lib = await loadPdf(); } catch (e) { PM.toast(L("Die PDF-Bibliothek konnte nicht geladen werden.", "The PDF library could not be loaded.")); return; }
      let pages = [];
      if (xp && xp.pages) pages = await xp.pages();
      else for (const b of sheets()) pages.push(...await drawn(b, id, true));
      if (!pages.length) throw new Error("nothing");
      let doc = null;
      for (const pg of pages) {
        const o = pg.W > pg.H ? "landscape" : "portrait";
        if (!doc) doc = new lib.jsPDF({ orientation: o, unit: "mm", format: [pg.W, pg.H], compress: true }); else doc.addPage([pg.W, pg.H], o);
        const cv = await pg.draw(Math.min(dpi, xp ? 250 : 200));
        doc.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pg.W, pg.H, undefined, "FAST");
        cv.width = cv.height = 0;
      }
      const { flag, data } = await pack(P);
      doc.setProperties({ title: P.name || PM.NAME, subject: def ? def.title() : plan ? L("Projekthandbuch", "Project handbook") : "", creator: PM.NAME, keywords: "BALKENPLAN1:" + flag + ":" + b64(data) });
      download([base, plan].filter(Boolean).join("_") + ".pdf", doc.output("blob")); return;
    }
  } catch (e) {
    console.error(e);
    PM.toast(location.protocol === "file:" && !(xp && xp.pages) ? L("Bilder der Blätter brauchen einen Webserver. Bitte „Drucken“ verwenden.", "Pictures of sheets need a web server. Please use “Print”.") : L("Der Export ist nicht gelungen. „Drucken“ geht immer.", "The export did not work. “Print” always does."));
  } finally { busy = false; }
}
function menu(anchor) {
  PM.checkVersion(2e4);
  const P = PM.P, v = P.view || (P.view = {}), xp = xpOf();
  const dpi = { get v() { return String(v.dpi || 300); }, set v(x) { v.dpi = Number(x) || 300; } };
  const b = (label, fmt, title, all) => h("button", { type: "button", title: title || null, onclick: () => { PM.closePop(); run(fmt, all); } }, label);
  const many = !xp && sheetBlocks().length > 1, book = PM.route() === "handbuch";
  PM.pop(anchor, [
    h("div.xh", h("span", many ? L("Blatt im Blick", "Sheet in view") : xp ? L("Aktuelle Seite", "Current page") : L("Dieses Blatt", "This sheet")),
      ui.select(dpi, "v", [["300", "300 dpi"], ["200", "200 dpi"], ["150", "150 dpi"]], { label: L("Auflösung", "Resolution") })),
    h("div.pgrid", b("JPG", "jpg"), b("PNG", "png"), book ? null : [b("PDF", "pdf", L("Alle Seiten", "All pages")), b("Word", "docx", L("Text, Tabellen, Diagramme und Formen bleiben bearbeitbar", "Text, tables, charts and shapes stay editable"))]),
    h("div.xh", h("span", L("Projekthandbuch", "Project handbook"))),
    h("div.pgrid", b("PDF", "pdf", L("Alle Pläne", "All plans"), true), b("Word", "docx", L("Alle Pläne", "All plans"), true)),
    h("div.xh", h("span", L("Format für PDF und Word", "Format for PDF and Word"))),
    ui.seg(v, "sheets", [["hoch", L("Hochformat", "Portrait")], ["quer", L("Querformat, wo nötig", "Landscape where needed")]], { cls: "xseg", label: L("Format für PDF und Word", "Format for PDF and Word") }),
    h("div.xh", h("span", L("Daten", "Data"))),
    h("div.pgrid", b("JSON", "json", L("Das ganze Projekt", "The whole project")), b("CSV", "csv", L("Tabellen dieses Plans, für Excel", "Tables of this plan, for Excel"))),
    h("p", L("Alle Dateien außer CSV enthalten das ganze Projekt: „Öffnen“ lädt es wieder, ohne Änderungen, die in Word gemacht wurden.", "Every file except CSV carries the whole project: “Open” loads it again, without changes made in Word."))
  ], { cls: "xpop", right: true });
}

PM.exp = { menu, run, read, structureCSV, pack, slip: v => { slipP = Promise.resolve(v); }, kit: { laid, pack, unpack, zip, unzip, CRC, b64, unb64, xmlSafe, clean, toBlob, MM }, pages: async () => { const xp = xpOf(); if (xp && xp.pages) return xp.pages(); const out = []; for (const b of sheetBlocks()) out.push(...await drawn(b, PM.route(), true)); return out; } };
})();
