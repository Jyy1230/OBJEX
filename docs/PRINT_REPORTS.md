# Individual equipment PDF layout

`EquipmentPrintReport` is a document-only rendering of the same scoped
`reportData` and current saved AI summary used by the screen report. It does not
recalculate, infer dimensions, restore drafts or save anything. The existing
screen report, text download/copy and per-equipment filenames are retained.

A named A4 page uses 16 mm margins, a white background, one RUANG logo and
normal-flow sections for equipment details, recorded measurements, fit/layout,
price/supplier, optional saved AI text, next step and footer. Missing information
uses a dash or Not available. A missing/stale fit check remains Not checked.
Supplier product URLs are validated and rendered as ordinary clickable links.

Print CSS hides the actual app-header wrapper, navigation, AA controls, skip
link, website footer, screen report and all export/AI controls. Screen AA zoom is
reset only for print so mobile and desktop produce the same A4 document. Figures,
tables and short sections stay together; longer saved prose may continue onto
additional pages. The next step/footer remain together. The print action waits
for fonts and report images before invoking the browser's existing print dialog.

`window.print()` cannot set the user's native Headers and footers preference.
Disable that option in the browser print dialog to remove browser-supplied URL,
date and page-number decorations. Automated PDF exports explicitly set
`displayHeaderFooter: false`; no app controls are printed in either case.

Verification (no API requests):

- `node --conditions=react-server --import tsx --test tests/individual-reports.test.ts`
- Start the production build, then run
  `node --conditions=react-server --import tsx scripts/verify-report-pdf.mjs`,
  setting `RUANG_PLAYWRIGHT_MODULE` to the existing Playwright module if needed.
- `python scripts/audit-report-pdf.py` checks the actual PDF text, link
  annotations, page size/count, margins and overlapping text using the available
  PyMuPDF verifier. This is not a new application dependency.

Browser tests generate mobile-viewport and desktop PDFs for all 12 active
products, both larger text settings, a shortfall, missing custom data and longer
saved AI summaries. Native iOS/Android print-dialog behaviour still requires a
physical-device check; mobile viewport PDF tests use Chromium's real print engine.
