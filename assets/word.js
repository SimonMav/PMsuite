/* Word export: sheets as a .docx that can be written on. Headings, lists and tables become the real thing in Word,
   charts become Word charts and drawings become shapes (assets/office.js). Every sheet is laid out as it would print (assets/export.js) and read from there, so a tool
   needs nothing of its own. The project travels in the file as a custom XML part, which Word keeps when it saves. */
(() => {
"use strict";
const { L, h } = PM, { laid, pack, unpack, zip, unzip, CRC, b64, unb64, clean, toBlob, MM } = PM.exp.kit, { chart, shapesOf, group, span, shift, hyphened, recorder, esc, hex } = PM.office;
const enc = new TextEncoder(), dec = new TextDecoder();
const FONT = "Arial", INK = "111111", MUTE = "5D5B57", LINE = "DCDAD5";
/* Archivo is not on other people's computers. Arial runs a little wider, so sizes are taken down by this much. */
const K = 0.94;
const tw = px => Math.max(0, Math.round(px * 15)), emu = px => Math.round(px * 9525), tmm = mm => Math.round(mm * 1440 / 25.4);

// ---------------- styles ----------------
/* id: [name, size in pt, bold, colour, paragraph properties, more] */
const STYLES = {
  Normal: ["Normal", 10, 0, INK, '<w:spacing w:after="50" w:line="259" w:lineRule="auto"/>'],
  Heading1: ["heading 1", 17, 1, INK, '<w:keepNext/><w:keepLines/><w:pBdr><w:top w:val="single" w:sz="24" w:space="6" w:color="' + INK + '"/></w:pBdr><w:spacing w:before="0" w:after="20"/><w:outlineLvl w:val="0"/>'],
  Heading2: ["heading 2", 11, 1, INK, '<w:keepNext/><w:keepLines/><w:pBdr><w:top w:val="single" w:sz="8" w:space="5" w:color="' + INK + '"/></w:pBdr><w:spacing w:before="260" w:after="70"/><w:outlineLvl w:val="1"/>'],
  Title: ["Title", 34, 1, INK, '<w:spacing w:before="200" w:after="260" w:line="240" w:lineRule="auto"/>'],
  Label: ["PM Label", 8.5, 1, MUTE, '<w:keepNext/><w:spacing w:before="50" w:after="10"/>'],
  Meta: ["PM Meta", 9, 0, MUTE, '<w:spacing w:after="180"/>'],
  Figure: ["PM Figure", 24, 1, INK, '<w:keepNext/><w:spacing w:before="60" w:after="0" w:line="240" w:lineRule="auto"/>'],
  Bullet: ["PM Bullet", 10, 0, INK, '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="40" w:line="252" w:lineRule="auto"/>'],
  BulletNo: ["PM Bullet not", 10, 0, INK, '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr><w:spacing w:after="40" w:line="252" w:lineRule="auto"/>'],
  Cell: ["PM Table", 9, 0, INK, '<w:spacing w:after="0" w:line="247" w:lineRule="auto"/>'],
  CellHead: ["PM Table head", 8.5, 1, MUTE, '<w:keepNext/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/>'],
  Spacer: ["PM Spacer", 3, 0, INK, '<w:spacing w:after="0" w:line="80" w:lineRule="exact"/>'],
  TOC1: ["toc 1", 10, 0, INK, '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="3" w:color="' + LINE + '"/><w:between w:val="single" w:sz="4" w:space="3" w:color="' + LINE + '"/></w:pBdr><w:spacing w:before="40" w:after="40"/>'],
  Drawing: ["PM Drawing", 8, 0, INK, '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>'],
  Footer: ["footer", 8.5, 0, MUTE, '<w:spacing w:after="0"/>']
};
const stylesXml = () => HEAD + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + FONT + '" w:hAnsi="' + FONT + '" w:eastAsia="' + FONT + '" w:cs="' + FONT + '"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="' + L("de-AT", "en-GB") + '" w:eastAsia="de-DE" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>' +
  Object.entries(STYLES).map(([id, [name, pt, b, c, p]]) => '<w:style w:type="paragraph"' + (id === "Normal" ? ' w:default="1"' : /^PM /.test(name) ? ' w:customStyle="1"' : "") + ' w:styleId="' + id + '"><w:name w:val="' + name + '"/>' +
    (id === "Normal" ? "" : '<w:basedOn w:val="Normal"/>') + (/^(Heading|Title|Figure)/.test(id) ? '<w:next w:val="Normal"/>' : "") + '<w:qFormat/><w:pPr>' + p + '</w:pPr><w:rPr>' + (b ? "<w:b/><w:bCs/>" : "") + '<w:color w:val="' + c + '"/><w:sz w:val="' + pt * 2 + '"/><w:szCs w:val="' + pt * 2 + '"/></w:rPr></w:style>').join("") +
  '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', OX = "http://schemas.openxmlformats.org/", REL = OX + "officeDocument/2006/relationships", PREL = OX + "package/2006/relationships";
const NS = 'xmlns:w="' + OX + 'wordprocessingml/2006/main" xmlns:r="' + REL + '" xmlns:wp="' + OX + 'drawingml/2006/wordprocessingDrawing" xmlns:a="' + OX + 'drawingml/2006/main" xmlns:pic="' + OX + 'drawingml/2006/picture" xmlns:mc="' + OX + 'markup-compatibility/2006" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"';
const numberingXml = () => HEAD + "<w:numbering " + NS + ">" + ["▪", "▫"].map((c, i) => '<w:abstractNum w:abstractNumId="' + i + '"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="' + c + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="284" w:hanging="284"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:hint="default"/><w:color w:val="' + INK + '"/></w:rPr></w:lvl></w:abstractNum>').join("") +
  '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>';

// ---------------- from the sheet to Word ----------------
const PIC = "svg,img,.bt,.organigramm-w,.zeitkontext-strip,.bericht-bar,.nutzwert-t", isPic = el => !!el.chart || el.matches(PIC), BLOCK = "table,ul,ol,.lab,.big,.fld,.bt,.organigramm-w";
const css = el => getComputedStyle(el), shown = el => { const cs = css(el); return cs.display !== "none" && cs.opacity !== "0" && !el.matches("style,script,colgroup"); };
const kids = el => [...el.children].filter(shown), rect = el => el.getBoundingClientRect();
const wordy = n => n.nodeType === 3 && !!n.nodeValue.trim();
const rpr = (cs, st, o = {}) => {
  const base = STYLES[st], pt = Math.round(parseFloat(cs.fontSize) * 0.75 * K * 2) / 2, b = Number(cs.fontWeight) >= 600, c = o.color || hex(cs.color) || INK, own = /^(Heading|Title|Figure)/.test(st), size = o.pt || (own ? base[1] : pt);
  return (o.font ? '<w:rFonts w:ascii="' + o.font + '" w:hAnsi="' + o.font + '" w:eastAsia="' + o.font + '" w:cs="' + o.font + '"/>' : "") +
    (!own && b !== !!base[2] ? '<w:b w:val="' + (b ? 1 : 0) + '"/><w:bCs w:val="' + (b ? 1 : 0) + '"/>' : "") + (cs.textDecorationLine === "line-through" ? "<w:strike/>" : "") + (c !== base[3] ? '<w:color w:val="' + c + '"/>' : "") +
    (Math.abs(size - base[1]) >= 0.75 ? '<w:sz w:val="' + Math.round(size * 2) + '"/><w:szCs w:val="' + Math.round(size * 2) + '"/>' : "") + (o.box ? '<w:bdr w:val="single" w:sz="8" w:space="0" w:color="' + o.box + '"/>' : "") + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : "");
};
const run = (text, pr) => {
  const inner = String(text).split(/(\n|\u00ad|\t)/).filter(x => x !== "").map(x => x === "\n" ? "<w:br/>" : x === "\t" ? "<w:tab/>" : x === "\u00ad" ? "<w:softHyphen/>" : '<w:t xml:space="preserve">' + esc(x) + "</w:t>").join("");
  return inner ? "<w:r>" + (pr ? "<w:rPr>" + pr + "</w:rPr>" : "") + inner + "</w:r>" : "";
};
const para = (st, runs, pr = "") => '<w:p><w:pPr><w:pStyle w:val="' + st + '"/>' + pr + "</w:pPr>" + runs + "</w:p>";
const SPACER = para("Spacer", "");

/* Reads one laid-out sheet. art collects what goes into files of its own: { pics, charts, id } */
function reader(sh, art) {
  const top = rect(sh.body).top, left = rect(sh.body).left;
  /* a small element without text that shows something: a milestone, a colour, a traffic light */
  const mark = el => {
    if (el.children.length || el.textContent.trim() || el.matches("input,select")) return null;
    const cs = css(el), r = rect(el), fill = hex(cs.backgroundColor), line = parseFloat(cs.borderTopWidth) > 0 ? hex(cs.borderTopColor) : null;
    if (r.width < 2 || r.width > 60 || r.height > 60 || !(fill || line)) return null;
    const round = parseFloat(cs.borderTopLeftRadius) > 3, tilt = /matrix\(/.test(cs.transform) && !/matrix\(1, 0, 0, 1/.test(cs.transform);
    return { ch: round ? (fill ? "●" : "○") : tilt ? "◆" : fill ? "■" : "□", color: fill || line };
  };
  const small = el => { const r = rect(el); return r.height < 44; };
  /* can everything in here stand in one paragraph? */
  const flat = el => {
    if (isPic(el)) return small(el);
    if (el.matches("input,select,.seg")) return true;
    if (el.matches(BLOCK) || el.querySelector(BLOCK)) return false;
    const ks = kids(el), cs = css(el), one = ks.length === 1 && ![...el.childNodes].some(wordy);
    const rowwise = /flex/.test(cs.display) && ks.every((k, i) => !i || rect(k).left >= rect(ks[i - 1]).right - 1);
    return ks.every(k => (one || rowwise || /^inline|contents/.test(css(k).display)) && flat(k));
  };
  const FIELD = "input:not([type=checkbox]),select,.dtp,.risiken-pc";
  /* the runs of a paragraph: [{ x: xml, t: text }] */
  const runs = (nodes, st, width) => {
    const out = [], add = (x, t) => { if (x) out.push({ x, t }); };
    const walk = (n, box) => {
      if (n.nodeType === 3) {
        const p = n.parentElement, cs = css(p); let t = n.nodeValue.replace(/\u200b/g, "");
        if (!/pre/.test(cs.whiteSpace)) t = t.replace(/[ \t\r\n]+/g, " ");
        if (!out.length || /\s$/.test(out[out.length - 1].t)) t = t.replace(/^ +/, "");
        if (cs.textTransform === "uppercase") t = t.toUpperCase();
        if (!/^(Heading|Title|Figure)/.test(st)) t = hyphened(t, Math.round(parseFloat(cs.fontSize) * 0.75 * K * 2) / 1.5, Number(cs.fontWeight) >= 600, width - 1);
        if (t) add(run(box && box.pad ? "\u00a0" + t + "\u00a0" : t, rpr(cs, st, box || {})), t); return;
      }
      if (n.nodeType !== 1 || !shown(n)) return;
      if (isPic(n)) { if (rect(n).width > 1) add("<w:r>" + picture(n, width) + "</w:r>", "\ufffc"); return; }
      const cs = css(n);
      if (out.length && /^inline/.test(cs.display) && parseFloat(cs.marginLeft) > 2 && !/\s$/.test(out[out.length - 1].t)) add(run(" ", rpr(cs, st)), " ");
      if (n.matches("input[type=checkbox]")) { add(run(n.checked ? "☒" : "☐", rpr(cs, st, { font: "Segoe UI Symbol", color: INK, pt: STYLES[st][1] + 1 })), "x"); return; }
      if (n.matches("input")) { if (n.value) add(run(n.value, rpr(cs, st)), n.value); return; }
      if (n.matches("select")) { const o = n.selectedOptions[0], t = o && o.value !== "" ? o.textContent : ""; if (t) add(run(t, rpr(cs, st)), t); return; }
      if (n.matches("br")) { add(run("\n"), "\n"); return; }
      const m = mark(n); if (m) { add(run(m.ch, rpr(cs, st, { font: "Segoe UI Symbol", color: m.color })), m.ch); if (parseFloat(cs.marginRight) > 2) add(run(" ", rpr(cs, st)), " "); return; }
      let ch = [...n.childNodes];
      /* of a choice only what was chosen is written, a traffic light keeps its three lights */
      const pick = n.matches(".seg:not(.ampel)"); if (pick) ch = ch.filter(b => b.getAttribute && b.getAttribute("aria-pressed") === "true");
      const line = parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderLeftWidth) > 0 ? hex(cs.borderTopColor) : null, fill = /inline/.test(cs.display) || n.matches("i,b,span") ? hex(cs.backgroundColor) : null;
      const inBox = n.children.length === 0 && n.textContent.trim().length <= 4 && (line || (fill && fill !== "FFFFFF")) ? { box: line, fill: fill === "FFFFFF" ? null : fill, pad: true } : pick ? { color: INK } : box && box.color ? box : null;
      each(ch, cs, st, inBox);
      if (out.length && /^inline/.test(cs.display) && parseFloat(cs.marginRight) > 2 && !/\s$/.test(out[out.length - 1].t)) add(run(" ", rpr(cs, st)), " ");
    };
    /* what stands side by side is kept apart: fields by a dot, other things by a space */
    const each = (ch, cs, st, inBox) => {
      const apart = /flex|grid/.test(cs.display); let prev = null;
      ch.forEach(c => {
        const blank = c.nodeType === 3 ? !c.nodeValue.trim() : c.nodeType !== 1 || !shown(c); if (blank && apart) return;
        const at = out.length, is = x => x.nodeType === 1 && x.matches(FIELD), next = c.nodeType === 1 && prev && is(prev); walk(c, inBox);
        if ((apart || next) && prev && out.length > at && at > 0) {
          const fields = is(c) && is(prev), gap = c.nodeType === 1 && prev.nodeType === 1 ? rect(c).left - rect(prev).right : 0;
          if (!/\s$/.test(out[at - 1].t)) out.splice(at, 0, { x: run(fields ? " · " : gap > 14 ? "\u2003" : " ", rpr(cs, st)), t: " " });
        }
        if (out.length > at) prev = c;
      });
    };
    if (nodes.length) each(nodes, css(nodes[0].parentElement), st, null);
    while (out.length && /^\s+$/.test(out[out.length - 1].t)) out.pop();
    return out;
  };
  /* where the first thing that can be seen starts. What is hidden has no place: it would count as far off the page */
  const startOf = nodes => {
    for (const n of nodes) {
      if (n.nodeType === 1 && !shown(n)) continue;
      const m = n.nodeType === 1 ? [n, ...n.querySelectorAll("*")].find(e => shown(e) && rect(e).width > 0 && (mark(e) || e.matches("input,select") || isPic(e))) : null, t = textStart(n), x = Math.min(m ? rect(m).left : 1e9, t ?? 1e9);
      if (x < 1e9) return x;
    }
    return null;
  };
  const textStart = n => { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), r = document.createRange(); for (let t = n.nodeType === 3 ? n : w.nextNode(); t; t = w.nextNode()) { if (!t.nodeValue.trim()) continue; r.selectNodeContents(t); const q = r.getBoundingClientRect(); if (q.width > 0) return q.left; } return null; };
  const alignOf = nodes => { for (const n of nodes) { let e = n.nodeType === 3 ? n.parentElement : n; while (e.nodeType === 1 && kids(e).length === 1 && ![...e.childNodes].some(wordy)) e = kids(e)[0]; if (e.closest(".seg")) return ""; const a = css(e).textAlign; if (/right|end/.test(a)) return "right"; if (/center/.test(a) || (e.parentElement && /grid/.test(css(e.parentElement).display) && css(e.parentElement).justifyItems === "center")) return "center"; } return ""; };
  /* lines above and below that belong to the paragraph itself */
  const rules = el => {
    const cs = css(el), side = (n, w, c, space) => w > 0 && hex(c) ? "<w:" + n + ' w:val="single" w:sz="' + Math.max(4, Math.round(w * 6)) + '" w:space="' + space + '" w:color="' + hex(c) + '"/>' : "";
    if (el.matches("td,th,.h2") || (parseFloat(cs.borderLeftWidth) > 0 && parseFloat(cs.borderRightWidth) > 0)) return "";
    const x = side("top", parseFloat(cs.borderTopWidth), cs.borderTopColor, 4) + side("bottom", parseFloat(cs.borderBottomWidth), cs.borderBottomColor, 2);
    return x ? "<w:pBdr>" + x + "</w:pBdr>" : "";
  };
  const styleOf = (el, st) => el.matches(".h2,.ap-h,.protokoll-t") ? "Heading2" : el.matches(".cvt") ? "Title" : el.matches(".big") ? "Figure" : el.matches(".lab") ? "Label" : st;
  const paragraph = (nodes, el, c) => {
    const st = styleOf(el, c.st), rs = runs(nodes, st, c.w), bd = st === "Heading2" ? "" : rules(el), empty = !rs.length;
    if (empty && !bd) return null;
    const al = alignOf(nodes), x0 = c.cell && !al && !empty ? startOf(nodes) : null, in0 = x0 == null ? 0 : x0 - c.cell - 9, ind = in0 < c.w * 0.6 ? in0 : 0;
    /* a large figure has to fit its column */
    const long = st === "Figure" ? rs.reduce((a, r) => a + r.t.length, 0) * 0.78 : 0, fig = long && c.w / long < STYLES.Figure[1] ? Math.max(12, Math.floor(c.w / long)) * 2 : 0;
    return para(st, fig ? rs.map(r => r.x.replace(/<w:r>(<w:rPr>)?/, (m, a) => a ? "<w:r><w:rPr>" : "<w:r><w:rPr></w:rPr>").replace("</w:rPr>", '<w:sz w:val="' + fig + '"/><w:szCs w:val="' + fig + '"/></w:rPr>')).join("") : rs.map(r => r.x).join(""), bd + (el.matches(".sigl") ? '<w:spacing w:after="0"/>' : "") + (ind > 5 ? '<w:ind w:left="' + tw(ind) + '"/>' : "") + (al ? '<w:jc w:val="' + al + '"/>' : ""));
  };
  /* a chart of Word's own, or shapes with a picture for programs that do not know them */
  function picture(el, width) {
    const spec = el.chart ? el.chart() : null, shapes = spec ? null : el.shapes ? el.shapes(rect(el).width) : el.matches("img") ? null : shapesOf(el);
    let r = rect(el), y = r.top - top; const before = y < sh.pageH * 0.35 ? y : 0;
    /* a small drawing in a line of text is no taller than what it shows */
    if (shapes && shapes.length && r.height < 44) { const [a, b] = span(shapes); shapes.forEach(s => shift(s, 1 - a)); y += a - 1; r = { left: r.left, width: r.width, height: b - a + 2 }; }
    /* never higher than what is left of its page */
    const k = Math.min(1, width / r.width, (sh.pageH - before - 14) / r.height), size = 'cx="' + emu(r.width * k) + '" cy="' + emu(r.height * k) + '"';
    const name = clean(el.getAttribute("aria-label") || el.getAttribute("alt") || (el.matches("svg") ? "" : el.textContent).slice(0, 200)) || sh.title;
    const frame = (uri, inner) => { const n = art.id.n++; return '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ' + size + '/><wp:docPr id="' + n + '" name="' + L("Grafik ", "Picture ") + n + '" descr="' + esc(name) + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="' + OX + "drawingml/2006/" + uri + '">' + inner + "</a:graphicData></a:graphic></wp:inline></w:drawing>"; };
    if (spec) return frame("chart", '<c:chart xmlns:c="' + OX + 'drawingml/2006/chart" r:id="chart' + art.charts.push(chart(spec)) + '"/>');
    const i = art.pics.push({ x: r.left - left, y, w: r.width, h: r.height, img: el.matches("img") ? el.src : null });
    const pic = frame("picture", '<pic:pic><pic:nvPicPr><pic:cNvPr id="' + art.id.n + '" name="pic' + i + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="pic' + i + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ' + size + '/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>');
    return shapes && shapes.length ? '<mc:AlternateContent><mc:Choice Requires="wpg">' + group(shapes, r.width, r.height, k, art.id, name) + "</mc:Choice><mc:Fallback>" + pic + "</mc:Fallback></mc:AlternateContent>" : pic;
  }
  const tableXml = (grid, rows, mar) => '<w:tbl><w:tblPr><w:tblW w:w="' + grid.reduce((a, b) => a + b, 0) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="' + mar[0] + '" w:type="dxa"/><w:left w:w="' + mar[1] + '" w:type="dxa"/><w:bottom w:w="' + mar[0] + '" w:type="dxa"/><w:right w:w="' + mar[1] + '" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + grid.map(g => '<w:gridCol w:w="' + g + '"/>').join("") + "</w:tblGrid>" + rows.join("") + "</w:tbl>";
  const cellXml = (w, inner, o = {}) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.span > 1 ? '<w:gridSpan w:val="' + o.span + '"/>' : "") + (o.borders ? "<w:tcBorders>" + o.borders + "</w:tcBorders>" : "") + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : "") + (o.right ? '<w:tcMar><w:right w:w="' + o.right + '" w:type="dxa"/></w:tcMar>' : "") + (o.up ? '<w:textDirection w:val="btLr"/>' : "") + (o.v ? '<w:vAlign w:val="' + o.v + '"/>' : "") + "</w:tcPr>" + (/<\/w:p>$/.test(inner) ? inner : inner + SPACER) + "</w:tc>";
  const edge = (n, w, c) => w > 0 && hex(c) ? "<w:" + n + ' w:val="single" w:sz="' + Math.max(4, Math.round(w * 6)) + '" w:space="0" w:color="' + hex(c) + '"/>' : "";

  /* things standing side by side: a table without lines */
  function columns(el, c) {
    const box = rect(el), rows = []; let cur = null, bottom = -1e9;
    kids(el).filter(k => rect(k).width > 1).forEach(k => { const r = rect(k), last = cur && rect(cur[cur.length - 1]); if (cur && r.left >= last.right - 1 && r.top < bottom - 1) { cur.push(k); bottom = Math.max(bottom, r.bottom); } else { cur = [k]; rows.push(cur); bottom = r.bottom; } });
    const lefts = r => r.map(k => Math.round(rect(k).left - box.left)), groups = [];
    rows.forEach(r => { const g = groups[groups.length - 1], l = lefts(r); if (g && g.l.length === l.length && g.l.every((v, i) => Math.abs(v - l[i]) < 4)) g.rows.push(r); else groups.push({ l, rows: [r] }); });
    const out = [];
    if (parseFloat(css(el).marginTop) > 40) out.push(para("Spacer", "", '<w:spacing w:before="' + tw(parseFloat(css(el).marginTop) * 0.8) + '"/>'));
    groups.forEach(g => {
      if (g.l.length === 1) { g.rows.forEach(r => out.push(...block(r[0], c))); return; }
      const l = [...g.l]; if (l[0] > 6) l.unshift(0); else l[0] = 0;
      const wd = l.map((v, i) => tw((l[i + 1] ?? box.width) - v)), pad = l.length - g.l.length;
      out.push(tableXml(wd, g.rows.map(r => "<w:tr>" + (Math.max(...r.map(k => rect(k).height)) < sh.pageH * 0.4 ? "<w:trPr><w:cantSplit/></w:trPr>" : "") + (pad ? cellXml(wd[0], para(c.st, "")) : "") + r.map((k, i) => {
        const own = rect(k).width, gap = Math.max(0, wd[i + pad] - tw(own)); return cellXml(wd[i + pad], join(block(k, { st: c.st, w: own, cell: 0 })) || para(c.st, ""), { right: gap });
      }).join("") + "</w:tr>"), [0, 0]), SPACER);
    });
    return out;
  }
  function boxed(el, c) {
    const cs = css(el), r = rect(el), b = ["top", "left", "bottom", "right"].map(s => { const S = s[0].toUpperCase() + s.slice(1); return edge(s, parseFloat(cs["border" + S + "Width"]), cs["border" + S + "Color"]); }).join("");
    return [tableXml([tw(Math.min(c.w, r.width))], ["<w:tr><w:trPr><w:cantSplit/></w:trPr>" + cellXml(tw(Math.min(c.w, r.width)), join(inside(el, { st: "Cell", w: r.width - 16, cell: 0 })) || para("Cell", ""), { borders: b, fill: hex(cs.backgroundColor) === "FFFFFF" ? null : hex(cs.backgroundColor) }) + "</w:tr>"], [50, 90]), SPACER];
  }
  function table(t, c) {
    const rows = [...t.rows].filter(shown).map(tr => ({ tr, cells: [...tr.cells].filter(shown) })).filter(r => r.cells.length); if (!rows.length) return [];
    /* the grid is what the cells of all rows have in common */
    const xs = []; rows.forEach(r => r.cells.forEach(d => { const q = rect(d); [q.left, q.right].forEach(x => { if (!xs.some(v => Math.abs(v - x) < 2.5)) xs.push(x); }); })); xs.sort((a, b) => a - b);
    const at = x => xs.reduce((b, v, i) => Math.abs(v - x) < Math.abs(xs[b] - x) ? i : b, 0), k = Math.min(1, c.w / (xs[xs.length - 1] - xs[0])), grid = xs.slice(1).map((x, i) => Math.max(20, tw((x - xs[i]) * k))), wide = (a, b) => grid.slice(a, b).reduce((p, q) => p + q, 0);
    const body = rows.map(({ tr, cells }) => {
      const head = !!tr.closest("thead"), rs = css(tr); let g = 0, xml = "", up = 0;
      cells.forEach(d => {
        const q = rect(d), a = at(q.left), b = Math.max(a + 1, at(q.right)), cs = css(d), st = d.matches("th") ? "CellHead" : "Cell", vertical = [...d.querySelectorAll("*")].some(e => /vertical/.test(css(e).writingMode));
        if (a > g) xml += cellXml(wide(g, a), para(st, ""), { span: a - g });
        if (vertical) up = Math.max(up, q.height);
        const inner = vertical ? para(st, runs([d], st, q.height).map(r => r.x).join("")) : join(inside(d, { st, w: (q.width - 9.4) * k, cell: q.left })) || para(st, "");
        const fill = hex(cs.backgroundColor) || hex(rs.backgroundColor);
        xml += cellXml(wide(a, b), inner, { span: b - a, borders: edge("top", parseFloat(cs.borderTopWidth), cs.borderTopColor) + edge("left", parseFloat(cs.borderLeftWidth), cs.borderLeftColor) + edge("bottom", parseFloat(cs.borderBottomWidth), cs.borderBottomColor), fill: fill === "FFFFFF" ? null : fill, up: vertical, v: vertical ? "center" : head ? "bottom" : null });
        g = b;
      });
      if (g < grid.length) xml += cellXml(wide(g, grid.length), para("Cell", ""), { span: grid.length - g });
      return "<w:tr><w:trPr><w:cantSplit/>" + (up ? '<w:trHeight w:val="' + tw(up) + '" w:hRule="atLeast"/>' : "") + (head ? "<w:tblHeader/>" : "") + "</w:trPr>" + xml + "</w:tr>";
    });
    /* a group row stays with the row below it, the last row with the total */
    const keep = rows.map(({ tr }, i) => i < rows.length - 1 && (tr.matches(".grp") || rows[i + 1].tr.closest("tfoot")));
    return [tableXml(grid, body.map((x, i) => keep[i] ? x.replace(/(<w:p><w:pPr><w:pStyle w:val="Cell"\/>)/g, "$1<w:keepNext/>") : x), [36, 70]), SPACER];
  }
  function contents(el) {
    const li = kids(el).map(x => x.querySelector("a")).filter(Boolean), fld = t => '<w:r><w:fldChar w:fldCharType="' + t + '"/></w:r>';
    /* a table of contents of Word's own: updating it there adds the page numbers */
    return li.map((a, i) => para("TOC1", (i ? "" : fld("begin") + '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-1" \\h \\z </w:instrText></w:r>' + fld("separate")) +
      '<w:hyperlink w:anchor="' + esc(a.getAttribute("href").slice(1).replace(/-/g, "_")) + '" w:history="1">' + [...a.children].map((s, k) => run((k ? "  " : "") + clean(s.textContent), k ? "" : '<w:b/><w:color w:val="' + MUTE + '"/>')).join("") + "</w:hyperlink>" + (i === li.length - 1 ? fld("end") : "")));
  }
  function heading(el) {
    const h1 = el.querySelector("h1"), no = h1.querySelector(".shn"), id = sh.block.id ? sh.block.id.replace(/-/g, "_") : "", n = art.id.n++;
    const runsH = (no ? run(clean(no.textContent) + "  ", '<w:color w:val="' + MUTE + '"/>') : "") + run(clean(h1.lastChild.textContent)), r = el.querySelector(".shr");
    return [para("Heading1", id ? '<w:bookmarkStart w:id="' + n + '" w:name="' + esc(id) + '"/>' + runsH + '<w:bookmarkEnd w:id="' + n + '"/>' : runsH),
      para("Meta", run(clean(el.querySelector(".shs").textContent)) + (r ? run("\t" + clean(r.textContent), '<w:b/><w:color w:val="' + INK + '"/>') : ""), '<w:tabs><w:tab w:val="right" w:pos="' + tw(sh.w) + '"/></w:tabs>')];
  }
  function block(el, c) {
    if (el.matches(".sh")) return heading(el);
    if (isPic(el)) return rect(el).width > 1 ? [para(c.st, "<w:r>" + picture(el, c.w) + "</w:r>")] : [];
    if (el.matches("table")) return table(el, c);
    if (el.matches(".toc")) return contents(el);
    if (el.matches(".bl")) return kids(el).map(li => runs([li], "Bullet", c.w - 19)).filter(r => r.length).map(r => para(el.matches(".no") ? "BulletNo" : "Bullet", r.map(x => x.x).join("")));
    const cs = css(el), ks = kids(el);
    if (parseFloat(cs.borderLeftWidth) > 0 && parseFloat(cs.borderRightWidth) > 0 && !flat(el)) return boxed(el, c);
    if (flat(el)) { const p = paragraph([el], el, c); return p ? [p] : []; }
    if (/flex|grid/.test(cs.display) && ks.some((k, i) => i && rect(k).left >= rect(ks[i - 1]).right - 1 && rect(k).top < rect(ks[i - 1]).bottom - 1)) return columns(el, c);
    return inside(el, c);
  }
  function inside(el, c) {
    if (el.matches("td,th") && flat(el)) { const p = paragraph([...el.childNodes], el, c); return p ? [p] : []; }
    const out = []; let line = [];
    const flush = () => { if (line.length) { const p = paragraph(line, el, c); if (p) out.push(p); line = []; } };
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) { if (n.nodeValue.trim() || line.length) line.push(n); return; }
      if (n.nodeType !== 1 || !shown(n)) return;
      if (/^inline/.test(css(n).display) && flat(n)) { line.push(n); return; }
      flush(); out.push(...block(n, c));
    });
    flush(); return out;
  }
  const join = list => list.filter((x, i) => !(x === SPACER && i && list[i - 1] === SPACER)).join("");
  return () => join(inside(sh.body, { st: "Normal", w: sh.w, cell: 0 }));
}

