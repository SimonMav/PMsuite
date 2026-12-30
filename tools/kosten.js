/* Projektkostenplan: planned cost per phase and work package by cost type. Personnel cost comes from the staffing plan. */
(() => {
const { L, h, ui, fmt, svg, num } = PM, D = PM.date;
const KEYS = ["personal", "material", "fremd", "sonst"];
const lab = k => ({ personal: L("Personal", "Staff"), material: L("Material", "Material"), fremd: L("Fremdleistungen", "External services"), sonst: L("Sonstige", "Other") })[k];

PM.css("kosten", `
.kosten-t{min-width:660px}
.kosten-t th.r{width:13%}
.kosten-t td.g{font-weight:700}
.tb.kosten-t tfoot tr.q td{border-top:0;padding:1px 8px;font-weight:400;font-size:13px;color:var(--mute)}
.kosten-t .over{color:var(--red);font-weight:700}
.kosten-cw{overflow-x:auto}
.kosten-c{display:block;width:100%;min-width:560px;height:auto}
.kosten-c text{font-size:11.5px;fill:var(--ink)}
.kosten-c .q{font-size:11px;fill:var(--mute)}
.kosten-c .b{font-size:12.5px;font-weight:800}
.kosten-c .gl{stroke:var(--line)}
.kosten-c .ax{stroke:var(--ink);stroke-width:1.5}
.kosten-c .mb{fill:var(--soft);stroke:var(--line)}
.kosten-c .ln{fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round}
.kosten-c .bud{stroke:var(--mute);stroke-dasharray:4 4}
.kosten-c .pt{fill:var(--ink)}
.kosten-c .halo{paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}
@media print{.kosten-c,.kosten-t{min-width:0}}
`);

const day = (y, m) => Math.round(Date.UTC(y, m, 1) / 864e5);
const nice = v => { const e = 10 ** Math.floor(Math.log10(v)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };

PM.register({
  id: "kosten", phb: "1.14", land: true,
  title: () => L("Projektkostenplan", "Cost plan"),
  fill(P) { const b = PM.costs(P).byPhase; return b.length ? b.filter(x => x.total > 0).length / b.length : 0; },
  stat: P => { const v = PM.costs(P).total; return v ? { v: fmt.eur(v), l: L("Plankosten", "Planned cost") } : null; },

  sample(P, S) {
    /* material, external services, other */
    const c = { "1.2.2": [0, 4500, 300], "1.3.1": [0, 3800, 0], "1.3.2": [2500, 25500, 0], "1.3.3": [24500, 1800, 0], "1.3.4": [9500, 2400, 0],
      "1.4.1": [0, 7800, 0], "1.4.2": [900, 0, 0], "1.5.1": [0, 0, 1400], "1.5.2": [0, 2600, 400] };
    for (const k in c) { const it = S.code(k); if (it) it.cost = { material: c[k][0] || null, fremd: c[k][1] || null, sonst: c[k][2] || null }; }
  },

  render(ctx) {
    const P = PM.P, rows = PM.wbs(), B = (P.auftrag || {}).res || {}, budget = PM.sum(KEYS, k => B[k]);
    if (P.kostenView !== "phase" && P.kostenView !== "ap") P.kostenView = "ap";
    const byAp = !ctx.handbook && P.kostenView === "ap";
    ctx.bar(ui.seg(P, "kostenView", [["phase", L("Phasen", "Phases")], ["ap", L("Arbeitspakete", "Work packages")]], { commit: true, label: L("Ansicht", "View") }));

    const leaves = r => r.kids ? rows.slice(r.i + 1, r.end).filter(k => !k.kids) : [r];
    const of = ls => { const z = { personal: 0, material: 0, fremd: 0, sonst: 0, total: 0 }; ls.forEach(r => { const c = PM.costOf(r.it); for (const k in z) z[k] += c[k]; }); return z; };
    const eur = v => v ? fmt.n(v) : "";
    const diff = v => { v = Math.round(v); return h("span", { class: v > 0 ? "over" : null }, (v > 0 ? "+" : v < 0 ? "−" : "") + fmt.n(Math.abs(v))); };

    const shown = rows.filter(r => byAp ? r.kids || r.kind === "ap" || PM.costOf(r.it).total : r.level === 0);
    const table = h("div.tbw", h("table.tb.kosten-t",
      h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", byAp ? L("Phase / Arbeitspaket", "Phase / work package") : L("Phase", "Phase")), KEYS.map(k => h("th.r", lab(k))), h("th.r", L("Gesamt", "Total")))),
      h("tbody", shown.map(r => {
        const ls = leaves(r), edit = byAp && !r.kids, c = edit ? PM.def(r.it, "cost", {}) : null;
        return h("tr" + (byAp && r.kids ? ".grp.l" + Math.min(r.level, 3) : ""),
          h("td.code", r.code), edit ? h("td", { style: { paddingLeft: r.level * 18 + "px" } }, ui.item(r)) : h("td.txt", { style: byAp ? { paddingLeft: 8 + r.level * 18 + "px" } : null }, r.it.name || "–"),
          KEYS.map(k => edit && k !== "personal" ? h("td.r", ui.num(c, k, { w: "9ch", min: 0, label: r.code + " " + lab(k) })) : PM.live("td.r.calc", () => eur(of(ls)[k]))),
          PM.live("td.r.calc.g", () => eur(of(ls).total)));
      })),
      h("tfoot",
        h("tr", h("td", { colSpan: 2 }, L("Projektkosten", "Project cost")), KEYS.map(k => PM.live("td.r", () => fmt.n(PM.costs()[k]))), PM.live("td.r", () => fmt.eur(PM.costs().total))),
        budget > 0 && !ctx.handbook ? [
          h("tr.q.np", h("td", { colSpan: 2 }, L("Budget laut Projektauftrag", "Budget in the charter")), KEYS.map(k => h("td.r", fmt.n(B[k]))), h("td.r", fmt.eur(budget))),
          h("tr.q.np", h("td", { colSpan: 2 }, L("Differenz", "Difference")), KEYS.map(k => PM.live("td.r", () => diff(PM.costs()[k] - num(B[k])))), PM.live("td.r", () => diff(PM.costs().total - budget)))
        ] : null)), byAp ? ui.addItem("ap") : null);

    /* cumulative cost: each work package's cost spread evenly over its duration; bars behind show the cost per month */
    const chart = (W = 1090, H = 300) => {
      const sp = PM.span(), total = PM.costs().total; if (!sp || !total) return null;
      const s0 = D.toD(sp.s), n = sp.days, daily = new Array(n).fill(0);
      rows.forEach(r => { if (r.kids) return; const c = PM.costOf(r.it).total; if (!c) return; const a = D.toD(r.it.s) - s0, d = D.toD(r.it.e) - D.toD(r.it.s) + 1; for (let i = a; i < a + d; i++) daily[i] += c / d; });
      const x0 = 58, x1 = W - 84, y0 = 18, y1 = H - 24;
      const st = nice(Math.max(total, budget) / 4), top = st * Math.ceil(Math.max(total, budget) * 1.02 / st);
      const x = d => x0 + (x1 - x0) * (d - s0) / n, y = v => y1 - (y1 - y0) * v / top;
      const g = svg("svg.kosten-c", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Kostensummenlinie", "Cumulative cost") });
      for (let v = st; v <= top; v += st) g.append(svg("line.gl", { x1: x0, x2: x1, y1: y(v), y2: y(v) }), svg("text.q", { x: x0 - 8, y: y(v) + 4, "text-anchor": "end" }, fmt.n(v)));
      const q = D.parts(s0), tips = [], per = [];
      for (let m = q.m; day(q.y, m) < s0 + n; m++) {
        const a = Math.max(day(q.y, m), s0), b = Math.min(day(q.y, m + 1), s0 + n), v = PM.sum(daily.slice(a - s0, b - s0)), w = x(b) - x(a);
        per.push([D.months()[m % 12] + (m % 12 === 0 || a === s0 ? " " + (q.y + Math.floor(m / 12)) : ""), Math.round(v)]);
        if (v > 0) g.append(svg("rect.mb", { x: x(a) + 2, y: y(v), width: Math.max(1, w - 4), height: y1 - y(v) }, svg("title", D.months()[m % 12] + " " + (q.y + Math.floor(m / 12)) + ": " + fmt.eur(v))));
        if (v > 0 && w > 54) tips.push(svg("text.q.halo", { x: x(a) + w / 2, y: y(v) - 5, "text-anchor": "middle" }, fmt.n(v)));
        if (w > 34) g.append(svg("text.q", { x: x(a) + 4, y: H - 6 }, D.months()[m % 12] + (m % 12 === 0 || a === s0 ? " " + (q.y + Math.floor(m / 12)) : "")));
      }
      if (budget > 0) g.append(svg("line.bud", { x1: x0, x2: x1, y1: y(budget), y2: y(budget) }), svg("text.q", { x: x0 + 6, y: y(budget) - 6 }, L("Projektauftrag ", "Charter ") + fmt.eur(budget)));
      g.append(svg("line.ax", { x1: x0, x2: x1, y1, y2: y1 }));
      let cum = 0, d = "M" + x0 + " " + y1;
      daily.forEach((v, i) => { cum += v; d += "L" + x(s0 + i + 1).toFixed(1) + " " + y(cum).toFixed(1); });
      g.append(svg("path.ln", { d }), tips, svg("circle.pt", { cx: x1, cy: y(total), r: 3.5 }), svg("text.b", { x: x1 + 9, y: y(total) + 4 }, fmt.eur(total)));
      let up = 0; const acc = per.map(p => up += p[1]);
      g.narrow = () => chart(720, 290);
      g.chart = () => ({ cats: per.map(p => p[0]), legend: "b", format: "#,##0", step: st, max: top, series: [
        { name: L("Kosten je Monat", "Cost per month"), color: "#dcdad5", type: "column", values: per.map(p => p[1]) },
        { name: L("Kostensumme", "Cumulative cost"), color: "#111111", type: "line", values: acc, sum: r => "SUM(B$2:B" + r + ")" },
        budget > 0 ? { name: L("Projektauftrag", "Charter"), color: "#5d5b57", type: "line", dash: "dash", values: per.map(() => Math.round(budget)) } : null] });
      return g;
    };

    return [table, PM.live("div", () => { const c = chart(); return c ? [ui.h2(L("Kostensummenlinie", "Cumulative cost")), h("div.kosten-cw", c)] : null; })];
  }
});
})();
