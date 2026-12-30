/* Meilensteintrendanalyse: at each controlling date the current milestone dates are recorded;
   the trend shows whether the dates hold, slip or come forward. */
(() => {
const { L, h, ui, fmt, svg } = PM, D = PM.date;
const byDatum = M => M.sort((a, b) => a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0);
const valid = M => byDatum(M.filter(s => s && D.isISO(s.datum) && s.t));

PM.css("mta", `
.mta-top{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:0 40px;align-items:start}
.mta-ch{overflow-x:auto}
.mta-svg{display:block;width:100%;height:auto;min-width:520px}
.mta-svg text{font-size:11.5px;fill:var(--mute)}
.mta-svg .mta-l{fill:var(--ink);paint-order:stroke;stroke:var(--bg);stroke-width:3.5px;stroke-linejoin:round}
.mta-g{stroke:var(--line);stroke-width:1}
.mta-ax{stroke:var(--ink);stroke-width:1.5}
.mta-dg{stroke:var(--ink);stroke-width:1}
.mta-ln{fill:none;stroke-width:1.5;stroke-linejoin:round}
.mta-ld{stroke:var(--mute);stroke-width:1}
.mta-sum td.txt{white-space:nowrap}.mta-sum td.txt:first-child{white-space:normal}
.mta-sw{display:inline-block;width:14px;height:3px;margin-right:9px;vertical-align:middle;background:var(--c)}
.mta-up{color:var(--red)}.mta-dn{color:var(--green)}
.mta-tb th.mta-th{padding:0;white-space:nowrap;width:150px}
.mta-th .dt{font-weight:600;font-size:13px;color:var(--ink)}
.mta-x{border:0;background:transparent;color:var(--mute);width:22px;height:30px;padding:0;font-size:15px;line-height:1}
.mta-x:hover{color:var(--red)}
.mta-tb td.mta-c{white-space:nowrap}
.mta-tb td.mta-c>.dt{width:calc(100% - 16px)}
.mta-tb th.mta-cur{width:132px}
.mta-tb .ind{align-items:center}
.mta-tb .ind .mta-sw{flex:none;margin:0 1px 0 8px}
.mta-c::after{content:"";display:inline-block;width:14px;font-size:12px}
.mta-late .dt{color:var(--red)}.mta-late::after{content:"↑";color:var(--red)}
.mta-early .dt{color:var(--green)}.mta-early::after{content:"↓";color:var(--green)}
@media screen and (max-width:900px){.mta-top{grid-template-columns:minmax(0,1fr);gap:18px 0}}
.hoch .mta-top{grid-template-columns:minmax(0,1fr);gap:18px 0}
.hoch .mta-tb th.mta-th,.hoch .mta-tb th.mta-cur{width:96px}
@media print{.mta-top{grid-template-columns:1.55fr 1fr;gap:0 40px}}
`);

/* the triangle: x = reporting date, y = milestone date, same scale; a line ends on the diagonal when the milestone is reached */
function chart(M, ms) {
  const S = valid(M), sp = PM.span();
  let lo = Infinity, hi = -Infinity;
  const see = iso => { if (!D.isISO(iso)) return; const d = D.toD(iso); lo = Math.min(lo, d); hi = Math.max(hi, d); };
  if (sp) { see(sp.s); see(sp.e); }
  ms.forEach(m => see(m.date)); S.forEach(s => { see(s.datum); ms.forEach(m => see(s.t[m.id])); });
  if (!(hi > lo)) hi = lo + 1;
  const W = 700, top = 26, left = 60, Z = 440, bot = top + Z, H = bot + 40, k = Z / (hi - lo);
  const X = d => left + (d - lo) * k, Y = d => bot - (d - lo) * k;
  const g = svg("svg.mta-svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Meilensteintrendanalyse", "Milestone trend analysis") });

  /* month grid inside the triangle only, labels on both axes */
  const mon = D.months(), step = Math.max(1, Math.ceil(34 / (30.4 * k)));
  let q = D.parts(lo), y = q.y, mo = q.m, n = 0;
  for (;; mo++) {
    if (mo > 11) { mo = 0; y++; }
    const d = D.toD(y + "-" + String(mo + 1).padStart(2, "0") + "-01");
    if (d < lo) continue; if (d > hi) break;
    if (n++ % step) continue;
    const x = X(d), yy = Y(d), name = mon[mo] + (mo === 0 || n === 1 ? " " + String(y).slice(2) : "");
    g.append(svg("line.mta-g", { x1: x, x2: x, y1: yy, y2: top }), svg("line.mta-g", { x1: left, x2: x, y1: yy, y2: yy }),
      svg("line.mta-ax", { x1: x, x2: x, y1: bot, y2: bot + 5 }), svg("line.mta-ax", { x1: left - 5, x2: left, y1: yy, y2: yy }),
      svg("text", { x, y: bot + 19, "text-anchor": "middle" }, name), svg("text", { x: left - 9, y: yy + 4, "text-anchor": "end" }, name));
  }
  g.append(svg("line.mta-g", { x1: left, x2: left + Z, y1: top, y2: top }),
    svg("line.mta-ax", { x1: left, x2: left, y1: top, y2: bot }), svg("line.mta-ax", { x1: left, x2: left + Z, y1: bot, y2: bot }),
    svg("line.mta-dg", { x1: left, y1: bot, x2: left + Z, y2: top }),
    svg("text", { x: 0, y: 12 }, L("Meilensteintermin", "Milestone date")), svg("text", { x: left + Z, y: bot + 36, "text-anchor": "end" }, L("Stichtag", "Reporting date")));

  const labs = [];
  ms.forEach(m => {
    const pts = [];
    for (const s of S) {
      const v = s.t[m.id]; if (!D.isISO(v)) continue;
      const a = D.toD(s.datum), b = D.toD(v), p = pts[pts.length - 1];
      if (b <= a) { const c = p ? p.a + (p.b - p.a) / ((a - p.a) - (b - p.b)) * (a - p.a) : b; pts.push({ a: c, b: c, end: true, tip: fmt.d(v) }); break; }
      pts.push({ a, b, tip: fmt.d(s.datum) + ": " + fmt.d(v) });
    }
    if (!pts.length) return;
    if (pts.length > 1) g.append(svg("polyline.mta-ln", { points: pts.map(p => X(p.a).toFixed(1) + "," + Y(p.b).toFixed(1)).join(" "), stroke: m.color }));
    pts.forEach(p => g.append(svg("g", svg("title", m.name + " · " + p.tip), p.end ? PM.dia(X(p.a), Y(p.b), 5) : svg("circle", { cx: X(p.a), cy: Y(p.b), r: 3, fill: m.color }))));
    const e = pts[pts.length - 1], text = PM.clip(m.name, 32);
    labs.push({ px: X(e.a) + (e.end ? 6 : 4), py: Y(e.b), x: X(e.a) + 11, y: Y(e.b), w: text.length * 6.4, text });
  });
  /* direct labels at the line ends, pushed apart where they would touch */
  labs.sort((a, b) => a.y - b.y).forEach((l, i) => {
    l.y = Math.min(l.y, bot - 9);
    for (let moved = true; moved;) { moved = false; for (let j = 0; j < i; j++) { const o = labs[j]; if (l.x < o.x + o.w && o.x < l.x + l.w && Math.abs(l.y - o.y) < 13) { l.y = o.y + 13; moved = true; } } }
    if (Math.abs(l.y - l.py) > 2) g.append(svg("line.mta-ld", { x1: l.px, y1: l.py, x2: l.x - 2, y2: l.y }));
    g.append(svg("text.mta-l", { x: l.x, y: l.y + 4 }, l.text));
  });
  /* dates count from 1900 in a sheet */
  const xl = d => Math.round(d) + 25569, ax = { min: xl(lo), max: xl(hi), step: 30.4375 * step, format: "mmm yy", date: true };
  g.chart = () => ({ xy: true, x: { ...ax, title: L("Stichtag", "Reporting date") }, y: { ...ax, title: L("Meilensteintermin", "Milestone date") }, series: [
    ...ms.map(m => { const pts = S.filter(s => D.isISO(s.t[m.id])).map(s => [xl(D.toD(s.datum)), xl(D.toD(s.t[m.id])), "", fmt.d(s.datum)]); if (pts.length) pts[pts.length - 1][2] = PM.clip(m.name, 32); return pts.length ? { name: m.name, color: m.color, line: 1.5, marker: 5, points: pts } : null; }),
    { name: L("erreicht", "reached"), color: "#5d5b57", line: 0.75, dash: "dash", points: [lo, (lo + hi) / 2, hi].map(d => [xl(d), xl(d)]) }] });
  return g;
}

