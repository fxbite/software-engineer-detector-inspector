---

description: "Task list for Wikipedia Table Plotter"
---

# Tasks: Wikipedia Table Plotter

**Input**: `specs/001-wikipedia-table-plotter/` (plan.md, spec.md, data-model.md, research.md, contracts/cli.md, quickstart.md)

**Tests**: REQUIRED. TDD is a stated goal: for every module, write the test, run it and see it FAIL, commit (`test: ...`), then implement and commit (`feat: ...`), then refactor (`refactor: ...`). Commit history must show this order.

**Format**: `- [ ] ID [P?] [Story] description with file path`. [P] = different files, no dependency on unfinished tasks.

## Phase 1: Setup

- [x] T001 Create `package.json` (type: module; `bin`: `{"wikipedia-table-plotter": "dist/cli.js"}` (so `npm link` gives a plain `wikipedia-table-plotter <url>` command with no `--`); scripts: build=`tsc`, start=`node dist/cli.js` (needs `npm start -- <args>` because npm swallows flags otherwise), test=`vitest run`, test:watch=`vitest`; deps: cheerio, chart.js, @napi-rs/canvas; devDeps: typescript, vitest, @types/node) and run `npm install`
- [x] T002 [P] Create `tsconfig.json` with `strict: true`, outDir `dist`, rootDir `src`, module NodeNext
- [x] T003 [P] Create `vitest.config.ts` (include `tests/**/*.test.ts`) and extend `.gitignore` with `node_modules`, `dist`, `output/`
- [x] T003a [P] Write `tests/unit/packaging.test.ts` (FR-001b), run after T003 so Vitest works; the `bin` check passes with T001, the shebang check stays red until T025: `package.json` has `bin["wikipedia-table-plotter"] === "dist/cli.js"` and a `build` script; the first line of `src/cli.ts` is exactly `#!/usr/bin/env node`. Commit it as `test:`
- [x] T004 [P] Save the live page as `tests/fixtures/high-jump.html` (`curl -A "wikipedia-table-plotter-challenge" <url>`) and hand-write `tests/fixtures/mixed-columns.html` (text, date and numeric columns, a `[1]` footnote, a rowspan cell, an empty row) and `tests/fixtures/no-table.html` (only an ambox table)

## Phase 2: Foundational (blocks all stories)

