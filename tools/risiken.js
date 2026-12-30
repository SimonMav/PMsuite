/* Projektrisikoanalyse: risks with cost, probability, risk value, delay and measures. The matrix shows them at a glance. */
(() => {
const { L, h, ui, fmt, svg, num } = PM;
const val = r => num(r.kosten) * num(r.p) / 100;
const nice = v => { const e = 10 ** Math.floor(Math.log10(v || 1)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };

PM.css("risiken", `
.risiken-top{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:10px 44px;align-items:end;margin-bottom:26px}
.risiken-m{touch-action:none}
.risiken-m svg{display:block;width:100%;height:auto}
.risiken-m text{font-size:11.5px;fill:var(--ink)}
.risiken-m .q{fill:var(--mute);font-size:11px}
.risiken-m .gl{stroke:var(--line)}
.risiken-m .ax{stroke:var(--ink);stroke-width:1.5}
.risiken-m .iso{fill:none;stroke:var(--mute);stroke-dasharray:2 4}
.risiken-m .pt circle{fill:var(--bg);stroke:var(--ink);stroke-width:1.5}
.risiken-m .pt text{font-weight:800;font-size:12px;text-anchor:middle;pointer-events:none}
.risiken-m .pt{cursor:grab}
.risiken-m .pt.on circle{fill:var(--sel)}
.risiken-f{display:grid;gap:18px;padding-bottom:26px}
.risiken-t{min-width:900px}
.risiken-t td.no{padding:7px 8px;font-weight:800;font-variant-numeric:tabular-nums}
.risiken-ti{font-weight:700}
.risiken-q{display:flex;flex-wrap:wrap;font-size:13px}
.risiken-q .sl,.risiken-q .who{font-size:13px;color:var(--mute);min-height:28px;padding-top:2px;padding-bottom:2px}
.risiken-q .who{width:16ch;flex:1}
.risiken-q .risiken-ps{flex:1 1 100%}
.risiken-pc{display:none}
.hoch .risiken-top{grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);gap:10px 24px}
.hoch .risiken-t{table-layout:fixed}
.hoch .risiken-t col{width:52px!important}.hoch .risiken-t :is(col:nth-child(4),col:nth-child(8)){width:63px!important}.hoch .risiken-t col:nth-child(1){width:26px!important}
.hoch .risiken-t col:nth-child(2){width:172px!important}.hoch .risiken-t col:nth-child(7){width:auto!important}
.hoch .risiken-t th{padding-left:4px;padding-right:4px;font-size:11px}.hoch .risiken-t .num{width:100%!important;padding-left:2px;padding-right:4px}
.risiken-q .dtp{color:var(--mute)}
.risiken-k{font-size:11px;font-weight:600;color:var(--mute);padding:6px 8px 0;line-height:1}
.risiken-k+.ed{padding-top:2px}
@media screen and (max-width:760px){.risiken-top{grid-template-columns:minmax(0,1fr)}}
@media print{.risiken-q .risiken-ps{display:none}.risiken-pc{display:inline-block;padding:3px 8px;color:var(--mute)}.risiken-t{min-width:0}.risiken-q .sl:has(option[value=""]:checked){display:none}}
`);

PM.register({
  id: "risiken", phb: "1.17", land: true,
  title: () => L("Projektrisikoanalyse", "Risk analysis"),
  fill: P => { const a = Array.isArray(P.risiken) ? P.risiken : []; return a.length ? a.filter(r => r.praev || r.korr).length / a.length : 0; },
  stat: P => Array.isArray(P.risiken) && P.risiken.length ? { v: fmt.eur(PM.sum(P.risiken, val)), l: L("Risikowert", "Risk value") } : null,

  sample(P, S) {
    const N = S.N, id = c => (S.code(c) || {}).id || "";
    const r = (titel, ursache, kosten, p, delay, praev, korr, minKosten, strategie, wer, psp) => ({ id: PM.uid(), titel, ursache, kosten, p, delay, praev, korr, minKosten, strategie, wer, psp });
    P.risiken = [
      r(N("Umbau verzögert sich", "Fit-out runs late"), N("Handwerksbetriebe ausgelastet, Mängel bei der Abnahme", "Contractors at capacity, defects at acceptance"), 30000, 30, 3,
        N("Pönale im Bauvertrag, wöchentliche Baubesprechung", "Penalty clause in the contract, weekly site meeting"), N("Mietverlängerung am alten Standort um einen Monat", "Extend the old lease by one month"), 2500, "vermindern", S.R.fm, id("1.3.2")),
      r(N("Möbel werden verspätet geliefert", "Furniture arrives late"), N("Lieferzeiten von zehn Wochen und mehr", "Lead times of ten weeks or more"), 12000, 25, 2,
        N("Bestellung direkt nach Freigabe des Raumplans, Liefertermin vertraglich fixieren", "Order right after the floor plan is approved, fix the delivery date in the contract"), N("Bestandsmöbel übergangsweise mitnehmen", "Move existing furniture as a stopgap"), 0, "vermeiden", S.R.ek, id("1.3.3")),
      r(N("Internetanschluss nicht rechtzeitig", "Internet line not ready in time"), N("Provider benötigt Vorlauf, Hausanschluss fehlt", "Provider lead time, no building connection yet"), 40000, 15, 1,
        N("Anschluss sofort nach Vertragsabschluss bestellen", "Order the line as soon as the lease is signed"), N("Mobile Datenanbindung als Übergang", "Mobile data link as a bridge"), 1800, "vermindern", S.R.it, id("1.3.4")),
      r(N("Mängel bei der Rückgabe der alten Räume", "Defects when returning the old premises"), N("Rückbaupflichten im Mietvertrag unklar", "Restoration duties in the lease are unclear"), 18000, 40, 0,
        N("Vorbegehung mit der Vermieter:in acht Wochen vor Übergabe", "Walk-through with the landlord eight weeks before handover"), N("Rückbau durch Fachfirma, Kosten aus der Reserve", "Restoration by a contractor, paid from the reserve"), 600, "vermindern", S.R.fm, id("1.5.2")),
      r(N("Schlüsselpersonen fallen aus", "Key people are unavailable"), N("Parallelprojekte, Urlaub rund um den Umzugstermin", "Parallel projects, holidays around the moving date"), 8000, 20, 2,
        N("Stellvertretung je Rolle benennen, Urlaubssperre in der Umzugswoche", "Name a deputy per role, no leave in moving week"), N("Externe Unterstützung zukaufen", "Buy in external support"), 0, "tragen", S.R.pl, ""),
      r(N("Schäden beim Transport", "Damage in transit"), N("Empfindliche Geräte, enge Zufahrt", "Sensitive equipment, narrow access"), 15000, 10, 0,
        N("Transportversicherung über die Umzugsfirma", "Transit insurance through the movers"), N("Ersatzbeschaffung, Schadensmeldung binnen 24 Stunden", "Replacement purchase, claim within 24 hours"), 900, "verlagern", S.R.ek, id("1.4.3"))
    ];
  },

  render(ctx) {
    const P = PM.P, R = PM.def(P, "risiken", []);
    /* the work package a risk belongs to: chosen by name on screen, printed as its code */
    const hasAp = PM.wbs().some(r => !r.kids);
    const psp = r => { if (!hasAp) return null; const s = ui.psp(r, "psp", { none: L("Arbeitspaket", "Work package"), label: L("Arbeitspaket", "Work package") }); s.classList.add("risiken-ps"); return [s, PM.live("span.risiken-pc", () => PM.codeOf(r.psp))]; };
    const strat = [["vermeiden", L("vermeiden", "avoid")], ["vermindern", L("vermindern", "reduce")], ["verlagern", L("verlagern", "transfer")], ["tragen", L("selbst tragen", "accept")]];

    /* matrix: probability against cost, dotted lines of equal risk value; points can be dragged */
    const W = 640, H = 330, x0 = 62, x1 = W - 16, y0 = 26, y1 = H - 34;
    let top = 1, drag = -1;
    const scale = () => { const m = Math.max(10000, ...R.map(r => num(r.kosten))), st = nice(m / 4); top = st * Math.ceil(m * 1.05 / st); return st; };
    const X = p => x0 + (x1 - x0) * p / 100, Y = k => y1 - (y1 - y0) * k / top;
    const draw = () => {
      if (!R.length) return null;
      const st = drag >= 0 ? nice(top / 4) : scale();
      const g = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Risikomatrix", "Risk matrix") });
      for (let v = 0; v <= top + 1; v += st) g.append(svg("line.gl", { x1: x0, x2: x1, y1: Y(v), y2: Y(v) }), svg("text.q", { x: x0 - 8, y: Y(v) + 4, "text-anchor": "end" }, fmt.n(v)));
      for (let p = 0; p <= 100; p += 20) g.append(svg("line.gl", { x1: X(p), x2: X(p), y1: y0, y2: y1 }), svg("text.q", { x: X(p), y: y1 + 16, "text-anchor": "middle" }, p + " %"));
      [0.05, 0.15, 0.35].forEach(f => {
        const v = top * f; let d = "";
        for (let p = 2; p <= 100; p += 2) { const k = v * 100 / p; if (k > top) continue; d += (d ? "L" : "M") + X(p).toFixed(1) + " " + Y(k).toFixed(1); }
        g.append(svg("path.iso", { d }), svg("text.q", { x: x1 - 4, y: Y(v) - 5, "text-anchor": "end" }, fmt.eur(v)));
      });
      g.append(svg("line.ax", { x1: x0, x2: x1, y1, y2: y1 }), svg("line.ax", { x1: x0, x2: x0, y1: y0, y2: y1 }));
      g.append(svg("text.q", { x: x1, y: H - 3, "text-anchor": "end" }, L("Eintrittswahrscheinlichkeit", "Probability")), svg("text.q", { x: 0, y: 9 }, L("Risikokosten €", "Risk cost €")));
      R.forEach((r, i) => g.append(svg("g.pt" + (i === drag ? ".on" : ""), { "data-i": String(i), transform: "translate(" + X(Math.min(100, num(r.p))).toFixed(1) + " " + Y(Math.min(top, num(r.kosten))).toFixed(1) + ")" },
        svg("title", (r.titel || "") + " · " + fmt.eur(val(r))), svg("circle", { r: 11 }), svg("text", { y: 4 }, String(i + 1)))));
      g.chart = () => ({ xy: true, x: { min: 0, max: 100, step: 20, title: L("Eintrittswahrscheinlichkeit %", "Probability %") }, y: { min: 0, max: top, step: st, title: L("Risikokosten €", "Risk cost €"), format: "#,##0" }, series: [
        ...[0.05, 0.15, 0.35].map(f => { const v = top * f, pts = []; for (let p = Math.max(2, Math.ceil(v * 100 / top)); p <= 100; p += p < 20 ? 2 : 5) pts.push([p, Math.round(v * 100 / p)]); pts.push([100, Math.round(v)]); (pts.find(q => q[0] >= 88) || pts[0])[2] = fmt.eur(v); return { name: L("Risikowert ", "Risk value ") + fmt.eur(v), color: "#5d5b57", line: 0.75, dash: "sysDot", smooth: true, points: pts, labelPos: "t", labelColor: "#5d5b57" }; }),
        { name: L("Risiken", "Risks"), color: "#111111", fill: "#dcdad5", marker: 17, labelPos: "ctr", labelBold: true, points: R.map((r, i) => [Math.min(100, num(r.p)), num(r.kosten), String(i + 1), (i + 1) + " " + (r.titel || "")]) }] });
      return g;
    };
    const matrix = PM.live("div.risiken-m", draw);
    if (!ctx.handbook) {
      const at = e => { const s = matrix.querySelector("svg"), b = s.getBoundingClientRect(), k = W / b.width; return { p: ((e.clientX - b.left) * k - x0) / (x1 - x0) * 100, c: (y1 - (e.clientY - b.top) * k) / (y1 - y0) * top }; };
      matrix.addEventListener("pointerdown", e => { const t = e.target.closest && e.target.closest("[data-i]"); if (!t) return; e.preventDefault(); drag = +t.dataset.i; matrix.setPointerCapture(e.pointerId); PM.save(); });
      matrix.addEventListener("pointermove", e => {
        if (drag < 0) return; const q = at(e), step = nice(top / 40);
        R[drag].p = Math.max(0, Math.min(100, Math.round(q.p / 5) * 5)); R[drag].kosten = Math.max(0, Math.min(top, Math.round(q.c / step) * step)); PM.save();
      });
      const end = () => { if (drag < 0) return; drag = -1; PM.commit(); };
      matrix.addEventListener("pointerup", end); matrix.addEventListener("pointercancel", end);
    }

    const table = ui.table(R, [
      { l: L("Nr.", "No."), t: "node", w: "38px", cls: "no", get: (r, i) => String(i + 1) },
      { l: L("Risikobeschreibung, Ursache", "Risk, cause"), t: "node", w: "25%", get: r => h("div",
        ui.text(r, "titel", { single: true, cls: "risiken-ti", ph: L("Risiko", "Risk") }), ui.text(r, "ursache", { ph: L("Ursache", "Cause") }),
        h("div.risiken-q", ui.select(r, "strategie", strat, { none: L("Strategie", "Strategy"), label: L("Strategie", "Strategy") }), ui.who(r, "wer", { ph: L("Verantwortlich", "Responsible") }), psp(r))) },
      { k: "kosten", l: L("Risiko\u00adkosten €", "Risk cost €"), t: "num", iw: "8ch", o: { min: 0 } },
      { k: "p", l: L("Eintritts\u00adwahr\u00adschein\u00adlichkeit %", "Probability %"), t: "num", iw: "5ch", o: { min: 0, max: 100 } },
      { l: L("Risiko\u00adwert €", "Risk value €"), t: "calc", a: "r", calc: r => fmt.n(val(r)) },
      { k: "delay", l: L("Verzö\u00adgerung Wochen", "Delay weeks"), t: "num", iw: "5ch", o: { min: 0, digits: 1 } },
      { l: L("Präventive und korrektive Maßnahmen", "Preventive and corrective measures"), t: "node", w: "30%", get: r => h("div",
        h("div.risiken-k", L("präventiv", "preventive")), ui.text(r, "praev", { label: L("Präventive Maßnahmen", "Preventive measures") }),
        h("div.risiken-k", L("korrektiv", "corrective")), ui.text(r, "korr", { label: L("Korrektive Maßnahmen", "Corrective measures") })) },
      { k: "minKosten", l: L("Risiko\u00adminimie\u00adrungs\u00adkosten €", "Mitigation cost €"), t: "num", iw: "8ch", o: { min: 0 } }
    ], {
      key: "risiken", cls: "risiken-t", addLabel: L("Risiko", "Risk"), empty: L("Noch keine Risiken", "No risks yet"),
      add: () => ({ id: PM.uid(), titel: "", ursache: "", kosten: null, p: null, delay: null, praev: "", korr: "", minKosten: null, strategie: "", wer: "", psp: "" }),
      foot: () => [h("td", { colSpan: 2 }, L("Summe", "Total")), PM.live("td.r", () => fmt.n(PM.sum(R, r => r.kosten))), h("td"), PM.live("td.r", () => fmt.n(PM.sum(R, val))), h("td"), h("td"), PM.live("td.r", () => fmt.n(PM.sum(R, r => r.minKosten)))]
    });

    const fig = (fn, label) => h("div", PM.live("div.big", fn), h("div.lab", label));
    return [
      R.length ? h("div.risiken-top", matrix,
        h("div.risiken-f",
          fig(() => fmt.eur(PM.sum(R, val)), L("Risikowert gesamt (Risikobudget)", "Total risk value (risk budget)")),
          fig(() => fmt.eur(PM.sum(R, r => r.minKosten)), L("Risikominimierungskosten", "Mitigation cost")),
          fig(() => { const w = Math.max(0, ...R.map(r => num(r.delay))); return [fmt.n(w, 1), h("small", L(w === 1 ? "Woche" : "Wochen", w === 1 ? "week" : "weeks"))]; }, L("größte Verzögerung", "longest delay")))) : null,
      table
    ];
  }
});
})();
