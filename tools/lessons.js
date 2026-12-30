/* Lessons Learned: what went well, what did not, and what the next project should do differently, by phase or topic. */
(() => {
const { L, h, ui } = PM;

PM.css("lessons", `
.lessons-t{min-width:780px}
.lessons-t td:first-child :is(.who,.dtp){font-weight:700}
@media print{.lessons-t{min-width:0}}
`);

const used = r => r && (r.thema || r.gut || r.schlecht || r.empfehlung);

PM.register({
  id: "lessons", land: true,
  title: () => L("Lessons Learned", "Lessons learned"),
  fill: P => Math.min(1, (Array.isArray(P.lessons) ? P.lessons.filter(used).length : 0) / 3),

  sample(P, S) {
    const N = S.N, row = (thema, gut, schlecht, empfehlung) => ({ id: PM.uid(), thema, gut, schlecht, empfehlung });
    P.lessons = [
      row(N("Projektumwelten", "Stakeholders"),
        N("Der Betriebsrat war ab dem Projektstart-Workshop eingebunden und hat die Standortkriterien mitgetragen", "The works council took part from the project start workshop and backed the criteria for the new site"),
        N("Die Abteilungsleitungen haben ihre Wünsche zum Flächenbedarf erst nach der ersten Abstimmung gemeldet", "Heads of department sent their space requirements only after the first round of alignment"),
        N("Betriebsrat und Abteilungsleitungen vor der ersten Planung gemeinsam einladen", "Invite the works council and heads of department together before the first plan is drawn")),
      row(N("Umzug", "Move"),
        N("Die Umzugsfirma wurde gleich nach der Unterzeichnung des Mietvertrags angefragt, drei Angebote lagen vor", "Movers were asked for quotes right after the lease was signed, three offers came in"),
        N("Der Wunschtermin am Monatsende war bei zwei von drei Firmen bereits vergeben", "Two of three companies were already booked for the preferred date at the end of the month"),
        N("Umzugsfirma mindestens acht Wochen vorher buchen und das Monatsende meiden", "Book movers at least eight weeks ahead and avoid the end of the month")),
      row(N("Ausbau", "Fit-out"),
        N("Alle Räume wurden vor der Möbelbestellung vermessen, das Aufmaß liegt im Belegungsplan", "Every room was measured before furniture was ordered, the survey is part of the seating plan"),
        N("Die Bestandspläne der Vermieter:in wichen bis zu 15 cm ab, Steckdosen und Heizkörper fehlten darin", "The landlord's drawings were off by up to 15 cm and showed neither sockets nor radiators"),
        N("Nie nach Bestandsplan bestellen: selbst vermessen und Anschlüsse aufnehmen", "Never order from existing drawings: measure on site and record the connections"))
    ];
  },

  render() {
    const rows = PM.def(PM.P, "lessons", []);
    const themen = [...new Set(PM.phases().map(r => r.it.name).concat(L("Projektmanagement", "Project management"), L("Zusammenarbeit", "Collaboration"), L("Projektumwelten", "Stakeholders")).filter(Boolean))];
    /* ui.who gives the bound input; it only has to point at the topic suggestions instead of the people */
    const thema = row => { const el = ui.who(row, "thema", { label: L("Thema", "Topic"), ph: L("Phase oder Thema", "Phase or topic") }); el.setAttribute("list", "lessons-themen"); return el; };
    return [
      h("datalist", { id: "lessons-themen" }, themen.map(t => h("option", { value: t }))),
      ui.table(rows, [
        { l: L("Thema", "Topic"), t: "node", w: "17%", get: thema },
        { k: "gut", l: L("Was lief gut", "What went well"), ph: "…" },
        { k: "schlecht", l: L("Was lief nicht gut", "What did not go well"), ph: "…" },
        { k: "empfehlung", l: L("Empfehlung für künftige Projekte", "Recommendation for future projects"), ph: "…" }
      ], { key: "lessons", cls: "lessons-t", addLabel: L("Lesson", "Lesson"), empty: L("Noch keine Lessons Learned", "No lessons yet"),
        add: () => ({ id: PM.uid(), thema: "", gut: "", schlecht: "", empfehlung: "" }) })
    ];
  }
});
})();
