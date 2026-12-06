/* Projektzieleplan: what the project must achieve and how that is measured, what it may achieve on top, and what it leaves out. */
(() => {
const { L, h, ui, fmt } = PM;
const SMART = [["S", "spezifisch", "specific"], ["M", "messbar", "measurable"], ["A", "angemessen", "appropriate"], ["R", "realistisch", "realistic"], ["T", "terminiert", "time-bound"]];
const has = v => !!String(v || "").trim();

PM.css("ziele", `
.ziele-smart{width:1%;white-space:nowrap;padding:4px 2px 0 8px!important}
.ziele-smart button{border:0;background:transparent;border-radius:0;width:21px;height:25px;padding:0;font-size:12.5px;font-weight:600;color:var(--mute);opacity:.5}
.ziele-smart button:hover{background:var(--soft);opacity:1}
.ziele-smart button[aria-pressed=true]{color:var(--ink);font-weight:800;opacity:1;box-shadow:inset 0 -2px 0 var(--ink)}
@media print{.ziele-h th:nth-child(3){display:none}}
`);

PM.register({
  id: "ziele", phb: "1.2",
  title: () => L("Projektzieleplan", "Project goals"),

  fill(P) {
    const g = PM.ziele(P).haupt.filter(x => x && (has(x.text) || has(x.kpi)));
    return g.length ? g.filter(x => has(x.kpi)).length / g.length : 0;
  },

  sample(P, S) {
    const N = S.N, z = PM.ziele(P), r = (P.auftrag || {}).res || {};
    const budget = PM.num(r.personal) + PM.num(r.material) + PM.num(r.fremd) + PM.num(r.sonst);
    const kpi = [
      [N("Alle Arbeitsplätze laut Belegungsplan sind am ersten Arbeitstag nach dem Umzug betriebsbereit (Abnahmeliste je Raum)", "Every workplace on the seating plan is ready for use on the first working day after the move (acceptance list per room)"), "SMART"],
      [N("Betriebsunterbrechung höchstens 1 Arbeitstag; Telefon und Netzwerk laufen am ersten Arbeitstag ab 8:00 Uhr", "Interruption of 1 working day at most; phones and network run from 8:00 on the first working day"), "SMART"],
      [N("Übergabeprotokoll ohne offene Mängel, Kaution vollständig zurückerhalten", "Handover record without open defects, deposit returned in full"), "SMAR"],
      [budget ? N("Projektkosten höchstens " + fmt.eur(budget) + " laut Projektauftrag", "Project costs of " + fmt.eur(budget) + " at most, as in the project charter") : N("Projektkosten laut Projektauftrag eingehalten", "Project costs as in the project charter"), "SMRT"]
    ];
    z.haupt.forEach((g, i) => { if (kpi[i] && !g.kpi) { g.kpi = kpi[i][0]; g.smart = kpi[i][1]; } });
    z.zusatz.push(
      { id: PM.uid(), text: N("Die Mitarbeiter:innen sind mit den neuen Arbeitsplätzen zufrieden", "Staff are satisfied with the new workplaces"), kpi: N("Kurzumfrage vier Wochen nach dem Umzug: mindestens 80 % zufrieden oder sehr zufrieden", "Short survey four weeks after the move: at least 80 % satisfied or very satisfied") },
      { id: PM.uid(), text: N("Das Archiv ist vor dem Umzug bereinigt", "The archive is cleared out before the move"), kpi: N("Aktenbestand um mindestens 30 % reduziert (Laufmeter vor und nach dem Umzug)", "Files reduced by at least 30 % (shelf metres before and after the move)") });
  },

  render(ctx) {
    const Z = PM.ziele();
    /* quiet SMART check: five letter toggles, kept as a string of the active letters */
    const smart = row => h("span", { role: "group", "aria-label": "SMART" }, SMART.map(([c, de, en]) => h("button", { type: "button", title: L(de, en), "aria-label": L(de, en), "aria-pressed": String((row.smart || "").includes(c)),
      onclick: e => {
        const on = !(row.smart || "").includes(c);
        row.smart = SMART.map(x => x[0]).filter(x => x === c ? on : (row.smart || "").includes(x)).join("");
        e.currentTarget.setAttribute("aria-pressed", String(on)); PM.save();
      } }, c)));
    const goal = l => ({ k: "text", l, w: "45%" });
    const kpi = { k: "kpi", l: L("Messbarkeit / KPI", "Measure / KPI") };

    return [
      ui.h2(L("Hauptziele", "Main goals")),
      ui.table(Z.haupt, [goal(L("Projektziel", "Goal")), kpi, ctx.handbook ? null : { t: "node", l: "", title: L("Spezifisch, messbar, angemessen, realistisch, terminiert", "Specific, measurable, appropriate, realistic, time-bound"), cls: "ziele-smart.np", get: smart }].filter(Boolean),
        { add: () => ({ id: PM.uid(), text: "", kpi: "" }), addLabel: L("Hauptziel", "Main goal"), key: "ziele-h", cls: "ziele-h" }),

      ui.h2(L("Zusatzziele", "Additional goals")),
      ui.table(Z.zusatz, [goal(L("Projektziel", "Goal")), kpi],
        { add: () => ({ id: PM.uid(), text: "", kpi: "" }), addLabel: L("Zusatzziel", "Additional goal"), key: "ziele-z" }),

      ui.h2(L("Nicht-Ziele", "Non-goals")),
      ui.table(Z.nicht, [{ k: "text", l: L("Nicht Teil des Projekts", "Not part of the project") }],
        { add: () => ({ id: PM.uid(), text: "" }), addLabel: L("Nicht-Ziel", "Non-goal"), key: "ziele-n" })
    ];
  }
});
})();
