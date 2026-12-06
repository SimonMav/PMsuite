/* Vor- und Nachprojektphase: how the project came about, what it builds on, and what follows once it has ended. */
(() => {
const { L, h, ui, fmt } = PM;
const KEYS = ["vor", "dokumente", "erfahrungen", "nach"];

PM.css("zeitkontext", `
.zeitkontext-strip{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.6fr) minmax(0,1fr);margin:4px 0 34px}
.zeitkontext-ph,.zeitkontext-pr{position:relative;padding:0 0 9px;font-size:12px;font-weight:600;color:var(--mute);white-space:nowrap}
.zeitkontext-ph::after,.zeitkontext-pr::after{content:"";position:absolute;left:0;right:0;bottom:-1px;border-top:1.5px dashed var(--ink)}
.zeitkontext-ph.r{text-align:right}
.zeitkontext-pr{text-align:center;color:var(--ink);font-size:13px;font-weight:800;font-stretch:112%;letter-spacing:.14em;text-transform:uppercase}
.zeitkontext-pr::after{bottom:-2px;border-top:4px solid var(--ink)}
.zeitkontext-pr i{position:absolute;z-index:1;bottom:-6px;width:12px;height:12px;background:var(--red);transform:rotate(45deg)}
.zeitkontext-pr i:first-of-type{left:-6px}.zeitkontext-pr i:last-of-type{right:-6px}
.zeitkontext-ev{grid-column:2;display:flex;justify-content:space-between;gap:24px;padding-top:13px;font-size:13.5px;line-height:1.35}
.zeitkontext-ev>div{flex:0 1 46%}
.zeitkontext-ev>div+div{text-align:right}
.zeitkontext-ev b{display:block;font-variant-numeric:tabular-nums}
.zeitkontext-sp{margin-top:18px}
@media screen and (max-width:560px){.zeitkontext-ph{font-size:10.5px;font-stretch:78%}.zeitkontext-ev{flex-direction:column;gap:8px}.zeitkontext-ev>div{flex:none}}
`);

PM.register({
  id: "zeitkontext", phb: "1.3",
  title: () => L("Vor- und Nachprojektphase", "Before and after the project"),

  fill(P) {
    const z = P.zeitkontext || {};
    return KEYS.filter(k => Array.isArray(z[k]) && z[k].some(x => String(x || "").trim())).length / KEYS.length;
  },

  sample(P, S) {
    const N = S.N;
    P.zeitkontext = {
      vor: [
        N("Der Mietvertrag am alten Standort läuft aus, eine Verlängerung wäre nur zu deutlich höherer Miete möglich", "The lease at the old site runs out, an extension would only be possible at a much higher rent"),
        N("Die Fläche reicht seit dem Vorjahr nicht mehr, zwei Teams arbeiten in angemieteten Zusatzräumen", "The space has been too small since last year, two teams work in rented extra rooms"),
        N("Variantenvergleich Bleiben, Ausbauen, Umziehen durch Facility und Controlling", "Comparison of the options stay, extend, move by Facility and Controlling"),
        N("Die Geschäftsführung beschließt den Umzug, der Betriebsrat ist vorab informiert", "Management decides on the move, the works council is informed in advance")
      ],
      dokumente: [
        N("Mietvertrag und Kündigungsschreiben alter Standort", "Lease and notice of termination, old site"),
        N("Flächenbedarfsanalyse des Facility Managements", "Space requirements analysis by Facility Management"),
        N("Variantenvergleich mit Kostenschätzung", "Comparison of options with cost estimate"),
        N("Beschlussprotokoll der Geschäftsführung", "Minutes of the management decision")
      ],
      erfahrungen: [
        N("Umzug der Niederlassung vor drei Jahren: Verkabelung zu spät beauftragt, Netzwerk erst zwei Tage nach dem Umzug stabil", "Branch office move three years ago: cabling ordered too late, network stable only two days after the move"),
        N("Kartons nach Zielraum zu beschriften hat sich bewährt", "Labelling boxes by destination room worked well"),
        N("Frühe Besichtigungen für Mitarbeiter:innen haben Vorbehalte abgebaut", "Early site visits for staff reduced reservations")
      ],
      nach: [
        N("Mängel am neuen Standort innerhalb der Gewährleistung beheben lassen (Facility)", "Have defects at the new site fixed within the warranty period (Facility)"),
        N("Kaution für die alten Räume abrechnen (Einkauf)", "Settle the deposit for the old premises (Purchasing)"),
        N("Zufriedenheitsumfrage vier Wochen nach dem Umzug auswerten (Personal)", "Evaluate the satisfaction survey four weeks after the move (HR)"),
        N("Adresse in Verträgen, Firmenbuch und Drucksorten nachziehen", "Update the address in contracts, the company register and stationery")
      ]
    };
  },

  render() {
    const P = PM.P, Z = PM.def(P, "zeitkontext", {});
    KEYS.forEach(k => PM.def(Z, k, []));
    /* the project between its two events, read live from the charter */
    const strip = PM.live("div.zeitkontext-strip", () => {
      const a = P.auftrag || {}, sp = PM.span();
      const ev = (date, text) => h("div", h("b", fmt.d(date) || "–"), text || null);
      return [
        h("div.zeitkontext-ph", L("Vorprojektphase", "Pre-project phase")),
        h("div.zeitkontext-pr", L("Projekt", "Project"), h("i"), h("i")),
        h("div.zeitkontext-ph.r", L("Nachprojektphase", "Post-project phase")),
        h("div.zeitkontext-ev", ev(a.startDate || (sp && sp.s), a.startEvent), ev(a.endDate || (sp && sp.e), a.endEvent))
      ];
    });
    const block = (label, key, ph) => h("div", h("div.lab", label), ui.list(Z[key], { ph, label }));

    return [
      strip,
      ui.h2(L("Vorprojektphase", "Pre-project phase")),
      block(L("Entscheidungen und Ereignisse", "Decisions and events"), "vor", L("Wie kam es zum Projekt?", "How did the project come about?")),
      h("div.g2.zeitkontext-sp",
        block(L("Relevante Dokumente", "Relevant documents"), "dokumente", L("Worauf baut das Projekt auf?", "What does the project build on?")),
        block(L("Erfahrungen aus ähnlichen Projekten", "Experience from similar projects"), "erfahrungen", L("Was wurde früher gelernt?", "What was learned before?"))),
      ui.h2(L("Nachprojektphase", "Post-project phase")),
      block(L("Folgeaktivitäten", "Follow-up activities"), "nach", L("Was folgt nach dem Projektende?", "What follows after the project ends?"))
    ];
  }
});
})();
