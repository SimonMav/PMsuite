/* Projektfortschrittsbericht: the formal result of project controlling, a score card in traffic-light colours
   (green on plan, yellow in difficulty, red in crisis) with the progress of the work packages and the milestones. */
(() => {
const { L, h, ui, fmt } = PM, D = PM.date;
const KEYS = ["gesamt", "ziele", "leistung", "termine", "kosten", "umwelt", "organisation", "risiken"];
const crit = () => [
  ["ziele", L("Projektziele", "Project goals")], ["leistung", L("Leistungsfortschritt", "Progress of work")], ["termine", L("Termine", "Schedule")],
  ["kosten", L("Ressourcen und Kosten", "Resources and costs")], ["umwelt", L("Projektumwelten und Kontext", "Stakeholders and context")],
  ["organisation", L("Projektorganisation und Kultur", "Organisation and culture")], ["risiken", L("Risiken", "Risks")]];
const empty = () => Object.fromEntries(KEYS.map(k => [k, ""]));
const blank = () => ({ id: PM.uid(), datum: D.today(), status: empty(), text: empty(), massnahmen: [], entscheidungen: [] });
const list = P => Array.isArray(P.berichte) ? P.berichte : [];
const latest = P => list(P).reduce((a, b) => !a || b.datum >= a.datum ? b : a, null);

PM.css("bericht", `
.bericht-sel{border:1.5px solid var(--ink);background:var(--bg);min-height:40px;font-weight:600}
.bericht-top{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:0 48px;align-items:start;margin-bottom:18px}
.bericht-top .lab{margin-bottom:8px}
.bericht-big .ampel{gap:9px}
.bericht-big .ampel button{width:44px;height:44px;border-width:2px}
.bericht-date{max-width:190px;justify-self:end}
.bericht-date .lab{margin-bottom:2px}
.dot.bericht-dot{width:.74em;height:.74em;border-width:3px;vertical-align:baseline}
.bericht-sc td.bericht-a{padding:5px 8px;white-space:nowrap}
.bericht-bar{display:block;position:relative;height:33px;margin:0 8px;min-width:90px;cursor:pointer}
.bericht-bar.ro{cursor:default}
.bericht-bar::before,.bericht-bar i{content:"";position:absolute;left:0;top:15px;height:4px;background:var(--line)}
.bericht-bar::before{right:0}
.bericht-bar i{background:var(--ink)}
.bericht-lf .numu{margin-right:0}
.tb.bericht-lf tfoot td.bericht-tb{padding:0}
.bericht-up{color:var(--red)}
@media screen and (max-width:620px){.bericht-top{grid-template-columns:minmax(0,1fr);gap:16px 0}.bericht-date{justify-self:start}}
`);

PM.register({
  id: "bericht",
  title: () => L("Projektfortschrittsbericht", "Progress report"),
  fill: P => list(P).length ? 1 : 0,
  stat(P) {
    const b = latest(P); if (!b) return null;
    const dot = ui.ampelDot((b.status || {}).gesamt); dot.classList.add("bericht-dot");
    return { v: dot, l: L("Status", "Status") };
  },

  sample(P, S) {
    const N = S.N, b = blank();
    b.datum = S.D(28);
    KEYS.forEach(k => b.status[k] = k === "termine" ? "y" : "g");
    Object.assign(b.text, {
      gesamt: N("Planung abgeschlossen, Mietvertrag unterzeichnet. Der Umbau beginnt eine Woche später, die Steuerungsmaßnahmen sind eingeleitet.", "Planning is complete and the lease is signed. The fit-out starts a week late, corrective measures are under way."),
      leistung: N("Phase Planung abgeschlossen, Raum- und Belegungsplan in Arbeit", "Planning phase complete, floor and seating plan in progress"),
      termine: N("Baufirma beginnt eine Woche später; „Umbau abgenommen“ und alle folgenden Meilensteine verschieben sich um eine Woche", "The contractor starts a week late; “Fit-out accepted” and every later milestone move by one week"),
      kosten: N("Angebote für Umbau und Möbel liegen im Budget", "Quotes for fit-out and furniture are within budget"),
      umwelt: N("Betriebsrat ist informiert und in die Belegungsplanung eingebunden", "The works council is informed and involved in seating"),
      risiken: N("Lieferzeit der Möbel wird wöchentlich beobachtet", "Furniture lead time is monitored weekly")
    });
    b.massnahmen = [
      N("Umzugstermin mit der Umzugsfirma um eine Woche verschieben", "Move the date with the movers by one week"),
      N("Möbel sofort bestellen, damit die Lieferung vor dem Umzug gesichert ist", "Order furniture now so that delivery before the move is safe")
    ];
    b.entscheidungen = [N("Projektauftraggeber:in: Zustimmung zum neuen Umzugstermin", "Project owner: approval of the new moving date")];
    P.berichte = [b]; P.berichtSel = b.id;
    [["1.1.2", 100], ["1.2.1", 100], ["1.2.2", 100], ["1.3.1", 60], ["1.1.3", 25], ["1.1.4", 25]].forEach(([c, v]) => { const it = S.code(c); if (it) it.progress = v; });
  },

  render(ctx) {
    const P = PM.P, B = PM.def(P, "berichte", []);
    const neu = () => PM.commit(() => {
      const last = latest(P), b = blank();
      if (last) { Object.assign(b.status, last.status); b.massnahmen = (last.massnahmen || []).filter(Boolean); }
      B.push(b); P.berichtSel = b.id;
    });
    const bNeu = ui.btn(L("Neuer Bericht", "New report"), neu);
    if (!B.length) { ctx.bar(bNeu); return ui.empty(L("Noch kein Bericht", "No report yet"), ui.btn(L("Neuer Bericht", "New report"), neu, { pri: true })); }

    const byDate = [...B].sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0);
    const b = B.find(x => x.id === P.berichtSel) || byDate[0];
    P.berichtSel = b.id;
    PM.def(b, "status", {}); PM.def(b, "text", {}); PM.def(b, "massnahmen", []); PM.def(b, "entscheidungen", []);
    const sel = ui.select(P, "berichtSel", byDate.map(x => [x.id, fmt.d(x.datum) || "–"]), { commit: true, label: L("Bericht", "Report") });
    sel.classList.add("bericht-sel");
    const del = () => {
      PM.commit(() => { const i = B.indexOf(b); B.splice(i, 1); P.berichtSel = (latest(P) || {}).id || ""; });
      PM.toast(L("Bericht gelöscht", "Report deleted"), L("Rückgängig", "Undo"), PM.undo);
    };
    ctx.bar(h("span.lab", L("Bericht vom", "Report of")), sel, bNeu, h("span.sp"), ui.btn(L("Löschen", "Delete"), del, { q: true }));

    /* progress: work packages are edited, groups show the duration-weighted mean of what is below them */
    const all = PM.wbs();
    const mean = r => { let w = 0, a = 0; all.slice(r.i + 1, r.end).forEach(x => { if (x.kind !== "ap") return; const g = PM.num(x.it.weight) || D.diff(x.it.s, x.it.e) + 1; w += g; a += g * PM.num(x.it.progress); }); return w ? a / w : 0; };
    const bar = (fn, ro) => PM.live("span.bericht-bar" + (ro ? ".ro" : ""), () => h("i", { style: { width: Math.max(0, Math.min(100, fn())) + "%" } }));
    const apRow = r => {
      const it = r.it, nu = ui.num(it, "progress", { unit: "%", min: 0, max: 100, w: "5ch", label: L("Fortschritt", "Progress") }), inp = nu.querySelector("input");
      const set = v => { it.progress = Math.max(0, Math.min(100, v)); inp.value = document.activeElement === inp ? String(it.progress) : fmt.n(it.progress); PM.save(); };
      inp.addEventListener("keydown", e => { const v = PM.num(it.progress); if (e.key === "ArrowUp") { e.preventDefault(); set(Math.floor(v / 10) * 10 + 10); } else if (e.key === "ArrowDown") { e.preventDefault(); set(Math.ceil(v / 10) * 10 - 10); } });
      const track = bar(() => PM.num(it.progress));
      track.title = L("Klicken setzt den Fortschritt in 10-%-Schritten", "Click to set progress in steps of 10 %");
      track.addEventListener("click", e => { const q = track.getBoundingClientRect(); set(Math.round((e.clientX - q.left) / q.width * 10) * 10); });
      return h("tr", h("td.code", r.code), h("td", { style: { paddingLeft: Math.max(0, r.level - 1) * 14 + "px" } }, ui.item(r)), h("td.txt", fmt.ds(it.e)), h("td", track), h("td.r", nu));
    };
    const grpRow = r => h("tr.grp" + (r.level === 0 ? ".l0" : ""), h("td.code", r.code), h("td.txt", { style: { paddingLeft: 8 + Math.max(0, r.level - 1) * 14 + "px" } }, r.it.name), h("td.txt", fmt.ds(r.it.e)),
      h("td", bar(() => mean(r), true)), PM.live("td.r.calc", () => fmt.pct(mean(r))));

    const ms = PM.milestones();
    const dev = m => { const a = m.it.base, z = m.it.ist || m.date; if (!D.isISO(a) || !D.isISO(z)) return ""; const n = D.diff(a, z); return h("span", { class: n > 0 ? "bericht-up" : null }, (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " " + L("T", "d")); };

    return [
      h("div.bericht-top",
        h("div.bericht-big", h("div.lab", L("Gesamtstatus", "Overall status")), ui.ampel(b.status, "gesamt", { toggle: true, label: L("Gesamtstatus", "Overall status") })),
        h("div", h("div.lab", L("Leistungsfortschritt", "Progress of work")), h("div.big", PM.live(() => fmt.n(PM.progress())), h("small", "%"))),
        ui.field(L("Berichtsdatum", "Report date"), ui.date(b, "datum", { onchange: () => { const o = sel.selectedOptions[0]; if (o) o.textContent = fmt.d(b.datum) || "–"; } }), { cls: "bericht-date" })),
      ui.field(L("Zusammenfassung", "Summary"), ui.text(b.text, "gesamt", { ph: "–" })),

      ui.h2(L("Projekt-Score-Card", "Project score card")),
      h("div.tbw", h("table.tb.bericht-sc",
        h("colgroup", h("col", { style: { width: "30%" } }), h("col", { style: { width: "98px" } }), h("col")),
        h("thead", h("tr", h("th", L("Kriterium", "Criterion")), h("th", L("Status", "Status")), h("th", L("Anmerkung", "Remark")))),
        h("tbody", crit().map(([k, l]) => h("tr", h("td.txt", l), h("td.bericht-a", ui.ampel(b.status, k, { toggle: true, label: l })), h("td", ui.text(b.text, k, { label: l + ": " + L("Anmerkung", "Remark") }))))))),

      h("div.g2",
        h("div", ui.h2(L("Steuerungsmaßnahmen", "Corrective measures")), ui.list(b.massnahmen, { ph: L("Maßnahme", "Measure") })),
        h("div", ui.h2(L("Entscheidungsbedarf", "Decisions needed")), ui.list(b.entscheidungen, { ph: L("Entscheidung", "Decision") }))),

      ui.h2(L("Leistungsfortschritt", "Progress of work")),
      h("div.tbw", h("table.tb.bericht-lf",
        h("colgroup", h("col"), h("col"), h("col", { style: { width: "84px" } }), h("col", { style: { width: "24%" } }), h("col", { style: { width: "78px" } })),
        h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Arbeitspaket", "Work package")), h("th", L("Ende", "End")), h("th", L("Fortschritt", "Progress")), h("th.r", "%"))),
        h("tbody", all.filter(r => r.kind !== "ms").map(r => r.kids ? grpRow(r) : apRow(r))),
        h("tfoot", h("tr", h("td"), h("td", L("Gesamt", "Total")), h("td"), h("td.bericht-tb", bar(() => PM.progress(), true)), PM.live("td.r", () => fmt.pct(PM.progress()))))), ctx.handbook ? null : ui.addItem("ap")),

      ms.length ? ui.h2(L("Meilensteine", "Milestones")) : null,
      ms.length ? h("div.tbw", h("table.tb",
        h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Meilenstein", "Milestone")), h("th", L("Basistermin", "Baseline")), h("th", L("Aktueller Termin", "Current date")), h("th", L("Ist-Termin", "Actual date")), h("th.r", L("Abweichung", "Deviation")))),
        h("tbody", ms.map(m => h("tr", h("td.code", m.code), h("td.txt", h("span.mkd"), m.name), h("td.txt", fmt.d(m.it.base) || "–"), h("td.txt", fmt.d(m.date)), h("td.txt", fmt.d(m.it.ist) || "–"), h("td.txt.r", dev(m))))))) : null
    ];
  }
});
})();
