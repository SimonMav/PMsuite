# PMsuite

Project management tools that run in the browser. No framework, no build step, no backend, no external requests.
The method follows pma / IPMA (pm baseline 3.1): the tools are the plans of an Austrian Projekthandbuch, plus
controlling, closing and a small toolbox. German and English.

PMsuite is an independent project, not affiliated with or endorsed by pma or IPMA.

## Start

Open `index.html`. Some browsers do not load fonts or share storage between local files, so serving the folder is the safe way:

```
python3 -m http.server 8765
```

then open http://127.0.0.1:8765/.

A first visit starts with an empty project. The example (an office move) is one click away on the overview and in the project menu.

Every tool works on its own: a plan that needs work packages, milestones, phases, goals or roles lets you add and name them
in place, so a cost plan or a milestone trend analysis can be made without opening the work breakdown structure first.
What is added there appears in every other plan.

## One project, one file

Every tool edits the same project. It is kept in the browser's `localStorage` and nothing is sent to a server.

- **Speichern** writes the whole project to one JSON file (`<name>.pmsuite.json`). In Chrome and Edge the file stays
  connected: later changes are written to it automatically.
- **Exportieren** is on every plan: the sheet in view as JPG or PNG, the plan or the whole handbook as PDF or Word,
  its tables as CSV. PDF and Word are in portrait; a switch in the menu keeps wide plans in landscape. JPG, PNG, PDF and Word files carry the whole project inside them.
- **Öffnen**, or dropping a file on the page, loads a project from any of these: JSON, an exported JPG, PNG, PDF or
  Word file, or a CSV table with columns such as Nr, Vorgang, Beginn, Ende.
- **Drucken** prints what is on the sheets, paginated by the browser.
- The project menu (the project name in the top bar) holds several projects, an example, duplicate and delete.

The format is plain JSON: `name`, `pl`, `ag`, `items` (the work breakdown with its dates) and one key per plan
(`auftrag`, `ziele`, `stakeholder`, `risiken`, …). Data that belongs to a work package (specification,
responsibilities, person days, costs, milestone baseline) is stored on the item in `items`.

In a Word file everything stays editable: headings, lists and tables are Word's own, charts are Word charts with their
numbers in a sheet behind them, and drawings such as the bar chart or the work breakdown structure are shapes. The font
is Arial, because Archivo is not installed elsewhere. The project inside the file is the one that was exported; what is
changed in Word stays in Word.

A picture loses its project when it is recompressed, for example after pasting it into Word or sending it through a
chat app. Keep the original export. Pictures of ordinary sheets are drawn by the browser from the page itself; this
is tested in Chrome and in WebKit, the engine of Safari, and where a browser cannot do it, **Drucken** still works.

## Tools

| Group | Tools |
| --- | --- |
| Abgrenzung | Projektauftrag, Projektzieleplan, Vor- und Nachprojektphase, Stakeholderanalyse, Sachlicher Kontext |
| Organisation | Projektorganigramm, Projektfunktionendiagramm, Kommunikationsstrukturen, Spielregeln |
| Planung | Ergebnisplan, Projektstrukturplan, Arbeitspaket-Spezifikationen, Meilensteinplan, Balkenplan, Personaleinsatzplan, Kostenplan, Risikoanalyse |
| Controlling | To-do-Liste, Sitzungsprotokoll, Board, Fortschrittsbericht, Meilensteintrendanalyse |
| Abschluss | Abschlussbericht, Lessons Learned |
| Werkzeugkasten | Projektwürdigkeit, Dreipunktschätzung, Nutzwertanalyse, Arbeitstage |

**Projekthandbuch** (the top box on the overview) shows the 17 handbook plans in order, ready to print as one PDF.
Every single plan prints the same way: what is on the sheet is what gets printed.

## Folder

