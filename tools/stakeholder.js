/* Projekt-Stakeholderanalyse: who is affected by the project, how they stand to it, how much they can move it, and what is done about it. */
(() => {
const { L, h, ui, svg } = PM;
const HALT = () => [[-2, L("sehr negativ", "very negative")], [-1, L("eher negativ", "negative")], [0, L("neutral", "neutral")], [1, L("mäßig positiv", "positive")], [2, L("sehr positiv", "very positive")]];
const EINF = () => [[1, L("kein", "none")], [2, L("mäßig", "moderate")], [3, L("sehr stark", "very strong")]];
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const hv = s => lim(Math.round(PM.num(s.haltung)), -2, 2), ev = s => lim(Math.round(PM.num(s.einfluss)) || 1, 1, 3);
const sign = s => hv(s) > 0 ? "+" : hv(s) < 0 ? "–" : "~";
const has = v => !!String(v || "").trim();
const tip = s => (s.name || "–") + " · " + HALT()[hv(s) + 2][1] + " · " + L("Einfluss ", "influence ") + EINF()[ev(s) - 1][1];

PM.css("stakeholder", `
.stakeholder-ch{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:10px 34px;align-items:start}
.stakeholder-ch>div{overflow-x:auto}
.stakeholder-g,.stakeholder-m{display:block;width:100%;height:auto}
.stakeholder-g{min-width:600px}.stakeholder-m{min-width:330px}
.stakeholder-g text{fill:var(--ink);font-size:13px}
.stakeholder-g .nr{fill:var(--mute);font-size:11px;font-weight:600}
.stakeholder-g .cl{fill:var(--mute);font-size:11.5px;font-weight:700}
.stakeholder-g .lg{fill:var(--mute);font-size:11.5px}
.stakeholder-g line{stroke:var(--ink);stroke-width:1}
.stakeholder-g .fr{fill:none;stroke:var(--ink);stroke-width:1.2;stroke-dasharray:5 4}
.stakeholder-g .pbx{fill:var(--ink)}
.stakeholder-g .bxt{fill:var(--bg);font-weight:800;font-stretch:108%}
.stakeholder-g .smk circle{fill:var(--bg);stroke:var(--ink);stroke-width:1.5}
.stakeholder-g .smk text{font-weight:700}
.stakeholder-g .smk.neg circle{fill:var(--ink)}.stakeholder-g .smk.neg text{fill:var(--bg)}
.stakeholder-m text{fill:var(--mute);font-size:11px}
.stakeholder-m .at{fill:var(--ink);font-weight:700}
.stakeholder-m .gl{stroke:var(--line);stroke-width:1}
.stakeholder-m .mid{stroke:var(--ink);stroke-width:1;stroke-dasharray:3 3}
.stakeholder-m .fr{fill:none;stroke:var(--ink);stroke-width:1.5}
.stakeholder-m .pt{cursor:grab;touch-action:none}
.stakeholder-m .pt.drag{cursor:grabbing}
.stakeholder-m .pt circle{fill:var(--bg);stroke:var(--ink);stroke-width:1.5}
.stakeholder-m .pt:hover circle,.stakeholder-m .pt.drag circle{fill:var(--sel)}
.stakeholder-m .pt text{fill:var(--ink);font-weight:700;font-variant-numeric:tabular-nums;pointer-events:none}
.stakeholder-t{min-width:900px;table-layout:fixed}
.stakeholder-t .sl,.stakeholder-t .dt{width:100%}
@media screen and (max-width:900px){.stakeholder-ch{grid-template-columns:minmax(0,1fr)}}
.hoch .stakeholder-ch{grid-template-columns:minmax(0,1fr);gap:18px}
.hoch .stakeholder-ch>div+div{width:70%;margin:0 auto}
.hoch .stakeholder-t col:nth-child(1){width:28px!important}.hoch .stakeholder-t col:nth-child(2){width:142px!important}
.hoch .stakeholder-t col:nth-child(3){width:98px!important}.hoch .stakeholder-t col:nth-child(6){width:104px!important}
.stakeholder-u{padding:0 8px 4px;font-size:12px;color:var(--mute)}
@media print{.stakeholder-ch>div{overflow:visible}.stakeholder-g,.stakeholder-m,.stakeholder-t{min-width:0}.stakeholder-ch{break-inside:avoid}}
`);

/* a) the project in the centre, project-internal stakeholders inside the dashed frame, the others around it by cluster */
function graphic(list) {
  const W = 760, cx = W / 2, RH = 30, FW = 236, BH = 46, groups = [], ht = [0, 0];
  const rows = list.map((s, i) => ({ s, n: i + 1 })), inn = rows.filter(r => r.s.intern);
  rows.filter(r => !r.s.intern).forEach(r => { const c = String(r.s.cluster || "").trim(); let g = groups.find(x => x.c === c); if (!g) groups.push(g = { c, rows: [] }); g.rows.push(r); });
  groups.forEach(g => { g.k = ht[0] <= ht[1] ? 0 : 1; g.y = ht[g.k] ? ht[g.k] + 16 : 0; ht[g.k] = g.y + 20 + g.rows.length * RH; });
  const top = inn.slice(0, Math.ceil(inn.length / 2)), bot = inn.slice(top.length);
  const fh = BH / 2 + 12 + top.length * RH, body = Math.max(ht[0], ht[1], fh * 2 + 40), H = body + 46, cy = 10 + body / 2;
  const g = svg("svg.stakeholder-g", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Stakeholder-Grafik", "Stakeholder map") });
  const lines = svg("g"), marks = svg("g");
  const mark = (r, x, y) => {
    const e = ev(r.s);
    return svg("g.smk" + (hv(r.s) < 0 ? ".neg" : ""), svg("title", tip(r.s)), svg("circle", { cx: x, cy: y, r: 3 + e * 3 }),
      svg("text", { x, y, dy: ".34em", "text-anchor": "middle", style: { fontSize: 9 + e * 2.5 + "px" } }, sign(r.s)));
  };
  /* number next to the marker, name outside of it */
  const label = (r, x, y, end) => { const nr = svg("tspan.nr", String(r.n)), nm = PM.clip(r.s.name || "–", 26); return svg("text", { x, y, dy: ".34em", "text-anchor": end ? "end" : "start" }, end ? [nm + "  ", nr] : [nr, "  " + nm]); };

  groups.forEach(gr => {
    const d = gr.k ? 1 : -1, mx = cx + d * (FW / 2 + 46), y0 = cy - ht[gr.k] / 2 + gr.y;
    marks.append(svg("text.cl", { x: mx - d * 12, y: y0 + 11, "text-anchor": gr.k ? "start" : "end" }, PM.clip(gr.c || L("Ohne Cluster", "No cluster"), 32)));
    gr.rows.forEach((r, j) => {
      const y = y0 + 20 + j * RH + RH / 2;
      lines.append(svg("line", { x1: cx + d * FW / 2, y1: cy + lim((y - cy) * .3, 8 - fh, fh - 8), x2: mx, y2: y }));
      marks.append(mark(r, mx, y), label(r, mx + d * 20, y, !gr.k));
    });
  });
  const tx = cx - FW / 2 + 26, iy = (j, up) => cy + (up ? -1 : 1) * (BH / 2 + 6 + RH / 2 + j * RH);
  if (inn.length) lines.append(svg("line", { x1: tx, x2: tx, y1: iy(top.length - 1, true), y2: bot.length ? iy(bot.length - 1) : cy }));
  top.forEach((r, j) => marks.append(mark(r, tx, iy(j, true)), label(r, tx + 20, iy(j, true))));
  bot.forEach((r, j) => marks.append(mark(r, tx, iy(j)), label(r, tx + 20, iy(j))));
  g.append(lines,
    svg("rect.fr", { x: cx - FW / 2, y: cy - fh, width: FW, height: fh * 2 }),
    svg("text.cl", { x: cx - FW / 2, y: cy - fh - 7 }, L("Projektorganisation (intern)", "Project organisation (internal)")),
    svg("rect.pbx", { x: cx - FW / 2 + 12, y: cy - BH / 2, width: FW - 24, height: BH }),
    svg("text.bxt", { x: cx, y: cy, dy: ".34em", "text-anchor": "middle" }, PM.clip(PM.P.name || L("Projekt", "Project"), 24)),
    marks,
    svg("text.lg", { x: cx, y: H - 8, "text-anchor": "middle" }, L("+ unterstützend    ~ neutral    – kritisch    Größe: Einfluss", "+ supportive    ~ neutral    – critical    size: influence")));
  return g;
}

/* b) influence over attitude; a point can be dragged into another cell */
function matrix(list) {
  const W = 460, X0 = 72, Y0 = 8, X1 = W - 2, cw = (X1 - X0) / 5, ch = 68, GH = ch * 3, H = Y0 + GH + 44, cells = {};
  const g = svg("svg.stakeholder-m", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": L("Einfluss und Einstellung", "Influence and attitude") });
  for (let c = 1; c < 5; c++) g.append(svg("line.gl", { x1: X0 + c * cw, x2: X0 + c * cw, y1: Y0, y2: Y0 + GH }));
  for (let r = 1; r < 3; r++) g.append(svg("line.gl", { x1: X0, x2: X1, y1: Y0 + r * ch, y2: Y0 + r * ch }));
  g.append(svg("line.mid", { x1: X0 + 2.5 * cw, x2: X0 + 2.5 * cw, y1: Y0, y2: Y0 + GH }), svg("line.mid", { x1: X0, x2: X1, y1: Y0 + GH / 2, y2: Y0 + GH / 2 }), svg("rect.fr", { x: X0, y: Y0, width: X1 - X0, height: GH }));
  [[0, 0, L("Maßnahmen planen, steuern", "Plan and steer measures")], [1, 0, L("Unterstützung sichern", "Secure support")], [0, 1, L("Beobachten", "Observe")], [1, 1, L("Informieren", "Inform")]]
    .forEach(([r, b, t]) => g.append(svg("text.at", { x: r ? X1 - 7 : X0 + 7, y: b ? Y0 + GH - 8 : Y0 + 16, "text-anchor": r ? "end" : "start" }, t)));
  HALT().forEach(([v, t]) => g.append(svg("text", { x: X0 + (v + 2.5) * cw, y: Y0 + GH + 16, "text-anchor": "middle" }, t)));
  EINF().forEach(([v, t]) => g.append(svg("text", { x: X0 - 8, y: Y0 + (3.5 - v) * ch + 4, "text-anchor": "end" }, t)));
  g.append(svg("text.at", { x: X0 + 2.5 * cw, y: H - 6, "text-anchor": "middle" }, L("Einstellung", "Attitude")), svg("text.at", { x: 0, y: Y0 + 11 }, L("Einfluss", "Influence")));

  const at = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(g.getScreenCTM().inverse());
  const drag = (node, s) => node.addEventListener("pointerdown", e => {
    if (e.button) return;
    e.preventDefault(); node.setPointerCapture(e.pointerId); node.classList.add("drag"); g.append(node);
    const p0 = at(e); let moved = false;
    const move = m => { const p = at(m); moved = moved || Math.hypot(p.x - p0.x, p.y - p0.y) > 3; node.setAttribute("transform", "translate(" + (p.x - p0.x) + " " + (p.y - p0.y) + ")"); };
    const end = u => {
      node.removeEventListener("pointermove", move); node.removeEventListener("pointerup", end); node.removeEventListener("pointercancel", end);
      node.classList.remove("drag"); node.removeAttribute("transform");
      if (!moved || u.type === "pointercancel") return;
      const p = at(u), hl = lim(Math.floor((p.x - X0) / cw), 0, 4) - 2, ei = 3 - lim(Math.floor((p.y - Y0) / ch), 0, 2);
      if (hl !== hv(s) || ei !== ev(s)) PM.commit(() => { s.haltung = hl; s.einfluss = ei; });
    };
    node.addEventListener("pointermove", move); node.addEventListener("pointerup", end); node.addEventListener("pointercancel", end);
  });
  list.forEach((s, i) => { const k = hv(s) + "|" + ev(s); (cells[k] = cells[k] || []).push({ s, n: i + 1 }); });
  Object.values(cells).forEach(a => {
    const nr = Math.ceil(a.length / 3);
    a.forEach((p, j) => {
      const row = Math.floor(j / 3), inRow = row < nr - 1 ? 3 : a.length - row * 3;
      const x = X0 + (hv(p.s) + 2.5) * cw + (j % 3 - (inRow - 1) / 2) * 23, y = Y0 + (3.5 - ev(p.s)) * ch + (row - (nr - 1) / 2) * 23;
      const node = svg("g.pt", svg("title", tip(p.s)), svg("circle", { cx: x, cy: y, r: 10 }), svg("text", { x, y, dy: ".35em", "text-anchor": "middle" }, String(p.n)));
      drag(node, p.s); g.append(node);
    });
  });
  return g;
}

PM.register({
  id: "stakeholder", phb: "1.4", land: true,
  title: () => L("Projekt-Stakeholderanalyse", "Stakeholder analysis"),

  fill(P) {
    const a = (Array.isArray(P.stakeholder) ? P.stakeholder : []).filter(s => s && (hv(s) !== 0 || ev(s) >= 2));
    return a.length ? a.filter(s => has(s.massnahme)).length / a.length : 0;
  },

  sample(P, S) {
    const N = S.N, R = S.R;
    const C = { po: N("Projektorganisation", "Project organisation"), un: N("Unternehmen intern", "Inside the company"), vm: N("Vermieter:innen", "Landlords"), dl: N("Dienstleister", "Service providers"), so: N("Sonstige", "Others") };
    const row = (name, cluster, intern, haltung, einfluss, beziehung, massnahme, wer, day) => ({ id: PM.uid(), name, cluster, intern, haltung, einfluss, beziehung, massnahme, wer, wann: S.D(day) });
    P.stakeholder = [
      row(N("Projektauftraggeber:in", "Project owner"), C.po, true, 2, 3, N("Hat den Umzug initiiert, erwartet Termin- und Budgettreue", "Initiated the move, expects dates and budget to hold"), N("Projektauftraggeber:in-Sitzung alle zwei Wochen, Entscheidungsbedarf früh ankündigen", "Project owner meeting every two weeks, announce pending decisions early"), R.pl, 7),
      row(N("Projektteam", "Project team"), C.po, true, 1, 2, N("Arbeitet neben dem Tagesgeschäft im Projekt, hohe Auslastung", "Works on the project alongside daily business, high workload"), N("Verfügbarkeit mit den Linienvorgesetzten vereinbaren, Projektstart-Workshop durchführen", "Agree availability with line managers, hold a project start workshop"), R.pl, 2),
      row(N("Mitarbeiter:innen", "Staff"), C.un, false, -1, 2, N("Teils längerer Arbeitsweg, Sorge um die neue Sitzordnung", "Longer commute for some, worries about the new seating"), N("Laufend informieren, Besichtigung des neuen Standorts anbieten, Wünsche zum Belegungsplan einholen", "Keep informed, offer a visit to the new site, collect wishes for the seating plan"), R.hr, 35),
      row(N("Betriebsrat", "Works council"), C.un, false, 0, 3, N("Muss dem Belegungsplan zustimmen, achtet auf die Qualität der Arbeitsplätze", "Has to approve the seating plan, watches the quality of the workplaces"), N("Früh in die Raumplanung einbinden, Zustimmung vor Beginn des Umbaus einholen", "Involve early in space planning, obtain approval before the fit-out starts"), R.hr, 30),
      row(N("Vermieter:in alt", "Landlord, old site"), C.vm, false, -2, 2, N("Verliert einen langjährigen Mieter, prüft die Rückgabe streng", "Loses a long-standing tenant, will inspect the return strictly"), N("Vorbegehung vereinbaren, Rückbaupflichten schriftlich klären", "Arrange a pre-inspection, clarify restoration duties in writing"), R.fm, 60),
      row(N("Vermieter:in neu", "Landlord, new site"), C.vm, false, 2, 3, N("Will langfristige Mieter, gibt Umbauten frei", "Wants long-term tenants, approves alterations"), N("Umbaupläne vor Vertragsunterzeichnung abstimmen, feste Ansprechperson vereinbaren", "Agree fit-out plans before signing, name one contact person"), R.fm, 21),
      row(N("Umzugsfirma", "Removal company"), C.dl, false, 1, 2, N("Auftragnehmerin, der Termin am Umzugswochenende ist kritisch", "Contractor, the date on the moving weekend is critical"), N("Fixtermin und Pönale vertraglich festlegen, beide Standorte gemeinsam begehen", "Fix the date and a penalty in the contract, walk through both sites together"), R.ek, 32),
      row(N("Kund:innen", "Customers"), C.so, false, 0, 1, N("Erwarten durchgehende Erreichbarkeit und rechtzeitig die neue Adresse", "Expect uninterrupted availability and the new address in good time"), N("Adressänderung drei Wochen vorher ankündigen, Telefonumleitung am Umzugstag", "Announce the new address three weeks ahead, divert phones on moving day"), R.hr, 60)
    ];
  },

  /* in portrait the cluster moves below the name: the words of the other columns need the room */
  hoch(sheet) {
    const S = PM.P.stakeholder || [], t = sheet.querySelector(".stakeholder-t"); if (!t) return;
    [...t.tBodies[0].rows].forEach((tr, i) => { const s = S[i]; if (s && tr.cells.length > 4) { const u = [s.cluster, s.intern ? L("intern", "internal") : ""].filter(Boolean).join(" · "); if (u) tr.cells[1].append(h("div.stakeholder-u", u)); } });
    [...t.rows].forEach(tr => { if (tr.cells.length > 4) { tr.cells[3].remove(); tr.cells[2].remove(); } });
    const col = t.querySelectorAll("col"); col[3].remove(); col[2].remove();
  },

  render(ctx) {
    const S = PM.def(PM.P, "stakeholder", []);
    const pick = (row, key, opts, get, label) => ui.select({ get v() { return get(row); }, set v(x) { row[key] = Number(x); } }, "v", opts, { label });
    const out = [];
    if (S.length) out.push(h("div.stakeholder-ch",
      PM.live("div", () => graphic(S)),
      h("div", PM.live("div", () => matrix(S)), ctx.handbook ? null : ui.note(L("Punkte ziehen ändert Einstellung und Einfluss.", "Drag a point to change attitude and influence.")))),
      ui.h2(L("Stakeholder und Maßnahmen", "Stakeholders and measures")));
    out.push(ui.table(S, [
      { t: "node", l: L("Nr.", "No."), cls: "code", w: "38px", get: (row, i) => String(i + 1) },
      { k: "name", l: L("Stakeholder", "Stakeholder"), w: "15%" },
      { k: "cluster", l: L("Cluster", "Cluster"), w: "13%" },
      { k: "intern", l: L("intern", "internal"), t: "check", a: "c", w: "52px", title: L("Teil der Projektorganisation", "Part of the project organisation") },
      { t: "node", l: L("Einstellung, Einfluss", "Attitude, influence"), w: "128px", get: row => [pick(row, "haltung", HALT(), hv, L("Einstellung", "Attitude")), pick(row, "einfluss", EINF(), ev, L("Einfluss", "Influence"))] },
      { k: "beziehung", l: L("Beziehung (Beschreibung und Einschätzung)", "Relation (description and assessment)") },
      { k: "massnahme", l: L("Maßnahmen", "Measures") },
      { t: "node", l: L("Wer, wann", "Who, when"), w: "132px", get: row => [ui.who(row, "wer", { ph: L("Wer", "Who") }), ui.date(row, "wann", { label: L("Wann", "When") })] }
    ], { add: () => ({ id: PM.uid(), name: "", cluster: S.length ? S[S.length - 1].cluster || "" : "", intern: false, haltung: 0, einfluss: 1, beziehung: "", massnahme: "", wer: "", wann: "" }),
      addLabel: L("Stakeholder", "Stakeholder"), key: "stakeholder", cls: "stakeholder-t", empty: L("Noch keine Stakeholder", "No stakeholders yet") }));
    return out;
  }
});
})();