PM.register({
  id: "mta", land: true,
  title: () => L("Meilensteintrendanalyse", "Milestone trend analysis"),
  fill: P => Math.min(1, (Array.isArray(P.mta) ? P.mta.length : 0) / 2),

  sample(P, S) {
    const ms = PM.milestones(P), ub = S.code("1.3.2");
    const after = m => !!ub && m.date > ub.e;
    const snap = (n, shift) => ({ id: PM.uid(), datum: S.D(n), t: Object.fromEntries(ms.map(m => [m.id, D.add(m.date, shift(m))])) });
    P.mta = [snap(0, () => 0), snap(28, m => (ub && m.id === ub.id) || after(m) ? 7 : 0), snap(56, m => ub && m.id === ub.id ? 10 : after(m) ? 7 : 0)];
  },

  render(ctx) {
    const P = PM.P, M = byDatum(PM.def(P, "mta", [])), ms = PM.milestones(), stand = P.stand || D.today();
    M.forEach(s => PM.def(s, "t", {}));
    const record = () => {
      const old = M.find(s => s.datum === stand), t = {};
      ms.forEach(m => t[m.id] = m.date);
      PM.commit(() => { if (old) old.t = t; else M.push({ id: PM.uid(), datum: stand, t }); byDatum(M); });
      PM.toast(L("Stichtag ", "Reporting date ") + fmt.d(stand) + (old ? L(" aktualisiert", " updated") : L(" erfasst", " recorded")), L("Rückgängig", "Undo"), PM.undo);
    };
    if (!ms.length) return ui.empty(L("Noch keine Meilensteine", "No milestones yet"), ui.addItem("ms"));
    ctx.bar(ui.btn(L("Stichtag erfassen", "Record reporting date"), record, { pri: true }), h("span.lab", fmt.d(stand)));

    /* first and latest recorded date per milestone */
    const trend = () => { const S = valid(M); return ms.map(m => {
      const rec = S.map(s => s.t[m.id]).filter(D.isISO), a = rec[0], z = rec[rec.length - 1], n = a ? D.diff(a, z) : 0;
      return h("tr", h("td.txt", h("i.mta-sw", { style: { "--c": m.color } }), m.name), h("td.txt", a ? fmt.dm(a) : "–"), h("td.txt", a ? fmt.dm(z) : "–"),
        h("td.txt.r" + (n > 0 ? ".mta-up" : n < 0 ? ".mta-dn" : ".mute"), !a ? "" : (n > 0 ? "↑ +" : n < 0 ? "↓ −" : "→ ") + Math.abs(n) + " " + L("T", "d")));
    }); };

    /* cells that moved against the snapshot before them get a quiet arrow */
    const cells = [];
    const mark = () => { const S = valid(M); cells.forEach(c => {
      const i = S.indexOf(c.s), v = c.s.t[c.id], pre = i > 0 ? S[i - 1].t[c.id] : "", cmp = D.isISO(v) && D.isISO(pre);
      c.td.classList.toggle("mta-late", cmp && v > pre); c.td.classList.toggle("mta-early", cmp && v < pre);
    }); };
    const cell = (s, m) => { const td = h("td.mta-c", ui.date(s.t, m.id, { label: m.name + " " + fmt.d(s.datum), onchange: mark })); cells.push({ td, s, id: m.id }); return td; };
    const drop = s => () => { PM.commit(() => M.splice(M.indexOf(s), 1)); PM.toast(L("Stichtag gelöscht", "Reporting date deleted"), L("Rückgängig", "Undo"), PM.undo); };
    const table = h("div.tbw", h("table.tb.mta-tb",
      h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Meilenstein", "Milestone")), h("th.mta-cur", L("Aktueller Termin", "Current date")),
        M.map(s => h("th.mta-th", ui.date(s, "datum", { label: L("Stichtag", "Reporting date"), onchange: () => { byDatum(M); mark(); } }),
          h("button.mta-x.np", { type: "button", title: L("Stichtag löschen", "Delete reporting date"), "aria-label": L("Stichtag löschen", "Delete reporting date"), onclick: drop(s) }, "×"))))),
      /* name and current date can be set here, so the analysis does not need the milestone plan */
      h("tbody", ms.map(m => h("tr", h("td.code", m.code),
        h("td", h("div.ind", h("i.mta-sw", { style: { "--c": m.color } }), m.kind === "ms" ? ui.item(m) : ui.item(m, { key: "msName", ph: m.it.name }))),
        h("td", ui.date(PM.msDate(m), "v", { commit: true, label: L("Aktueller Termin", "Current date") })),
        M.map(s => cell(s, m)))))),
      ui.addItem("ms"));
    mark();

    return [
      M.length ? h("div.mta-top",
        PM.live("div.mta-ch", () => chart(M, ms)),
        h("div.tbw", h("table.tb.mta-sum",
          h("thead", h("tr", h("th", L("Meilenstein", "Milestone")), h("th", L("Erster Stand", "First")), h("th", L("Letzter Stand", "Latest")), h("th.r", L("Trend", "Trend")))),
          PM.live("tbody", trend)))) : null,
      M.length ? ui.h2(L("Stichtage", "Reporting dates")) : null,
      table,
      M.length || ctx.handbook ? null : ui.empty(L("Noch kein Stichtag erfasst", "No reporting date recorded yet"), ui.btn(L("Stichtag erfassen", "Record reporting date"), record, { pri: true }))
    ];
  }
});
})();
