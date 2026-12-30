/* Sachlicher Kontext: how the project serves the company's goals and how it relates to other projects and tasks. */
(() => {
const { L, h, ui } = PM;
const has = v => !!String(v || "").trim();

PM.css("sachkontext", `
.sachkontext-t{min-width:720px}
.sachkontext-rel{display:flex;align-items:flex-start}
.sachkontext-rel .ed{flex:1}
.sachkontext-art{flex:none;margin:4px 0 0 8px}
.sachkontext-art button{min-width:25px;padding:2px 6px}
.sachkontext-t .sl,.sachkontext-t .dt{width:100%}
.hoch .sachkontext-t{table-layout:fixed}
.hoch .sachkontext-t col:nth-child(1){width:136px!important}.hoch .sachkontext-t col:nth-child(2){width:156px!important}.hoch .sachkontext-t col:nth-child(4){width:92px!important}
.hoch .sachkontext-t col:nth-child(5){width:84px!important}.hoch .sachkontext-t col:nth-child(6){width:56px!important}
.sachkontext-pc{display:none;padding:6px 8px;font-variant-numeric:tabular-nums}
@media print{
  .sachkontext-t{min-width:0}
  .sachkontext-art{border:0;margin:6px 0 0 8px}
  .sachkontext-art button{display:none;border:0!important;min-height:0;min-width:0;padding:0;font-weight:800}
  .sachkontext-art button[aria-pressed=true]{display:block;background:transparent;color:var(--ink)}
  .sachkontext-t td .sl,.sachkontext-t .sl+.dtp{display:none}.sachkontext-pc{display:block}
}
`);

PM.register({
  id: "sachkontext", phb: "1.5", land: true,
  title: () => L("Sachlicher Kontext", "Related projects and strategy"),

  fill(P) {
    const z = P.sachkontext || {};
    return ((Array.isArray(z.strategie) && z.strategie.some(has) ? 1 : 0) + (Array.isArray(z.bezug) && z.bezug.some(x => x && has(x.name)) ? 1 : 0)) / 2;
  },

  sample(P, S) {
    const N = S.N, R = S.R, psp = c => (S.code(c) || {}).id || "";
    const row = (name, art, beziehung, massnahme, wer, day, code) => ({ id: PM.uid(), name, art, beziehung, massnahme, wer, wann: S.D(day), psp: psp(code) });
    P.sachkontext = {
      strategie: [
        N("Wachstum: Fläche für rund 30 % mehr Mitarbeiter:innen in den nächsten drei Jahren", "Growth: space for about 30 % more staff over the next three years"),
        N("Arbeitgeberattraktivität: zeitgemäße Arbeitsplätze mit guter öffentlicher Anbindung", "Employer appeal: up-to-date workplaces with good public transport"),
        N("Kosten: Miet- und Betriebskosten je Arbeitsplatz sinken gegenüber dem alten Standort", "Costs: rent and running costs per workplace fall compared with the old site")
      ],
      bezug: [
        row(N("ERP-Einführung (Projekt)", "ERP rollout (project)"), "-",
          N("Konkurriert in den Wochen vor dem Umzug um die Kapazität der IT", "Competes for IT capacity in the weeks before the move"),
          N("Go-live mit der ERP-Projektleitung abstimmen, in der Umzugswoche keine ERP-Änderungen", "Agree the go-live with the ERP project manager, no ERP changes in the week of the move"), R.it, 21, "1.3.4"),
        row(N("Recruiting-Welle Vertrieb (Aufgabe Personal)", "Sales hiring wave (HR task)"), "~",
          N("Neue Mitarbeiter:innen beginnen rund um den Umzugstermin und brauchen Arbeitsplätze", "New staff start around the moving date and need workplaces"),
          N("Eintrittstermine und Anzahl in den Belegungsplan übernehmen", "Take starting dates and headcount into the seating plan"), R.hr, 30, "1.3.1"),
        row(N("Mietende alter Standort (Vertrag)", "Lease end at the old site (contract)"), "-",
          N("Fixer Rückgabetermin, jeder Verzug kostet eine weitere Monatsmiete", "Fixed return date, any delay costs another month's rent"),
          N("Übergabetermin schriftlich fixieren, zwei Wochen Puffer vor Mietende halten", "Fix the handover date in writing, keep two weeks of buffer before the lease ends"), R.fm, 14, "1.5.2"),
        row(N("Marken-Relaunch (Projekt Marketing)", "Brand relaunch (marketing project)"), "+",
          N("Beschilderung und Drucksorten mit neuer Adresse entstehen gleich im neuen Design", "Signage and stationery with the new address are produced in the new design straight away"),
          N("Beschilderung erst nach Freigabe des neuen Designs bestellen", "Order signage only once the new design is approved"), R.ek, 49, "1.5.1")
      ]
    };
  },

  render() {
    const P = PM.P, Z = PM.def(P, "sachkontext", {}), strat = PM.def(Z, "strategie", []), bezug = PM.def(Z, "bezug", []);
    const rel = row => h("div.sachkontext-rel",
      ui.seg(row, "art", [["+", "+", L("synergetisch", "synergetic")], ["~", "~", L("neutral", "neutral")], ["-", "–", L("konfliktär", "conflicting")]], { cls: "sm.sachkontext-art", label: L("Art der Beziehung", "Kind of relation") }),
      ui.text(row, "beziehung", { label: L("Beziehung", "Relation") }));
    /* the select shows code and name on screen, the print shows the code alone */
    const psp = row => [ui.psp(row, "psp", { label: L("PSP-Code", "WBS code") }), PM.live("div.sachkontext-pc", () => PM.codeOf(row.psp))];

    return [
      ui.h2(L("Zusammenhang mit den Unternehmenszielen", "Link to the company's goals")),
      ui.list(strat, { ph: L("Welche Unternehmensziele unterstützt das Projekt?", "Which company goals does the project support?"), label: L("Unternehmensziel", "Company goal") }),

      ui.h2(L("Beziehungen zu anderen Projekten und Aufgaben", "Relations to other projects and tasks")),
      ui.table(bezug, [
        { k: "name", l: L("Programm / Projekt / Aufgabe", "Programme / project / task"), w: "17%" },
        { t: "node", l: L("Beziehung", "Relation"), w: "29%", get: rel },
        { k: "massnahme", l: L("Maßnahmen", "Measures") },
        { k: "wer", l: L("Wer", "Who"), t: "who", w: "112px" },
        { k: "wann", l: L("Wann", "When"), t: "date", w: "112px" },
        { t: "node", l: L("PSP-Code", "WBS code"), w: "128px", get: psp }
      ], { add: () => ({ id: PM.uid(), name: "", art: "~", beziehung: "", massnahme: "", wer: "", wann: "", psp: "" }), addLabel: L("Beziehung", "Relation"), key: "sachkontext", cls: "sachkontext-t",
        empty: L("Noch keine Beziehungen", "No relations yet") })
    ];
  }
});
})();