// ---------------- the file ----------------
const cat = arrs => { const out = new Uint8Array(arrs.reduce((a, b) => a + b.length, 0)); let o = 0; arrs.forEach(a => { out.set(a, o); o += a.length; }); return out; };
const le = (...v) => { const out = []; v.forEach(([n, size]) => { for (let i = 0; i < size; i++) out.push(Math.floor(n / 256 ** i) & 255); }); return new Uint8Array(out); };
async function zipped(files) {
  const parts = [], dir = []; let at = 0; const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  for (const [name, content] of files) {
    const raw = typeof content === "string" ? enc.encode(content) : content, small = /\.(png|xlsx)$/.test(name) ? null : await zip(raw, "deflate-raw"), data = small && small.length < raw.length ? small : raw, nm = enc.encode(name);
    const common = [[20, 2], [0x0800, 2], [data === raw ? 0 : 8, 2], [time, 2], [day, 2], [CRC(raw), 4], [data.length, 4], [raw.length, 4], [nm.length, 2], [0, 2]];
    const local = cat([le([0x04034b50, 4], ...common), nm]);
    parts.push(local, data); dir.push(cat([le([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), nm])); at += local.length + data.length;
  }
  const cd = cat(dir);
  return cat([...parts, cd, le([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [cd.length, 4], [at, 4], [0, 2])]);
}
/* The project in a Word file, also after Word has saved it again. */
async function read(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
  let o = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0 && o + 46 <= b.length; i--) {
    const how = v.getUint16(o + 10, true), size = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), at = v.getUint32(o + 42, true), name = dec.decode(b.subarray(o + 46, o + 46 + nl));
    if (/^customXml\/[^/]+\.xml$/i.test(name)) {
      const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), data = b.subarray(from, from + size), m = dec.decode(how === 8 ? await unzip(data, "deflate-raw") : data).match(/BALKENPLAN1:([01]):([A-Za-z0-9+\/=]+)/);
      if (m) return unpack(Number(m[1]), unb64(m[2]));
    }
    o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
  return null;
}
const rels = list => HEAD + '<Relationships xmlns="' + PREL + '">' + list.map(([id, type, target]) => '<Relationship Id="' + id + '" Type="' + (/^http/.test(type) ? type : REL + "/" + type) + '" Target="' + target + '"/>').join("") + "</Relationships>";

