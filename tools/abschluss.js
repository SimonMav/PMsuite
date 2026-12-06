/* Projektabschlussbericht: results, goal achievement, dates and costs against the charter, reflection per phase
   and of the stakeholder relations, remaining work and the agreements for the time after the project. */
(() => {
const { L, h, ui, fmt } = PM, D = PM.date;

PM.css("abschluss", `
.abschluss-z{min-width:560px}
.abschluss-z td:first-child{width:44%}
.abschluss-k{font-size:12.5px;margin-top:-4px;padding:0 8px 6px}
@media print{.abschluss-z tbody tr:has(td:first-child>.ed:empty){display:none}}
.abschluss-a{padding:5px 12px 5px 8px!important;white-space:nowrap;width:1%}
.abschluss-a .live{display:inline-block;min-width:13ch;margin-left:9px;font-size:12.5px;color:var(--mute);vertical-align:middle}
.abschluss-v{min-width:520px}
.abschluss-v th:first-child{width:28%}
.abschluss-v td{vertical-align:top}
.abschluss-v td.calc a{text-decoration:none}
.abschluss-v td.calc a:hover{text-decoration:underline;text-underline-offset:3px}
.abschluss-d{font-size:12.5px;color:var(--mute);font-variant-numeric:tabular-nums}
.abschluss-d.over{color:var(--red)}
.abschluss-dc{padding:0 8px 6px}
.abschluss-p th:first-child{white-space:nowrap}
.abschluss-pn{width:30%}
.abschluss-pn .ed{font-weight:700}
.abschluss-v td.r>.dt{width:auto}
.abschluss-n{margin-top:0}
.abschluss-n .h2{margin-top:30px}
.abschluss-s{grid-template-columns:1fr 1fr}
@media screen and (max-width:620px){.abschluss-s{grid-template-columns:1fr}}
`);

const goals = P => { const z = PM.ziele(P); return [...z.haupt.map(g => [g, 0]), ...z.zusatz.map(g => [g, 1])].filter(([g]) => g && g.id && g.text); };

PM.register({
  id: "abschluss",
  title: () => L("Projektabschlussbericht", "Closing report"),

  fill(P) {
    const gs = goals(P), z = (P.abschluss || {}).ziel || {};
    return gs.length ? gs.filter(([g]) => (z[g.id] || {}).grad).length / gs.length : 0;
  },

  /* the example project has not ended: only the results it is expected to deliver */
  sample(P, S) {
    const N = S.N;
    P.abschluss = { ergebnis: [
      N("Neuer Standort bezogen, alle Arbeitsplätze in Betrieb", "New site occupied, every workplace in use"),
      N("Alte Räume mängelfrei an die Vermieter:in übergeben", "Old premises handed back to the landlord without defects")
    ], ziel: {}, phase: {}, umwelt: [], rest: [], nach: [], istKosten: null };
  },

  render() {
    const P = PM.P, A = PM.def(P, "abschluss", {});
    ["ergebnis", "umwelt", "rest", "nach"].forEach(k => PM.def(A, k, []));
    PM.def(A, "ziel", {}); PM.def(A, "phase", {});
    if (typeof A.istKosten !== "number") A.istKosten = null;
    PM.def(A, "istEnde", "");

    /* goal achievement: the entry for a goal is created with the first mark or remark */
    const of = id => ({
      get grad() { return (A.ziel[id] || {}).grad || ""; }, set grad(v) { (A.ziel[id] = A.ziel[id] || { grad: "", text: "" }).grad = v; },
      get text() { return (A.ziel[id] || {}).text || ""; }, set text(v) { (A.ziel[id] = A.ziel[id] || { grad: "", text: "" }).text = v; }
    });
    const GRAD = [["g", L("erreicht", "achieved")], ["y", L("teilweise erreicht", "partly achieved")], ["r", L("nicht erreicht", "not achieved")]];
    /* every goal is listed and can be worded here; goals without text stay off the paper */
    const Z = PM.ziele(), gs = [...Z.haupt.map(g => [g, 0]), ...Z.zusatz.map(g => [g, 1])].filter(([g]) => g && typeof g === "object");
    gs.forEach(([g]) => { if (!g.id) g.id = PM.uid(); });
    const mixed = gs.some(x => x[1] && x[0].text) && gs.some(x => !x[1]);
    const addGoal = () => { const g = { id: PM.uid(), text: "", kpi: "" }; Z.haupt.push(g); PM.commit(); requestAnimationFrame(() => PM.focus(document.querySelector('.abschluss-z tr[data-g="' + g.id + '"] .ed'))); };
    const goalRow = ([g]) => {
      const o = of(g.id), amp = ui.ampel(o, "grad", { toggle: true, label: L("Zielerreichung", "Goal achievement") });
      [...amp.children].forEach((b, i) => { b.title = GRAD[i][1]; b.setAttribute("aria-label", GRAD[i][1]); });
      return h("tr", { "data-g": g.id },
        h("td", ui.text(g, "text", { ph: L("Projektziel", "Goal"), label: L("Projektziel", "Goal") }), g.kpi ? h("div.mute.abschluss-k", g.kpi) : null),
        h("td.abschluss-a", amp, PM.live(() => (GRAD.find(x => x[0] === o.grad) || [])[1] || "")),
        h("td", ui.text(o, "text", { ph: "…", label: L("Anmerkung", "Remark") })));
    };
    const group = (extra, label) => { const rows = gs.filter(x => x[1] === extra); return rows.length ? [mixed ? h("tr.grp", h("td.txt", { colSpan: 3 }, label)) : null, rows.map(goalRow)] : null; };

    /* dates and costs: charter against plan against actual */
    const charterEnd = () => { const a = P.auftrag || {}; return D.isISO(a.endDateFormal) ? a.endDateFormal : ""; };
    const budget = () => { const r = (P.auftrag || {}).res || {}; return PM.num(r.personal) + PM.num(r.material) + PM.num(r.fremd) + PM.num(r.sonst); };
    const days = n => fmt.n(n) + " " + L(n === 1 ? "Tag" : "Tage", n === 1 ? "day" : "days");
    const delta = (d, show) => h("div.abschluss-d" + (d > 0 ? ".over" : ""), (d > 0 ? "+ " : d < 0 ? "− " : "± ") + show(Math.abs(d)));
    const compare = h("div.tbw", h("table.tb.abschluss-v",
      h("thead", h("tr", h("th"), h("th.r", L("Projektauftrag", "Charter")), h("th.r", L("Planung", "Plan")), h("th.r", L("Ist", "Actual")))),
      h("tbody",
        h("tr", h("td.txt", L("Projektendtermin", "Project end date")),
          PM.live("td.r.calc", () => fmt.d(charterEnd()) || "–"),
          PM.live("td.r.calc", () => { const sp = PM.span(), c = charterEnd(); return sp ? [fmt.d(sp.e), c ? delta(D.diff(c, sp.e), days) : ""] : "–"; }),
          /* the actual end is entered here; while it is empty, the actual date of the last milestone stands in */
          h("td.r", ui.date(A, "istEnde", { label: L("Ist-Endtermin", "Actual end date") }),
            PM.live("div.abschluss-dc", () => {
              const ms = PM.milestones(), m = ms[ms.length - 1], msIst = m && D.isISO(m.it.ist) ? m.it.ist : "", ist = D.isISO(A.istEnde) ? A.istEnde : msIst, base = charterEnd() || (PM.span() || {}).e;
              return [!A.istEnde && msIst ? h("a", { href: "#/meilensteine", title: m.name }, fmt.d(msIst)) : null, ist && base ? delta(D.diff(base, ist), days) : null];
            }))),
        h("tr", h("td.txt", L("Projektkosten in €", "Project costs in €")),
          PM.live("td.r.calc", () => budget() ? fmt.n(budget()) : "–"),
          PM.live("td.r.calc", () => { const c = PM.costs().total, b = budget(); return c ? [fmt.n(c), b ? delta(c - b, fmt.n) : ""] : "–"; }),
          h("td.r", ui.num(A, "istKosten", { w: "10ch", min: 0, ph: "–", label: L("Istkosten", "Actual costs") }),
            PM.live("div.abschluss-dc", () => { const base = budget() || PM.costs().total; return A.istKosten != null && base ? delta(A.istKosten - base, fmt.n) : null; }))))));

    const phases = PM.phases();
    const sig = (role, name) => h("div.sig", h("div.sigl"), h("div", PM.live(() => name() || " ")), h("div.lab", role));

    return [
      ui.h2(L("Projektergebnisse", "Project results")),
      ui.list(A.ergebnis, { ph: L("Was liegt am Ende vor?", "What exists at the end?") }),

      ui.h2(L("Zielerreichung", "Goal achievement")),
      h("div.tbw", h("table.tb.abschluss-z",
        h("thead", h("tr", h("th", L("Projektziel", "Goal")), h("th", L("Erreicht", "Achieved")), h("th", L("Anmerkung", "Remark")))),
        h("tbody", group(0, L("Hauptziele", "Main goals")), group(1, L("Zusatzziele", "Additional goals")))),
        h("button.add.np", { type: "button", onclick: addGoal }, "+ " + L("Projektziel", "Goal"))),

      ui.h2(L("Termine und Kosten", "Dates and costs")),
      compare,

      ui.h2(L("Reflexion je Phase", "Reflection by phase")),
      h("div.tbw", h("table.tb.abschluss-p",
        h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Phase", "Phase")), h("th", L("Reflexion", "Reflection")))),
        h("tbody", phases.map(r => h("tr", h("td.code", r.code), h("td.abschluss-pn", ui.item(r, { phase: true })), h("td", ui.text(A.phase, r.id, { ph: "…", label: L("Reflexion", "Reflection") })))))),
        ui.addItem("phase")),

      ui.h2(L("Projektumwelten", "Stakeholder relations")),
      ui.list(A.umwelt, { ph: L("Wie haben sich die Beziehungen entwickelt?", "How did the relations develop?") }),

      h("div.g2.abschluss-n",
        h("div", ui.h2(L("Restarbeiten", "Remaining work")), ui.list(A.rest, { ph: L("Was ist noch offen, wer erledigt es?", "What is still open, who takes it on?") })),
        h("div", ui.h2(L("Vereinbarungen für die Nachprojektphase", "Agreements for the post-project phase")), ui.list(A.nach, { ph: L("Was gilt nach dem Projektende?", "What applies after the project ends?") }))),

      h("div.sigs.abschluss-s",
        sig(L("Projektauftraggeber:in", "Project owner"), () => P.ag),
        sig(L("Projektleiter:in", "Project manager"), () => P.pl))
    ];
  }
});
})();
