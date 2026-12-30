/* Ergebnisplan: what exists at the end of the project, broken down into parts; drawn as a mind map or a box chart, edited as an outline. */
(() => {
const { L, h, ui, svg } = PM;

PM.css("ergebnisse", `
.erg-map{overflow-x:auto}
.erg-map svg{display:block;width:100%;height:auto;margin:0 auto}
.erg-map text{fill:var(--ink)}
.erg-map path{fill:none;stroke:var(--ink);stroke-width:1}
.erg-map path.erg-k1{stroke-width:1.5}
.erg-map rect{fill:var(--bg);stroke:var(--ink);stroke-width:1.5}
@media print{.erg-map{overflow:visible}.erg-map svg{min-width:0!important}}
`);

/* type and spacing per level: 0 = project, 1 to 3 = deliverables */
const SIZE = [17, 15, 13.5, 12.5], WGT = [800, 700, 400, 400], LH = [21, 19, 17, 15.5], GAP = [0, 30, 11, 6], RUN = [54, 34, 26];
let cv = null, redraw = null;
const tw = (s, lv) => { cv = cv || document.createElement("canvas").getContext("2d"); cv.font = WGT[lv] + " " + SIZE[lv] + "px Archivo,'Helvetica Neue',Arial,sans-serif"; return cv.measureText(s).width; };
/* widths are measured: draw again once the typeface has arrived */
if (document.fonts && document.fonts.load) document.fonts.load("700 13px Archivo").then(() => redraw && redraw(), () => {});

function wrap(text, lv, max) {
  const out = []; let cur = "";
  String(text).trim().split(/\s+/).forEach(word => word.split(/(?<=[-/])/).forEach((part, i) => {
    const next = cur + (cur && !i ? " " : "") + part;
    if (cur && tw(next, lv) > max) { out.push(cur); cur = part; } else cur = next;
    while (tw(cur, lv) > max && cur.length > 1) { let k = cur.length - 1; while (k > 1 && tw(cur.slice(0, k), lv) > max) k--; out.push(cur.slice(0, k)); cur = cur.slice(k); }
  }));
  if (cur || !out.length) out.push(cur);
  return out;
}
/* rows with levels → nested nodes; a level that skips a step is pulled in */
function nest(list, rootLabel) {
  const inf = PM.tree(list, ""), root = { label: rootLabel, lv: 0, kids: [] }, st = [root];
  list.forEach((r, i) => {
    const lv = Math.max(0, Math.min(Number(r.level) | 0, st.length - 1, 2)), n = { code: inf[i].code, label: r.name || "–", lv: lv + 1, kids: [] };
    st.length = lv + 1; st[lv].kids.push(n); st[lv + 1] = n;
  });
  return root;
}

/* Mind map: project in the centre, first level left and right, parts as branches. Every label sits on its own line. */
function mindmap(root, wide) {
  let depth = 1; const walk = n => { depth = Math.max(depth, n.lv); n.kids.forEach(walk); }; walk(root);
  const rl = wrap(root.label, 0, 190), rw = Math.max(...rl.map(t => tw(t, 0))) + 44, rh = rl.length * LH[0] + 24;
  const share = [[1], [.42, .58], [.32, .34, .34]][depth - 1], runs = RUN.slice(0, depth).reduce((a, b) => a + b, 0);
  const col = [0, 0, 0, 0], full = depth > 2 ? 1260 : 1092, roomAt = W => (W - rw) / 2 - 4 - runs;
  /* as narrow as asked for, but no word is broken for it */
  const whole = (n, r) => n.kids.every(k => Math.max(...String(k.label).split(/[\s/-]+/).map(t => tw(t, k.lv))) <= r * share[k.lv - 1] && whole(k, r));
  let W0 = Math.min(full, wide || full); while (W0 < full && !whole(root, roomAt(W0))) W0 += 20;
  const room = roomAt(W0);
  const size = n => {
    n.ls = wrap(n.label, n.lv, room * share[n.lv - 1]); n.w = Math.max(...n.ls.map(t => tw(t, n.lv))) + 4; n.h = n.ls.length * LH[n.lv] + 6;
    col[n.lv] = Math.max(col[n.lv], n.w);
    n.kids.forEach(size);
    n.kh = n.kids.reduce((a, k) => a + k.sub, 0) + GAP[Math.min(3, n.lv + 1)] * Math.max(0, n.kids.length - 1);
    n.sub = Math.max(n.h, n.kh);
  };
  root.kids.forEach(size);
  const high = a => a.reduce((s, n) => s + n.sub, 0) + GAP[1] * Math.max(0, a.length - 1);
  /* split left and right so both sides are about equally high */
  let cut = root.kids.length, best = Infinity;
  for (let k = root.kids.length; k >= 1; k--) { const d = Math.abs(high(root.kids.slice(0, k)) - high(root.kids.slice(k))); if (d < best) { best = d; cut = k; } }
  const sides = [root.kids.slice(0, cut), root.kids.slice(cut)];
  const H = Math.ceil(Math.max(rh, high(sides[0]), high(sides[1])) + 24), W = Math.ceil(rw + 2 * (runs + col[1] + col[2] + col[3]) + 8), mx = W / 2, my = H / 2;
  const place = (n, top) => {
    let y = top + (n.sub - n.kh) / 2;
    n.kids.forEach(k => { place(k, y); y += k.sub + GAP[k.lv]; });
    n.y = n.kids.length ? Math.min(top + n.sub, Math.max(top + n.h, (n.kids[0].y + n.kids[n.kids.length - 1].y) / 2)) : top + n.h;
  };
  const g = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Ergebnisplan", "Deliverables"), style: { maxWidth: W + "px", minWidth: Math.round(W * .78) + "px" } });
  const text = (t, x, y, lv, anchor) => svg("text", { x, y, "text-anchor": anchor, "font-size": SIZE[lv], "font-weight": WGT[lv] }, t);
  const draw = (n, x, px, py, dir) => {
    const len = n.kids.length ? col[n.lv] : n.w, bend = Math.abs(x - px) / 2;
    g.append(svg("path" + (n.lv === 1 ? ".erg-k1" : ""), { d: "M" + px + " " + py + "C" + (px + dir * bend) + " " + py + " " + (x - dir * bend) + " " + n.y + " " + x + " " + n.y + "H" + (x + dir * len) }));
    n.ls.forEach((t, i) => g.append(text(t, x + dir * 2, n.y - 6 - (n.ls.length - 1 - i) * LH[n.lv], n.lv, dir > 0 ? "start" : "end")));
    n.kids.forEach(k => draw(k, x + dir * (len + RUN[n.lv]), x + dir * len, n.y, dir));
  };
  sides.forEach((side, si) => {
    const dir = si ? -1 : 1; let y = (H - high(side)) / 2;
    side.forEach(n => { place(n, y); y += n.sub + GAP[1]; draw(n, mx + dir * (rw / 2 + RUN[0]), mx + dir * rw / 2, my, dir); });
  });
  g.append(svg("rect", { x: mx - rw / 2, y: my - rh / 2, width: rw, height: rh }));
  rl.forEach((t, i) => g.append(text(t, mx, my - (rl.length - 1) * LH[0] / 2 + i * LH[0] + SIZE[0] * .35, 0, "middle")));
  return g;
}

PM.register({
  id: "ergebnisse", phb: "1.7", land: true,
  title: () => L("Ergebnisplan", "Deliverables"),
  fill: P => Math.min(1, (Array.isArray(P.ergebnisse) ? P.ergebnisse.length : 0) / 12),

  sample(P, S) {
    const N = S.N, rows = [
      [N("Neuer Standort", "New premises"), N("Mietvertrag", "Lease"), N("Raum- und Belegungsplan", "Floor and seating plan"), N("Umgebaute Räume", "Refurbished rooms")],
      [N("Ausstattung", "Equipment"), N("Möbel", "Furniture"), N("IT-Infrastruktur", "IT infrastructure"), N("Beschilderung", "Signage")],
      [N("Umzug", "Move"), N("Umzugsplan", "Move schedule"), N("Packlisten", "Packing lists"), N("Eingerichtete Arbeitsplätze", "Workplaces set up")],
      [N("Kommunikation", "Communication"), N("Information der Mitarbeiter:innen", "Staff briefing"), N("Adressmitteilung an Kund:innen", "Change-of-address notice to customers"), N("Aktualisierte Website und Drucksorten", "Updated website and stationery")],
      [N("Alter Standort", "Old premises"), N("Geräumte und gereinigte Räume", "Cleared and cleaned rooms"), N("Übergabeprotokoll", "Handover record")]
    ];
    P.ergebnisse = rows.flatMap(r => r.map((name, i) => ({ id: PM.uid(), name, level: i ? 1 : 0 })));
    P.ergebnisseView = "map";
  },

  hoch(sheet) { const m = sheet.querySelector(".erg-map"); if (m) m.replaceChildren(mindmap(nest(PM.P.ergebnisse || [], PM.P.name || L("Projekt", "Project")), 860)); },

  render(ctx) {
    const P = PM.P, list = PM.def(P, "ergebnisse", []);
    if (P.ergebnisseView !== "box") P.ergebnisseView = "map";
    const make = level => ({ id: PM.uid(), name: "", level });
    const tree = () => nest(list, P.name || L("Projekt", "Project"));
    if (!list.length) return ui.empty(L("Noch keine Ergebnisse", "No deliverables yet"), ctx.handbook ? null : ui.btn("+ " + L("Ergebnis", "Deliverable"), () => {
      PM.commit(() => list.push(make(0)));
      requestAnimationFrame(() => PM.focus(document.querySelector('.ol[data-ok="erg"] .ed')));
    }));

    ctx.bar(ui.seg(P, "ergebnisseView", [["map", L("Mindmap", "Mind map")], ["box", L("Baum", "Tree")]], { commit: true, label: L("Darstellung", "View") }));
    let chart;
    if (P.ergebnisseView === "box") chart = PM.live("div", () => ui.boxtree(tree(), { cls: "erg" }));
    else { chart = PM.live("div.erg-map", () => mindmap(tree())); redraw = () => { if (chart.isConnected) chart.replaceChildren(mindmap(tree())); }; }
    if (ctx.handbook) return chart;

    return [chart,
      ui.h2(L("Ergebnisse", "Deliverables")),
      ui.outline(list, { prefix: "", key: "erg", codeLabel: L("Nr.", "No."), make, maxLevel: 2, addLabel: L("Ergebnis", "Deliverable"), ph: L("Bezeichnung", "Name") }),
      ui.note(L("Enter: neue Zeile · Tab: einrücken · Umschalt+Tab: ausrücken · Alt+↑↓: verschieben", "Enter: new row · Tab: indent · Shift+Tab: outdent · Alt+↑↓: move"))];
  }
});
})();