- [x] T005 [P] Define `Table`, `Column`, `Series` in `src/types.ts` exactly as in data-model.md
- [x] T006 [P] Define `PageFetcher` in `src/fetch/pageFetcher.ts` and `ChartRenderer` in `src/plot/chartRenderer.ts`
- [x] T007 [P] Define `InvalidUrlError`, `FetchError`, `NoTableError`, `NoNumericColumnError`, `WriteError` in `src/errors.ts`, each with a user-facing message and an `exitCode` (2, 3, 4, 5, 6 per contracts/cli.md)
- [x] T008 [P] Create `tests/helpers/fakeFetcher.ts` (returns a fixture file's text for any URL) and a fake `ChartRenderer` that returns a fixed Buffer and records the Series it received

## Phase 3: User Story 1 - Plot the numeric column (P1) MVP

**Goal**: URL in, PNG of the Mark column out. **Independent test**: feature test against `high-jump.html` with fakes.

### Tests first (must fail before implementation)

- [x] T009 [P] [US1] Write `tests/unit/parseNumber.test.ts`: `"1.482 m (4 ft 10 + 1⁄4 in)"` → 1.482; `"1.46 m"` → 1.46; `"13 February 1926"` → null; `"Eleanor Egg (USA)"` → null; `""` → null; `"1,000 m"` → null (thousands separators unsupported); feet-only `"4 ft 10 in"` → null; Unicode fraction only inside parentheses `"1.46 m (4 ft 9 + 1⁄4 in)"` → 1.46
- [x] T010 [P] [US1] Write `tests/unit/cleanCell.test.ts`: strips `[1]`, `[a]`, `[note 1]`; trims; converts NBSP to space; collapses whitespace
- [x] T011 [P] [US1] Write `tests/unit/extractTables.test.ts`: from `mixed-columns.html` returns caption, headers and rows; ignores ambox/navbox; expands rowspan; skips cell-less rows
- [x] T012 [P] [US1] Write `tests/unit/detectNumericColumns.test.ts`: column numeric when ≥ 80% of non-empty cells parse; Date and Athlete columns not numeric; first numeric column wins
- [x] T013 [P] [US1] Write `tests/unit/selectTable.test.ts`: from `high-jump.html` picks the indoor table (first wikitable with a numeric column) *(superseded by selectTables.test.ts (T045) for the plot-every-table rule)*
- [x] T014 [P] [US1] Write `tests/unit/writeImage.test.ts`: writes to a path in a not-yet-existing nested temp dir, and throws `WriteError` (one-line message naming the path) when the path cannot be written (e.g. the parent is a file)
- [x] T014a [P] [US1] Write `tests/unit/pngRenderer.test.ts`: `render(series)` returns a Buffer starting with the PNG signature bytes `89 50 4E 47 0D 0A 1A 0A`, accepts a Series with 1 and with 300 values, and sets title, y-axis label (`label (unit)`) and x-axis label `Record #` (FR-010)
- [x] T015 [US1] Write `tests/features/plotNumericColumn.test.ts` in Given/When/Then style (`describe('Given a table with a mixed-type column')`, `it('When the page is processed Then the numeric column is detected and plotted')`) running `run()` with the fake fetcher and fake renderer against `mixed-columns.html` and `high-jump.html`; assert Series values equal the Mark column in metres

### Implementation

- [x] T016 [P] [US1] Implement `src/parse/cleanCell.ts` (comment why: footnotes and NBSP would break number parsing)
- [x] T017 [P] [US1] Implement `src/analyze/parseNumber.ts` (whole cell must be number + optional unit; comment why dates like "13 February 1926" must not match)
- [x] T018 [US1] Implement `src/parse/extractTables.ts` with cheerio: only `table.wikitable`, rowspan expansion with a pending-span grid, skip cell-less rows
- [x] T019 [US1] Implement `src/analyze/detectNumericColumns.ts` (threshold constant 0.8, documented)
- [x] T020 [US1] Implement `src/parse/selectTable.ts` (first table with a numeric column; comment on rule and alternative) *(superseded by selectTables (T049) for the plot-every-table rule)*
- [x] T021 [P] [US1] Implement `src/plot/pngRenderer.ts` with chart.js on @napi-rs/canvas: line chart, x = record number, y = value with unit, title from caption/header, 1000×600; make T014a pass (this doubles as a smoke test that chart.js works on @napi-rs/canvas)
- [x] T022 [P] [US1] Implement `src/io/writeImage.ts` (mkdir -p, write Buffer; wrap fs errors in `WriteError`)
- [x] T023 [P] [US1] Implement `src/fetch/httpFetcher.ts` using global `fetch`, a descriptive User-Agent, 15 s timeout
- [x] T024 [US1] Implement `src/pipeline.ts`: `run(url, outPath, {fetcher, renderer})` → fetch → extract → select → detect → series → render → write; return a summary object (table, column, rows plotted, rows skipped) *(superseded by T050 for the plot-every-table rule)*
- [x] T025 [US1] Implement `src/cli.ts`: export `main(argv: string[], deps?: {fetcher, renderer}): Promise<number>` that returns the exit code and never calls `process.exit` itself (first line of the file is the shebang `#!/usr/bin/env node` so the `bin` entry works; only the bottom-of-file bootstrap does, so T033 can test it); parse `<url>` and `--out` (default `output/chart.png`), call `run`, print summary *(superseded by T050 for the plot-every-table rule)*
- [x] T026 [US1] Run `npm test` (green) then `npm run build && node dist/cli.js <live url> --out docs/example-output.png`; then `npm link` and confirm `wtp --help` works with no `--`; open the PNG and confirm it looks right

**Checkpoint**: P1 works end to end.


## Phase 4: User Story 2 - Messy markup (P2)

**Goal**: the quirks are covered by tests on the real fixture. **Independent test**: unit tests on `high-jump.html`.

- [x] T027 [P] [US2] Add tests to `tests/unit/extractTables.test.ts` for `high-jump.html`: exactly 2 data tables; indoor table has 39 data rows and the outdoor table 57 (verified on the live page), with no empty row; the 1.485 m rowspan appears on both rows
- [x] T028 [P] [US2] Add test to `tests/unit/cleanCell.test.ts`: `"Englewood, New Jersey[1][3]"` → `"Englewood, New Jersey"`
- [x] T029 [P] [US2] Add test to `tests/unit/detectNumericColumns.test.ts` for a table with two numeric columns (first wins, reported)
- [x] T029a [P] [US2] Add test in `tests/unit/pipeline.test.ts`: a column with 3 unreadable cells out of 40 still plots 37 values and the summary reports "skipped 3 of 40 rows" (FR-009a)
- [x] T029b [P] [US2] Add test in `tests/unit/pipeline.test.ts`: a generated table of 500 rows plots 500 values without error (large-table edge case)
- [x] T030 [US2] Fix whatever the new tests expose in `src/parse/*.ts` and `src/analyze/*.ts`; keep comments explaining why

## Phase 5: User Story 3 - Clear failures (P2)

**Goal**: every failure is one line plus a distinct exit code. **Independent test**: unit tests and CLI run.

- [x] T031 [P] [US3] Write `tests/unit/validateUrl.test.ts`: rejects `not-a-url`, `http://example.com/x`, non-article paths; accepts `https://en.wikipedia.org/wiki/...`; `http://en.wikipedia.org/wiki/...` is accepted and upgraded to https; hosts like `en.m.wikipedia.org` and other-language `xx.wikipedia.org` are accepted, while `wikipedia.org.evil.com` is rejected
- [x] T032 [P] [US3] Write `tests/unit/pipelineErrors.test.ts`: fetcher that throws → `FetchError`; `no-table.html` → `NoTableError`; table with only text columns → `NoNumericColumnError`; numeric column with every cell unparsable → `NoNumericColumnError` and the renderer is never called; `pipeline` surfaces `WriteError` from the writer
- [x] T033 [P] [US3] Write `tests/unit/cli.test.ts` (calls `main()` with fakes): errors map to the exit codes in contracts/cli.md and print `error: <message>` to stderr with no stack trace
- [x] T033a [P] [US3] Add tests in `tests/unit/cli.test.ts` for FR-001a: `main(["--help"])` and `main(["-h"])` return 0 and print usage containing `--out`, an example command and every exit code; `main([])` and `main(["--bogus"])` return 2 with a one-line error that mentions `--help`
- [x] T034 [US3] Implement `src/validateUrl.ts` and call it first in `src/pipeline.ts` (before any fetch)
- [x] T035 [US3] Make `src/fetch/httpFetcher.ts` throw `FetchError` for network errors, timeouts and non-2xx statuses, with status in the message
- [x] T036a [US3] Implement `--help`/`-h` and the usage hint in `src/cli.ts`: usage text lives in one constant and is generated from the same exit-code table used for error mapping, so help and behaviour cannot drift apart
- [x] T036 [US3] Throw `NoTableError` / `NoNumericColumnError` from `src/parse/selectTable.ts` and `src/pipeline.ts`; add the top-level catch and exit-code mapping in `src/cli.ts`
- [x] T037a [US3] Update `quickstart.md` step 4 with the page-without-numeric-column check (exit 5) and the unwritable-path check (exit 6, e.g. `--out /proc/nope/x.png`)
- [x] T037 [US3] Run `node dist/cli.js --help` and confirm it prints usage and exits 0; run the failure checks from quickstart.md manually and confirm exit codes 2, 3, 4, 5 and 6

## Phase 6: User Story 4 - Documentation (P3)

- [x] T038 [P] [US4] Write `README.md` (include the `--help` output): prerequisites (Node ≥ 20, npm), install, run (primary: `wtp <url> [--out folder]` after `npm link`; fallback: `node dist/cli.js <url>`; note why `npm start --` needs the `--`), test, example output (`docs/assets/example-output.png`), exit codes, troubleshooting. Assume no knowledge of Node
- [x] T039 [P] [US4] Write `docs/DESIGN.md`: assumptions (thousands separators like "1,000 m" are not parsed, so they count as non-numeric; table choice, cleaning, metres, first numeric column, no numeric column behaviour), pipeline and seams, why this stack, what was left out, next steps (CLI flags for table and column, other URLs, chart options, date x-axis)
- [ ] T040 [US4] Fresh-clone check: `git clone` into a temp dir, follow README literally, fix any gap

## Phase 7: Polish

- [x] T041 [P] Review comments across `src/`: explain why, not what
- [x] T042 [P] Run `npx tsc --noEmit` and `npm test`; fix any issues. Record the test-suite time (SC-004, under 30 s) and the time of the live run from T026 (SC-001, under 10 s) in README.md
- [ ] T043 Confirm `git log` shows test → feat → refactor ordering and that `CHALLENGE.md` is unchanged

## Phase 8: Change request: plot every table, `<domain>_table_<N>.png` (FR-004, FR-005, FR-011)

**Context**: the tasks above delivered the earlier rule (first table only, `--out` as a file). This phase supersedes it. Tests first, red before code, as before.

- [x] T044 [P] [US1] Write `tests/unit/outputName.test.ts`: `outputName('https://en.wikipedia.org/wiki/X', 1)` → `wikipedia_table_1.png`; `en.m.wikipedia.org` and `fr.wikipedia.org` also give `wikipedia`; N is used as given (3 → `wikipedia_table_3.png`)
- [x] T045 [P] [US1] Write `tests/unit/selectTables.test.ts`: on `high-jump.html` returns two plottable tables with positions 1 and 2; on a fixture where table 2 has no numeric column returns tables 1 and 3 plus table 2 as skipped with a reason; with no tables throws `NoTableError`; with tables but none plottable throws `NoNumericColumnError`
- [x] T046 [P] [US1] Add fixture `tests/fixtures/three-tables.html` (tables 1 and 3 numeric, table 2 text only, plus an ambox and an empty table that has only a header row, which takes no number) and extend `extractTables` tests: each table has its 1-based `position`, decorative tables are not counted
- [x] T047 [US1] Rewrite `tests/features/plotNumericColumn.test.ts` scenarios in Given/When/Then: Given the saved Women's high jump page, When run with an output folder, Then `wikipedia_table_1.png` (39 points) and `wikipedia_table_2.png` (57 points) are written; Given `three-tables.html`, Then `_1` and `_3` are written, `_2` is reported skipped, exit 0
- [x] T048 [US1] Update `tests/unit/cli.test.ts` and `tests/unit/pipeline*.test.ts`: (also: a default-folder test without `--out` using `outDir`, and a `wrote <path>` line per table) `--out` is a folder (default `output`; `--out chart.png` → exit 2 with a one-line error naming the folder rule), summary lists every table and `wrote K images`, a skipped table does not fail the run, only-skipped tables → exit 5, unwritable folder → exit 6; the chart title is the table caption, or `<column> (table N)` when the table has no caption (FR-010), checked on the Series passed to the renderer
- [x] T049 [US1] Implement `src/io/outputName.ts`, `selectTables` in `src/parse/selectTable.ts` (remove the old `selectTable`: nothing else uses it, and its test was replaced by `selectTables.test.ts`), table `position` in `src/parse/extractTables.ts`, `src/types.ts`
- [x] T050 [US1] Add `outDir` (default `output`) to `CliDeps` in `src/cli.ts` so the default-folder test can run without writing into `./output` (G1); change `src/pipeline.ts` to return one result per plotted table and a list of skipped tables; render and write each image; update `src/cli.ts` (`--out` as folder, per-table output lines, `--help` text)
- [x] T051 [P] Update `README.md`, `docs/DESIGN.md` (assumptions: all tables plotted, naming, folder, numbering gaps, overwrite on re-run) and `prompts/spec-001-summary.html`; regenerate `docs/assets/example-output.png` from `output/wikipedia_table_1.png`
- [x] T052 Run `npm test`, `npx tsc --noEmit`, then `wtp <reference url>` and confirm two PNGs are produced and both look right

- [x] T053 [US1] Title fallback (FR-010): `Table.section` (nearest h2–h4 above the table, `[edit]` link removed) in `src/parse/extractTables.ts`, title order caption → section → `<column> (table N)` in `src/pipeline.ts`; tests in `extractTables.test.ts`, `pipeline.test.ts`, the BDD feature (title `Outdoor` for table 2) and the `three-tables.html` fixture
- [x] T054 [US1] Extend `tests/features/plotNumericColumn.test.ts` to 14 Given/When/Then scenarios: success paths, unreadable cells, title fallback, default folder, `--help`, and every failure (exit 2, 3, 4, 5, 6 and the `--out x.png` rule). Checked by breaking the code on purpose: each break is caught by the matching scenario.
- [x] T055 [US1] Extra unit tests: `tests/unit/httpFetcher.test.ts` (fetch stubbed: success, User-Agent, HTTP 404, network error, timeout), section-heading edge cases and colspan in `extractTables.test.ts`, skipped-table names in `selectTables.test.ts`, bare/upper-case hosts in `outputName.test.ts`, overwrite in `writeImage.test.ts`, PNG size in `pngRenderer.test.ts`, units/negatives in `parseNumber.test.ts`, 80% boundary in `detectNumericColumns.test.ts`. Checked by breaking the code on purpose.

## Dependencies

- Phase 8 (change request) runs after US1–US4 are done; within it T044–T048 (tests) before T049–T050. Status: T044–T048 were written red first (24 failing); T049–T050 made them green (79 passing).
- Phase 1 → Phase 2 → US1 → (US2, US3 in parallel) → US4 → Polish
- Within US1: T003a (packaging test) is written in Setup and fully green after T025; tests T009–T015 first; T018 needs T016; T019 needs T017; T020 needs T018, T019; T024 needs T016–T023; T025 needs T024.
- US3 touches `pipeline.ts` and `cli.ts`, so run it after US1.

## Parallel example (US1 tests)

T009, T010, T011, T012, T013, T014 touch different files and can be written together; T016, T017, T021, T022, T023 likewise.

## Strategy

MVP = Phases 1–3. Then US3 (robustness) and US2 (hardening), then docs. If time runs short, keep README and DESIGN.md and skip T040–T041, since the brief says the plan matters more than finishing.
