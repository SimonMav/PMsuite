/* Dreipunktschätzung: optimistic, realistic and pessimistic values per position give an expected value and its spread. */
(() => {
const { L, h, ui, fmt, svg, num } = PM;

PM.css("schaetzung", `
.schaetzung-tb{min-width:600px}
.schaetzung-tb td.schaetzung-b{padding:5px 8px;vertical-align:middle}
.schaetzung-tb td.schaetzung-b svg{display:block;width:150px;height:22px}
.schaetzung-l{stroke:var(--ink);stroke-width:1.5}
.schaetzung-e{fill:var(--ink)}
.schaetzung-bad{color:var(--red)}
.schaetzung-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:18px 28px;margin-top:22px}
.schaetzung-figs .big{font-size:38px;white-space:nowrap}
.schaetzung-figs .lab{margin-top:7px}
@media print{.schaetzung-tb{min-width:0}}
`);

const UNITS = () => [["PT", L("PT", "PD")], ["€", "€"], ["Tage", L("Tage", "Days")]];
const data = P => {
  const S = PM.def(PM.def(P, "kit", {}), "schaetzung", {});
  if (!UNITS().some(u => u[0] === S.einheit)) S.einheit = "PT";
  PM.def(S, "zeilen", []);
  return S;
};
const set = v => v != null && v !== "";
const full = z => set(z.o) && set(z.r) && set(z.p);
const exp = z => (num(z.o) + 4 * num(z.r) + num(z.p)) / 6;
const sd = z => Math.abs(num(z.p) - num(z.o)) / 6;
const fx = (v, d) => new Intl.NumberFormat(PM.lang === "de" ? "de-DE" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const row = (name, o, r, p) => ({ id: PM.uid(), name: name || "", o: o ?? null, r: r ?? null, p: p ?? null });

PM.register({
  id: "schaetzung",
  title: () => L("Dreipunktschätzung", "Three-point estimate"),

  fill(P) { const z = ((P.kit || {}).schaetzung || {}).zeilen; return Array.isArray(z) && z.some(full) ? 1 : 0; },

  sample(P, S) {
    const nm = c => S.code(c).name;
    PM.def(P, "kit", {}).schaetzung = { einheit: "PT", zeilen: [
      row(nm("1.3.1"), 6, 8, 14), row(nm("1.3.2"), 10, 14, 24), row(nm("1.3.3"), 4, 6, 10), row(nm("1.3.4"), 8, 12, 20), row(nm("1.4.2"), 12, 16, 26)
    ] };
  },

  render(ctx) {
    const S = data(PM.P), Z = S.zeilen, eur = S.einheit === "€", dg = eur ? 0 : 1, ds = eur ? 0 : 2;
    const unit = UNITS().find(u => u[0] === S.einheit)[1], f = v => fx(v, dg);
    const done = () => Z.filter(full);
    const tot = () => { const d = done(); return { n: d.length, e: PM.sum(d, exp), s: Math.sqrt(PM.sum(d, z => sd(z) ** 2)) }; };

    /* range of one row on the scale shared by all rows: line O to P, tick at R, dot at E */
    const bar = z => {
      if (!full(z)) return null;
      const max = Math.max(1e-9, ...done().map(q => Math.max(num(q.o), num(q.r), num(q.p)))), x = v => 5 + 140 * Math.max(0, Math.min(1, num(v) / max));
      const a = x(Math.min(num(z.o), num(z.p))), b = x(Math.max(num(z.o), num(z.p)));
      return svg("svg", { viewBox: "0 0 150 22", role: "img", "aria-label": f(z.o) + " – " + f(z.p) },
        svg("path.schaetzung-l", { fill: "none", d: "M" + a + " 7V15M" + b + " 7V15M" + a + " 11H" + b + "M" + x(z.r) + " 5V17" }),
        svg("circle.schaetzung-e", { cx: x(exp(z)), cy: 11, r: 3.5 }));
    };
    const fig = (label, fn) => h("div", PM.live("div.big", () => { const t = tot(); return !t.n ? "–" : eur ? "€ " + fn(t) : [fn(t), h("small", unit)]; }), h("div.lab", label));
    const range = k => t => f(t.e - k * t.s) + " – " + f(t.e + k * t.s);
    const fromAps = () => PM.commit(() => PM.aps().forEach(r => Z.push(row(r.it.name))));

    ctx.bar(h("span.lab", L("Einheit", "Unit")), ui.seg(S, "einheit", UNITS(), { commit: true, label: L("Einheit", "Unit") }));
    const col = (k, title) => ({ k, t: "num", l: k.toUpperCase(), title, w: "70px", iw: "100%", o: { digits: dg, min: 0, label: title } });
    return [
      ui.table(Z, [
        { k: "name", t: "line", l: L("Arbeitspaket / Position", "Work package / item"), ph: L("Bezeichnung", "Name") },
        col("o", L("optimistisch", "optimistic")), col("r", L("realistisch", "realistic")), col("p", L("pessimistisch", "pessimistic")),
        { t: "calc", a: "r", l: "E", title: L("Erwartungswert", "Expected value"), w: "70px", calc: z => !full(z) ? "" : num(z.o) <= num(z.r) && num(z.r) <= num(z.p) ? f(exp(z)) : h("span.schaetzung-bad", { title: "O ≤ R ≤ P" }, f(exp(z))) },
        { t: "calc", a: "r", l: "σ", title: L("Standardabweichung", "Standard deviation"), w: "62px", calc: z => full(z) ? fx(sd(z), ds) : "" },
        { t: "node", l: L("Spanne", "Range"), w: "166px", cls: "schaetzung-b", get: z => PM.live(() => bar(z)) }
      ], {
        cls: "schaetzung-tb", key: "schaetzung", addLabel: L("Position", "Item"), add: () => row(),
        empty: PM.aps().length ? ui.btn(L("Arbeitspakete übernehmen", "Insert work packages"), fromAps, { q: true, sm: true }) : L("Noch keine Positionen", "No items yet"),
        foot: () => [h("td", L("Summe", "Total") + " (" + unit + ")"),
          ...["o", "r", "p"].map(k => PM.live("td.r", () => fmt.n(PM.sum(Z, z => z[k]), dg))),
          PM.live("td.r", () => f(tot().e)), PM.live("td.r", () => fx(tot().s, ds)), h("td")]
      }),
      h("p.note", L("O optimistisch · R realistisch · P pessimistisch · E = (O + 4R + P) / 6 · σ = (P − O) / 6", "O optimistic · R realistic · P pessimistic · E = (O + 4R + P) / 6 · σ = (P − O) / 6")),
      h("div.schaetzung-figs",
        fig(L("Erwartungswert E", "Expected value E"), t => f(t.e)),
        fig(L("E ± σ, rund 68 %", "E ± σ, about 68 %"), range(1)),
        fig(L("E ± 2σ, rund 95 %", "E ± 2σ, about 95 %"), range(2)))
    ];
  }
});
})();
