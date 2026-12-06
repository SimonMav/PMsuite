/* Projektfunktionendiagramm: which role is responsible for, works on, is informed about or decides each work package. */
(() => {
const { L, h, ui } = PM;

PM.css("funktionen", `
.funktionen-t{table-layout:fixed}
.funktionen-t th.funktionen-g{padding:0 0 4px 7px;border-bottom:0;border-left:1px solid var(--line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.funktionen-t th.funktionen-h{padding:6px 0 8px;text-align:center;border-left:1px solid var(--line)}
.funktionen-h span{display:inline-block;writing-mode:vertical-rl;transform:rotate(180deg);height:min(var(--fh,150px),150px);text-align:left;line-height:1.25;color:var(--ink)}
.funktionen-t td.funktionen-x{border-left:1px solid var(--line)}
.funktionen-t tbody tr:not(.grp):hover>td{background:var(--soft)}
.funktionen-n .ind{align-items:baseline;gap:0}
.funktionen-n .mk{margin:0 1px 0 11px;align-self:center}
.funktionen-w{margin-left:auto;padding:0 8px 0 10px;font-size:12px;color:var(--red);white-space:nowrap}
.funktionen-c{display:grid;place-items:center;width:100%;height:32px;border:0;border-radius:0;background:transparent;padding:0;outline-offset:-3px}
.funktionen-c:hover{background:var(--sel)}
.funktionen-m{display:inline-grid;place-items:center;width:22px;height:22px;border:1.5px solid transparent;font-style:normal;font-weight:700;font-size:13px;line-height:1}
.funktionen-m[data-v=V]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.funktionen-m[data-v=M]{border-color:var(--ink)}
.funktionen-l{display:flex;flex-wrap:wrap;gap:6px 26px;margin:14px 0 0;font-size:13px}
.funktionen-l span{display:inline-flex;align-items:center;gap:8px}
@media print{.funktionen-c{height:16px}.funktionen-m{width:14px;height:14px;font-size:7.5pt}.funktionen-h span{height:min(var(--fh,118px),118px)}.funktionen-t th.funktionen-h{padding:4px 0 5px}.funktionen-t td.txt,.funktionen-t td.code,.funktionen-n .ed{padding-top:1px;padding-bottom:1px;line-height:1.2}.funktionen-l{margin-top:8px;font-size:9pt}}
`);

const ORDER = ["", "V", "M", "I", "E"];
const FN = () => ({ V: L("Verantwortung", "Responsibility"), M: L("Mitarbeit", "Collaboration"), I: L("bekommt Information", "is informed"), E: L("trifft Entscheidung", "decides") });
/* columns of the matrix: owner, manager, team members, contributors. g groups them in the header */
const roles = P => {
  const o = PM.org(P), nm = (m, d) => m.title || m.name || d;
  return [{ k: "pag", l: L("Projektauftraggeber:in", "Project owner"), g: 0 }, { k: "pl", l: L("Projektleiter:in", "Project manager"), g: 1 },
    ...o.team.map(m => ({ k: m.id, l: nm(m, L("Projektteammitglied", "Project team member")), g: 1 })),
    ...o.staff.map(m => ({ k: m.id, l: nm(m, L("Projektmitarbeiter:in", "Project contributor")), g: 2 }))];
};
const vs = (it, rs) => rs.filter(r => (it.fn || {})[r.k] === "V").length;
/* The upright column heads get a fixed length, measured from the longest role. Left to itself the browser
   makes the header row too short when the table is printed inside the handbook. */
let cv = null;
const tw = s => { cv = cv || document.createElement("canvas").getContext("2d"); cv.font = "600 12px Archivo,'Helvetica Neue',Arial,sans-serif"; return cv.measureText(s).width; };

PM.register({
  id: "funktionen", phb: "1.10", land: true,
  title: () => L("Projektfunktionendiagramm", "Responsibility chart"),
  fill: P => { const a = PM.aps(P), rs = roles(P); return a.length ? a.filter(r => vs(r.it, rs) === 1).length / a.length : 0; },

  sample(P, S) {
    const o = PM.org(P), R = S.R, tm = t => (o.team.find(m => m.title === t) || {}).id, st = i => (o.staff[i] || {}).id;
    const key = t => t === R.pl ? "pl" : tm(t), all = [R.fm, R.it, R.hr, R.ek].map(tm);
    /* PSP code: [owner, roles that collaborate] */
    const plan = {
      "1.1.1": ["I"], "1.1.2": ["E", all], "1.1.3": ["I"], "1.1.4": ["E", all], "1.1.5": ["E", all], "1.1.6": ["E"],
      "1.2.1": ["E", [tm(R.hr), tm(R.ek)]], "1.2.2": ["E", ["pl", tm(R.it)]],
      "1.3.1": ["", [tm(R.hr), tm(R.it)]], "1.3.2": ["I", [tm(R.ek), st(0)]], "1.3.3": ["", [tm(R.fm)]], "1.3.4": ["", [st(1), st(0)]],
      "1.4.1": ["", [tm(R.fm)]], "1.4.2": ["", [tm(R.it), st(2)]], "1.4.3": ["I"], "1.4.4": ["", [tm(R.it), st(1), st(0)]],
      "1.5.1": ["I", [st(2)]], "1.5.2": ["I", [st(0)]]
    };
    for (const c in plan) {
      const it = S.code(c); if (!it) continue;
      const f = it.fn = {}, [pag, ms] = plan[c], v = key(it.r);
      (ms || []).forEach(k => { if (k) f[k] = "M"; });
      if (pag) f.pag = pag;
      if (v) f[v] = "V";
    }
  },

  render(ctx) {
    const P = PM.P, rows = PM.wbs(), rs = roles(P), F = FN(), leaf = rows.filter(r => !r.kids);
    /* the columns are the project team: it can be named here as well as in the charter and the organisation chart */
    ctx.bar(ui.btn(L("Rollen", "Roles"), e => { const team = PM.org().team; PM.pop(e.currentTarget, [h("div.lab", L("Projektteam", "Project team")),
      ui.list(team, { key: "title", make: () => ({ id: PM.uid(), title: "", name: "", tasks: "" }), ph: L("Rolle oder Name", "Role or name") })],
      { onclose: () => { for (let i = team.length - 1; i >= 0; i--) if (!team[i].title && !team[i].name && !team[i].tasks) team.splice(i, 1); PM.commit(); } }); }, { sm: true }));
    if (!leaf.length) return ui.empty(L("Noch keine Arbeitspakete", "No work packages yet"), ui.addItem("ap"));
    const mark = v => h("i.funktionen-m", { "data-v": v || null }, v);
    const grid = leaf.map(r => rs.map(role => {
      const say = v => role.l + " · " + r.code + " " + r.it.name + (v ? ": " + v + " " + F[v] : "");
      const paint = v => { b.replaceChildren(mark(v)); b.title = v ? F[v] : ""; b.setAttribute("aria-label", say(v)); };
      const set = v => { const f = PM.def(r.it, "fn", {}); if (v) f[role.k] = v; else delete f[role.k]; paint(v); PM.save(); };
      const cur = () => { const v = (r.it.fn || {})[role.k]; return ORDER.includes(v) ? v : ""; };
      const b = h("button.funktionen-c", { type: "button",
        onclick: () => set(ORDER[(ORDER.indexOf(cur()) + 1) % ORDER.length]),
        onkeydown: e => {
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          const k = e.key.toUpperCase(), y = leaf.indexOf(r), x = rs.indexOf(role);
          const to = k === "ARROWUP" ? [y - 1, x] : k === "ARROWDOWN" ? [y + 1, x] : k === "ARROWLEFT" ? [y, x - 1] : k === "ARROWRIGHT" ? [y, x + 1] : null;
          if (to) { e.preventDefault(); const n = (grid[to[0]] || [])[to[1]]; if (n) n.focus(); }
          else if (k.length === 1 && "VMIE".includes(k)) { e.preventDefault(); set(k); }
          else if (k === "BACKSPACE" || k === "DELETE") { e.preventDefault(); set(""); }
        } });
      paint(cur()); return b;
    }));
    /* work packages need exactly one responsible role */
    const warn = r => PM.live("span.funktionen-w.np", () => { const n = vs(r.it, rs); return n === 1 ? "" : n ? n + " × V" : L("kein V", "no V"); });
    const span = g => rs.filter(r => r.g === g).length, staff = span(2);

    return [
      h("div.tbw", h("table.tb.funktionen-t", { style: { "--fh": Math.ceil(Math.max(20, ...rs.map(r => tw(r.l))) * 1.06 + 4) + "px", minWidth: 270 + rs.length * 40 + "px", maxWidth: 470 + rs.length * 86 + "px" } },
        h("colgroup", h("col", { style: { width: "64px" } }), h("col", { style: { width: "36%" } }), rs.map(() => h("col"))),
        h("thead",
          h("tr", h("th", { colSpan: 3, style: { borderBottom: "0" } }), h("th.funktionen-g", { colSpan: span(1) }, L("Projektteam", "Project team")), staff ? h("th.funktionen-g", { colSpan: staff }, L("Projektmitarbeiter:innen", "Project contributors")) : null),
          h("tr", h("th", L("PSP-Code", "WBS code")), h("th", L("Arbeitspaket", "Work package")), rs.map(r => h("th.funktionen-h", { title: r.l }, h("span", r.l))))),
        h("tbody", rows.map(r => r.kids
          ? h("tr.grp" + (r.level === 0 ? ".l0" : ""), h("td.code", r.code), h("td.txt", { colSpan: rs.length + 1 }, r.it.name))
          : h("tr", h("td.code", r.code),
            h("td.funktionen-n", h("div.ind", { style: { paddingLeft: Math.max(0, r.level - 1) * 16 + "px" } }, r.kind === "ms" ? h("span.mk") : null, ui.item(r), r.kind === "ap" ? warn(r) : null)),
            grid[leaf.indexOf(r)].map(b => h("td.funktionen-x", b)))))), ui.addItem("ap")),
      h("div.funktionen-l", ORDER.slice(1).map(v => h("span", mark(v), F[v]))),
      ui.note(L("Klicken wechselt V, M, I, E · Tasten V M I E setzen den Wert, Rücktaste löscht, Pfeiltasten bewegen", "Click cycles V, M, I, E · keys V M I E set the value, Backspace clears, arrow keys move"))
    ];
  }
});
})();
