/* Projekthandbuch: cover, contents and every plan of the handbook in order, for printing as one PDF. */
(() => {
const { L, h, ui, fmt } = PM;

const book = {
  id: "handbuch", raw: true, title: () => L("Projekthandbuch", "Project handbook"),
  render(ctx, main) {
    const P = PM.P, hb = PM.def(P, "handbuch", {}), log = PM.def(hb, "log", []), kontakte = PM.def(hb, "kontakte", []);
    const plans = PM.tools().filter(t => t.def.phb).sort((a, b) => Number(a.def.phb.split(".")[1]) - Number(b.def.phb.split(".")[1]));

    main.append(h("div.bar.np", ui.btn(L("Als PDF drucken", "Print as PDF"), PM.print, { pri: true }), ui.btn(L("Als Word speichern", "Save as Word"), () => PM.exp.run("docx", true)), h("span.note", L("Im Druckdialog „Als PDF sichern“ wählen.", "Choose “Save as PDF” in the print dialog."))));

    main.append(h("section.sheet.hbc",
      h("div.cvk", h("span", L("Projekthandbuch", "Project handbook"))),
      h("div.cvt.ro", P.name || L("Projekt", "Project")),
      h("div.cvf",
        ui.field(L("Projektleiter:in", "Project manager"), ui.text(P, "pl", { single: true, ph: "–" })),
        ui.field(L("Projektauftraggeber:in", "Project owner"), ui.text(P, "ag", { single: true, ph: "–" })),
        ui.field(L("Datum", "Date"), h("div.ed.ro", fmt.d(P.stand || PM.date.today())))),
      ui.h2(L("Inhalt", "Contents")),
      h("ol.toc", plans.map(t => h("li", h("a", { href: "#hb-" + t.id, onclick: e => { e.preventDefault(); const el = document.getElementById("hb-" + t.id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); } }, h("span.c", t.def.phb), h("span", t.title()))))),
      ui.h2(L("Änderungsverzeichnis", "Change log")),
      ui.table(log, [
        { k: "v", l: L("Version", "Version"), t: "line", w: "13%" },
        { k: "d", l: L("Datum", "Date"), t: "date", w: "20%" },
        { k: "t", l: L("Änderung", "Change") },
        { k: "w", l: L("Ersteller:in", "Author"), t: "who", w: "22%" }
      ], { add: () => ({ id: PM.uid(), v: "0." + (log.length + 1), d: PM.date.today(), t: "", w: P.pl || "" }), addLabel: L("Version", "Version"), key: "hblog" }),
      ui.h2(L("Ansprechpartner:innen", "Contacts")),
      ui.table(kontakte, [
        { k: "name", l: L("Name", "Name"), t: "who", w: "30%" },
        { k: "rolle", l: L("Rolle im Projekt", "Role in the project"), t: "line" },
        { k: "mail", l: L("E-Mail", "E-mail"), t: "line", w: "34%" }
      ], { add: () => ({ id: PM.uid(), name: "", rolle: "", mail: "" }), addLabel: L("Ansprechpartner:in", "Contact"), key: "hbkontakte" })));

    plans.forEach(t => PM.mount(t.def, main, { handbook: true, no: t.def.phb, id: "hb-" + t.id }));
  }
};
PM.register(book);
/* The sheets of the handbook without opening it, for the export from any plan. */
PM.handbook = () => { const m = h("main.desk"); book.render({}, m); return [...m.children].filter(x => x.matches(".sheet")); };
})();
