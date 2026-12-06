/* Projektmeilensteinplan: every milestone with baseline, current and actual date, and the timeline across the project. */
(() => {
const { L, h, ui, fmt, svg } = PM, D = PM.date;

PM.css("meilensteine", `
.meilensteine-c{display:block;width:100%;height:auto;margin-bottom:22px}
.meilensteine-c text{font-size:11.5px;fill:var(--ink)}
.meilensteine-c .q{fill:var(--mute);font-size:11px}
.meilensteine-c .b{font-weight:800}
.meilensteine-c .ax{stroke:var(--ink);stroke-width:1.5}
.meilensteine-c .tk{stroke:var(--ink)}
.meilensteine-c .ld{stroke:var(--line)}
.meilensteine-c .td{stroke:var(--ink);stroke-dasharray:3 3}
.meilensteine-c .open{fill:var(--bg);stroke:var(--red);stroke-width:1.5}
.meilensteine-w{overflow-x:auto}
.meilensteine-t td.dev{padding:6px 8px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.meilensteine-t .late{color:var(--red);font-weight:700}
.meilensteine-t tr.hit .ed{color:var(--mute)}
@media screen and (max-width:760px){.meilensteine-c{min-width:640px}}
`);

PM.register({
  id: "meilensteine", phb: "1.11",
  title: () => L("Projektmeilensteinplan", "Milestone plan"),
  fill: P => { const m = PM.milestones(P); return m.length ? m.filter(x => x.it.base).length / m.length : 0; },
  sample(P) { PM.milestones(P).forEach(m => { m.it.base = m.date; }); },

  render(ctx) {
    const P = PM.P, ms = PM.milestones(), sp = PM.span();
    if (!ms.length) return ui.empty(L("Noch keine Meilensteine", "No milestones yet"), ctx.handbook ? null : ui.addItem("ms"));

    const freeze = all => { ms.forEach(m => { if (all || !m.it.base) m.it.base = m.date; }); PM.commit(); };
    ctx.bar(ui.btn(L("Basistermine einfrieren", "Freeze baseline"), () => freeze(false), { pri: true, title: L("Setzt den Basistermin, wo noch keiner steht", "Sets the baseline where there is none") }),
      ui.btn(L("Alle überschreiben", "Overwrite all"), () => freeze(true), { q: true }), h("span.sp"), h("a.btn.q", { href: "#/psp" }, L("Meilensteine im Projektstrukturplan", "Milestones in the work breakdown structure")));

    /* timeline: labels alternate above and below and move one level out when they would collide */
    const W = 780, pad = 26, mid = 118, H = 236, s0 = D.toD(sp.s), n = Math.max(1, sp.days - 1);
    const x = iso => pad + (W - pad * 2) * (D.toD(iso) - s0) / n;
    const g = svg("svg.meilensteine-c", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Meilensteine im Zeitverlauf", "Milestones over time") });
    g.append(svg("line.ax", { x1: pad, x2: W - pad, y1: mid, y2: mid }));
    let q = D.parts(s0), y = q.y, m = q.m;
    for (;;) {
      m++; if (m > 11) { m = 0; y++; }
      const iso = y + "-" + String(m + 1).padStart(2, "0") + "-01"; if (D.toD(iso) > s0 + n) break;
      g.append(svg("line.tk", { x1: x(iso), x2: x(iso), y1: mid - 4, y2: mid + 4 }), svg("text.q", { x: x(iso) + 4, y: mid + 15 }, D.months()[m] + (m === 0 ? " " + y : "")));
    }
    const stand = P.stand || D.today();
    if (stand >= sp.s && stand <= sp.e) g.append(svg("line.td", { x1: x(stand), x2: x(stand), y1: 8, y2: H - 8 }));
    const edge = [[-1e9, -1e9, -1e9], [-1e9, -1e9, -1e9]];
    ms.forEach((mm, k) => {
      const cx = x(mm.date), name = PM.clip(mm.name, 30), w = Math.max(name.length * 6.1, 42) + 8, lx = Math.max(w / 2, Math.min(W - w / 2, cx));
      let side = k % 2, lv = edge[side].findIndex(e => lx - w / 2 > e);
      if (lv < 0) { side = 1 - side; lv = edge[side].findIndex(e => lx - w / 2 > e); if (lv < 0) lv = 2; }
      edge[side][lv] = lx + w / 2;
      const ly = side ? mid + 40 + lv * 30 : mid - 46 - lv * 30;
      g.append(svg("line.ld", { x1: cx, x2: cx, y1: mid, y2: side ? ly - 12 : ly + 18 }),
        svg("text.b", { x: lx, y: ly, "text-anchor": "middle" }, fmt.dm(mm.date)), svg("text", { x: lx, y: ly + 13, "text-anchor": "middle" }, name));
    });
    ms.forEach(mm => { const d = PM.dia(x(mm.date), mid, 7); if (!mm.it.ist) d.setAttribute("class", "open"); g.append(d); });

    /* current date writes back to the schedule */
    const cur = PM.msDate;
    /* a milestone row goes; the milestone at the end of a work package is only unmarked */
    const drop = mm => () => { if (mm.kind === "ms") P.items.splice(P.items.indexOf(mm.it), 1); else mm.it.msEnd = false; PM.commit(); PM.toast(L("Meilenstein gelöscht", "Milestone deleted"), L("Rückgängig", "Undo"), PM.undo); };
    const dev = mm => { const a = mm.it.ist || mm.date; if (!mm.it.base) return ""; const d = D.diff(mm.it.base, a); return d === 0 ? "0" : h("span", { class: d > 0 ? "late" : null }, (d > 0 ? "+" : "−") + Math.abs(d) + " " + L(Math.abs(d) === 1 ? "Tag" : "Tage", Math.abs(d) === 1 ? "day" : "days")); };
    const table = h("div.tbw", h("table.tb.meilensteine-t",
      h("thead", h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Meilenstein", "Milestone")), h("th", L("Basistermin", "Baseline")), h("th", L("Aktueller Termin", "Current date")), h("th", L("Ist-Termin", "Actual date")), h("th.r", L("Abweichung", "Deviation")), h("th.np"))),
      h("tbody", ms.map(mm => h("tr", { class: mm.it.ist ? "hit" : null },
        h("td.code", mm.code),
        h("td", h("div.ind", h("span.mk"), mm.kind === "ms" ? ui.item(mm) : ui.item(mm, { key: "msName", ph: mm.it.name }))),
        h("td", ui.date(mm.it, "base", { label: L("Basistermin", "Baseline") })),
        h("td", ui.date(cur(mm), "v", { commit: true, label: L("Aktueller Termin", "Current date") })),
        h("td", ui.date(mm.it, "ist", { commit: true, label: L("Ist-Termin", "Actual date") })),
        PM.live("td.dev", () => dev(mm)),
        h("td.rc.np", h("button.x", { type: "button", title: L("Meilenstein löschen", "Delete milestone"), "aria-label": L("Meilenstein löschen", "Delete milestone"), onclick: drop(mm) }, "×")))))),
      ui.addItem("ms"));

    return [h("div.meilensteine-w", g), table];
  }
});
})();