/* blocks: sheets of the page. id: the plan they belong to, for its styles. o: { title, subject, hoch } */
async function build(blocks, id, o) {
  const art = { pics: [], charts: [], id: { n: 1 } }, pics = art.pics, bodies = [], media = [], feet = {}, s = 160 / 96;
  for (const b of blocks) {
    const sh = await laid(b, id, o.hoch, true), from = pics.length;
    try { bodies.push({ sh, xml: reader(sh, art)() }); } finally { sh.done(); }
    for (let i = from; i < pics.length; i++) {
      const p = pics[i];
      if (p.img) { media[i] = unb64(p.img.split(",")[1]); continue; }
      const cv = h("canvas"), k = Math.min(s, 9000 / Math.max(p.w, p.h)); cv.width = Math.max(1, Math.round(p.w * k)); cv.height = Math.max(1, Math.round(p.h * k));
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
      await sh.part(g, p.x, p.y, p.w, p.h, 0, 0, k); media[i] = new Uint8Array(await (await toBlob(cv, "image/png")).arrayBuffer()); cv.width = cv.height = 0;
    }
  }
  const books = []; for (const c of art.charts) books.push(await zipped(c.sheet));
  const name = PM.P.name || PM.NAME;
  const footer = w => HEAD + "<w:ftr " + NS + ">" + para("Footer", run(name + "\t" + L("Seite ", "Page ")) + '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>', '<w:tabs><w:tab w:val="right" w:pos="' + tw(w) + '"/></w:tabs>') + "</w:ftr>";
  const sect = ({ pp, w }) => { const f = feet[w] || (feet[w] = "foot" + (Object.keys(feet).length + 1)); return '<w:sectPr><w:footerReference w:type="default" r:id="' + f + '"/><w:type w:val="nextPage"/><w:pgSz w:w="' + tmm(pp.W) + '" w:h="' + tmm(pp.H) + '"' + (pp.W > pp.H ? ' w:orient="landscape"' : "") + '/><w:pgMar w:top="' + tmm(pp.mt) + '" w:right="' + tmm(pp.mx) + '" w:bottom="' + tmm(pp.mb) + '" w:left="' + tmm(pp.mx) + '" w:header="340" w:footer="340" w:gutter="0"/></w:sectPr>'; };
  const body = bodies.map(({ sh, xml }, i) => xml + (i < bodies.length - 1 ? '<w:p><w:pPr><w:pStyle w:val="Spacer"/>' + sect(sh) + "</w:pPr></w:p>" : (/<\/w:tbl>$/.test(xml) ? SPACER : "") + sect(sh))).join("");
  const { flag, data } = await pack(PM.P), now = new Date().toISOString().slice(0, 19) + "Z", OFF = "application/vnd.openxmlformats-officedocument.", W = OFF + "wordprocessingml.";
  const foot = Object.entries(feet).map(([w, f]) => [f, Number(w)]);
  const files = [
    ["[Content_Types].xml", HEAD + '<Types xmlns="' + OX + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="xlsx" ContentType="' + OFF + 'spreadsheetml.sheet"/>' +
      [["word/document.xml", W + "document.main+xml"], ["word/styles.xml", W + "styles+xml"], ["word/numbering.xml", W + "numbering+xml"], ["word/settings.xml", W + "settings+xml"], ...foot.map(([f]) => ["word/" + f + ".xml", W + "footer+xml"]), ...books.map((_, i) => ["word/charts/chart" + (i + 1) + ".xml", OFF + "drawingml.chart+xml"]), ["docProps/core.xml", "application/vnd.openxmlformats-package.core-properties+xml"], ["docProps/app.xml", OFF + "extended-properties+xml"], ["customXml/itemProps1.xml", OFF + "customXmlProperties+xml"]].map(([n, t]) => '<Override PartName="/' + n + '" ContentType="' + t + '"/>').join("") + "</Types>"],
    ["_rels/.rels", rels([["r1", "officeDocument", "word/document.xml"], ["r2", OX + "package/2006/relationships/metadata/core-properties", "docProps/core.xml"], ["r3", "extended-properties", "docProps/app.xml"]])],
    ["word/document.xml", HEAD + "<w:document " + NS + "><w:body>" + body + "</w:body></w:document>"],
    ["word/_rels/document.xml.rels", rels([["styles", "styles", "styles.xml"], ["numbering", "numbering", "numbering.xml"], ["settings", "settings", "settings.xml"], ["project", "customXml", "../customXml/item1.xml"], ...foot.map(([f]) => [f, "footer", f + ".xml"]), ...pics.map((p, i) => ["pic" + (i + 1), "image", "media/pic" + (i + 1) + ".png"]), ...books.map((_, i) => ["chart" + (i + 1), "chart", "charts/chart" + (i + 1) + ".xml"])])],
    ["word/styles.xml", stylesXml()], ["word/numbering.xml", numberingXml()],
    ["word/settings.xml", HEAD + "<w:settings " + NS + '><w:zoom w:percent="100"/><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'],
    ...foot.map(([f, w]) => ["word/" + f + ".xml", footer(w)]),
    ["docProps/core.xml", HEAD + '<cp:coreProperties xmlns:cp="' + OX + 'package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + esc(o.title) + "</dc:title><dc:subject>" + esc(o.subject) + "</dc:subject><dc:creator>" + esc(PM.P.pl || PM.NAME) + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + now + "</dcterms:modified></cp:coreProperties>"],
    ["docProps/app.xml", HEAD + '<Properties xmlns="' + OX + 'officeDocument/2006/extended-properties"><Application>' + PM.NAME + "</Application></Properties>"],
    ["customXml/item1.xml", HEAD + '<project xmlns="urn:pmsuite:project">BALKENPLAN1:' + flag + ":" + b64(data) + "</project>"],
    ["customXml/_rels/item1.xml.rels", rels([["r1", "customXmlProps", "itemProps1.xml"]])],
    ["customXml/itemProps1.xml", HEAD + '<ds:datastoreItem ds:itemID="{6B1D3A52-0F5E-4C7B-9A41-5D2E8C70B1F4}" xmlns:ds="' + OX + 'officeDocument/2006/customXml"><ds:schemaRefs><ds:schemaRef ds:uri="urn:pmsuite:project"/></ds:schemaRefs></ds:datastoreItem>'],
    ...media.map((m, i) => ["word/media/pic" + (i + 1) + ".png", m]),
    ...books.flatMap((b, i) => [["word/charts/chart" + (i + 1) + ".xml", art.charts[i].xml], ["word/charts/_rels/chart" + (i + 1) + ".xml.rels", rels([["r1", "package", "../embeddings/sheet" + (i + 1) + ".xlsx"]])], ["word/embeddings/sheet" + (i + 1) + ".xlsx", b]])
  ];
  return new Blob([await zipped(files)], { type: W + "document" });
}
/* A plan that draws its own paper becomes a sheet with a heading and its drawings, without the head drawn on them. */
async function sheetOf(def, pages) {
  const land = pages[0].W > pages[0].H, { el, body } = PM.sheet(def.title(), { land });
  el.dataset.own = "1";   /* it brings its own format */
  for (const pg of pages) {
    const cv = await pg.draw(220), k = cv.width / pg.W, g = cv.getContext("2d"), y0 = Math.round(25.4 * k), x0 = Math.round(9.5 * k), w = cv.width - 2 * x0, d = g.getImageData(0, 0, cv.width, cv.height).data;
    let y1 = cv.height - 1; const ink = y => { for (let x = 0; x < cv.width; x += 3) if (d[(y * cv.width + x) * 4] < 200) return true; return false; }; while (y1 > y0 + 10 && !ink(y1)) y1--;
    const out = h("canvas"); out.width = w; out.height = Math.min(cv.height, y1 + Math.round(k)) - y0; out.getContext("2d").drawImage(cv, -x0, -y0);
    const img = h("img", { src: out.toDataURL("image/png"), alt: def.title() }); img.style.cssText = "display:block;width:100%;aspect-ratio:" + out.width + "/" + out.height; body.append(img);
    if (pg.paint) {
      const u = 96 / 25.4, dx = x0 / k * u, dy = y0 / k * u, rec = recorder(); pg.paint(rec, u);
      /* the same drawing as shapes, moved up by the head that is left out */
      const own = rec.list.filter(s => !(s.box && s.box[2] > pg.W * u - 2) && (s.text ? s.y : s.box ? s.box[1] + s.box[3] : Math.max(...s.cmds.filter(c => c.length > 1).map(c => c[2]))) > dy);
      img.shapes = to => { const z = to / (w / k * u); return own.map(s => ({ ...s, ...(s.w ? { w: s.w * z } : {}), ...(s.text ? { x: (s.x - dx) * z, y: (s.y - dy) * z, len: s.len * z, text: s.text.map(r => ({ ...r, size: r.size * z })) } : s.box ? { box: [(s.box[0] - dx) * z, (s.box[1] - dy) * z, s.box[2] * z, s.box[3] * z] } : { cmds: s.cmds.map(c => c.map((v, i) => !i ? v : (v - (i % 2 ? dx : dy)) * z)) }) })); };
    }
 cv.width = cv.height = 0;
  }
  return el;
}
PM.word = { build, read, sheetOf };
})();
