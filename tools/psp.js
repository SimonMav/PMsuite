/* Projektstrukturplan: phases and work packages as a chart, edited as an outline. The same rows are the bars of the bar chart. */
(() => {
const { L, h, ui } = PM, D = PM.date;

PM.register({
  id: "psp", phb: "1.8", land: true,
  title: () => L("Projektstrukturplan", "Work breakdown structure"),
  fill: P => Math.min(1, PM.aps(P).length / 8),

  render(ctx) {
    const P = PM.P, items = P.items, rows = PM.wbs();
    /* chart: nest rows by level */
    const root = { code: P.prefix || null, label: P.name || L("Projekt", "Project"), kids: [] }, stack = [root];
    rows.forEach(r => {
      const n = { code: r.code, label: r.it.name || "–", sub: r.kind === "ap" && r.it.r ? r.it.r : null, color: r.level === 0 ? r.color : null, cls: r.kind === "ms" ? "ms" : null, kids: [] };
      stack.length = r.level + 1; stack[r.level].kids.push(n); stack[r.level + 1] = n;
    });
    const out = [ui.boxtree(root, { cls: "psp" })];
    if (ctx.handbook) return out;

    const asMs = row => ({ get v() { return row.type === "ms"; }, set v(x) { row.type = x ? "ms" : "task"; if (x) row.e = row.s; } });
    const make = level => {
      const prev = items.length ? items[items.length - 1] : null, s = prev ? D.add(prev.e, 1) : D.today();
      return { id: PM.uid(), name: "", level, type: "task", s, e: D.add(s, 6), r: "", dep: [] };
    };
    out.push(ui.h2(L("Struktur", "Structure"), h("a.btn.sm", { href: "#/balkenplan" }, L("Termine im Balkenplan", "Dates in the bar chart"))));
    out.push(ui.outline(items, {
      prefix: P.prefix, key: "psp", make, addLabel: L("Arbeitspaket", "Work package"), ph: L("Bezeichnung", "Name"),
      mark: (row, i, inf) => !inf.kids && row.type === "ms" ? h("span.mk") : null,
      cols: [
        { l: L("Meilenstein", "Milestone"), cls: "c", w: "110px", get: (row, i, inf) => inf.kids ? null : ui.check(asMs(row), "v", { label: L("Meilenstein", "Milestone"), commit: true }) },
        { l: L("Verantwortlich", "Responsible"), w: "28%", get: (row, i, inf) => inf.kids ? null : ui.who(row, "r") }
      ]
    }));
    out.push(h("p.note.np", L("Enter: neue Zeile · Tab: einrücken · Umschalt+Tab: ausrücken · Alt+↑↓: verschieben", "Enter: new row · Tab: indent · Shift+Tab: outdent · Alt+↑↓: move")));
    return out;
  }
});
})();
