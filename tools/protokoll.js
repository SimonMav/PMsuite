/* Sitzungsprotokoll: what a meeting informed about, decided and assigned; the tasks go on to the to-do list. */
(() => {
const { L, h, ui, fmt } = PM, D = PM.date;

PM.css("protokoll", `
.protokoll-sel{border:1.5px solid var(--ink);background:var(--bg);min-height:40px;font-weight:600;max-width:min(100%,380px)}
.protokoll-t{font-size:21px;line-height:1.2;font-weight:800;font-stretch:108%;letter-spacing:-.01em;padding:4px 0 6px;margin-bottom:12px}
.protokoll-art{margin:2px 8px}
.protokoll-key{font-size:12px;color:var(--mute);margin:8px 0 0}
.protokoll-key b{color:var(--ink);margin-right:.35em}
.protokoll-key span+span{margin-left:1.4em}
.protokoll-do{margin-top:14px}
@media print{.protokoll-art{border:0;margin:0}.protokoll-art button:not([aria-pressed=true]){display:none}
  .protokoll-art button[aria-pressed=true]{background:transparent;color:var(--ink);font-weight:800;padding:6px 8px;min-height:0}}
`);

const art = () => [["I", "I", L("Information", "Information")], ["E", "E", L("Entscheidung", "Decision")], ["A", "A", L("Aufgabe", "Task")]];
/* meeting names from the communication plan, whatever field the row uses for its name */
const planned = P => [...new Set((Array.isArray(P.kommunikation) ? P.kommunikation : []).map(k => k && (k.name || k.titel || k.title || k.was)).filter(x => typeof x === "string" && x.trim()))];

PM.register({
  id: "protokoll",
  title: () => L("Sitzungsprotokoll", "Meeting minutes"),
  fill: P => (Array.isArray(P.protokolle) ? P.protokolle : []).some(m => m && Array.isArray(m.punkte) && m.punkte.length) ? 1 : 0,

  sample(P, S) {
    const N = S.N, R = S.R, p = (art, text, wer, n, id) => ({ id: id || PM.uid(), art, text, wer: wer || "", due: n != null ? S.D(n) : "" });
    const m = {
      id: PM.uid(), titel: N("Projektstart-Workshop", "Project start workshop"), datum: S.D(1),
      ort: N("Besprechungsraum 2. OG, alter Standort", "Meeting room, 2nd floor, old site"),
      teilnehmer: [R.pl, R.fm, R.it, R.hr, R.ek, N("Geschäftsführung (bis 10 Uhr)", "Management (until 10 am)")].join(", "),
      ziele: [
        N("Gemeinsames Verständnis von Projektauftrag und Projektzielen", "A shared understanding of the charter and the goals"),
        N("Projektstrukturplan und Meilensteine sind abgestimmt", "Work breakdown structure and milestones are agreed")
      ],
      punkte: [
        p("I", N("Der Projektauftrag ist unterzeichnet, der Budgetrahmen von der Geschäftsführung bestätigt.", "The project charter is signed and management has confirmed the budget.")),
        p("E", N("Der Umzug findet an einem Freitag statt, damit der Betrieb höchstens einen Arbeitstag unterbrochen ist.", "The move takes place on a Friday so that operations stop for one working day at most.")),
        p("E", N("Projektteamsitzung alle zwei Wochen am Dienstag, das Protokoll führt die Projektleitung.", "Team meeting every second Tuesday, minutes are kept by the project lead.")),
        p("A", N("Flächenbedarf je Abteilung erheben", "Survey the space needs of each department"), R.fm, 8, "pk-a1"),
        p("A", N("Betriebsrat über Zeitplan und Belegungsgrundsätze informieren", "Brief the works council on schedule and seating principles"), R.hr, 9, "pk-a2"),
        p("A", N("Anforderungen an Netzwerk und Serverraum zusammenstellen", "Compile the requirements for network and server room"), R.it, 11, "pk-a3")
      ]
    };
    P.protokolle = [m]; P.protokollSel = m.id;
  },

  render(ctx) {
    const P = PM.P, M = PM.def(P, "protokolle", []);
    const add = titel => PM.commit(() => { const m = { id: PM.uid(), titel, datum: D.today(), ort: "", teilnehmer: "", ziele: [], punkte: [] }; M.push(m); P.protokollSel = m.id; });
    const neu = e => {
      const names = planned(P);
      if (!names.length) return add("");
      const pick = n => () => { PM.closePop(); add(n); };
      PM.pop(e.currentTarget, [h("div.plist", names.map(n => h("button", { type: "button", onclick: pick(n) }, n))), ui.btn(L("Leeres Protokoll", "Blank minutes"), pick(""), { sm: true })]);
    };
    const bNeu = ui.btn(L("Neues Protokoll", "New minutes"), neu);
    if (!M.length) { ctx.bar(bNeu); return ui.empty(L("Noch kein Protokoll", "No minutes yet"), ui.btn(L("Neues Protokoll", "New minutes"), neu, { pri: true })); }

    const byDate = [...M].sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0);
    const m = M.find(x => x.id === P.protokollSel) || byDate[0];
    P.protokollSel = m.id; PM.def(m, "ziele", []); PM.def(m, "punkte", []);
    const lab = x => [fmt.d(x.datum), x.titel || L("Ohne Titel", "Untitled")].filter(Boolean).join("  ");
    const sel = ui.select(P, "protokollSel", byDate.map(x => [x.id, lab(x)]), { commit: true, label: L("Protokoll", "Minutes") });
    sel.classList.add("protokoll-sel");
    const relabel = () => { const o = sel.selectedOptions[0]; if (o) o.textContent = lab(m); };
    const del = () => {
      PM.commit(() => { const i = M.indexOf(m); M.splice(i, 1); P.protokollSel = (M[i] || M[i - 1] || {}).id || ""; });
      PM.toast(L("Protokoll gelöscht", "Minutes deleted"), L("Rückgängig", "Undo"), PM.undo);
    };
    ctx.bar(sel, bNeu, h("span.sp"), ui.btn(L("Löschen", "Delete"), del, { q: true }));

    /* tasks become to-dos once; a to-do remembers its item in src */
    const take = () => {
      const T = PM.def(P, "todos", []), have = new Set(T.map(t => t.src).filter(Boolean));
      const fresh = m.punkte.filter(p => p.art === "A" && p.text && !have.has(p.id));
      if (!fresh.length) return PM.toast(L("Keine neuen Aufgaben", "No new tasks"));
      PM.commit(() => fresh.forEach(p => T.push({ id: PM.uid(), text: p.text, wer: p.wer || "", due: p.due || "", done: false, psp: "", src: p.id })));
      PM.toast(fresh.length === 1 ? L("1 Aufgabe übernommen", "1 task added") : fresh.length + L(" Aufgaben übernommen", " tasks added"), L("To-do-Liste", "To-do list"), () => PM.go("todos"));
    };

    return [
      ui.text(m, "titel", { single: true, cls: "protokoll-t", ph: L("Titel der Sitzung", "Meeting title"), oninput: relabel }),
      h("div.row",
        ui.field(L("Datum", "Date"), ui.date(m, "datum", { onchange: relabel }), { w: "150px" }),
        ui.field(L("Ort", "Place"), ui.text(m, "ort", { single: true, ph: "–" }), { w: "420px" }),
        ui.field(L("Teilnehmer:innen", "Participants"), ui.text(m, "teilnehmer", { ph: "–" }), { w: "100%" })),

      ui.h2(L("Sitzungsziele", "Meeting goals")),
      ui.list(m.ziele, { ph: L("Was soll am Ende der Sitzung erreicht sein?", "What should the meeting achieve?") }),

      ui.h2(L("Ergebnisse", "Results")),
      ui.table(m.punkte, [
        { l: L("Nr.", "No."), t: "calc", w: "44px", calc: (p, i) => i + 1 },
        { k: "art", l: L("Art", "Type"), t: "seg", w: "112px", opts: art(), o: { cls: "sm.protokoll-art", commit: true } },
        { k: "text", l: L("Inhalt", "Content") },
        { l: L("Wer", "Who"), t: "node", w: "18%", get: p => p.art === "A" ? ui.who(p, "wer") : null },
        { l: L("Termin", "Due"), t: "node", w: "134px", get: p => p.art === "A" ? ui.date(p, "due", { label: L("Termin", "Due") }) : null }
      ], { key: "protokoll", addLabel: L("Punkt", "Item"), empty: L("Noch keine Punkte", "No items yet"), add: () => ({ id: PM.uid(), art: "I", text: "", wer: "", due: "" }) }),
      h("p.protokoll-key", art().map(([k, , l]) => h("span", h("b", k), l))),
      h("div.protokoll-do.np", ui.btn(L("Aufgaben in die To-do-Liste übernehmen", "Copy tasks to the to-do list"), take, { sm: true }))
    ];
  }
});
})();
