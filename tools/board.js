/* Board: the task board for agile work inside the project (Scrum, Kanban). Cards move from the backlog through the sprint to done. */
(() => {
const { L, h, ui, fmt } = PM;
let sx = 0;   /* horizontal scroll of the board, kept across re-renders */

PM.css("board", `
.board-head{display:flex;flex-wrap:wrap;gap:12px 28px;align-items:flex-end;margin-bottom:28px}
.board-head .fld{flex:0 1 150px}
.board-head .board-goal{flex:1 1 320px}
.board-fig{flex:none;margin-left:auto;text-align:right}
.board-fig .lab{margin:7px 0 0}
.board-wrap{overflow-x:auto;margin:0 -4px;padding:0 4px 4px}
.board-cols{display:grid;grid-template-columns:repeat(var(--n),minmax(224px,1fr));gap:0 18px}
.board-col{display:flex;flex-direction:column}
.board-ch{border-top:1.5px solid var(--ink);padding-top:2px;margin-bottom:12px}
.board-cn{display:flex;align-items:flex-start}
.board-cn .ed{flex:1;padding-left:0;font-weight:800;font-stretch:108%}
.board-cm{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12.5px;color:var(--mute);font-variant-numeric:tabular-nums}
.board-cm b{font-size:22px;line-height:1;font-weight:800;font-stretch:66%;color:var(--ink)}
.board-cm b.board-over{color:var(--red)}
.board-wl{margin-left:5px}
.board-wl .num{min-height:24px;padding:1px 4px;font-size:12.5px;text-align:left}
.board-cc{flex:1;min-height:36px}
.board-col>.add{align-self:flex-start}
.board-card{border:1.5px solid var(--ink);background:var(--bg);margin-bottom:8px;cursor:grab;break-inside:avoid;-webkit-touch-callout:none}
.board-ct{display:flex;align-items:flex-start}
.board-ct .ed{flex:1;padding:7px 8px 3px;min-height:30px;font-size:14px;line-height:1.3}
.board-x{flex:none;border:0;background:transparent;width:24px;height:30px;padding:0;color:var(--mute);opacity:0;font-size:15px;line-height:1}
.board-x:hover{color:var(--red)}
.board-card:hover .board-x,.board-card:focus-within .board-x,.board-ch:hover .board-x,.board-x:focus-visible{opacity:1}
@media(hover:none){.board-x{opacity:.7}}
.board-cb{display:flex;align-items:center;font-size:12.5px;color:var(--mute)}
.board-cb .who{flex:1;min-height:27px;padding:2px 8px;font-size:12.5px;color:var(--mute)}
.board-cb .who:focus{color:var(--ink)}
.hoch .board-ct .ed{font-size:12px}
.board-cb .dtp{flex:1;padding:2px 8px;font-size:12.5px;color:var(--mute)}
.board-cb .num{min-height:27px;padding:2px 3px 2px 0;font-size:12.5px;font-weight:700;color:var(--ink)}
.board-cb .unit{font-size:11px;padding-right:8px}
.board-psp{position:relative;flex:none;padding:2px 0 2px 8px;font-weight:600;font-stretch:88%;font-variant-numeric:tabular-nums;cursor:pointer}
.board-psp:hover{color:var(--ink)}
.board-psp:focus-within{outline:3px solid var(--red);outline-offset:1px}
.board-psp .sl{position:absolute;inset:0;width:100%;height:100%;min-height:0;padding:0;opacity:0}
.board-drag{opacity:.3}
.board-ghost{position:fixed;z-index:50;margin:0;pointer-events:none;opacity:.8}
.board-ins{position:relative;height:3px;margin:-5.5px 0 2.5px;background:var(--red);pointer-events:none}
.board-ins::before{content:"";position:absolute;left:0;top:-3px;width:9px;height:9px;background:var(--red);transform:rotate(45deg)}
.board-dragging,.board-dragging *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}
@media print{
  .board-wrap{overflow:visible;margin:0;padding:0}
  .board-cols{grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0 12px}
  .board-card{cursor:default}
  .board-cb input::placeholder{color:transparent}
  .board-cm{min-height:24px}
  .board-wl .num{min-height:0;padding-top:0;padding-bottom:0}
}
`);

const COLS = () => [["Backlog", "Backlog"], ["Sprint", "Sprint"], ["In Arbeit", "In progress"], ["Review", "Review"], ["Fertig", "Done"]].map(n => ({ id: PM.uid(), name: L(n[0], n[1]), wip: null }));

PM.register({
  id: "board", wide: true,
  title: () => L("Board", "Board"),
  fill: P => P.board && Array.isArray(P.board.cards) && P.board.cards.length ? 1 : 0,

  sample(P, S) {
    const N = S.N, R = S.R, cols = COLS();
    cols[2].wip = 3;
    const card = (c, de, en, wer, sp, code) => ({ id: PM.uid(), col: cols[c].id, text: N(de, en), wer, sp, psp: (S.code(code) || {}).id || "" });
    P.board = {
      ziel: N("Am Umzugstag sind die neuen Räume bezugsfertig und alle Kartons gepackt", "On moving day the new premises are ready and every box is packed"),
      start: S.D(63), end: S.D(81), cols,
      cards: [
        card(0, "Schlüssel und Zutrittskarten ausgeben", "Hand out keys and access cards", R.fm, 2, "1.4.4"),
        card(0, "Adressänderung an Kund:innen und Lieferant:innen senden", "Send the change of address to customers and suppliers", R.hr, 3, "1.5.1"),
        card(1, "Telefonie und WLAN am neuen Standort testen", "Test telephony and Wi-Fi at the new site", R.it, 5, "1.3.4"),
        card(1, "Umzugskartons und Etiketten an die Abteilungen verteilen", "Distribute boxes and labels to the departments", R.hr, 2, "1.4.2"),
        card(1, "Halteverbotszone für den Umzugstag beantragen", "Apply for a no-parking zone on moving day", R.ek, 1, "1.4.1"),
        card(2, "Netzwerkverkabelung im 2. Stock abschließen", "Finish network cabling on the 2nd floor", R.it, 8, "1.3.4"),
        card(2, "Liefertermin und Aufbau der Möbel abstimmen", "Agree delivery date and assembly of the furniture", R.ek, 3, "1.3.3"),
        card(2, "Malerarbeiten in den Besprechungsräumen", "Paint the meeting rooms", R.fm, 5, "1.3.2"),
        card(3, "Trennwände im Großraumbüro setzen", "Put up partition walls in the open-plan office", R.fm, 8, "1.3.2"),
        card(3, "Beschriftungssystem für Kartons und Räume festlegen", "Define the labelling scheme for boxes and rooms", R.hr, 2, "1.4.2"),
        card(4, "Ablaufplan mit der Umzugsfirma abstimmen", "Agree the running order with the movers", R.ek, 3, "1.4.1"),
        card(4, "Belegungsplan mit dem Betriebsrat freigeben", "Release the seating plan with the works council", R.fm, 5, "1.3.1")
      ]
    };
  },

  render(ctx) {
    const P = PM.P, B = PM.def(P, "board", {});
    PM.def(B, "ziel", ""); PM.def(B, "start", ""); PM.def(B, "end", "");
    const cards = PM.def(B, "cards", []);
    if (!PM.def(B, "cols", []).length) B.cols = COLS();
    const cols = B.cols, ids = new Set(cols.map(c => c.id)), wbs = {};
    cards.forEach(c => { if (!ids.has(c.col)) c.col = cols[0].id; });
    PM.wbs().forEach(r => { wbs[r.id] = r; });
    const of = col => cards.filter(c => c.col === col.id), points = list => PM.sum(list, c => c.sp);
    const find = id => document.querySelector('.board-card[data-id="' + CSS.escape(id) + '"]');
    const later = fn => queueMicrotask(fn);   /* after the re-render has restored the scroll position */

    /* put a card at position k of a column; the order inside a column is the order in the array */
    const move = (card, colId, k) => {
      cards.splice(cards.indexOf(card), 1); card.col = colId;
      const inCol = cards.filter(c => c.col === colId), before = inCol[k];
      cards.splice(before ? cards.indexOf(before) : inCol.length ? cards.indexOf(inCol[inCol.length - 1]) + 1 : cards.length, 0, card);
      PM.commit(); later(() => { const el = find(card.id); if (el) el.focus(); });
    };

    /* drag with the pointer: mouse and pen after a few pixels, touch after a long press */
    const startDrag = (e, card, el) => {
      const ed = e.target.closest(".ed");
      if (e.button || e.target.closest("input,select,button,label") || (ed && ed === document.activeElement)) return;
      const x0 = e.clientX, y0 = e.clientY, r0 = el.getBoundingClientRect(), touch = e.pointerType === "touch", wrap = el.closest(".board-wrap");
      let on = false, ghost, ins, target = null, timer = 0;
      const begin = () => {
        on = true;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        getSelection().removeAllRanges();
        ghost = el.cloneNode(true); ghost.classList.add("board-ghost"); ghost.style.width = r0.width + "px"; ghost.style.left = r0.left + "px"; ghost.style.top = r0.top + "px";
        ins = h("div.board-ins"); document.body.append(ghost);
        el.classList.add("board-drag"); document.body.classList.add("board-dragging");
      };
      const track = ev => {
        const x = ev.clientX, y = ev.clientY, wr = wrap.getBoundingClientRect();
        ghost.style.left = r0.left + x - x0 + "px"; ghost.style.top = r0.top + y - y0 + "px";
        if (x > wr.right - 36) wrap.scrollLeft += 14; else if (x < wr.left + 36) wrap.scrollLeft -= 14;
        const mid = c => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; };
        const colEl = [...wrap.querySelectorAll(".board-col")].reduce((a, c) => !a || Math.abs(mid(c) - x) < Math.abs(mid(a) - x) ? c : a, null);
        const body = colEl.querySelector(".board-cc"), rest = [...body.children].filter(c => c !== el && c !== ins);
        let k = rest.findIndex(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
        if (k < 0) k = rest.length;
        target = { col: colEl.dataset.id, k };
        if (ins.parentNode !== body || ins.nextSibling !== (rest[k] || null)) body.insertBefore(ins, rest[k] || null);
      };
      const onMove = ev => {
        if (!on) {
          const far = Math.hypot(ev.clientX - x0, ev.clientY - y0);
          if (touch) { if (far > 8) end(); return; }
          if (far < 5) return;
          begin();
        }
        ev.preventDefault(); track(ev);
      };
      const noScroll = ev => { if (on) ev.preventDefault(); };
      const onKey = ev => { if (ev.key === "Escape" && on) { ev.preventDefault(); end(); } };
      const end = ev => {
        clearTimeout(timer);
        document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerup", end); document.removeEventListener("pointercancel", end);
        document.removeEventListener("keydown", onKey, true); el.removeEventListener("touchmove", noScroll);
        if (!on) return;
        on = false; ghost.remove(); ins.remove(); el.classList.remove("board-drag"); document.body.classList.remove("board-dragging");
        if (ev && ev.type === "pointerup" && target) move(card, target.col, target.k);
      };
      document.addEventListener("pointermove", onMove); document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
      document.addEventListener("keydown", onKey, true);
      if (touch) { el.addEventListener("touchmove", noScroll, { passive: false }); timer = setTimeout(() => { begin(); track(e); }, 320); }
    };

    const cardEl = (card, col, i, n) => {
      const ci = cols.indexOf(col), r = wbs[card.psp];
      const el = h("div.board-card", { tabIndex: 0, role: "group", "data-id": card.id, "aria-label": card.text || L("Karte", "Card") });
      const ed = ui.text(card, "text", { single: true, ph: L("Karte", "Card"), label: L("Karte", "Card"), onenter: () => el.focus(), onkey: e => { if (e.key === "Escape") el.focus(); } });
      el.append(
        h("div.board-ct", ed, h("button.board-x.np", { type: "button", title: L("Karte löschen", "Delete card"), "aria-label": L("Karte löschen", "Delete card"),
          onclick: () => { cards.splice(cards.indexOf(card), 1); PM.commit(); PM.toast(L("Karte gelöscht", "Card deleted"), L("Rückgängig", "Undo"), PM.undo); } }, "×")),
        h("div.board-cb",
          h("label.board-psp" + (r ? "" : ".np"), { title: r ? r.code + " " + r.it.name : L("Arbeitspaket", "Work package") }, r ? r.code : L("PSP", "WBS"),
            ui.psp(card, "psp", { commit: true, label: L("Arbeitspaket", "Work package") })),
          ui.who(card, "wer", { ph: L("Wer", "Who") }),
          ui.num(card, "sp", { unit: "SP", w: "3.4ch", min: 0, label: L("Story Points", "Story points") })));
      el.addEventListener("pointerdown", e => startDrag(e, card, el));
      el.addEventListener("contextmenu", e => { if (document.body.classList.contains("board-dragging")) e.preventDefault(); });
      el.addEventListener("keydown", e => {
        if (e.target !== el) return;
        const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0, dy = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
        if (e.key === "Enter") { e.preventDefault(); PM.focus(ed); }
        if (!dx && !dy) return;
        e.preventDefault();
        const to = cols[ci + dx], j = i + dy;
        if (e.altKey) { if (dx && to) move(card, to.id, Math.min(i, of(to).length)); else if (dy && j >= 0 && j < n) move(card, col.id, j); }
        else { const list = dx ? (to ? of(to) : []) : of(col), next = list[dx ? Math.min(i, list.length - 1) : j]; if (next) find(next.id).focus(); }
      });
      return el;
    };

    const column = col => {
      const list = of(col);
      return h("section.board-col", { "data-id": col.id },
        h("div.board-ch",
          h("div.board-cn", ui.text(col, "name", { single: true, ph: L("Spalte", "Column"), label: L("Spalte", "Column") }),
            cols.length > 2 ? h("button.board-x.np", { type: "button", title: L("Spalte löschen", "Delete column"), "aria-label": L("Spalte löschen", "Delete column"), onclick: () => {
              const at = cols.indexOf(col), to = cols[at ? at - 1 : 1];
              cards.forEach(c => { if (c.col === col.id) c.col = to.id; }); cols.splice(at, 1); PM.commit();
              PM.toast(L("Spalte gelöscht", "Column deleted"), L("Rückgängig", "Undo"), PM.undo);
            } }, "×") : null),
          h("div.board-cm",
            h("span", { title: L("Karten / WIP-Limit", "Cards / WIP limit") },
              PM.live(() => { const k = of(col).length; return h("b" + (col.wip != null && k > col.wip ? ".board-over" : ""), String(k)); }),
              h("span.board-wl" + (col.wip == null ? ".np" : ""), "/", ui.num(col, "wip", { w: "5.5ch", ph: "WIP", min: 0, commit: true, label: L("WIP-Limit", "WIP limit") }))),
            PM.live(() => fmt.n(points(of(col))) + " SP"))),
        h("div.board-cc", list.map((c, i) => cardEl(c, col, i, list.length))),
        h("button.add.np", { type: "button", onclick: () => {
          const c = { id: PM.uid(), col: col.id, text: "", wer: "", sp: null, psp: "" };
          cards.push(c); PM.commit(); later(() => { const el = find(c.id); if (el) PM.focus(el.querySelector(".ed")); });
        } }, "+ " + L("Karte", "Card")));
    };

    ctx.bar(ui.btn("+ " + L("Spalte", "Column"), () => {
      const c = { id: PM.uid(), name: "", wip: null };
      cols.splice(cols.length - 1, 0, c); PM.commit(); later(() => PM.focus(document.querySelector('.board-col[data-id="' + CSS.escape(c.id) + '"] .ed')));
    }, { sm: true }));

    const wrap = h("div.board-wrap", { onscroll: () => { sx = wrap.scrollLeft; } },
      h("div.board-cols", { style: { "--n": cols.length } }, cols.map(column)));
    later(() => { wrap.scrollLeft = sx; });

    return [
      h("div.board-head",
        ui.field(L("Sprint-Ziel", "Sprint goal"), ui.text(B, "ziel", { ph: "…" }), { cls: "board-goal" }),
        ui.field(L("Sprint-Start", "Sprint start"), ui.date(B, "start")),
        ui.field(L("Sprint-Ende", "Sprint end"), ui.date(B, "end")),
        h("div.board-fig",
          PM.live("div.big", () => [fmt.n(points(of(cols[cols.length - 1]))), h("small", "/ " + fmt.n(points(cards)))]),
          h("div.lab", L("Story Points fertig", "Story points done")))),
      wrap,
      ctx.handbook ? null : ui.note(L("Karte ziehen oder mit der Tastatur: Alt + ← / → in die Nachbarspalte, Alt + ↑ / ↓ in der Spalte", "Drag a card or use the keyboard: Alt + ← / → to the next column, Alt + ↑ / ↓ within the column"))
    ];
  }
});
})();
