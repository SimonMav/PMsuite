/* Overview: the project at a glance and every plan as a box in a work breakdown chart. */
(() => {
const { L, h, ui, fmt } = PM, D = PM.date;

PM.register({
  id: "home", raw: true, title: () => L("Übersicht", "Overview"),
  render(ctx, main) {
    const P = PM.P, sp = PM.span(), today = D.today();
    const title = ui.text(P, "name", { single: true, cls: "cvt", ph: L("Projektname", "Project name"), oninput: PM.showName });

    /* key figures: countdown, progress, then whatever the plans report */
    const figs = [];
    if (sp) {
      const toStart = D.diff(today, sp.s), toEnd = D.diff(today, sp.e);
      figs.push(toStart > 0 ? [toStart, L(toStart === 1 ? "Tag bis zum Start" : "Tage bis zum Start", toStart === 1 ? "day until start" : "days until start")]
        : toEnd >= 0 ? [toEnd, L(toEnd === 1 ? "Tag bis zum Ende" : "Tage bis zum Ende", toEnd === 1 ? "day to go" : "days to go")]
        : [-toEnd, L("Tage seit Projektende", "days since the end")]);
      figs.push([h("span", fmt.n(PM.progress()), h("small", "%")), L("Fortschritt", "Progress")]);
    }
    PM.tools().forEach(t => { if (!t.def.stat) return; let s; try { s = t.def.stat(P); } catch (e) { s = null; } if (s) figs.push([s.v, s.l, "#/" + t.id]); });

    const next = PM.milestones().filter(m => m.date >= today && !m.it.ist).slice(0, 4);

    main.append(h("section.sheet.cover",
      h("div.cvk", h("span", L("Projekthandbuch", "Project handbook")), h("label.cvs", L("Stand", "As of"), ui.date(P, "stand", { commit: true }))),
      title,
      h("div.cvf",
        ui.field(L("Projektauftraggeber:in", "Project owner"), ui.text(P, "ag", { single: true, ph: "–" })),
        ui.field(L("Projektleiter:in", "Project manager"), ui.text(P, "pl", { single: true, ph: "–" })),
        ui.field(L("Start", "Start"), h("div.ed.ro", sp ? fmt.d(sp.s) : "–")),
        ui.field(L("Ende", "End"), h("div.ed.ro", sp ? fmt.d(sp.e) : "–"))),
      figs.length ? h("div.cvn", h("div.cvni", figs.slice(0, 6).map(([v, l, href]) => h(href ? "a.fig" : "div.fig", { href: href || null }, h("div.big", v), h("div.lab", l))))) : null,
      /* an untouched project offers the example instead of an empty chart */
      P.blank ? h("div.cvh.np", ui.btn(L("Beispiel: Büroumzug", "Example: office move"), PM.loadSample))
        : h("div.cvg", PM.gantt(P, { level: "phase", codes: false, labW: 170, row: 24, ms: true })),
      next.length ? h("ul.cvm", next.map(m => h("li", h("span.mkd"), h("b", fmt.dm(m.date)), " ", m.name))) : null));

    const root = { code: "1", label: L("Projekthandbuch", "Project handbook"), href: "#/handbuch", title: L("Alle Pläne auf einen Blick, zum Drucken", "All plans in one place, ready to print") };
    root.kids = PM.groups.map((g, gi) => ({
      code: "1." + (gi + 1), label: L(g.de, g.en),
      kids: PM.tools().filter(t => t.group === g).map(t => { const f = PM.fillOf(t); return { code: t.code, label: t.title(), href: "#/" + t.id, fill: f, cls: f >= 1 ? "done" : null }; })
    }));
    main.append(h("section.map", ui.boxtree(root)));
  }
});
})();
