/* Projektorganigramm: who holds which role in the project, as a chart and as the role table of the handbook. */
(() => {
const { L, h, ui } = PM;

PM.css("organigramm", `
.organigramm-w{overflow-x:auto;padding:10px 0 6px}
.organigramm-c{--g:12px;--k:1.5px solid var(--ink)}
.organigramm-top{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}
.organigramm-pag{grid-column:2;display:flex;flex-direction:column;align-items:center;position:relative;padding-bottom:24px}
.organigramm-pag::before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:var(--k)}
.organigramm-side{grid-column:3;display:flex;align-items:flex-start;position:relative;padding:0 0 26px 30px}
.organigramm-side::before{content:"";position:absolute;left:0;top:22px;width:30px;border-top:var(--k)}
.organigramm-grp{position:relative;border:1px dashed var(--ink)}
.organigramm-grp>b{position:absolute;top:-9px;left:10px;background:var(--bg);padding:0 6px;font-size:11.5px;font-weight:600;color:var(--mute);white-space:nowrap}
.organigramm-pla{flex:1;display:flex;flex-wrap:wrap;gap:8px;padding:16px 12px 12px}
.organigramm-pla .bx{flex:1 1 130px;width:auto}
.organigramm-team{padding:26px 14px 16px}
.organigramm-pl{display:flex;justify-content:center;position:relative}
.organigramm-pl::before{content:"";position:absolute;left:50%;bottom:100%;height:27px;border-left:var(--k)}
.organigramm-pl .bx{background:var(--ink);color:var(--bg)}
.organigramm-pl.has{padding-bottom:20px}
.organigramm-pl.has::after{content:"";position:absolute;left:50%;bottom:0;height:20px;border-left:var(--k)}
.organigramm-cols,.organigramm-staff{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:var(--g)}
.organigramm-cols{--cw:calc((100% - (var(--n) - 1) * var(--g)) / var(--n));position:relative;padding-top:20px}
.organigramm-cols::before{content:"";position:absolute;top:0;left:calc(var(--cw) / 2);right:calc(var(--cw) / 2);border-top:var(--k)}
.organigramm-cols.thru::before{right:calc(var(--cw) - 11.5px)}
.organigramm-cols.thru.one::before{left:10px;right:50%}
.organigramm-tm{position:relative;display:flex}
.organigramm-tm>.bx{font-weight:700}
.organigramm-tm::before{content:"";position:absolute;top:-20px;left:50%;height:20px;border-left:var(--k)}
.organigramm-tm.has::after{content:"";position:absolute;left:10px;top:100%;height:17px;border-left:var(--k)}
.organigramm-tm.thru::before{left:10px;height:auto;bottom:-17px}
.organigramm-staff{padding:0 15px}
.organigramm-t{min-width:660px}
.organigramm-t td.organigramm-r{font-weight:700}
.organigramm-t .organigramm-i>.ed{padding-left:24px}
.organigramm-t .sl{width:100%}
`);

const TM = () => L("Projektteammitglied", "Project team member"), MA = () => L("Projektmitarbeiter:in", "Project contributor");
const org = P => { const o = PM.org(P); PM.def(o, "pagTasks", ""); PM.def(o, "plTasks", ""); return o; };

PM.register({
  id: "organigramm", phb: "1.6", land: true,
  title: () => L("Projektorganigramm", "Project organisation"),
  fill: P => { const t = PM.org(P).team; return t.length ? t.filter(m => String(m.tasks || "").trim()).length / t.length : 0; },

  sample(P, S) {
    const N = S.N, o = org(P), member = k => o.team.find(m => m.title === S.R[k]);
    o.pagTasks = N("Projektauftrag und Budget freigeben, Standort und Mietvertrag entscheiden, Projekt abnehmen", "Approve charter and budget, decide on site and lease, accept the project");
    o.plTasks = N("Projekt planen, koordinieren und steuern, Projektteam führen, an die Geschäftsführung berichten", "Plan, coordinate and control the project, lead the team, report to management");
    const tasks = {
      fm: N("Flächenbedarf, Standortsuche, Umbau, Übergabe der alten Räume", "Space needs, site search, fit-out, handover of the old premises"),
      it: N("Netzwerk, Telefonie, Arbeitsplatzrechner, Drucker", "Network, telephony, workstations, printers"),
      hr: N("Belegungsplan, Information der Mitarbeiter:innen, Abstimmung mit dem Betriebsrat", "Seating plan, staff information, coordination with the works council"),
      ek: N("Angebote, Bestellungen, Verträge mit Umzugsfirma und Lieferant:innen", "Quotes, orders, contracts with movers and suppliers")
    };
    Object.keys(tasks).forEach(k => { const m = member(k); if (m) m.tasks = tasks[k]; });
    const staff = (k, title, t) => ({ id: PM.uid(), title, name: "", tasks: t, lead: (member(k) || {}).id || "" });
    o.staff = [
      staff("fm", N("Haustechnik", "Building services"), N("Umbau begleiten, Schlüssel und Zutritt, Mängel beheben", "Supervise the fit-out, keys and access, fix defects")),
      staff("it", N("Netzwerktechnik", "Network engineering"), N("Verkabelung, WLAN, Serverraum", "Cabling, Wi-Fi, server room")),
      staff("hr", N("Empfang", "Front desk"), N("Adressänderung, Post, Beschriftung der Umzugskartons", "Change of address, mail, labelling of moving boxes"))
    ];
  },

  render() {
    const P = PM.P, O = org(P), PAG = L("Projektauftraggeber:in", "Project owner"), PL = L("Projektleiter:in", "Project manager");
    const bx = (label, sub, cls) => h("div.bx" + (cls || ""), h("span.bxl", label), sub ? h("span.bxs", sub) : null);
    const mbx = (m, d) => bx(m.title || m.name || d, m.title && m.name ? m.name : null);

    /* chart: owner on top, the team (manager and members) in one frame, contributors below their member */
    const chart = () => {
      const ids = new Set(O.team.map(m => m.id)), under = id => O.staff.filter(s => (ids.has(s.lead) ? s.lead : "") === id);
      const direct = under(""), n = O.team.length + (direct.length ? 1 : 0);
      const list = ss => ss.length ? h("ul.btlist", ss.map(s => h("li", mbx(s, MA())))) : null;
      return h("div.organigramm-c", { style: { "--n": n || 1, minWidth: Math.max(n * 152, O.pla.length ? 640 : 280) + "px" } },
        h("div.organigramm-top",
          h("div.organigramm-pag", bx(PAG, P.ag, ".lv0")),
          O.pla.length ? h("div.organigramm-side", h("div.organigramm-grp.organigramm-pla", h("b", L("Projektlenkungsausschuss", "Steering committee")), O.pla.map(m => mbx(m, "–")))) : null),
        h("div.organigramm-grp.organigramm-team", h("b", L("Projektteam", "Project team")),
          h("div.organigramm-pl" + (n ? ".has" : ""), bx(PL, P.pl, ".lv0")),
          n ? h("div.organigramm-cols" + (direct.length ? ".thru" : "") + (n === 1 ? ".one" : ""),
            O.team.map(m => h("div.organigramm-tm" + (under(m.id).length ? ".has" : ""), mbx(m, TM()))),
            direct.length ? h("div.organigramm-tm.thru") : null) : null),
        n ? h("div.organigramm-staff", O.team.map(m => h("div", list(under(m.id)))), direct.length ? h("div", list(direct)) : null) : null);
    };

    /* table: one row per role, grouped as in the handbook */
    const focus = id => requestAnimationFrame(() => PM.focus(document.querySelector('.organigramm-t tr[data-id="' + CSS.escape(id) + '"] .ed')));
    const del = (arr, row) => h("td.rc.np", h("button.x", { type: "button", title: L("Zeile löschen", "Delete row"), "aria-label": L("Zeile löschen", "Delete row"), onclick: () => {
      arr.splice(arr.indexOf(row), 1);
      PM.commit(); PM.toast(L("Zeile gelöscht", "Row deleted"), L("Rückgängig", "Undo"), PM.undo);
    } }, "×"));
    const fixed = (label, tKey, nKey) => h("tr",
      h("td.txt.organigramm-r", label),
      h("td", ui.text(O, tKey, { label: label + ", " + L("Aufgabenbereiche", "responsibilities") })),
      h("td", ui.text(P, nKey, { single: true, ph: "–", label: label + ", " + L("Name", "name") })), h("td"), h("td.rc.np"));
    const group = (label, arr, one, make, cells) => [
      h("tr.l0.grp" + (arr.length ? "" : ".np"), h("td.txt", { colSpan: 5 }, label)),
      arr.map(row => h("tr", { "data-id": row.id },
        h("td.organigramm-i", ui.text(row, "title", { single: true, ph: one, label: L("Projektrolle", "Project role") })),
        cells(row), del(arr, row))),
      h("tr.np", h("td", { colSpan: 5 }, h("button.add", { type: "button", onclick: () => { const r = make(); arr.push(r); PM.commit(); focus(r.id); } }, "+ " + one)))
    ];
    const tasks = row => h("td", ui.text(row, "tasks", { label: L("Aufgabenbereiche / Skills", "Responsibilities / skills") }));
    const name = row => h("td", ui.text(row, "name", { single: true, label: L("Name", "Name") }));
    const leads = () => O.team.map(m => [m.id, m.title || m.name || TM()]);

    return [
      h("div.organigramm-w", PM.live("div", chart)),
      ui.h2(L("Projektrollen", "Project roles")),
      h("div.tbw", h("table.tb.organigramm-t",
        h("colgroup", h("col", { style: { width: "24%" } }), h("col"), h("col", { style: { width: "21%" } }), h("col", { style: { width: "17%" } }), h("col.rcc")),
        h("thead", h("tr", h("th", L("Projektrolle", "Project role")), h("th", L("Aufgabenbereiche / Skills", "Responsibilities / skills")), h("th", L("Name", "Name")), h("th", L("Zugeordnet zu", "Assigned to")), h("th.np"))),
        h("tbody",
          fixed(PAG, "pagTasks", "ag"), fixed(PL, "plTasks", "pl"),
          group(L("Projektteammitglieder", "Project team members"), O.team, TM(), () => ({ id: PM.uid(), title: "", name: "", tasks: "" }),
            row => [tasks(row), name(row), h("td")]),
          group(L("Projektmitarbeiter:innen", "Project contributors"), O.staff, MA(), () => ({ id: PM.uid(), title: "", name: "", tasks: "", lead: (O.team[0] || {}).id || "" }),
            row => [tasks(row), name(row), h("td", ui.select(row, "lead", leads(), { none: PL, label: L("Zugeordnet zu", "Assigned to") }))]),
          group(L("Projektlenkungsausschuss", "Steering committee"), O.pla, L("Mitglied", "Member"), () => ({ id: PM.uid(), title: "", name: "" }),
            row => [h("td"), name(row), h("td")]))))
    ];
  }
});
})();