| Path | What it is |
| --- | --- |
| `index.html` | The page. Loads the core, the export and one script per tool |
| `assets/core.js` | Storage, undo, files, routing, the sheet frame and the editing components |
| `assets/export.js` | Export and import for every tool: pictures, PDF, CSV, and the project inside a file |
| `assets/word.js`, `assets/office.js` | Word export: the document, and its charts and shapes |
| `assets/app.css` | The one stylesheet |
| `assets/fonts/`, `assets/vendor/` | Archivo and jsPDF, served from here |
| `tools/<id>.js` | One tool per file |
| `site.js` | What belongs to one copy of the site: legal notice, link to the code. Empty in the repository |
| `scripts/` | `site.mjs` fills `site.js` at deploy time; `github-setup.sh` sets the repository's security options |
| `test/` | Checks that run on every push, and the pinned version of jsPDF |
| `vercel.json` | Hosting: trailing slashes, response headers, the deploy step |

## Adding a tool

1. Create `tools/<id>.js` and register it: `PM.register({ id, title, render(ctx) { … }, fill, sample })`.
   `tools/auftrag.js` is a form, `tools/psp.js` an outline with a chart.
2. Add the id to the list in `index.html` and to a group in `GROUPS` in `assets/core.js`.

Editors (`PM.ui.text`, `num`, `date`, `list`, `table`, `outline`, …) bind straight to the project object and save by
themselves. Computed values go into `PM.live(() => …)`. Structural changes end with `PM.commit()`.

Export needs nothing: whatever the tool puts on its sheet can be exported and printed. A tool that draws its own
paper, like `tools/balkenplan.js`, sets `raw: true`, lays out the desk itself and hands its pages to the export
with `xp: { pages, current, csv }`.

In a Word file a drawing becomes shapes by itself. A drawing that shows numbers can name them and becomes a real chart:
`svg.chart = () => ({ cats, series })`, see `tools/kosten.js` and the head of `assets/office.js`.

## Checks

```
cd test
npm ci --ignore-scripts
node lint.mjs        # every tool is loaded and grouped, nothing loads from another host
node vendor.mjs --check
node smoke.mjs       # opens the site in headless Chrome behind the real response headers
```

`smoke.mjs` visits every plan, edits the bar chart, prints it, runs every export and opens each exported file
again. It needs Chrome and Node 22 or newer, and no other package. GitHub runs the same on every push and pull
request (`.github/workflows/ci.yml`).

jsPDF is not installed by the site. Its version is pinned in `test/package.json`, so that Dependabot can report
new versions and vulnerabilities, and the file the site serves is a copy: after a version change run
`npm ci --ignore-scripts && npm run vendor` in `test/` and commit `assets/vendor/`.

## Hosting your own copy

The folder is a static site: no install, no environment needed to run it. It works anywhere that serves files
(Vercel, GitHub Pages, Netlify drop), also from a subfolder, because every path in it is relative.

`vercel.json` sets up a Vercel project:

- `trailingSlash: true`, so a folder address ends in a slash and relative paths keep working.
- Response headers. The content policy allows this origin only: no third-party script, style, font or request, and
  no framing by other sites. A tool that needs anything from another server has to change the policy first.
- One deploy step, `node scripts/site.mjs`, which writes `site.js` from the project's environment variables.

The deploy step also gives the site a version, a fingerprint of its files. A page that is still open after an update reads
`site.js` again from the same address now and then and offers to load the new version. Without the deploy step there is no
version and no question.

What identifies the operator of a copy is not in the code. Set it where the copy is hosted:

| Variable | What it does |
| --- | --- |
| `SITE_LEGAL_URL` | Address of your legal notice (Impressum, Offenlegung). Shown as a link at the foot of every page |
| `SITE_LEGAL_LABEL` | Text of that link. Default: Impressum / Legal notice |
| `SITE_SOURCE_URL` | Address of the source code, if you want to link it |

Without them the page shows no such links. On a host without a deploy step, write the values into `site.js` by hand.
Whether you need a legal notice depends on where and how you publish; a public Austrian website generally needs a
disclosure under §25 Mediengesetz. This is not legal advice.

Projects are stored per address. A visitor's projects do not follow the site to another domain; they have to be
saved to a file there and opened here.

## Licence

MIT, see [LICENSE](LICENSE). The bundled font (Archivo, SIL Open Font License 1.1) and jsPDF (MIT) keep their own
licences, see [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Security reports: [SECURITY.md](SECURITY.md).
