/* Nutzwertanalyse: options scored 0 to 10 against weighted criteria, to prepare a decision (which office, which mover). */
(() => {
const { L, h, ui, fmt, num } = PM;

PM.css("nutzwert", `
.nutzwert-tb th.nutzwert-o{padding:0 0 2px;min-width:132px}
.nutzwert-o>div{display:flex;align-items:flex-end;justify-content:flex-end}
.nutzwert-o .ed{flex:1;text-align:right;color:var(--ink);font-size:14px;font-weight:700}
.nutzwert-x{flex:none;border:0;background:transparent;width:22px;height:32px;padding:0;color:var(--mute);font-size:15px;line-height:1}
.nutzwert-x:hover{color:var(--red)}
th:not(:hover):not(:focus-within) .nutzwert-x{opacity:0}
@media(hover:none){th .nutzwert-x{opacity:.7!important}}
.nutzwert-tb td.nutzwert-c{text-align:right;white-space:nowrap}
.nutzwert-v{display:inline-block;width:5ch;padding-right:8px;font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}
.nutzwert-tb tfoot .mkd{margin-right:8px}
.nutzwert-tb tfoot tr+tr td{border-top:1px solid var(--line);font-weight:600}
.nutzwert-bars{display:grid;grid-template-columns:minmax(80px,max-content) minmax(0,1fr) 9ch;gap:9px 14px;align-items:center;margin-top:26px;font-size:14px}
.nutzwert-t{height:14px;border-left:1.5px solid var(--ink);background:var(--soft)}
.nutzwert-t i{display:block;height:100%;background:var(--ink)}
.nutzwert-n{font-weight:800;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.nutzwert-n .mkd{margin-right:8px}
`);

const data = P => {
  const N = PM.def(PM.def(P, "kit", {}), "nutzwert", {});
  PM.def(N, "frage", ""); PM.def(N, "kriterien", []); PM.def(N, "optionen", []);
  N.optionen.forEach(o => PM.def(o, "w", {}));
  return N;
};
const set = v => v != null && v !== "";
const wt = c => Math.max(0, num(c.gew));
const gsum = N => PM.sum(N.kriterien, wt);
/* weights are normalised, so the total stays on the 0 to 10 scale of the scores */
const part = (N, o, c) => { const g = gsum(N); return g ? num(o.w[c.id]) * wt(c) / g : 0; };
const total = (N, o) => PM.sum(N.kriterien, c => part(N, o, c));
const f2 = v => new Intl.NumberFormat(PM.lang === "de" ? "de-DE" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
const ranks = N => { const t = N.optionen.map(o => total(N, o)); return t.map(v => v > 0 ? 1 + t.filter(x => x > v + 1e-9).length : 0); };

PM.register({
  id: "nutzwert", land: true,
  title: () => L("Nutzwertanalyse", "Weighted decision matrix"),

  fill(P) {
    const N = (P.kit || {}).nutzwert || {}, ks = N.kriterien || [], os = (N.optionen || []).filter(o => o && o.w);
    return os.filter(o => ks.some(c => set(o.w[c.id]))).length >= 2 && ks.filter(c => os.some(o => set(o.w[c.id]))).length >= 2 ? 1 : 0;
  },

  sample(P, S) {
    const N = S.N, ks = [[N("Miete", "Rent"), 30], [N("Erreichbarkeit", "Accessibility"), 25], [N("Fläche und Zuschnitt", "Floor area and layout"), 20], [N("Ausbauaufwand", "Fit-out effort"), 15], [N("Verfügbarkeit", "Availability"), 10]]
      .map(([name, gew]) => ({ id: PM.uid(), name, gew }));
    const opt = (name, s) => ({ id: PM.uid(), name, w: Object.fromEntries(ks.map((c, i) => [c.id, s[i]])) });
    PM.def(P, "kit", {}).nutzwert = { frage: N("Welcher Standort?", "Which location?"), kriterien: ks, optionen: [
      opt(N("Standort A (Innenstadt)", "Location A (city centre)"), [4, 9, 6, 5, 7]),
      opt(N("Standort B (Gewerbepark)", "Location B (business park)"), [8, 5, 8, 7, 9]),
      opt(N("Standort C (Bestandsgebäude)", "Location C (existing building)"), [7, 7, 5, 3, 6])
    ] };
  },

  render() {
    const N = data(PM.P), C = N.kriterien, O = N.optionen;
    const addC = () => { C.push({ id: PM.uid(), name: "", gew: 1 }); PM.commit(); requestAnimationFrame(() => PM.focus(document.querySelector(".nutzwert-tb tbody tr:last-child .ed"))); };
    const addO = quiet => { O.push({ id: PM.uid(), name: L("Option ", "Option ") + String.fromCharCode(65 + O.length % 26), w: {} }); if (quiet !== true) PM.commit(); };
    const drop = (arr, x, text) => { arr.splice(arr.indexOf(x), 1); if (arr === C) O.forEach(o => delete o.w[x.id]); PM.commit(); PM.toast(text, L("Rückgängig", "Undo"), PM.undo); };
    const frage = ui.field(L("Entscheidungsfrage", "Decision"), ui.text(N, "frage", { single: true, ph: L("Was ist zu entscheiden?", "What is to be decided?") }));
    if (!C.length && !O.length) return [frage, ui.empty(L("Noch keine Kriterien und Optionen", "No criteria and options yet"), ui.btn(L("Matrix anlegen", "Start a matrix"), () => { for (let i = 0; i < 3; i++) C.push({ id: PM.uid(), name: "", gew: 1 }); addO(true); addO(true); PM.commit(); }))];

    const best = (i, text) => ranks(N)[i] === 1 ? [h("span.mkd"), text] : text;
    const table = h("table.tb.nutzwert-tb", { style: { minWidth: 330 + O.length * 132 + "px" } },
      h("thead", h("tr", h("th", L("Kriterium", "Criterion")), h("th.r", L("Gewicht", "Weight")), h("th.r", L("Anteil", "Share")),
        O.map(o => h("th.nutzwert-o", h("div", ui.text(o, "name", { single: true, ph: L("Option", "Option"), label: L("Option", "Option") }),
          h("button.nutzwert-x.np", { type: "button", title: L("Option löschen", "Delete option"), "aria-label": L("Option löschen", "Delete option"), onclick: () => drop(O, o, L("Option gelöscht", "Option deleted")) }, "×")))),
        h("th.np"))),
      h("tbody", C.map(c => h("tr",
        h("td", ui.text(c, "name", { single: true, ph: L("Kriterium", "Criterion"), label: L("Kriterium", "Criterion") })),
        h("td.r", ui.num(c, "gew", { w: "6ch", min: 0, label: L("Gewicht", "Weight") })),
        PM.live("td.r.calc.mute", () => { const g = gsum(N); return g ? fmt.pct(wt(c) / g * 100) : ""; }),
        O.map(o => h("td.nutzwert-c", ui.num(o.w, c.id, { w: "5ch", min: 0, max: 10, ph: "–", label: (o.name || L("Option", "Option")) + ", " + (c.name || L("Kriterium", "Criterion")) }),
          PM.live("span.nutzwert-v", () => set(o.w[c.id]) ? f2(part(N, o, c)) : ""))),
        h("td.rc.np", h("button.x", { type: "button", title: L("Kriterium löschen", "Delete criterion"), "aria-label": L("Kriterium löschen", "Delete criterion"), onclick: () => drop(C, c, L("Kriterium gelöscht", "Criterion deleted")) }, "×"))))),
      h("tfoot",
        h("tr", h("td", L("Nutzwert", "Weighted total")), PM.live("td.r", () => fmt.n(gsum(N), 1)), h("td"),
          O.map((o, i) => PM.live("td.r", () => best(i, f2(total(N, o))))), h("td.np")),
        h("tr", h("td", L("Rang", "Rank")), h("td"), h("td"), O.map((o, i) => PM.live("td.r", () => ranks(N)[i] || "–")), h("td.np"))));

    const bars = PM.live("div.nutzwert-bars", () => O.flatMap((o, i) => { const t = total(N, o); return [
      h("div", o.name || "–"),
      h("div.nutzwert-t", h("i", { style: { width: Math.min(100, t * 10) + "%" } })),
      h("div.nutzwert-n", best(i, f2(t)))]; }));
    if (O.length) bars.chart = () => ({ cats: O.map(o => o.name || "–"), max: 10, format: "0.00", series: [{ name: L("Nutzwert", "Weighted total"), color: "#111111", type: "bar", labels: true, values: O.map(o => Math.round(total(N, o) * 100) / 100) }] });
    return [
      frage,
      h("div.tbw", { style: { marginTop: "20px" } }, table),
      h("div.np", h("button.add", { type: "button", onclick: addC }, "+ " + L("Kriterium", "Criterion")), h("button.add", { type: "button", onclick: addO }, "+ " + L("Option", "Option"))),
      bars
    ];
  }
});
})();
