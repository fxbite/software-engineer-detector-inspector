# Implementation Plan: Wikipedia Table Plotter

**Branch**: `001-wikipedia-table-plotter` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

## Summary

CLI that takes a Wikipedia URL, plots the first numeric column of every data table on the page, and writes one PNG per table named `<domain>_table_<N>.png`. Built as a pipeline of small pure functions (fetch → extract → select → clean → detect → render → write); fetching and rendering sit behind interfaces so tests use saved HTML and a fake renderer. Developed test-first.

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Node.js ≥ 20 (dev machine: 26)

**Primary Dependencies**: cheerio (HTML parsing), chart.js + @napi-rs/canvas (PNG rendering; prebuilt binaries, no system libs)

**Storage**: Files only (PNG output)

**Testing**: Vitest; unit tests per module, one BDD-style feature test (Given/When/Then), fixtures in `tests/fixtures`

**Target Platform**: Linux/macOS/Windows with Node

**Project Type**: CLI

**Performance Goals**: reference page → image < 10 s (spec SC-001); suite < 30 s offline

**Constraints**: offline tests; no stack traces on expected failures; 3-hour time box

**Scale/Scope**: one page, tables up to a few hundred rows

## Constitution Check

The constitution is the unfilled template, so there are no gates. Self-imposed principles taken from the brief: test-first, small seams, simplicity (no framework, no plugin system). No violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-wikipedia-table-plotter/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/cli.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── cli.ts                      # args, --help, wiring, exit codes
├── pipeline.ts                 # run(url, outPath, deps)
├── errors.ts                   # InvalidUrlError, FetchError, NoTableError, NoNumericColumnError, WriteError
├── types.ts                    # Table, Column, Series
├── validateUrl.ts
├── fetch/{pageFetcher.ts,httpFetcher.ts}
├── parse/{extractTables.ts,selectTable.ts,cleanCell.ts}
├── analyze/{parseNumber.ts,detectNumericColumns.ts}
├── plot/{chartRenderer.ts,pngRenderer.ts}
└── io/{writeImage.ts,outputName.ts}
tests/
├── fixtures/{high-jump.html,mixed-columns.html,no-table.html}
├── unit/*.test.ts
├── features/plotNumericColumn.test.ts
└── helpers/fakeFetcher.ts
docs/example-output.png
README.md  DESIGN.md  package.json  tsconfig.json  vitest.config.ts
```

**Structure Decision**: single project, layout from REQUIREMENTS.md, plus `validateUrl.ts` (FR-002 runs before any network call).

## Key Design Decisions

- Invocation: `package.json` `bin` → `dist/cli.js` (shebang), documented as `node dist/cli.js <url>` first and `wikipedia-table-plotter <url>` after `npm link`; `npm start --` stays as a fallback.
- Exit codes: 0 ok, 1 unexpected, 2 invalid URL/usage, 3 fetch, 4 no table, 5 no numeric column, 6 cannot write output.
- Data table = `table.wikitable` with ≥1 header and ≥1 data row; ambox/navbox excluded by class.
- Rowspan expansion in `extractTables` using a pending-span grid; rows with no cells are skipped.
- Numeric column: ≥80% of non-empty cleaned cells parse; first wins.
- X axis is record order 1..N labelled "Record #"; Y is the value labelled with column name and unit (`m`) (FR-010).
- Table rule: every `wikitable` with a numeric column is plotted, one image each; `N` is the table's 1-based position among all data tables in page order, so numbers can skip when a table has no numeric column (FR-005, FR-011).
- Output: `--out` is a folder (a value ending in `.png` is a usage error, exit 2) (default `output`). File name `<domain>_table_<N>.png`, domain = second-to-last host label. Same name on re-run → overwritten.
- `selectTable` is replaced by `selectTables` (the old function is removed) (returns every plottable table with its position and skipped ones with a reason). `pipeline.run` returns a list of per-table results. New module `src/io/outputName.ts` (`outputName(url, n)`).
- Exit codes: 4 no data table; 5 data tables exist but none plottable; a skipped table alone is not an error.
- Unreadable cells in the chosen column are skipped, not fatal; the summary reports plotted and skipped counts (FR-009a). Only zero usable values raises `NoNumericColumnError`.

## Complexity Tracking

No violations.
