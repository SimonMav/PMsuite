/* Arbeitspaket-Spezifikationen: content, non-content, results and progress measure for the work packages that matter most. */
(() => {
const { L, h, ui, fmt } = PM;
let pick = "";

PM.css("ap", `
.ap-b{break-inside:avoid;border-top:1.5px solid var(--ink);padding-top:10px;margin-top:30px}
.ap-b:first-child{margin-top:0}
.ap-h{display:flex;align-items:flex-start;gap:10px}
.ap-c{font-weight:700;font-stretch:88%;color:var(--mute);padding-top:7px;font-size:17px;font-variant-numeric:tabular-nums}
.ap-n{flex:1;font-size:17px;font-weight:800;font-stretch:108%;padding-left:0}
.ap-m{display:flex;flex-wrap:wrap;gap:0 26px;font-size:13.5px;color:var(--mute);margin:0 0 12px;align-items:center}
.ap-m .who{width:22ch;color:var(--ink)}
.ap-m>.dtp{color:var(--ink);padding-left:0}
.ap-d{display:inline-flex;align-items:center}
.ap-d .dt{color:var(--mute);font-size:13.5px}
.ap-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 34px}
@media screen and (max-width:700px){.ap-g{grid-template-columns:minmax(0,1fr)}}
`);

PM.register({
  id: "ap", phb: "1.9",
  title: () => L("Arbeitspaket-Spezifikationen", "Work package specifications"),
  fill: P => Math.min(1, PM.aps(P).filter(r => r.it.spec).length / 3),

  sample(P, S) {
    const N = S.N, set = (c, inhalt, nicht, ergebnis, messung) => { const it = S.code(c); if (it) it.spec = { inhalt, nicht, ergebnis, messung }; };
    set("1.3.2",
      [N("Trennwände laut Raumplan versetzen", "Move partition walls as in the floor plan"), N("Elektro- und Datenleitungen in den Büros nachziehen", "Extend power and data lines in the offices"), N("Wände und Decken streichen, Böden reinigen", "Paint walls and ceilings, clean floors"), N("Abnahme mit der Vermieter:in vorbereiten", "Prepare acceptance with the landlord")],
      [N("Arbeiten an der Haustechnik des Gebäudes", "Work on the building services"), N("Möblierung und Beschilderung", "Furniture and signage")],
      [N("Räume entsprechen dem freigegebenen Raumplan", "Rooms match the approved floor plan"), N("Abnahmeprotokoll ohne offene Mängel", "Acceptance record without open defects")],
      [N("Trennwände gesetzt: 30 %", "Partitions in place: 30 %"), N("Leitungen verlegt: 60 %", "Lines installed: 60 %"), N("Malerarbeiten abgeschlossen: 90 %", "Painting finished: 90 %"), N("Abnahme erfolgt: 100 %", "Accepted: 100 %")]);
    set("1.3.4",
      [N("Internetanschluss und Firewall in Betrieb nehmen", "Bring internet line and firewall into service"), N("Netzwerkschränke, Switches und WLAN montieren", "Install racks, switches and Wi-Fi"), N("Drucker und Besprechungsräume anbinden", "Connect printers and meeting rooms"), N("Jeden Arbeitsplatz testen", "Test every workplace")],
      [N("Neue Endgeräte beschaffen", "Buying new end-user devices"), N("Umstellung der Fachanwendungen", "Migrating business applications")],
      [N("Jeder Arbeitsplatz hat Netz, Telefonie und Druck", "Every workplace has network, telephony and printing"), N("Testprotokoll je Raum", "Test record per room")],
      [N("Anschluss aktiv: 40 %", "Line active: 40 %"), N("Netzwerk montiert: 70 %", "Network installed: 70 %"), N("Arbeitsplätze getestet: 100 %", "Workplaces tested: 100 %")]);
    set("1.4.2",
      [N("Kartons, Etiketten und Farbcodes je Abteilung ausgeben", "Hand out boxes, labels and colour codes per department"), N("Arbeitsplätze und Archive packen", "Pack workplaces and archives"), N("Packliste je Raum führen", "Keep a packing list per room"), N("Entsorgung nicht mehr benötigter Unterlagen", "Dispose of documents no longer needed")],
      [N("Transport und Möbelmontage", "Transport and furniture assembly"), N("Abbau der IT-Geräte", "Dismantling IT equipment")],
      [N("Alle Kartons sind beschriftet und einem Zielraum zugeordnet", "All boxes are labelled and assigned to a room"), N("Packlisten liegen der Umzugsfirma vor", "The movers have the packing lists")],
      [N("Anteil gepackter Arbeitsplätze laut Packliste", "Share of packed workplaces as per packing list")]);
  },

  render(ctx) {
    const P = PM.P, aps = PM.aps(), done = aps.filter(r => r.it.spec), open = aps.filter(r => !r.it.spec);
    const add = id => { const r = aps.find(x => x.id === id); if (!r) return; r.it.spec = { inhalt: [], nicht: [], ergebnis: [], messung: [] }; pick = ""; PM.commit(); };
    if (open.length) {
      if (!open.some(r => r.id === pick)) pick = open[0].id;
      const st = { get v() { return pick; }, set v(x) { pick = x; } };
      ctx.bar(h("span.seg", ui.select(st, "v", open.map(r => [r.id, r.code + " " + r.it.name]), { label: L("Arbeitspaket", "Work package") })), ui.btn(L("Spezifizieren", "Specify"), () => add(pick), { pri: true }));
    }
    /* a work package can start here: it is added to the structure together with its specification */
    const neu = e => { const from = e.currentTarget, x = PM.addItem("ap", { spec: { inhalt: [], nicht: [], ergebnis: [], messung: [] } }); PM.focusItem(x.id, from); };
    ctx.bar(ui.btn("+ " + L("Neues Arbeitspaket", "New work package"), neu, { q: open.length > 0 }));
    if (!done.length) return ui.empty(L("Noch kein Arbeitspaket spezifiziert", "No work package specified yet"), ctx.handbook ? null : ui.btn("+ " + L("Neues Arbeitspaket", "New work package"), neu, { pri: true }));

    const part = (it, key, label, cls) => { const s = it.spec; if (!Array.isArray(s[key])) s[key] = []; return h("div", h("div.lab", label), ui.list(s[key], { cls, label })); };
    return h("div", done.map(r => {
      const it = r.it, name = ui.text(it, "name", { single: true, cls: "ap-n", ph: L("Arbeitspaket", "Work package"), label: L("Bezeichnung", "Name") });
      name.dataset.item = it.id;
      return h("section.ap-b",
        h("div.ap-h", h("span.ap-c", r.code), name,
          h("button.btn.q.sm.np", { type: "button", title: L("Spezifikation entfernen", "Remove specification"), onclick: () => { delete it.spec; PM.commit(); PM.toast(L("Spezifikation entfernt", "Specification removed"), L("Rückgängig", "Undo"), PM.undo); } }, "×")),
        h("div.ap-m", ui.who(it, "r", { ph: L("AP-Verantwortliche:r", "Responsible") }), h("span.ap-d", ui.date(it, "s", { commit: true, label: L("Start", "Start") }), "–", ui.date(it, "e", { commit: true, label: L("Ende", "End") }))),
        h("div.ap-g",
          part(it, "inhalt", L("AP-Inhalt (Was soll getan werden?)", "Content (what is to be done?)")),
          part(it, "nicht", L("AP-Nicht-Inhalte (Was soll nicht getan werden?)", "Not included (what is not to be done?)"), "no"),
          part(it, "ergebnis", L("AP-Ergebnisse (Was liegt nach Beendigung vor?)", "Results (what exists at the end?)")),
          part(it, "messung", L("Leistungsfortschrittsmessung (Wie wird der Fortschritt gemessen?)", "Progress measure (how is progress measured?)"))));
    }));
  }
});
})();
