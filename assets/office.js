/* Charts and drawings for the Word export (assets/word.js).
   A drawing that shows numbers names them:  el.chart = () => ({ cats, series, ... })  or  ({ xy: true, series, x, y }).
   It becomes a chart of Word's own, with its numbers in a sheet behind it. Every other drawing is taken apart into
   shapes and text boxes that can be moved and rewritten. */
(() => {
"use strict";
const { L } = PM, { xmlSafe } = PM.exp.kit;
const FONT = "Arial", INK = "111111", MUTE = "5D5B57", LINE = "DCDAD5", K = 0.92;
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', OX = "http://schemas.openxmlformats.org/", REL = OX + "officeDocument/2006/relationships", MS = "http://schemas.microsoft.com/office/word/2010/";
const esc = s => xmlSafe(String(s ?? "")).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hex = c => { if (/^#[0-9a-f]{3}$/i.test(c)) c = c.replace(/[0-9a-f]/gi, "$&$&"); if (/^#?[0-9a-f]{6}$/i.test(c)) return c.replace("#", "").toUpperCase(); const m = String(c).match(/[\d.]+/g); return !m || m.length < 3 || (m[3] !== undefined && Number(m[3]) < 0.05) ? null : m.slice(0, 3).map(v => Math.round(Number(v)).toString(16).padStart(2, "0")).join("").toUpperCase(); };
const emu = px => Math.round(px * 9525), px = v => parseFloat(v) || 0;

// ---------------- charts ----------------
const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + i % 26);
const solid = c => '<a:solidFill><a:srgbClr val="' + (hex(c) || INK) + '"/></a:solidFill>', none = "<a:noFill/>";
const ln = (c, w, dash) => c ? '<a:ln w="' + Math.round(w * 12700) + '" cap="flat">' + solid(c) + (dash ? '<a:prstDash val="' + dash + '"/>' : "") + "<a:round/></a:ln>" : "<a:ln>" + none + "</a:ln>";
const tx = (size, c, b) => '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + size * 100 + '" b="' + (b ? 1 : 0) + '">' + solid(c) + '<a:latin typeface="' + FONT + '"/><a:cs typeface="' + FONT + '"/></a:defRPr></a:pPr><a:endParaRPr lang="' + L("de-AT", "en-GB") + '"/></a:p></c:txPr>';
const rich = (t, size, c, b) => '<c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + size * 100 + '" b="' + (b ? 1 : 0) + '"/></a:pPr><a:r><a:rPr lang="' + L("de-AT", "en-GB") + '" sz="' + size * 100 + '" b="' + (b ? 1 : 0) + '">' + solid(c) + '<a:latin typeface="' + FONT + '"/></a:rPr><a:t>' + esc(t) + "</a:t></a:r></a:p></c:rich></c:tx>";
const flags = v => '<c:showLegendKey val="0"/><c:showVal val="' + (v ? 1 : 0) + '"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>';
/* spec → { xml, sheet }: the chart part and the files of the workbook behind it.
   cats:  { cats: [text], series: [{ name, color, type: "column" | "bar" | "line" | "total", values, dash, sum(row) }], stacked, legend, format, max, step }
          sum gives a formula for the sheet; a "total" shows only its numbers, above the columns
   xy:    { series: [{ name, color, line, dash, marker, points: [[x, y, label, name]] }], x: { min, max, step, title, format, date }, y: { … }, legend } */
function chart(spec) {
  const S = spec.series.filter(s => s), cells = [], put = (r, c, v, o = {}) => { (cells[r] = cells[r] || [])[c] = { v, ...o }; };
  const num = (ref, vals, fmt) => "<c:numRef><c:f>" + ref + "</c:f><c:numCache><c:formatCode>" + esc(fmt || "General") + '</c:formatCode><c:ptCount val="' + vals.length + '"/>' + vals.map((v, i) => v == null || !Number.isFinite(v) ? "" : '<c:pt idx="' + i + '"><c:v>' + v + "</c:v></c:pt>").join("") + "</c:numCache></c:numRef>";
  const str = (ref, vals) => "<c:strRef><c:f>" + ref + '</c:f><c:strCache><c:ptCount val="' + vals.length + '"/>' + vals.map((v, i) => '<c:pt idx="' + i + '"><c:v>' + esc(v) + "</c:v></c:pt>").join("") + "</c:strCache></c:strRef>";
  const at = (c, a, b) => "Sheet1!$" + col(c) + "$" + a + (b ? ":$" + col(c) + "$" + b : ""), head = (i, c, r, name) => '<c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx>' + str(at(c, r), [name]) + "</c:tx>";
  const axis = (kind, id, cross, pos, o) => "<c:" + kind + '><c:axId val="' + id + '"/><c:scaling><c:orientation val="' + (o.flip ? "maxMin" : "minMax") + '"/>' + (o.max != null ? '<c:max val="' + o.max + '"/>' : "") + (o.min != null ? '<c:min val="' + o.min + '"/>' : "") + '</c:scaling><c:delete val="' + (o.hide ? 1 : 0) + '"/><c:axPos val="' + pos + '"/>' +
    (o.grid ? "<c:majorGridlines><c:spPr>" + ln(LINE, 0.75) + "</c:spPr></c:majorGridlines>" : "") + (o.title ? "<c:title>" + rich(o.title, 8, MUTE) + '<c:overlay val="0"/></c:title>' : "") + '<c:numFmt formatCode="' + esc(o.format || "General") + '" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr>' + (o.line === false ? ln(null) : ln(INK, 1)) + "</c:spPr>" + tx(8, MUTE) + '<c:crossAx val="' + cross + '"/><c:crosses val="' + (o.cross || "autoZero") + '"/>' +
    (kind === "catAx" ? '<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/>' : '<c:crossBetween val="' + (spec.xy ? "midCat" : "between") + '"/>' + (o.step ? '<c:majorUnit val="' + o.step + '"/>' : "")) + "</c:" + kind + ">";
  let plot = "", hidden = [];
  if (spec.xy) {
    let r0 = 1;
    /* one block of rows per line: name, x, y */
    plot = '<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>' + S.map((s, i) => {
      const a = r0 + 1, b = r0 + s.points.length; put(r0, 0, s.name); put(r0, 1, spec.x.title || "x"); put(r0, 2, spec.y.title || "y");
      s.points.forEach((p, k) => { put(a + k, 0, p[3] || p[2] || ""); put(a + k, 1, p[0], { date: spec.x.date }); put(a + k, 2, p[1], { date: spec.y.date }); }); r0 = b + 2;
      if (s.quiet) hidden.push(i);
      const m = s.marker || 0, labels = s.points.map((p, k) => p[2] ? '<c:dLbl><c:idx val="' + k + '"/>' + rich(p[2], s.labelSize || 8, s.labelColor || INK, s.labelBold) + "<c:spPr>" + none + "<a:ln>" + none + "</a:ln></c:spPr>" + tx(s.labelSize || 8, s.labelColor || INK, s.labelBold) + '<c:dLblPos val="' + (s.labelPos || "r") + '"/>' + flags(true) + "</c:dLbl>" : "").join("");
      return "<c:ser>" + head(i, 0, r0 - s.points.length - 2, s.name) + "<c:spPr>" + (s.line ? ln(s.color, s.line, s.dash) : '<a:ln w="19050">' + none + "</a:ln>") + "</c:spPr><c:marker>" + (m ? '<c:symbol val="circle"/><c:size val="' + m + '"/><c:spPr>' + solid(s.fill || s.color) + ln(s.color, 1.1) + "</c:spPr>" : '<c:symbol val="none"/>') + "</c:marker>" +
        (labels ? "<c:dLbls>" + labels + flags(false) + "</c:dLbls>" : "") + "<c:xVal>" + num(at(1, a, b), s.points.map(p => p[0]), spec.x.format) + "</c:xVal><c:yVal>" + num(at(2, a, b), s.points.map(p => p[1]), spec.y.format) + '</c:yVal><c:smooth val="' + (s.smooth ? 1 : 0) + '"/></c:ser>';
    }).join("") + '<c:axId val="111"/><c:axId val="112"/></c:scatterChart>' + axis("valAx", 111, 112, "b", { cross: "min", ...spec.x, grid: spec.x.grid !== false }) + axis("valAx", 112, 111, "l", { cross: "min", ...spec.y, grid: spec.y.grid !== false });
  } else {
    const n = spec.cats.length, bars = S.some(s => s.type === "bar"); put(1, 0, "");
    spec.cats.forEach((c, r) => put(r + 2, 0, c));
    S.forEach((s, i) => { put(1, i + 1, s.name); s.values.forEach((v, r) => put(r + 2, i + 1, v, { f: s.sum ? s.sum(r + 2) : null })); if (s.type === "total" || s.quiet) hidden.push(i); });
    const ser = (s, i, line) => "<c:ser>" + head(i, i + 1, 1, s.name) + "<c:spPr>" + (line ? (s.type === "total" ? '<a:ln w="19050">' + none + "</a:ln>" : ln(s.color, s.dash ? 1 : 1.75, s.dash)) : solid(s.color) + (s.edge ? ln(s.edge, 0.75) : "<a:ln>" + none + "</a:ln>")) + "</c:spPr>" + (line ? '<c:marker><c:symbol val="none"/></c:marker>' : '<c:invertIfNegative val="0"/>') +
      (s.type === "total" || s.labels ? '<c:dLbls><c:numFmt formatCode="' + esc(s.format || spec.format || "General") + '" sourceLinked="0"/><c:spPr>' + none + "<a:ln>" + none + "</a:ln></c:spPr>" + tx(8, INK, s.type === "total" || bars) + '<c:dLblPos val="' + (line ? "t" : "outEnd") + '"/>' + flags(true) + "</c:dLbls>" : "") +
      "<c:cat>" + str(at(0, 2, n + 1), spec.cats) + "</c:cat><c:val>" + num(at(i + 1, 2, n + 1), s.values, spec.format) + "</c:val>" + (line ? '<c:smooth val="0"/>' : "") + "</c:ser>";
    const isBar = s => s.type === "column" || s.type === "bar", b = S.map((s, i) => isBar(s) ? ser(s, i, false) : "").join(""), l = S.map((s, i) => isBar(s) ? "" : ser(s, i, true)).join("");
    plot = (b ? '<c:barChart><c:barDir val="' + (bars ? "bar" : "col") + '"/><c:grouping val="' + (spec.stacked ? "stacked" : "clustered") + '"/><c:varyColors val="0"/>' + b + '<c:gapWidth val="' + (bars ? 60 : 30) + '"/>' + (spec.stacked ? '<c:overlap val="100"/>' : "") + '<c:axId val="111"/><c:axId val="112"/></c:barChart>' : "") + (l ? '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + l + '<c:marker val="1"/><c:axId val="111"/><c:axId val="112"/></c:lineChart>' : "") +
      axis("catAx", 111, 112, bars ? "l" : "b", { flip: bars }) + axis("valAx", 112, 111, bars ? "b" : "l", { grid: true, line: false, min: 0, max: spec.max, step: spec.step, format: spec.format, hide: bars, cross: bars ? "max" : null });
  }
  const xml = HEAD + '<c:chartSpace xmlns:c="' + OX + 'drawingml/2006/chart" xmlns:a="' + OX + 'drawingml/2006/main" xmlns:r="' + REL + '"><c:date1904 val="0"/><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/>' + plot + "<c:spPr>" + none + "</c:spPr></c:plotArea>" +
    (spec.legend ? '<c:legend><c:legendPos val="' + spec.legend + '"/>' + hidden.map(i => '<c:legendEntry><c:idx val="' + i + '"/><c:delete val="1"/></c:legendEntry>').join("") + '<c:overlay val="0"/>' + tx(8, INK) + "</c:legend>" : "") +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>' + none + "<a:ln>" + none + "</a:ln></c:spPr>" + tx(8, INK) + '<c:externalData r:id="r1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>';
  const SM = OX + "spreadsheetml/2006/main", CT = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const rows = cells.map((r, i) => !r ? "" : '<row r="' + i + '">' + r.map((c, k) => { if (!c || c.v === "" || c.v == null) return ""; const ref = col(k) + i; return typeof c.v === "number" ? '<c r="' + ref + '"' + (c.date ? ' s="1"' : "") + ">" + (c.f ? "<f>" + esc(c.f) + "</f>" : "") + "<v>" + c.v + "</v></c>" : '<c r="' + ref + '" t="inlineStr"><is><t>' + esc(c.v) + "</t></is></c>"; }).join("") + "</row>").join("");
  const sheet = [
    ["[Content_Types].xml", HEAD + '<Types xmlns="' + OX + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + CT + 'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/></Types>'],
    ["_rels/.rels", HEAD + '<Relationships xmlns="' + OX + 'package/2006/relationships"><Relationship Id="r1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ["xl/workbook.xml", HEAD + '<workbook xmlns="' + SM + '" xmlns:r="' + REL + '"><sheets><sheet name="Sheet1" sheetId="1" r:id="r1"/></sheets></workbook>'],
    ["xl/_rels/workbook.xml.rels", HEAD + '<Relationships xmlns="' + OX + 'package/2006/relationships"><Relationship Id="r1" Type="' + REL + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>'],
    ["xl/styles.xml", HEAD + '<styleSheet xmlns="' + SM + '"><fonts count="1"><font><sz val="10"/><name val="' + FONT + '"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>'],
    ["xl/worksheets/sheet1.xml", HEAD + '<worksheet xmlns="' + SM + '"><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="12" width="15" customWidth="1"/></cols><sheetData>' + rows + "</sheetData></worksheet>"]
  ];
  return { xml, sheet };
}

// ---------------- shapes ----------------
/* A drawing as a list, in px from its top left corner:
     { cmds: [["M", x, y], ["L", x, y], ["C", x1, y1, x2, y2, x, y], ["Z"]] | box: [x, y, w, h], kind: "rect" | "ellipse" | "diamond",
       fill, line, w, dash, alpha, paras: [{ runs: [{ t, size, b, color }], al }], pad: [t, r, b, l], top }
     { text: runs, x, y (baseline), al: "start" | "middle" | "end", len } */
const css = (el, p) => getComputedStyle(el, p), dashOf = v => { const n = px(v); return !v || v === "none" || !n ? null : n < 2.5 ? "sysDot" : n < 3.5 ? "sysDash" : "dash"; };
const mix = (c, bg, o) => o >= 0.99 || !c ? c : [0, 2, 4].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * o + parseInt((bg || "FFFFFF").slice(i, i + 2), 16) * (1 - o)).toString(16).padStart(2, "0")).join("").toUpperCase();
function parse(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], out = []; let i = 0, c = "", x = 0, y = 0; const n = () => Number(t[i++]);
  while (i < t.length) {
    if (/[a-z]/i.test(t[i])) c = t[i++];
    if (c === "Z") { out.push(["Z"]); continue; }
    if (c === "H") x = n(); else if (c === "V") y = n(); else if (c === "C") { const q = [n(), n(), n(), n()]; x = n(); y = n(); out.push(["C", ...q, x, y]); continue; } else { x = n(); y = n(); }
    out.push([c === "M" ? "M" : "L", x, y]); if (c === "M") c = "L";
  }
  return out;
}
function shapesOf(root) {
  const o = root.getBoundingClientRect(), out = [], box = el => { const r = el.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height]; };
  const line = (x1, y1, x2, y2, c, w, dash) => { if (c && w > 0) out.push({ cmds: [["M", x1, y1], ["L", x2, y2]], line: c, w, dash }); };
  const run = (t, cs, q, bg, op) => ({ t, size: px(cs.fontSize) * q, b: Number(cs.fontWeight) >= 600, color: mix(hex(cs.color) || INK, bg, op ?? 1) });
  function drawing(svg) {
    svg.querySelectorAll("line,rect,circle,path,polyline,text").forEach(e => {
      const cs = css(e); if (cs.display === "none" || e.closest("defs")) return;
      const m = e.getScreenCTM(), P = (x, y) => [m.a * x + m.c * y + m.e - o.left, m.b * x + m.d * y + m.f - o.top], v = a => e[a].baseVal.value, alpha = px(cs.opacity || 1);
      const st = { fill: cs.fill === "none" ? null : hex(cs.fill), line: cs.stroke === "none" ? null : hex(cs.stroke), w: px(cs.strokeWidth) * m.a, dash: dashOf(cs.strokeDasharray), alpha };
      if (e.matches("text")) {
        const n0 = a => e[a].baseVal.length ? e[a].baseVal[0].value : 0, [x, y] = P(n0("x") + n0("dx"), n0("y") + n0("dy"));
        const runs = [...e.childNodes].filter(n => n.textContent).map(n => { const s = n.nodeType === 1 ? css(n) : cs; return { t: n.textContent, size: px(s.fontSize) * m.a, b: Number(s.fontWeight) >= 600, color: hex(s.fill) || INK }; });
        if (runs.length) out.push({ text: runs, x, y, al: cs.textAnchor, len: e.getComputedTextLength() * m.a }); return;
      }
      if (e.matches("line")) { line(...P(v("x1"), v("y1")), ...P(v("x2"), v("y2")), st.line, st.w, st.dash); return; }
      if (e.matches("rect")) { const [x, y] = P(v("x"), v("y")); out.push({ box: [x, y, v("width") * m.a, v("height") * m.d], kind: "rect", ...st }); return; }
      if (e.matches("circle")) { const [x, y] = P(v("cx"), v("cy")), r = v("r") * m.a; out.push({ box: [x - r, y - r, 2 * r, 2 * r], kind: "ellipse", ...st }); return; }
      const cmds = (e.matches("polyline") ? [...e.points].map((p, i) => [i ? "L" : "M", p.x, p.y]) : parse(e.getAttribute("d") || "")).map(([c, ...a]) => [c, ...Array.from({ length: a.length / 2 }, (_, i) => P(a[2 * i], a[2 * i + 1])).flat()]);
      if (cmds.length > 1) out.push({ cmds, ...st });
    });
  }
  /* lines and dots the styles draw before and after an element */
  function pseudo(el, which) {
    const cs = css(el, which); if (!cs.content || cs.content === "none" || cs.content === "normal" || cs.display === "none" || cs.position !== "absolute") return;
    let host = el; while (host !== root && css(host).position === "static") host = host.parentElement;
    const hs = css(host), [hx, hy, hw] = box(host), q = px(hs.width) ? hw / px(hs.width) : 1, bw = s => px(cs["border" + s + "Width"]) * q, bc = s => hex(cs["border" + s + "Color"]), dash = s => cs["border" + s + "Style"] === "dashed" ? "dash" : null;
    const x = hx + (px(hs.borderLeftWidth) + px(cs.left) + px(cs.marginLeft)) * q, y = hy + (px(hs.borderTopWidth) + px(cs.top) + px(cs.marginTop)) * q, w = px(cs.width) * q + bw("Left") + bw("Right"), h = px(cs.height) * q + bw("Top") + bw("Bottom"), fill = hex(cs.backgroundColor);
    if (fill && w > 0 && h > 0) { if (/matrix\(0\.7/.test(cs.transform)) { const d = w * 0.7071; out.push({ box: [x + w / 2 - d, y + h / 2 - d, 2 * d, 2 * d], kind: "diamond", fill }); } else out.push({ box: [x, y, w, h], kind: "rect", fill }); }
    if (bw("Left")) line(x + bw("Left") / 2, y, x + bw("Left") / 2, y + h, bc("Left"), bw("Left"), dash("Left"));
    if (bw("Top")) line(x, y + bw("Top") / 2, x + w, y + bw("Top") / 2, bc("Top"), bw("Top"), dash("Top"));
    if (bw("Bottom")) line(x, y + h - bw("Bottom") / 2, x + w, y + h - bw("Bottom") / 2, bc("Bottom"), bw("Bottom"), dash("Bottom"));
  }
  const inlineRuns = (el, q, bg, op) => [...el.childNodes].flatMap(n => n.nodeType === 3 ? (n.nodeValue.trim() ? [run(n.nodeValue.replace(/\s+/g, " "), css(el), q, bg, op)] : []) : n.nodeType === 1 && css(n).display !== "none" ? inlineRuns(n, q, bg, op * px(css(n).opacity || 1)) : []);
  function walk(el) {
    const cs = css(el); if (cs.display === "none") return;
    if (el.matches("svg")) { drawing(el); return; }
    const [x, y, w, h] = box(el), q = px(cs.width) && /matrix/.test(cs.transform) === false ? w / px(cs.width) : 1, B = ["Top", "Right", "Bottom", "Left"].map(s => ({ w: px(cs["border" + s + "Width"]) * q, c: hex(cs["border" + s + "Color"]), dash: cs["border" + s + "Style"] === "dashed" ? "dash" : null })), fill = hex(cs.backgroundColor), ring = B.every(b => b.w > 0 && b.c), round = /%/.test(cs.borderTopLeftRadius) || px(cs.borderTopLeftRadius) > 5;
    const texts = [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()), isBox = el.matches(".bx"), tilt = /matrix\(0\.7/.test(cs.transform);
    const shape = { box: [x, y, w, h], kind: tilt ? "diamond" : round ? "ellipse" : "rect", fill, line: ring ? B[1].c : null, w: B[1].w, dash: B[1].dash };
    if (isBox || texts) {
      const bg = fill || "FFFFFF", al = /center/.test(cs.textAlign) ? "center" : /right|end/.test(cs.textAlign) ? "right" : "left";
      /* a child on a line of its own is a paragraph of its own */
      shape.paras = []; let run1 = null;
      [...el.childNodes].forEach(n => {
        if (n.nodeType === 3) { if (n.nodeValue.trim()) { if (!run1) shape.paras.push(run1 = { runs: [], al }); run1.runs.push(run(n.nodeValue.replace(/\s+/g, " "), cs, q, bg, 1)); } return; }
        if (n.nodeType !== 1 || !n.textContent.trim() || css(n).display === "none") return;
        const rs = inlineRuns(n, q, bg, px(css(n).opacity || 1));
        if (/^inline/.test(css(n).display)) { if (!run1) shape.paras.push(run1 = { runs: [], al }); run1.runs.push(...rs); } else { run1 = null; shape.paras.push({ runs: rs, al }); }
      });
      shape.pad = ["Top", "Right", "Bottom", "Left"].map((s, i) => px(cs["padding" + s]) * q + (ring ? B[i].w : 0)); shape.top = isBox; if (/uppercase/.test(cs.textTransform)) shape.paras.forEach(p => p.runs.forEach(r => { r.t = r.t.toUpperCase(); }));
      out.push(shape);
      if (ring && B[0].w > B[1].w + 1) out.push({ box: [x, y, w, B[0].w], kind: "rect", fill: B[0].c });
      pseudo(el, "::before");
      [...el.children].filter(c => !c.textContent.trim()).forEach(walk);
    } else {
      if (ring || (fill && fill !== "FFFFFF" && w > 0.5 && h > 0.5)) out.push(shape);
      if (!ring) { if (B[0].w) line(x, y + B[0].w / 2, x + w, y + B[0].w / 2, B[0].c, B[0].w, B[0].dash); if (B[2].w) line(x, y + h - B[2].w / 2, x + w, y + h - B[2].w / 2, B[2].c, B[2].w, B[2].dash); if (B[3].w) line(x + B[3].w / 2, y, x + B[3].w / 2, y + h, B[3].c, B[3].w, B[3].dash); }
      pseudo(el, "::before");
      [...el.children].forEach(walk);
    }
    pseudo(el, "::after");
  }
  walk(root); return out;
}
/* top and bottom of a list of shapes, and one shape moved down */
const span = list => { const y = list.flatMap(s => s.text ? [s.y - s.text[0].size, s.y] : s.box ? [s.box[1], s.box[1] + s.box[3]] : s.cmds.flatMap(c => c.slice(1).filter((_, i) => i % 2))); return [Math.min(...y), Math.max(...y)]; };
const shift = (s, d) => { if (s.text) s.y += d; else if (s.box) s.box[1] += d; else s.cmds = s.cmds.map(c => c.map((v, i) => i && i % 2 === 0 ? v + d : v)); };
/* how wide a text runs in Word's font, and how much smaller it has to be for its longest word to fit in */
let ruler = null;
const inArial = (t, r) => { ruler = ruler || document.createElement("canvas").getContext("2d"); ruler.font = (r.b ? "bold " : "") + r.size * K + "px Arial, Helvetica, sans-serif"; return ruler.measureText(t).width; };
/* Word does not hyphenate, and cuts a word that is too long for its line anywhere. Such a word is laid out here in the same
   font and width, and gets a soft hyphen wherever the browser breaks it. */
let probe = null;
const hyphened = (text, size, b, room) => String(text).replace(/[^\s\u00ad-]{6,}/g, (word, at0, all) => {
  if (inArial(word + (all[at0 + word.length] === "\u00ad" ? "-" : ""), { size: size / K, b }) <= room) return word;
  if (!probe) { probe = document.createElement("div"); probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:normal;overflow-wrap:normal;word-break:normal;hyphens:auto;-webkit-hyphens:auto;padding:0;border:0"; }
  probe.lang = PM.lang; probe.style.font = (b ? "bold " : "") + size + "px/1.5 Arial, Helvetica, sans-serif"; probe.style.width = Math.max(8, room) + "px"; probe.textContent = word; document.body.append(probe);
  const n = probe.firstChild, r = document.createRange(); let out = "", at = null;
  for (let i = 0; i < word.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const y = r.getBoundingClientRect().top; if (at != null && y > at + size / 2 && !/[*:/]$/.test(out)) out += "\u00ad"; at = y; out += word[i]; }
  probe.remove(); return out;
});
const squeeze = (runs, room) => { const wide = Math.max(1, ...runs.flatMap(r => r.t.split(/[\s\u00ad-]+/).map(w => inArial(w, r)))); return wide > room ? Math.max(0.8, room / wide) : 1; };
/* Lines of one kind that follow each other become one shape: a grid is then one thing to click, not fifty. */
function joined(list) {
  const out = []; let open = [];
  list.forEach(s => {
    if (s.fill || s.paras) { open = []; out.push(s); return; }
    if (s.cmds && s.line) { const k = [s.line, Math.round(s.w * 10), s.dash, s.alpha].join(), o = open.find(x => x.k === k); if (o) { o.s.cmds.push(...s.cmds); return; } const n = { ...s, cmds: [...s.cmds] }; open.push({ k, s: n }); out.push(n); return; }
    out.push(s);
  });
  return out;
}
/* The list as one group of Word shapes. k: scale. id: next free number for the shapes */
function group(list, w, h, k, id, descr) {
  const e = v => emu(v * k), rp = r => '<w:rPr><w:rFonts w:ascii="' + FONT + '" w:hAnsi="' + FONT + '" w:cs="' + FONT + '"/>' + (r.b ? "<w:b/><w:bCs/>" : "") + '<w:color w:val="' + r.color + '"/><w:sz w:val="' + Math.max(6, Math.round(r.size * k * 0.75 * K * 2)) + '"/><w:szCs w:val="' + Math.max(6, Math.round(r.size * k * 0.75 * K * 2)) + '"/></w:rPr>';
  const para = p => '<w:p><w:pPr><w:pStyle w:val="Drawing"/>' + (p.al && p.al !== "left" ? '<w:jc w:val="' + p.al + '"/>' : "") + "</w:pPr>" + p.runs.map(r => "<w:r>" + rp(r) + '<w:t xml:space="preserve">' + esc(r.t.replace(/\u00ad/g, "")) + "</w:t></w:r>").join("") + "</w:p>";
  const paint = s => (s.fill ? '<a:solidFill><a:srgbClr val="' + s.fill + '">' + (s.alpha < 0.99 ? '<a:alpha val="' + Math.round(s.alpha * 100000) + '"/>' : "") + "</a:srgbClr></a:solidFill>" : none) + (s.line && s.w > 0 ? '<a:ln w="' + Math.max(3175, e(s.w)) + '"><a:solidFill><a:srgbClr val="' + s.line + '"/></a:solidFill>' + (s.dash ? '<a:prstDash val="' + s.dash + '"/>' : "") + "<a:miter lim=\"800000\"/></a:ln>" : "<a:ln>" + none + "</a:ln>");
  const frame = (x, y, ww, hh, flip) => "<a:xfrm" + (flip || "") + '><a:off x="' + e(x) + '" y="' + e(y) + '"/><a:ext cx="' + Math.max(0, e(ww)) + '" cy="' + Math.max(0, e(hh)) + '"/></a:xfrm>';
  const wsp = (geo, s, body, isText) => '<wps:wsp><wps:cNvPr id="' + id.n + '" name="' + (isText ? L("Text ", "Text ") : L("Form ", "Shape ")) + id.n++ + '"/><wps:cNvSpPr' + (isText ? ' txBox="1"' : "") + "/><wps:spPr>" + geo + paint(s) + "</wps:spPr>" + (body || "<wps:bodyPr/>") + "</wps:wsp>";
  const text = (paras, pad, anchor, wrap) => "<wps:txbx><w:txbxContent>" + paras.map(para).join("") + '</w:txbxContent></wps:txbx><wps:bodyPr rot="0" vert="horz" wrap="' + wrap + '" lIns="' + e(pad[3]) + '" tIns="' + e(pad[0]) + '" rIns="' + e(pad[1]) + '" bIns="' + e(pad[2]) + '" anchor="' + anchor + '"><a:noAutofit/></wps:bodyPr>';
  const one = s => {
    if (s.text) {
      const size = Math.max(...s.text.map(r => r.size)), ww = s.text.reduce((a, r) => a + inArial(r.t, r), 0) * 1.05 + 4, x = s.al === "middle" ? s.x - ww / 2 : s.al === "end" ? s.x - ww : s.x;
      return wsp(frame(x, s.y - size * 0.905 * K, ww, size * 1.4) + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>', {}, text([{ runs: s.text, al: s.al === "middle" ? "center" : s.al === "end" ? "right" : "left" }], [0, 0, 0, 0], "t", "square"), true);   /* in a box that does not wrap, Word sets every text to the left */
    }
    if (s.box) {
      const [x, y, ww, hh] = s.box, only = s.paras && !s.line && !s.fill;
      if (s.top) s.paras.forEach(p => { const f = squeeze(p.runs, ww - s.pad[1] - s.pad[3]); if (f < 1) p.runs.forEach(r => { r.size *= f; }); });
      const more = only ? ww * 0.06 + 4 : 0, side = only ? s.paras[0].al : "";
      return wsp(frame(x - (side === "right" ? more : side === "center" ? more / 2 : 0), y, ww + more, hh) + '<a:prstGeom prst="' + s.kind + '"><a:avLst/></a:prstGeom>', s, s.paras && s.paras.some(p => p.runs.length) ? text(s.paras.filter(p => p.runs.length), s.pad.map(v => Math.max(0, v - 1)), s.top ? "t" : "ctr", "square") : null, only);
    }
    const xs = [], ys = []; s.cmds.forEach(c => { for (let i = 1; i < c.length; i += 2) { xs.push(c[i]); ys.push(c[i + 1]); } });
    const x0 = Math.min(...xs), y0 = Math.min(...ys), ww = Math.max(...xs) - x0, hh = Math.max(...ys) - y0;
    if (s.cmds.length === 2 && !s.fill) { const [a, b] = s.cmds, up = (b[1] - a[1]) * (b[2] - a[2]) < 0; return wsp(frame(x0, y0, ww, hh, up ? ' flipV="1"' : "") + '<a:prstGeom prst="line"><a:avLst/></a:prstGeom>', s); }
    const pt = (x, y) => '<a:pt x="' + e(x - x0) + '" y="' + e(y - y0) + '"/>';
    return wsp(frame(x0, y0, ww, hh) + '<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="' + e(ww) + '" h="' + e(hh) + '"' + (s.fill ? "" : ' fill="none"') + ">" + s.cmds.map(c => c[0] === "Z" ? "<a:close/>" : c[0] === "M" ? "<a:moveTo>" + pt(c[1], c[2]) + "</a:moveTo>" : c[0] === "C" ? "<a:cubicBezTo>" + pt(c[1], c[2]) + pt(c[3], c[4]) + pt(c[5], c[6]) + "</a:cubicBezTo>" : "<a:lnTo>" + pt(c[1], c[2]) + "</a:lnTo>").join("") + "</a:path></a:pathLst></a:custGeom>", s);
  };
  const ext = '<a:ext cx="' + e(w) + '" cy="' + e(h) + '"/>', no = id.n++;
  return '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + e(w) + '" cy="' + e(h) + '"/><wp:docPr id="' + no + '" name="' + L("Zeichnung ", "Drawing ") + no + '" descr="' + esc(descr) + '"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="' + MS + 'wordprocessingGroup"><wpg:wgp><wpg:cNvGrpSpPr/><wpg:grpSpPr><a:xfrm><a:off x="0" y="0"/>' + ext + '<a:chOff x="0" y="0"/>' + ext.replace("a:ext", "a:chExt") + "</a:xfrm></wpg:grpSpPr>" +
    /* a frame nobody sees: some programs stretch a group to what is in it */
    wsp(frame(0, 0, w, h) + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>', {}) + joined(list).map(one).join("") + "</wpg:wgp></a:graphicData></a:graphic></wp:inline></w:drawing>";
}
/* Stands in for a canvas and writes down what is drawn on it. */
function recorder() {
  const real = document.createElement("canvas").getContext("2d"), list = [], st = []; let path = [], dash = [], clip = null;
  const size = f => px((f.match(/([\d.]+)px/) || [])[1]), bold = f => px(f) >= 600, bounds = c => { const xs = [], ys = []; c.forEach(q => { for (let i = 1; i < q.length; i += 2) { xs.push(q[i]); ys.push(q[i + 1]); } }); const x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
  const cut = b => { if (!clip) return b; const x = Math.max(b[0], clip[0]), y = Math.max(b[1], clip[1]); return [x, y, Math.min(b[0] + b[2], clip[0] + clip[2]) - x, Math.min(b[1] + b[3], clip[1] + clip[3]) - y]; };
  const c = { list, font: "10px Arial", fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, textAlign: "left", textBaseline: "alphabetic",
    measureText(s) { real.font = c.font; return real.measureText(s); }, setLineDash(d) { dash = d; }, save() { st.push(clip); }, restore() { clip = st.pop() || null; },
    fillText(s, x, y) { if (s) list.push({ text: [{ t: s, size: size(c.font), b: bold(c.font), color: hex(c.fillStyle) || INK }], x, y, al: { center: "middle", right: "end" }[c.textAlign] || "start", len: c.measureText(s).width }); },
    fillRect(x, y, w, h) { list.push({ box: [x, y, w, h], kind: "rect", fill: hex(c.fillStyle) }); }, beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, arcTo(x, y) { path.push(["L", x, y]); }, closePath() { path.push(["Z"]); },
    rect(x, y, w, h) { path.push(["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]); }, clip() { clip = bounds(path); },
    fill() { const pts = path.filter(q => q[0] !== "Z"), b = bounds(path), right = pts.every(q => (Math.abs(q[1] - b[0]) < 1.5 * 4 || Math.abs(q[1] - b[0] - b[2]) < 6) && (Math.abs(q[2] - b[1]) < 0.01 || Math.abs(q[2] - b[1] - b[3]) < 0.01)) && pts.length >= 4; list.push(right ? { box: cut(b), kind: "rect", fill: hex(c.fillStyle) } : { cmds: [...path], fill: hex(c.fillStyle) }); },
    stroke() { const last = list[list.length - 1]; if (last && last.cmds && last.fill && last.cmds.length === path.length && path[path.length - 1][0] === "Z") { last.line = hex(c.strokeStyle); last.w = c.lineWidth; } else list.push({ cmds: [...path], line: hex(c.strokeStyle), w: c.lineWidth, dash: dash.length ? "dash" : null }); } };
  return c;
}
PM.office = { chart, shapesOf, group, span, shift, hyphened, recorder, esc, hex };
})();
