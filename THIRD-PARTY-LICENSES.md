# Third-party licences

PMsuite itself is under the MIT licence, see [LICENSE](LICENSE). Two things in this repository come from other
authors and keep their own licences. Both are served from this repository; nothing is loaded from another server.

| What | Where | Version | Licence | Licence text |
| --- | --- | --- | --- | --- |
| Archivo, variable font (width and weight), Latin and Latin Extended subsets | `assets/fonts/*.woff2` | – | SIL Open Font License 1.1 | `assets/fonts/OFL.txt` |
| jsPDF | `assets/vendor/jspdf.umd.min.js` | 4.2.1 | MIT | `assets/vendor/jspdf-LICENSE.txt` |

## Archivo

Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo).

The files are subsets of the original font in WOFF2 format, under the original name; the licence text names no
Reserved Font Name. The Open Font License allows the font to be bundled and redistributed with software as long as
the licence text travels with it, and does not allow the font files to be sold on their own.

## jsPDF

Copyright (c) 2010–2025 James Hall (https://github.com/MrRio/jsPDF) and (c) 2015–2025 yWorks GmbH.

The file is the unmodified UMD build as published on npm (`jspdf@4.2.1`, `dist/jspdf.umd.min.js`), copied by
`test/vendor.mjs`; the check on every push compares the two. It bundles code by further authors under MIT and
compatible licences; their notices are kept in the comments inside the file. It is loaded only when a PDF is exported.

## If you redistribute

Keep `LICENSE`, this file, `assets/fonts/OFL.txt` and `assets/vendor/jspdf-LICENSE.txt` with the copy.
