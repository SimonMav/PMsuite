# Security

PMsuite is a static site. There is no server, no account and no database: a project lives in the browser's
`localStorage` and in the files the user saves. The part worth attacking is therefore what the page does with a
project file somebody else made, for example markup in a field that ends up running as script when the file is opened.

## Reporting

Please report a vulnerability privately through GitHub: **Security → Report a vulnerability** on this repository.
Do not open a public issue for it.

Say which tool is affected, and attach a project file or the steps that show the problem.

## Scope

- In scope: the code in this repository.
- Out of scope: how a particular copy is hosted, and the bundled jsPDF build apart from the way it is called here.
  Report jsPDF problems to https://github.com/parallax/jsPDF.

## What is in place

- A content policy that allows this origin only (`vercel.json`), checked in a browser on every push.
- Project files are data: text from a file is written to the page as text, and colours, dates and links between
  rows are validated when a project is opened.
- The one bundled library is pinned, compared against its published build on every push, and watched by Dependabot.
