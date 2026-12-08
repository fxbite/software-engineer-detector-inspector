# Feature Specification: Wikipedia Table Plotter

**Feature Branch**: `001-wikipedia-table-plotter`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Command-line tool: given a Wikipedia URL (e.g. Women's high jump world record progression), find every data table on the page, identify the numeric column in each, plot its values and save one chart image per table, named `<domain>_table_<N>.png`. Source brief: docs/CHALLENGE.md; condensed plan: REQUIREMENTS.md."

## Clarifications

### Session 2026-12-08

- Q: When a page has several data tables, which one is plotted? → A: All of them. Every data table with a numeric column gets its own chart image. (Replaces the earlier answer "only the first table"; revised 2026-12-08 to follow the brief's "scan the page for a table" for pages that hold many tables.)
- Q: How are the output images named? → A: `<domain>_table_<N>.png`, e.g. `wikipedia_table_1.png`. `<domain>` is the site name from the URL host (`en.wikipedia.org` → `wikipedia`); `<N>` is the table's 1-based position among the page's data tables, in page order.
- Q: What does `--out` mean now that there are several images? → A: An output folder (default `output`), created if missing. Re-running overwrites the same file names.
- Q: What does the x-axis show? → A: Record order, 1 to N, labelled "Record #".
- Q: What happens when some cells in the chosen numeric column cannot be read as numbers? → A: Skip them, plot the rest, and print how many were skipped.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Plot the numeric column of a Wikipedia table (Priority: P1)

A user supplies a Wikipedia article URL and receives one chart image for every data table on the page that has a numeric column. For the reference page (Women's high jump world record progression) that is two images, indoor and outdoor, each showing the record height ("Mark") in metres across successive records.

**Why this priority**: This is the whole challenge; everything else supports it.

**Independent Test**: Run the tool against a saved copy of the reference page and confirm two valid images are produced, `wikipedia_table_1.png` and `wikipedia_table_2.png`, whose plotted values match each table's Mark column.

**Acceptance Scenarios**:

1. **Given** a page containing a table with columns Mark, Athlete, Date, Venue, **When** the user runs the tool with its URL, **Then** an image file is written for that table containing one plotted point per data row, using the Mark values in metres.
2. **Given** a Mark cell reading "1.482 m (4 ft 10 + 1/4 in)", **When** the cell is read, **Then** the value 1.482 is used and the imperial text is ignored.
3. **Given** a table with a mixed-type column set (text, dates, one numeric), **When** columns are examined, **Then** only the numeric column is chosen and Date/Athlete/Venue are not.
4. **Given** the user supplies an output folder with `--out`, **When** the run succeeds, **Then** the images are saved in that folder (created if missing); otherwise they go to `output/`.
5. **Given** a page with several data tables that have numeric columns, **When** the run succeeds, **Then** one image per table is saved as `<domain>_table_<N>.png`, N being the table's position among the page's data tables (the reference page gives `wikipedia_table_1.png` and `wikipedia_table_2.png`), and the output lists each file with its table and column.
6. **Given** a page where table 2 has no numeric column but tables 1 and 3 do, **When** the run succeeds, **Then** `..._table_1.png` and `..._table_3.png` are written, table 2 is reported as skipped, and the exit status is 0.

---

### User Story 2 - Cope with messy Wikipedia markup (Priority: P2)

The tool produces correct results despite real-page quirks observed on the reference page: notice boxes and navigation boxes that are tables but hold no data; two real data tables (indoor and outdoor); footnote markers such as "[1]"; an empty row directly under the outdoor table header; and cells spanning multiple rows (e.g. one 1.485 m mark shared by two athletes).

**Why this priority**: Without this, the P1 flow gives wrong or failing output on the actual page.

**Independent Test**: Feed saved fixtures containing each quirk and check row counts and values.

**Acceptance Scenarios**:

1. **Given** a page with notice/navigation tables and data tables, **When** tables are collected, **Then** only data tables are used and decorative ones are ignored (and not counted in `<N>`).
2. **Given** a page with several data tables, **When** the tool runs, **Then** each table with a numeric column is plotted and the user is told which tables were plotted and which were skipped, and why.
3. **Given** a cell spanning two rows, **When** the table is read, **Then** the value is repeated for both rows so each row is complete.
4. **Given** an empty row under the header, **When** the table is read, **Then** it is skipped and does not appear as a point.
5. **Given** footnote markers like "Simsbury[1]", **When** cells are cleaned, **Then** markers are removed.
6. **Given** a table with several numeric columns, **When** one must be chosen, **Then** the first numeric column (left to right) is plotted in that table's image and the choice is reported.

---

### User Story 3 - Clear failures instead of crashes (Priority: P2)

When something goes wrong the user sees a short, plain-language message and a non-zero exit status, never a stack trace.

**Why this priority**: Explicitly requested robustness; cheap to verify.

**Independent Test**: Trigger each failure with fixtures or an unreachable address and inspect message and exit status.

**Acceptance Scenarios**:

1. **Given** a malformed or non-Wikipedia URL, **When** the tool runs, **Then** it reports the URL is invalid and exits non-zero without a network call.
2. **Given** the page cannot be fetched (offline, 404, timeout), **When** the tool runs, **Then** it reports a fetch failure naming the cause.
3. **Given** a page with no data table, **When** the tool runs, **Then** it reports that no table was found.
4. **Given** a page where no table has a numeric column, or the numeric columns have no usable values, **When** the tool runs, **Then** it reports that no plottable numeric data was found and writes no image. (If some tables are plottable and others are not, the run succeeds and the others are reported as skipped.)
5. **Given** a user who has never seen the tool, **When** they run it with `--help`, **Then** they see usage, an example and the exit codes, and the tool exits 0.

---

### User Story 4 - Understand and verify the work (Priority: P3)

A reviewer with no knowledge of the technology can install, run and test the tool from written instructions, and read the assumptions and design reasoning.

**Why this priority**: The brief asks for this explicitly, but it depends on the tool existing.

**Independent Test**: Follow the README from a clean machine and reach a passing test run and a generated image.

**Acceptance Scenarios**:

1. **Given** only the README, **When** a reviewer follows prerequisites, install, run and test steps, **Then** they obtain an image and a passing test suite with no guesswork.
2. **Given** the design document, **When** read, **Then** it states assumptions, design rationale, what was left out, and next steps.
3. **Given** the repository history and tests, **When** inspected, **Then** automated tests (including at least one Given/When/Then behaviour test) run against saved page copies, not the live site.

### Edge Cases

- Page has only notice/navigation tables (no data table).
- A page with dozens of data tables: every plottable table gets an image; the output lists them all; numbering follows page position, so file names can skip numbers when a table is not plottable.
- Re-running on the same page overwrites the same file names.
- Numeric column has some unreadable cells: they are skipped, the rest are plotted, and the skipped count is printed (e.g. "skipped 3 of 40 rows"). If none are readable, it is an error.
- Values given in other units (e.g. feet only): not converted; row skipped as non-numeric unless metres are present.
- Empty or whitespace cells; non-breaking spaces; Unicode fractions (1⁄4) inside the imperial part.
- Output folder unwritable or cannot be created, or one image cannot be written: one-line error and a distinct exit status (see FR-012).
- Very large table (hundreds of rows) still plots legibly.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The tool MUST accept a Wikipedia article URL as input and an optional output folder (`--out`, default `output`). A value that ends in `.png` MUST be rejected with a one-line usage error saying `--out` is a folder (exit 2), so the old "file path" form never creates a folder named `chart.png`.
- **FR-001a**: The tool MUST print usage (arguments, an example command, exit codes) and exit 0 when run with `--help` or `-h`; when run with no URL or an unknown option it MUST print a one-line error that points to `--help` and exit 2.
- **FR-001b**: The tool MUST be runnable as a plain command, with no npm-specific separator needed: directly through the runtime and as an installed command name.
- **FR-002**: The tool MUST validate the URL (well-formed; host is wikipedia.org or a subdomain; http is upgraded to https) before any network access.
- **FR-003**: The tool MUST retrieve the page content and report retrieval failures clearly.
- **FR-004**: The tool MUST extract all tables on the page and exclude non-data tables (notices, navigation boxes). Data tables are numbered 1, 2, 3, ... in page order; a table counts only if it has a header row and at least one data row (an empty shell is ignored and takes no number).
- **FR-005**: The tool MUST plot every data table that has a numeric column, one image per table, and report for each table its number, caption (or position if it has none), the column plotted, and the file written. Tables without a numeric column MUST be listed as skipped with the reason and MUST NOT make the run fail while at least one other table is plotted.
- **FR-006**: The tool MUST expand multi-row spanning cells and skip empty rows.
- **FR-007**: The tool MUST clean cells: strip footnote markers, trim whitespace, and for measurements keep the metric value and drop parenthesised imperial text.
- **FR-008**: The tool MUST classify a column as numeric when at least 80% (a documented constant, not a user option) of its non-empty cells parse as numbers.
- **FR-009**: Within each table, the tool MUST plot the first numeric column when several qualify, and report which.
- **FR-009a**: The tool MUST skip unreadable cells in the chosen column, plot the remaining values, and report the number of rows plotted and skipped.
- **FR-010**: The tool MUST produce an image file with a title derived from the table caption (or, without one, the nearest section heading above the table, e.g. "Outdoor"; or, without either, the column name and table number, e.g. "Mark (table 2)"), a y-axis labelled with the column name and unit, and an x-axis of record order (1 to N) labelled "Record #".
- **FR-011**: The tool MUST save each image as `<domain>_table_<N>.png` in the output folder, creating missing folders. `<domain>` is the second-to-last label of the URL host (`en.wikipedia.org` → `wikipedia`) and `<N>` is the table's position among the page's data tables, starting at 1. Existing files with the same name are overwritten.
- **FR-012**: The tool MUST handle invalid URL, fetch failure, no table, no table with a numeric column, and unwritable output with a one-line message and a distinct non-zero exit status each, and no stack trace.
- **FR-013**: Page retrieval MUST be replaceable so tests run against saved pages without network access.
- **FR-014**: The repository MUST include README (prerequisites, install, run, test, example output), a design document (assumptions, design, trade-offs, next steps), and comments explaining reasons not mechanics.
- **FR-015**: Tests MUST be written before implementation (visible in history) and include a Given/When/Then behaviour test for numeric-column detection against a saved page.

### Key Entities

- **Page**: raw content retrieved for a URL.
- **Table**: optional caption, header names, rows of raw text cells, and its position (1-based) among the page's data tables.
- **Column**: header, cleaned cell values, numeric/non-numeric classification.
- **Series**: the chosen column's numeric values with label and unit, ready to plot.
- **Chart image**: output file `<domain>_table_<N>.png` produced from one table's Series.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For the reference page, one command produces both chart images (tables 1 and 2) in under 10 seconds on a normal connection.
- **SC-002**: For the saved reference page, the plotted values of each image match that table's Mark column exactly (100% of rows, in metres).
- **SC-003**: Each of the five failure cases yields a one-line message, a distinct non-zero exit status and zero stack traces.
- **SC-004**: The full automated test suite runs offline in under 30 seconds and passes.
- **SC-005**: A reviewer new to the technology goes from clone to a generated image and passing tests using only the README, in under 15 minutes.

## Assumptions

- Target is English-language Wikipedia article pages; other languages and non-Wikipedia sites are out of scope.
- All data tables with a numeric column are plotted. On the reference page that is the indoor table (39 data rows, `wikipedia_table_1.png`) and the outdoor table (57 data rows, `wikipedia_table_2.png`). The brief's sample screenshot shows the outdoor table, so both are produced.
- `<N>` is the table's page position, not a run counter, so a table keeps the same number on every run and a missing number means that table had no numeric column.
- The generated charts are different files from the sample screenshot `docs/wikipedia_table.png` in the brief; the tool writes only to the output folder.
- Metres are plotted; imperial values are discarded, not converted.
- Date columns are not treated as numeric; dates as an x-axis are a possible future option.
- The plot is a simple line/point chart saved as PNG.
- The tool is invoked as `wtp <url>` after `npm link`, or directly with `node dist/cli.js <url>`.
- Network access is needed only for real runs; tests use saved copies of the page.
- Out of scope for the 3-hour box: command-line options beyond URL and output folder, choosing a single table or column, other chart types, caching.
