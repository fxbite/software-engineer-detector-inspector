# Design

## Assumptions

- **Which tables:** all of them. Every `table.wikitable` (page order) with a numeric column gets its own chart. Notice boxes and navigation boxes are also `<table>` elements and are ignored. On the reference page that gives the *indoor* table (39 rows) as table 1 and the outdoor table (57 rows) as table 2. A table without a numeric column is skipped and reported; it does not fail the run.
- **File names and numbering:** `<domain>_table_<N>.png` in the `--out` folder (default `output`). The domain is the second-to-last host label (`en.wikipedia.org` gives `wikipedia`). N is the table's position among the page's data tables, so it is stable between runs; a gap in the numbers means that table had no numeric column. Header-only tables take no number. Re-running overwrites the same files. `--out` is a folder, and a `.png` value is rejected so a folder named `chart.png` is never created by mistake.
- **Chart title:** the table caption; if none, the nearest section heading above the table (the outdoor table has no caption but sits under "Outdoor"); if neither, `<column> (table N)`.
- **How values are cleaned:** footnote markers (`[1]`, `[a]`, `[note 1]`) are removed, non-breaking spaces become spaces, whitespace is collapsed. A numeric cell must be a number, an optional metric unit, an optional `( ... )` remark and optional trailing `*`/`†`/`‡`. So `1.482 m (4 ft 10 + 1⁄4 in)` is 1.482 and `13 February 1926` is not a number.
- **Unit:** the metric value is plotted. Imperial values are never converted; a feet-only cell is treated as non-numeric.
- **Several numeric columns in one table:** the first one, left to right, is plotted and named in the output. One chart per table, not one per column.
- **None:** exit code 5 with a message and no image, when no table on the page has a numeric column. The same happens if the column has no readable value.
- **Unreadable cells:** a column is numeric if at least 80% of its non-empty cells parse. Unreadable cells are skipped and the count is printed.
- **X axis:** record order 1..N. Dates are not parsed.
- **Rowspans:** a cell that spans rows is repeated on every row. Rows without cells are skipped.
- **URLs:** http is upgraded to https; the host must be `wikipedia.org` or a subdomain. Thousands separators (`1,000 m`) are not parsed.

## Design

Diagrams (open in a browser): [module architecture](architecture.html) and [one run, URL to PNGs](workflow.html).

A pipeline of small functions, each in its own module:

`validateUrl` → `PageFetcher.get` → `extractTables` → `selectTables` (uses `detectNumericColumns`, `parseNumber`, `cleanCell`) → `ChartRenderer.render` → `outputName` + `writeImage`, once per plotted table

Everything before the loop runs once per run. Inside the loop a table is turned into a series (readable values, the unit of the first readable cell, a title), drawn, and written to its own file. `pipeline.run` returns the plotted tables and the skipped ones; `cli.ts` only prints them. It never decides what to plot.

Two interfaces are the seams: `PageFetcher` (real: `HttpFetcher`; tests: a fake that returns a saved page) and `ChartRenderer` (real: `PngRenderer`; tests: a fake that records what it was asked to draw). `cli.ts` exports `main(argv, deps)`, which returns the exit code instead of exiting, so the CLI is tested in-process. Errors are typed, each carrying its exit code: `InvalidUrlError` 2, `FetchError` 3, `NoTableError` 4, `NoNumericColumnError` 5, `WriteError` 6, and 1 for anything unexpected. Bad usage (no URL, unknown flag, `--out chart.png`) is also 2. Each failure is one line on stderr with no stack trace.

## Why this stack

TypeScript in strict mode for safety. Vitest because it runs TypeScript with no extra setup. cheerio parses HTML without a browser. chart.js drawn on `@napi-rs/canvas` gives axes and labels and has prebuilt binaries, so a reviewer does not need system libraries.

## Test approach

Tests were written before the code and run red first, and the plan and tasks were kept in step with them (`specs/001-wikipedia-table-plotter/`). There are 117 tests in 15 files, all offline.

- **TDD (unit):** one file per module: `parseNumber`, `cleanCell`, `extractTables`, `detectNumericColumns`, `selectTables`, `outputName`, `validateUrl`, `writeImage`, `pngRenderer`, `httpFetcher` (with `fetch` stubbed), `pipeline`, `pipelineErrors`, `cli`, and a packaging check for the `wtp` command.
- **BDD (feature):** `tests/features/plotNumericColumn.test.ts` has 14 Given / When / Then scenarios: mixed-type columns, the real two-table page, a skipped table, unreadable cells, the title fallback, the default folder, `--help`, and every failure with its exit code (2 to 6, including `--out chart.png`).
- **Fixtures:** a saved copy of the real page, plus small hand-written pages (`mixed-columns`, `three-tables`, `text-only`, `no-table`).
- **Real finds:** the real page showed that some Marks end in `*`; a failing test came before the fix.
- **Are the tests worth anything?** For the main rules (HTTP status, the `[edit]` link in headings, `colspan`, the 80% threshold, the `.png` rule, the default folder, the title fallback, the skipped count) I broke the code on purpose and checked that a test failed.

Run them with `npm test` (`npm run test:unit` and `npm run test:bdd` run each half).

## Left out (3-hour limit)

Choosing a table or column by flag, other chart types, a date x-axis, caching, retries, converting imperial units, non-English pages, and parsing numbers with thousands separators. The data comes from `table.wikitable` only; a page that uses another table class gives exit code 4.

## Next steps

`--table` and `--column` options to pick one table or column, a date x-axis, chart styling options, a retry for transient network errors, and several numeric columns per table on one chart.
