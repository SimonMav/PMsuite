/* Arbeitstage: counts working days between two dates and finds the end date for a number of working days, with Austrian public holidays. */
(() => {
const { L, h, ui, fmt, num } = PM, D = PM.date;

PM.css("arbeitstage", `
.arbeitstage-g{margin-top:6px}
.arbeitstage-g .h2{margin-top:22px;min-height:43px}
.arbeitstage-in{display:grid;grid-template-columns:1fr 1fr;gap:0 22px;margin-bottom:24px}
.arbeitstage-g .big+.lab{margin-top:8px}
.arbeitstage-n .num{text-align:left;padding-left:0}
.arbeitstage-k{margin-top:10px;font-variant-numeric:tabular-nums}
.arbeitstage-f{margin-top:20px;font-size:13px;color:var(--mute)}
.arbeitstage-f table{border-collapse:collapse;margin-top:2px}
.arbeitstage-f td{padding:3px 8px 3px 0;font-variant-numeric:tabular-nums}
.arbeitstage-f td:first-child{white-space:nowrap;width:1%;padding-right:16px}
`);

/* Easter Sunday as a day number, anonymous Gregorian algorithm */
const easter = y => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const k = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), j = c % 4, l = (32 + 2 * e + 2 * i - k - j) % 7, m = Math.floor((a + 11 * k + 22 * l) / 451), q = k + l - 7 * m + 114;
  return D.toD(y + "-" + Math.floor(q / 31) + "-" + (q % 31 + 1));
};
/* Austrian public holidays of one year: Map(day number → [de, en]) */
const cache = new Map();
const holidays = y => {
  if (cache.has(y)) return cache.get(y);
  const m = new Map(), e = easter(y), fix = (mo, d, de, en) => m.set(D.toD(y + "-" + mo + "-" + d), [de, en]);
  fix(1, 1, "Neujahr", "New Year's Day"); fix(1, 6, "Heilige Drei Könige", "Epiphany");
  m.set(e + 1, ["Ostermontag", "Easter Monday"]);
  fix(5, 1, "Staatsfeiertag", "Labour Day");
  m.set(e + 39, ["Christi Himmelfahrt", "Ascension Day"]); m.set(e + 50, ["Pfingstmontag", "Whit Monday"]); m.set(e + 60, ["Fronleichnam", "Corpus Christi"]);
  fix(8, 15, "Mariä Himmelfahrt", "Assumption Day"); fix(10, 26, "Nationalfeiertag", "National Day"); fix(11, 1, "Allerheiligen", "All Saints' Day");
  fix(12, 8, "Mariä Empfängnis", "Immaculate Conception"); fix(12, 25, "Christtag", "Christmas Day"); fix(12, 26, "Stefanitag", "St Stephen's Day");
  cache.set(y, m); return m;
};
const holiday = n => holidays(D.parts(n).y).get(n);
const weekday = n => { const wd = D.parts(n).wd; return wd > 0 && wd < 6; };
const works = (n, hol) => weekday(n) && !(hol && holiday(n));
const MAX = 36600;
/* working days from a to b, both counted, and the holidays that cost a weekday */
const between = (von, bis, hol) => {
  if (!D.isISO(von) || !D.isISO(bis)) return null;
  const a = D.toD(von), b = D.toD(bis); if (b < a || b - a > MAX) return null;
  let work = 0; const free = [];
  for (let n = a; n <= b; n++) { if (works(n, hol)) work++; else if (hol && weekday(n)) free.push(n); }
  return { work, days: b - a + 1, free };
};
/* the day on which the given number of working days is reached; the start counts when it is a working day */
const endOf = (start, tage, hol) => {
  const t = Math.ceil(num(tage)); if (!D.isISO(start) || t < 1 || t > MAX) return null;
  let n = D.toD(start), c = 0;
  for (;; n++) if (works(n, hol) && ++c === t) return n;
};
const cal = n => fmt.n(n) + (n === 1 ? L(" Kalendertag", " calendar day") : L(" Kalendertage", " calendar days"));
const WD = () => L("Sonntag Montag Dienstag Mittwoch Donnerstag Freitag Samstag", "Sunday Monday Tuesday Wednesday Thursday Friday Saturday").split(" ");

PM.register({
  id: "arbeitstage",
  title: () => L("Arbeitstage", "Working days"),

  fill(P) { const A = (P.kit || {}).arbeitstage || {}; return D.isISO(A.von) && D.isISO(A.bis) ? 1 : 0; },

  sample(P) {
    const sp = PM.span(P);
    PM.def(P, "kit", {}).arbeitstage = { von: sp.s, bis: sp.e, start: sp.s, tage: 20, feiertage: true };
  },

  render() {
    const A = PM.def(PM.def(PM.P, "kit", {}), "arbeitstage", {}), sp = PM.span();
    if (typeof A.feiertage !== "boolean") A.feiertage = true;
    const res = () => between(A.von, A.bis, A.feiertage), end = () => endOf(A.start, A.tage, A.feiertage);
    return [
      ui.check(A, "feiertage", { text: L("Feiertage Österreich", "Austrian public holidays") }),
      h("div.g2.arbeitstage-g",
        h("div",
          ui.h2(L("Zeitraum", "Period"), sp ? ui.btn(L("Projektdauer übernehmen", "Use project dates"), () => PM.commit(() => { A.von = sp.s; A.bis = sp.e; }), { q: true, sm: true }) : null),
          h("div.arbeitstage-in", ui.field(L("Von", "From"), ui.date(A, "von")), ui.field(L("Bis", "To"), ui.date(A, "bis"))),
          PM.live("div.big", () => { const r = res(); return r ? fmt.n(r.work) : "–"; }),
          h("div.lab", L("Arbeitstage, erster und letzter Tag mitgezählt", "Working days, first and last day included")),
          PM.live("div.arbeitstage-k", () => { const r = res(); return r ? cal(r.days) + " · " + fmt.n(r.days / 7, 1) + L(" Wochen", " weeks") : ""; }),
          PM.live("div.arbeitstage-f", () => { const r = res(), wd = WD(); return !r || !r.free.length ? [] : [
            h("div.lab", r.free.length + " " + L(r.free.length === 1 ? "Feiertag an einem Werktag" : "Feiertage an Werktagen", r.free.length === 1 ? "public holiday on a weekday" : "public holidays on weekdays")),
            h("table", h("tbody", r.free.slice(0, 60).map(n => h("tr", h("td", wd[D.parts(n).wd].slice(0, 2) + " " + fmt.d(D.toISO(n))), h("td", L(...holiday(n))))),
              r.free.length > 60 ? h("tr", h("td", "+ " + (r.free.length - 60)), h("td")) : null))]; })),
        h("div",
          ui.h2(L("Dauer", "Duration")),
          h("div.arbeitstage-in", ui.field(L("Start", "Start"), ui.date(A, "start")),
            ui.field(L("Arbeitstage", "Working days"), ui.num(A, "tage", { w: "100%", min: 0, label: L("Arbeitstage", "Working days") }), { cls: "arbeitstage-n" })),
          PM.live("div.big", () => { const n = end(); return n == null ? "–" : fmt.d(D.toISO(n)); }),
          PM.live("div.lab", () => { const n = end(); return L("Endtermin", "End date") + (n == null ? "" : ", " + WD()[D.parts(n).wd]); }),
          PM.live("div.arbeitstage-k", () => { const n = end(); return n == null ? "" : cal(n - D.toD(A.start) + 1); })))
    ];
  }
});
})();
