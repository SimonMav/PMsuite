/* Projektauftrag: the agreement between project owner and project manager, built from the project boundaries
   (time, content, people). Goals, team and phases are the same data the other plans use. */
(() => {
const { L, h, ui, fmt } = PM;

PM.register({
  id: "auftrag", phb: "1.1",
  title: () => L("Projektauftrag", "Project charter"),

  fill(P) {
    const a = P.auftrag || {}, z = PM.ziele(P), r = a.res || {};
    const has = [a.startEvent, a.startDate, a.endEvent, a.endDate, z.haupt.some(x => x.text), z.nicht.some(x => x.text), P.ag, P.pl, PM.num(r.personal) + PM.num(r.material) + PM.num(r.fremd) + PM.num(r.sonst) > 0];
    return has.filter(Boolean).length / has.length;
  },

  sample(P, S) {
    const N = S.N;
    P.auftrag = {
      startEvent: N("Umzug in der Geschäftsführung beschlossen", "Move approved by management"), startDate: S.D(0),
      endEvent: N("Alle Arbeitsplätze am neuen Standort sind in Betrieb", "All workplaces at the new site are in use"), endDate: S.D(88),
      endEventFormal: N("Projektabschlussbericht abgenommen", "Closing report accepted"), endDateFormal: S.D(95),
      res: { pt: 136, personal: 82500, material: 38000, fremd: 49000, sonst: 2500 }, signed: S.D(4)
    };
    const z = PM.ziele(P), id = () => PM.uid();
    z.haupt = [
      { id: id(), text: N("Der neue Standort ist bezogen, alle Arbeitsplätze sind eingerichtet", "The new site is occupied and every workplace is set up") },
      { id: id(), text: N("Der Betrieb ist höchstens einen Arbeitstag unterbrochen", "Operations are interrupted for one working day at most") },
      { id: id(), text: N("Die alten Räume sind mängelfrei übergeben", "The old premises are handed over without defects") },
      { id: id(), text: N("Das Budget ist eingehalten", "The budget is met") }
    ];
    z.nicht = [
      { id: id(), text: N("Neue Büromöbel für alle Arbeitsplätze", "New furniture for every workplace") },
      { id: id(), text: N("Umstellung der IT-Systeme", "Migration of IT systems") },
      { id: id(), text: N("Änderung der Aufbauorganisation", "Changes to the line organisation") }
    ];
    const o = PM.org(P);
    o.team = [S.R.fm, S.R.it, S.R.hr, S.R.ek].map(t => ({ id: id(), title: t, name: "", tasks: "" }));
  },

  render() {
    const P = PM.P, A = PM.def(P, "auftrag", {}), R = PM.def(A, "res", {}), Z = PM.ziele(), O = PM.org();
    const sp = PM.span();
    /* hint when the charter date differs from the schedule */
    const drift = (key, plan) => PM.live("span.drift.np", () => plan && A[key] && A[key] !== plan ? L("Terminplan: ", "Schedule: ") + fmt.d(plan) : "");
    const ev = (label, key, dateKey, dateLabel, plan) => h("div.aev",
      ui.field(label, ui.text(A, key, { ph: "…" })),
      ui.field(dateLabel, [ui.date(A, dateKey), drift(dateKey, plan)], { cls: "adate" }));

    const plan = () => PM.costs();
    const resRow = (label, key, withPt) => h("tr",
      h("td.txt", label),
      h("td.r", withPt ? ui.num(R, "pt", { digits: 1, w: "6ch", label: L("Personentage", "Person days") }) : null),
      h("td.r", ui.num(R, key, { w: "9ch", label })),
      PM.live("td.r.calc.mute.np", () => { const c = plan(); return c.total ? (withPt ? fmt.n(c.pt, 1) + " " + L("PT", "PD") + " · " : "") + fmt.eur(c[key]) : ""; }));
    const sumR = () => PM.num(R.personal) + PM.num(R.material) + PM.num(R.fremd) + PM.num(R.sonst);

    const sig = (role, name) => h("div.sig", h("div.sigl"), h("div", PM.live(() => name() || " ")), h("div.lab", role));

    return [
      ui.h2(L("Zeitliche Abgrenzung", "Time")),
      ev(L("Projektstartereignis", "Start event"), "startEvent", "startDate", L("Projektstarttermin", "Start date"), sp && sp.s),
      ev(L("Inhaltliches Projektendereignis", "End event (content)"), "endEvent", "endDate", L("Projektendtermin", "End date"), null),
      ev(L("Formales Projektendereignis", "End event (formal)"), "endEventFormal", "endDateFormal", L("Projektendtermin", "End date"), sp && sp.e),

      ui.h2(L("Sachliche Abgrenzung", "Content")),
      h("div.g2",
        h("div", h("div.lab", L("Projektziele, Ergebnisse", "Goals, deliverables")), ui.list(Z.haupt, { key: "text", ph: L("Was liegt am Ende vor?", "What exists at the end?") })),
        h("div", h("div.lab", L("Nicht-Projektziele", "Non-goals")), ui.list(Z.nicht, { key: "text", cls: "no", ph: L("Was gehört nicht dazu?", "What is out of scope?") }))),
      h("div.g2.asp",
        h("div", h("div.lab", L("Projektphasen", "Phases")), h("ul.bl", PM.phases().map(r => h("li", ui.item(r, { phase: true })))), ui.addItem("phase")),
        h("div", h("div.lab", L("Projektressourcen und -kosten", "Resources and costs")),
          h("table.tb.ares",
            h("thead", h("tr", h("th", L("Art", "Type")), h("th.r", L("PT", "PD")), h("th.r", "€"), h("th.r.np", L("laut Planung", "as planned")))),
            h("tbody", resRow(L("Personal", "Staff"), "personal", true), resRow(L("Material", "Material"), "material"), resRow(L("Fremdleistungen", "External services"), "fremd"), resRow(L("Sonstige", "Other"), "sonst")),
            h("tfoot", h("tr", h("td", L("Gesamtsumme", "Total")), h("td"), PM.live("td.r", () => fmt.eur(sumR())), PM.live("td.r.mute.np", () => { const c = plan(); return c.total ? fmt.eur(c.total) : ""; })))))),

      ui.h2(L("Soziale Abgrenzung", "People")),
      h("div.g3",
        ui.field(L("Projektauftraggeber:in", "Project owner"), ui.text(P, "ag", { single: true, ph: "–" })),
        ui.field(L("Projektleiter:in", "Project manager"), ui.text(P, "pl", { single: true, ph: "–" })),
        h("div", h("div.lab", L("Projektteam", "Project team")), ui.list(O.team, { key: "title", make: () => ({ id: PM.uid(), title: "", name: "", tasks: "" }), ph: L("Rolle oder Name", "Role or name") }))),

      h("div.sigs",
        sig(L("Projektauftraggeber:in", "Project owner"), () => P.ag),
        sig(L("Projektleiter:in", "Project manager"), () => P.pl),
        h("div.sig.sigd", ui.date(A, "signed"), h("div.lab", L("Datum", "Date"))))
    ];
  }
});
})();
