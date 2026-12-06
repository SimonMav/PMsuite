/* Projekt-Spielregeln: the motto of the project and the rules the team agrees on, by topic. */
(() => {
const { L, ui } = PM;

PM.css("regeln", `
.regeln-m{font-size:30px;line-height:1.12;font-weight:800;font-stretch:112%;letter-spacing:-.02em;padding:4px 0 10px;min-height:1.5em}
.regeln-t{margin-top:22px}
.regeln-n .ed{font-weight:700}
@media screen and (max-width:560px){
.regeln-m{font-size:24px}
.regeln-t colgroup,.regeln-t thead{display:none}
.regeln-t tbody,.regeln-t tr{display:block}
.regeln-t tr{display:grid;grid-template-columns:minmax(0,1fr) auto;border-bottom:1px solid var(--line);padding:4px 0}
.regeln-t tr:first-child{border-top:1.5px solid var(--ink)}
.regeln-t td{display:block;border:0}
.regeln-t td:nth-child(2){grid-row:2;grid-column:1/-1}
.regeln-t td.rc{width:auto}
}
`);

const reg = P => { const r = PM.def(P, "regeln", {}); PM.def(r, "motto", ""); PM.def(r, "themen", []); return r; };

PM.register({
  id: "regeln", phb: "1.16",
  title: () => L("Projekt-Spielregeln", "Ground rules"),
  fill: P => { const t = (P.regeln && Array.isArray(P.regeln.themen)) ? P.regeln.themen : []; return t.length ? t.filter(x => (x.regeln || []).some(Boolean)).length / t.length : 0; },

  sample(P, S) {
    const N = S.N, R = reg(P), t = (thema, regeln) => ({ id: PM.uid(), thema, regeln });
    R.motto = N("Freitag packen, Montag arbeiten", "Pack on Friday, work on Monday");
    R.themen = [
      t(N("Zusammenarbeit", "Working together"), [
        N("Zusagen gelten: Wer einen Termin nicht halten kann, meldet es am selben Tag", "A promise counts: whoever cannot keep a date says so the same day"),
        N("Unstimmigkeiten klären wir direkt miteinander, nicht über Dritte", "We settle disagreements with each other, not through others"),
        N("Jede Abteilung plant ihren Teil, entschieden wird gemeinsam", "Each department plans its part, decisions are taken together"),
        N("Nach außen geht nur, was im Team beschlossen ist", "Only what the team has decided goes outside")
      ]),
      t(N("Sitzungen", "Meetings"), [
        N("Sitzungen beginnen pünktlich und dauern höchstens eine Stunde", "Meetings start on time and last an hour at most"),
        N("Die Tagesordnung kommt zwei Arbeitstage vorher", "The agenda arrives two working days ahead"),
        N("Wer teilnimmt, darf für den eigenen Bereich entscheiden", "Whoever attends may decide for their own area")
      ]),
      t(N("Dokumentation", "Documentation"), [
        N("Ablage nach PSP-Code, ein Ordner je Arbeitspaket", "Filing by WBS code, one folder per work package"),
        N("Dateinamen beginnen mit dem PSP-Code", "File names start with the WBS code"),
        N("Protokolle werden innerhalb von 2 Arbeitstagen verteilt", "Minutes are distributed within 2 working days")
      ]),
      t(N("Stellvertretung", "Deputies"), [
        N("Jedes Projektteammitglied benennt eine Stellvertretung", "Every project team member names a deputy"),
        N("Abwesenheiten ab 2 Tagen werden der Projektleitung vorab gemeldet", "Absences of 2 days or more are reported to the project lead in advance"),
        N("Die Stellvertretung ist informiert und entscheidungsbefugt", "The deputy is informed and authorised to decide")
      ])
    ];
  },

  render() {
    const R = reg(PM.P);
    return [
      ui.field(L("Projektmotto", "Project motto"), ui.text(R, "motto", { single: true, cls: "regeln-m", ph: "–" })),
      ui.table(R.themen, [
        { k: "thema", l: L("Thema", "Topic"), t: "line", w: "27%", cls: "regeln-n", ph: L("Thema", "Topic") },
        { l: L("Spielregel", "Rule"), t: "node", get: row => ui.list(PM.def(row, "regeln", []), { label: L("Spielregel", "Rule") }) }
      ], { add: () => ({ id: PM.uid(), thema: "", regeln: [""] }), addLabel: L("Thema", "Topic"), cls: "regeln-t", key: "regeln", empty: L("Noch keine Spielregeln", "No rules yet") })
    ];
  }
});
})();
