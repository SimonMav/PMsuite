/* Projektwürdigkeit: rates a task against the pma criteria and says whether it is line work, a project or a large project. */
(() => {
const { L, h, ui, fmt } = PM;

PM.css("wuerdigkeit", `
.wuerdigkeit-res{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:14px 28px}
.wuerdigkeit-res .lab{margin-top:8px}
.wuerdigkeit-sw .numu{border-bottom:1.5px solid var(--line)}
.wuerdigkeit-tb{min-width:660px}
.wuerdigkeit-tb td:first-child{font-weight:600}
.wuerdigkeit-tb td.wuerdigkeit-w{padding:3px 0 3px 8px;white-space:nowrap}
.wuerdigkeit-tb tr:has(.seg [aria-pressed=true]) td:is(:nth-child(2),:nth-child(3)){color:var(--mute)}
.wuerdigkeit-tb tr:has(.seg [data-v=p][aria-pressed=true]) td:nth-child(2),
.wuerdigkeit-tb tr:has(.seg [data-v=g][aria-pressed=true]) td:nth-child(3){color:var(--ink);font-weight:700}
@media print{.wuerdigkeit-tb{min-width:0}.wuerdigkeit-tb .seg button{min-height:0;padding:1px 6px;font-size:8.5pt}}
`);

/* Starting values. Every organisation sets its own criteria and thresholds; the table is there to be changed. */
const defaults = () => [
  [L("Beteiligte Organisationseinheiten", "Organisational units involved"), L("2 oder 3", "2 or 3"), L("4 oder mehr", "4 or more")],
  [L("Neuartigkeit", "Novelty"), L("bekannte Aufgabe unter neuen Bedingungen", "a familiar task under new conditions"), L("neue Aufgabe, die Abläufe oder Strukturen verändert", "a new task that changes processes or structures")],
  [L("Arbeitsaufwand", "Effort"), L("ab 50 PT", "from 50 PD"), L("ab 250 PT", "from 250 PD")],
  [L("Budget", "Budget"), L("ab 25.000 EUR", "from EUR 25,000"), L("ab 150.000 EUR", "from EUR 150,000")],
  [L("Dauer", "Duration"), L("ab 3 Monaten", "from 3 months"), L("ab 9 Monaten", "from 9 months")],
  [L("Außenwirkung", "Visibility"), L("einzelne Kund:innen oder Lieferant:innen betroffen", "single customers or suppliers affected"), L("öffentlich sichtbar, viele Betroffene", "publicly visible, many affected")]
].map(([name, projekt, gross]) => ({ id: PM.uid(), name, projekt, gross, wahl: "" }));

const data = P => {
  const W = PM.def(PM.def(P, "kit", {}), "wuerdigkeit", {});
  if (!Array.isArray(W.kriterien)) W.kriterien = defaults();
  if (!("schwelle" in W)) W.schwelle = 4;
  return W;
};
/* Großprojekt when enough criteria say so, else Projekt when enough say Projekt or Großprojekt, else line work */
const verdict = W => {
  const ks = W.kriterien, t = Math.max(1, PM.num(W.schwelle) || 4);
  const g = ks.filter(k => k.wahl === "g").length, pg = g + ks.filter(k => k.wahl === "p").length;
  return { n: ks.length, open: ks.filter(k => !k.wahl).length, k: g >= t ? "g" : pg >= t ? "p" : "l", c: g >= t ? g : pg };
};

PM.register({
  id: "wuerdigkeit",
  title: () => L("Projektwürdigkeit", "Project or not?"),

  fill(P) { const ks = ((P.kit || {}).wuerdigkeit || {}).kriterien; return Array.isArray(ks) && ks.length ? ks.filter(k => k.wahl).length / ks.length : 0; },

  sample(P) {
    const W = PM.def(PM.def(P, "kit", {}), "wuerdigkeit", {});
    W.schwelle = 4; W.kriterien = defaults();
    ["p", "p", "p", "g", "p", "p"].forEach((v, i) => W.kriterien[i].wahl = v);
  },

  render() {
    const W = data(PM.P);
    const name = { l: L("Linientätigkeit", "Line work"), p: L("Projekt", "Project"), g: L("Großprojekt", "Large project") };
    return [
      h("div.wuerdigkeit-res",
        h("div",
          PM.live("div.big", () => { const v = verdict(W); return v.open === v.n ? "–" : name[v.k]; }),
          PM.live("div.lab", () => { const v = verdict(W); return v.c + L(" von ", " of ") + v.n + L(" Kriterien", " criteria") + (v.open ? " · " + v.open + L(" offen", " open") : ""); })),
        h("div.wuerdigkeit-sw", h("div.lab", L("Schwelle", "Threshold")),
          ui.num(W, "schwelle", { w: "3ch", min: 1, unit: L("Kriterien", "criteria"), label: L("Schwelle", "Threshold") }))),

      ui.h2(L("Kriterien", "Criteria")),
      ui.table(W.kriterien, [
        { k: "name", l: L("Kriterium", "Criterion"), w: "23%" },
        { k: "projekt", l: L("Projekt", "Project"), w: "24%" },
        { k: "gross", l: L("Großprojekt", "Large project"), w: "25%" },
        { k: "wahl", t: "seg", l: L("Einschätzung", "Rating"), cls: "wuerdigkeit-w", o: { cls: "sm", toggle: true },
          opts: [["l", L("Keines", "Neither"), L("weder Projekt noch Großprojekt", "neither project nor large project")], ["p", L("Projekt", "Project")], ["g", L("Großprojekt", "Large project")]] }
      ], { cls: "wuerdigkeit-tb", key: "wuerdigkeit", addLabel: L("Kriterium", "Criterion"), add: () => ({ id: PM.uid(), name: "", projekt: "", gross: "", wahl: "" }) }),

      /* what the plans say about this project, for comparison with the thresholds */
      PM.live("p.note", () => {
        const sp = PM.span(), c = PM.costs(), a = [];
        if (sp) a.push(fmt.n(sp.days) + L(" Tage", " days") + " (" + fmt.n(sp.days / 30.44, 1) + L(" Monate", " months") + ")");
        if (c.pt) a.push(fmt.pt(c.pt));
        if (c.total) a.push(fmt.eur(c.total));
        return a.length ? L("Laut Planung: ", "As planned: ") + a.join(" · ") : "";
      })
    ];
  }
});
})();
