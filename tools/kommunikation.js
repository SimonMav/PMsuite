/* Projektkommunikationsstrukturen: the regular meetings of the project, with goals, participants, dates and place. */
(() => {
const { L, ui } = PM;

PM.css("kommunikation", `
.hoch .kommunikation-t{table-layout:fixed;font-size:8.8pt}
.hoch .kommunikation-t col:nth-child(1){width:23%!important}.hoch .kommunikation-t col:nth-child(3){width:17.5%!important}
.hoch .kommunikation-t col:nth-child(4){width:18%!important}.hoch .kommunikation-t col:nth-child(5){width:19%!important}
.kommunikation-t{min-width:780px}
.kommunikation-n .ed{font-weight:700}
`);

PM.register({
  id: "kommunikation", phb: "1.15", land: true,
  title: () => L("Projektkommunikationsstrukturen", "Communication structures"),
  fill: P => (Array.isArray(P.kommunikation) ? P.kommunikation : []).filter(k => (k.ziele || []).some(Boolean) && String(k.termine || "").trim()).length / 3,

  sample(P, S) {
    const N = S.N, row = (name, ziele, teilnehmer, termine, ort) => ({ id: PM.uid(), name, ziele, teilnehmer, termine, ort });
    const pag = N("Projektauftraggeber:in", "Project owner"), pl = N("Projektleiter:in", "Project manager"), team = N("Projektteam", "Project team");
    const next = N("Planung der weiteren Vorgehensweise", "Planning of the next steps");
    P.kommunikation = [
      row(N("Projektauftraggeber:in-Sitzung", "Project owner meeting"), [
        N("Diskussion von Projektstatus und Abweichungen", "Discussion of project status and deviations"),
        N("Treffen ausstehender Entscheidungen", "Taking pending decisions"),
        N("Abnahme des Projektfortschrittsberichts", "Acceptance of the progress report")
      ], pag + "\n" + pl, N("Monatlich, nach der Projektcontrolling-Sitzung", "Monthly, after the controlling meeting"), N("Büro der Geschäftsführung", "Management office")),
      row(N("Projektcontrolling-Sitzung", "Project controlling meeting"), [
        N("Feststellen des Projektstatus", "Establishing the project status"),
        N("Controlling von Zielen, Leistungen, Terminen, Ressourcen und Kosten", "Controlling of goals, scope, dates, resources and costs"),
        N("Controlling der Stakeholderbeziehungen", "Controlling of stakeholder relations"),
        N("Aufbereiten der Entscheidungen für die Projektauftraggeber:in-Sitzung", "Preparing decisions for the project owner meeting")
      ], pl + "\n" + team, N("Monatlich, erster Montag", "Monthly, first Monday"), N("Besprechungsraum 1", "Meeting room 1")),
      row(N("Kernteammeeting", "Core team meeting"), [
        N("Operative Koordination der Projektbeteiligten", "Operational coordination of everyone involved"),
        N("Diskussion inhaltlicher Themen und Probleme", "Discussion of content topics and problems"),
        next
      ], pl + "\n" + team, N("Wöchentlich, Montag 9:00", "Weekly, Monday 9:00"), N("Online", "Online")),
      row(N("Subteam-Sitzung", "Subteam meeting"), [
        N("Koordination des Subteams", "Coordination of the subteam"),
        N("Diskussion inhaltlicher Problemstellungen", "Discussion of content problems"),
        next
      ], N("Subteam Ausbau: Facility, Haustechnik, IT, Netzwerktechnik", "Fit-out subteam: Facility, building services, IT, network engineering"), N("Nach Bedarf", "As needed"), N("Neuer Standort", "New site"))
    ];
  },

  render() {
    const K = PM.def(PM.P, "kommunikation", []);
    return ui.table(K, [
      { k: "name", l: L("Bezeichnung", "Name"), w: "20%", cls: "kommunikation-n" },
      { l: L("Ziele, Inhalte", "Goals, contents"), t: "node", get: row => ui.list(PM.def(row, "ziele", []), { label: L("Ziele, Inhalte", "Goals, contents") }) },
      { k: "teilnehmer", l: L("Teilnehmer:innen", "Participants"), w: "17%" },
      { k: "termine", l: L("Termine", "Dates"), w: "17%" },
      { k: "ort", l: L("Ort", "Place"), w: "14%" }
    ], { add: () => ({ id: PM.uid(), name: "", ziele: [""], teilnehmer: "", termine: "", ort: "" }), addLabel: L("Kommunikationsstruktur", "Communication structure"), cls: "kommunikation-t", key: "kommunikation",
      empty: L("Noch keine Kommunikationsstrukturen", "No communication structures yet") });
  }
});
})();
