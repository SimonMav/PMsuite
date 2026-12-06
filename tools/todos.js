/* To-do-Liste: the open actions of the project, each with who, when and the work package it belongs to. */
(() => {
const { L, ui } = PM;
const view = { v: "open" };   // "open" | "all", kept across re-renders
const list = P => Array.isArray(P.todos) ? P.todos : [];

PM.css("todos", `
.todos-open tr.todos-done{display:none}
.todos-done .ed{text-decoration:line-through}
.todos-done .ed,.todos-done .who,.todos-done .dt,.todos-done .sl{color:var(--mute)}
.todos-late .dt{color:var(--red);font-weight:600}
`);

PM.register({
  id: "todos",
  title: () => L("To-do-Liste", "To-do list"),
  fill: P => list(P).length ? 1 : 0,
  stat: P => list(P).length ? { v: list(P).filter(t => !t.done).length, l: L("offene To-dos", "open to-dos") } : null,

  sample(P, S) {
    const N = S.N, R = S.R, psp = c => (S.code(c) || {}).id || "";
    const row = (text, wer, n, code, done, src) => ({ id: PM.uid(), text, wer, due: S.D(n), done: !!done, psp: psp(code), ...(src ? { src } : {}) });
    P.todos = [
      row(N("Projektauftrag von der Geschäftsführung unterzeichnen lassen", "Have the project charter signed by management"), R.pl, 4, "1.1.2", true),
      row(N("Flächenbedarf je Abteilung erheben", "Survey the space needs of each department"), R.fm, 8, "1.2.1", true, "pk-a1"),
      row(N("Betriebsrat über Zeitplan und Belegungsgrundsätze informieren", "Brief the works council on schedule and seating principles"), R.hr, 9, "1.1.3", false, "pk-a2"),
      row(N("Kündigungsfrist des alten Mietvertrags prüfen", "Check the notice period of the old lease"), R.fm, 11, "1.2.1"),
      row(N("Drei Angebote von Umzugsfirmen einholen", "Obtain three quotes from movers"), R.ek, 21, "1.4.1"),
      row(N("Internetanschluss für den neuen Standort bestellen", "Order the internet connection for the new site"), R.it, 30, "1.3.4"),
      row(N("Möbelbestand aufnehmen und Bestellliste abstimmen", "Take stock of furniture and agree the order list"), R.ek, 35, "1.3.3")
    ];
  },

  render(ctx) {
    const P = PM.P, T = PM.def(P, "todos", []), today = PM.date.today();
    const late = t => !t.done && !!t.due && t.due < today;
    ctx.bar(ui.seg(view, "v", [
      ["open", L("Offen", "Open") + " " + T.filter(t => !t.done).length],
      ["all", L("Alle", "All") + " " + T.length]
    ], { commit: true, label: L("Ansicht", "View") }));

    /* the table always binds to the whole array; the view only hides rows */
    return ui.table(T, [
      { k: "done", l: "", t: "check", a: "c", w: "40px", o: { commit: true, label: L("Erledigt", "Done") } },
      { k: "text", l: L("Maßnahme", "Action"), ph: L("Was ist zu tun?", "What needs doing?") },
      { k: "wer", l: L("Wer", "Who"), t: "who", w: "19%" },
      { l: L("Termin", "Due"), t: "node", w: "134px", get: t => {
        const el = ui.date(t, "due", { label: L("Termin", "Due"), onchange: () => el.closest("tr").classList.toggle("todos-late", late(t)) });
        return el;
      } },
      { k: "psp", l: L("PSP-Code", "WBS code"), t: "psp", w: "24%" }
    ], {
      key: "todos", cls: "todos-" + view.v, addLabel: L("To-do", "To-do"), empty: () => !T.length ? L("Noch keine To-dos", "No to-dos yet") : view.v === "open" && T.every(t => t.done) ? L("Alles erledigt", "All done") : null,
      add: () => ({ id: PM.uid(), text: "", wer: "", due: "", done: false, psp: "" }),
      rowCls: t => (t.done ? "todos-done" : "") + (late(t) ? " todos-late" : "")
    });
  }
});
})();
