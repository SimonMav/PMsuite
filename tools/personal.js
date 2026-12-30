/* Projektpersonaleinsatzplan: person days per work package and resource type. With the day rates they become the personnel cost of the cost plan. */
(() => {
const { L, h, ui, fmt, svg, num } = PM, D = PM.date;

PM.css("personal", `
.personal-top{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,8fr);gap:0 44px;margin-bottom:30px}
.personal-top .h2{margin-top:0}
.personal-sw{flex:none;width:9px;height:9px;margin:12px 2px 0 8px}
.personal-m{min-width:640px}
.personal-m th.r{width:10%}
.personal-cw{overflow-x:auto}
.personal-c{display:block;width:100%;min-width:460px;height:auto}
.personal-c text{font-size:11.5px;fill:var(--ink)}
.personal-c .q{font-size:11px;fill:var(--mute)}
.personal-c .b{font-weight:700}
.personal-c .gl{stroke:var(--line)}
.personal-c .ax{stroke:var(--ink);stroke-width:1.5}
.personal-c .s{stroke:var(--bg)}
.hoch .personal-top{grid-template-columns:minmax(0,1fr)}.hoch .personal-top>div+div{margin-top:24px}
@media screen and (max-width:860px){.personal-top{grid-template-columns:minmax(0,1fr)}.personal-top>div+div{margin-top:28px}}
@media print{.personal-top{grid-template-columns:minmax(0,5fr) minmax(0,8fr)}.personal-top>div+div{margin-top:0}.personal-c,.personal-m{min-width:0}}
`);

const pt = (it, id) => num(it.pt && it.pt[id]);
const col = i => PM.PALETTE[i % PM.PALETTE.length];
const day = (y, m) => Math.round(Date.UTC(y, m, 1) / 864e5);
const nice = v => { const e = 10 ** Math.floor(Math.log10(v)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };
/* calendar months the project touches: { a, b } first day and first day of the next month */
const months = sp => { const q = D.parts(D.toD(sp.s)), e = D.toD(sp.e), out = []; for (let m = q.m; day(q.y, m) <= e; m++) out.push({ a: day(q.y, m), b: day(q.y, m + 1), m: m % 12, y: q.y + Math.floor(m / 12) }); return out; };

PM.register({
  id: "personal", phb: "1.13", land: true,
  title: () => L("Projektpersonaleinsatzplan", "Staffing plan"),
  fill(P) { const a = PM.aps(P); return a.length ? a.filter(r => PM.costOf(r.it, P).pt > 0).length / a.length : 0; },
  stat: P => { const v = PM.costs(P).pt; return v ? { v: fmt.n(v), l: L("Personentage", "Person days") } : null; },

  sample(P, S) {
    const id = {};
    P.ressourcen = [["pl", 720], ["fm", 560], ["it", 640], ["hr", 520], ["ek", 520]].map(([k, satz]) => ({ id: id[k] = PM.uid(), name: S.R[k], satz }));
    const plan = {
      "1.1.2": { pl: 4, fm: 1, it: 1, hr: 1, ek: 1 }, "1.1.3": { pl: 16 }, "1.1.4": { pl: 8 }, "1.1.5": { pl: 3, fm: 1 },
      "1.2.1": { fm: 6, pl: 2, hr: 2 }, "1.2.2": { fm: 8, pl: 2 },
      "1.3.1": { fm: 6, hr: 3, it: 1 }, "1.3.2": { fm: 12, pl: 1 }, "1.3.3": { ek: 6, fm: 3 }, "1.3.4": { it: 10, fm: 1 },
      "1.4.1": { ek: 3, fm: 1 }, "1.4.2": { hr: 8, it: 2 }, "1.4.4": { hr: 8, it: 4, fm: 2 },
      "1.5.1": { hr: 3, ek: 1 }, "1.5.2": { fm: 4, pl: 1 }
    };
    for (const c in plan) { const it = S.code(c); if (!it) continue; it.pt = {}; for (const k in plan[c]) it.pt[id[k]] = plan[c][k]; }
  },

  render() {
    const P = PM.P, RES = PM.def(P, "ressourcen", []), rows = PM.wbs();
    const all = rows.filter(r => !r.kids), leaves = r => r.kids ? rows.slice(r.i + 1, r.end).filter(k => !k.kids) : [r];
    const sumRes = (list, id) => PM.sum(list, r => pt(r.it, id)), sumAll = list => PM.sum(RES, x => sumRes(list, x.id));
    const n1 = v => v ? fmt.n(v, 1) : "";

    const types = ui.table(RES, [
      { l: L("Ressourcenart", "Resource type"), t: "node", get: (r, i) => h("div.ind", h("i.personal-sw", { style: { background: col(i) } }), ui.text(r, "name", { single: true, ph: L("Rolle oder Qualifikation", "Role or skill"), label: L("Ressourcenart", "Resource type") })) },
      { k: "satz", l: L("Tagsatz (€)", "Day rate (€)"), t: "num", iw: "7ch", w: "24%" },
      { l: L("PT", "PD"), t: "calc", a: "r", w: "15%", calc: r => n1(sumRes(all, r.id)) },
      { l: L("Kosten (€)", "Cost (€)"), t: "calc", a: "r", w: "22%", calc: r => fmt.n(sumRes(all, r.id) * num(r.satz)) }
    ], { key: "res", addLabel: L("Ressourcenart", "Resource type"), empty: L("Noch keine Ressourcenarten", "No resource types yet"),
      add: () => ({ id: PM.uid(), name: "", satz: null }),
      onremove: r => P.items.forEach(it => { if (it.pt) delete it.pt[r.id]; }),
      foot: () => [h("td", L("Gesamtsumme", "Total")), h("td"), PM.live("td.r", () => fmt.n(sumAll(all), 1)), PM.live("td.r", () => fmt.eur(PM.costs().personal))] });
    if (!RES.length) return [ui.h2(L("Ressourcenarten", "Resource types")), types];

    /* histogram: each work package's days spread evenly over its duration, summed per calendar month */
    const chart = () => {
      const sp = PM.span(); if (!sp) return null;
      const mo = months(sp).map(q => ({ ...q, v: RES.map(() => 0) }));
      all.forEach(r => { const s = D.toD(r.it.s), e = D.toD(r.it.e) + 1; RES.forEach((x, i) => { const v = pt(r.it, x.id); if (v) mo.forEach(q => { q.v[i] += v * Math.max(0, Math.min(e, q.b) - Math.max(s, q.a)) / (e - s); }); }); });
      const W = 660, H = 250, x0 = 32, x1 = W - 122, y0 = 20, y1 = H - 24, tot = mo.map(q => PM.sum(q.v));
      const st = nice(Math.max(5, ...tot) / 5), top = st * Math.ceil(Math.max(1, ...tot) / st), y = v => y1 - (y1 - y0) * v / top;
      const slot = (x1 - x0) / mo.length, bw = Math.max(2, Math.min(slot - 4, 110)), every = Math.ceil(36 / slot);
      const g = svg("svg.personal-c", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Personentage je Monat", "Person days per month") });
      for (let v = st; v <= top; v += st) g.append(svg("line.gl", { x1: x0, x2: x1, y1: y(v), y2: y(v) }), svg("text.q", { x: x0 - 7, y: y(v) + 4, "text-anchor": "end" }, fmt.n(v)));
      mo.forEach((q, k) => {
        const cx = x0 + slot * (k + .5); let acc = 0;
        q.v.forEach((v, i) => { if (v <= 0) return; g.append(svg("rect.s", { x: cx - bw / 2, y: y(acc + v), width: bw, height: y(acc) - y(acc + v), fill: col(i) }, svg("title", D.months()[q.m] + " " + q.y + " · " + (RES[i].name || "–") + ": " + fmt.pt(v)))); acc += v; });
        if (tot[k] >= .05 && slot > 26) g.append(svg("text.b", { x: cx, y: y(tot[k]) - 5, "text-anchor": "middle" }, fmt.n(tot[k], 1)));
        if (k % every === 0) g.append(svg("text.q", { x: cx, y: H - 6, "text-anchor": "middle" }, D.months()[q.m] + (q.m === 0 || k === 0 ? " " + q.y : "")));
      });
      g.append(svg("line.ax", { x1: x0, x2: x1, y1, y2: y1 }));
      const r2 = v => Math.round(v * 100) / 100, high = Math.max(...tot), end = String.fromCharCode(65 + RES.length);
      g.chart = () => ({ cats: mo.map((q, k) => D.months()[q.m] + (q.m === 0 || k === 0 ? " " + q.y : "")), stacked: true, legend: "r", format: "General", step: st, max: high * 1.08 > top ? top + st : top, series: [
        ...RES.map((x, i) => ({ name: x.name || "–", color: col(i), type: "column", values: mo.map(q => r2(q.v[i])) })), { name: L("Summe", "Total"), type: "total", format: "0.0", values: mo.map(q => r2(PM.sum(q.v, r2))), sum: r => "SUM(B" + r + ":" + end + r + ")" }] });
      /* direct labels beside the last month, in stacking order */
      let acc = 0; const last = mo[mo.length - 1].v;
      const ls = RES.map((x, i) => { const at = y(acc + last[i] / 2); acc += last[i]; return { x, i, y: at }; }).reverse();
      ls.forEach((l, k) => { l.y = Math.max(l.y, k ? ls[k - 1].y + 15 : y0 + 4); });
      for (let k = ls.length - 1; k >= 0; k--) ls[k].y = Math.min(ls[k].y, k < ls.length - 1 ? ls[k + 1].y - 15 : y1 - 6);
      ls.forEach(l => g.append(svg("rect", { x: x1 + 12, y: l.y - 4.5, width: 9, height: 9, fill: col(l.i) }), svg("text", { x: x1 + 27, y: l.y + 4 }, PM.clip(l.x.name || "–", 16))));
      return g;
    };

    const shown = rows.filter(r => r.kind !== "ms" || PM.costOf(r.it).pt);
    const matrix = h("div.tbw", h("table.tb.personal-m",
      h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Phase / Arbeitspaket", "Phase / work package")), RES.map(x => PM.live("th.r", () => x.name || "–")), h("th.r", L("Summe PT", "Total PD")))),
      h("tbody", shown.map(r => {
        const ls = leaves(r), name = r.kids ? h("td.txt", { style: { paddingLeft: 8 + r.level * 18 + "px" } }, r.it.name || "–") : h("td", { style: { paddingLeft: r.level * 18 + "px" } }, ui.item(r));
        if (r.kids) return h("tr.grp.l" + Math.min(r.level, 3), h("td.code", r.code), name, RES.map(x => PM.live("td.r.calc", () => n1(sumRes(ls, x.id)))), PM.live("td.r.calc", () => n1(sumAll(ls))));
        const o = PM.def(r.it, "pt", {});
        return h("tr", h("td.code", r.code), name, RES.map(x => h("td.r", ui.num(o, x.id, { digits: 1, w: "6ch", label: r.code + " " + (x.name || "") }))), PM.live("td.r.calc", () => n1(sumAll(ls))));
      })),
      h("tfoot", h("tr", h("td", { colSpan: 2 }, L("Gesamtsumme", "Total")), RES.map(x => PM.live("td.r", () => fmt.n(sumRes(all, x.id), 1))), PM.live("td.r", () => fmt.n(sumAll(all), 1))))), ui.addItem("ap"));

    return [
      h("div.personal-top",
        h("div", ui.h2(L("Ressourcenarten", "Resource types")), types),
        h("div", ui.h2(L("Personentage je Monat", "Person days per month")), h("div.personal-cw", PM.live(chart)))),
      ui.h2(L("Personentage je Arbeitspaket", "Person days per work package")),
      matrix
    ];
  }
});
})();
