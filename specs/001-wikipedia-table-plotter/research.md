# Research

## PNG renderer
- **Decision**: chart.js drawn onto `@napi-rs/canvas`, behind a `ChartRenderer` interface.
- **Rationale**: prebuilt native binaries, so no Cairo/Pango install (the README must work for someone who knows nothing about the stack). chart.js gives axes, labels, and titles for free.
- **Alternatives**: chartjs-node-canvas (needs node-canvas, which needs system libs or a source build); hand-written SVG → PNG (extra converter dependency); Python/matplotlib (breaks the TypeScript choice).
- Version pins to confirm at install: chart.js 4.x, @napi-rs/canvas 1.x.

## HTML parsing
- **Decision**: cheerio 1.x. Server-side jQuery-like API, no browser needed. Alternative: jsdom (heavier).

## Table selection
- **Decision (revised)**: plot every `wikitable` that has a numeric column, one image each, named `<domain>_table_<N>.png` with N the table's position among data tables. Observed live: 2 `wikitable sortable` data tables (indoor 39 rows, outdoor 57 rows), plus ambox/navbox that are ignored.
- **Rationale**: the brief says "scan the page for a table" and pages may hold many; the sample screenshot in the brief shows the outdoor table, which a first-table-only rule would miss.
- **Alternatives**: first table only (original decision, superseded); largest table (unpredictable).

## Messy data (from live inspection)
- Mark `1.482 m (4 ft 10 + 1⁄4 in)`: take the number before ` m`, ignore the parentheses.
- Outdoor table has a cell-less row under the header and rowspan=2 cells: skip empty rows, expand spans.
- Footnotes `[1]`, `[3]`: strip with `\[\d+\]` (also `[a]`, `[note 1]`).
- Date is `13 February 1926`: a leading number must not make it numeric. The parser requires the whole cell to be a number plus an optional unit.

## Fetching
- **Decision**: Node's built-in `fetch` with timeout and a descriptive User-Agent (Wikimedia asks for one). No dependency.

## Testing
- **Decision**: Vitest (TypeScript-native). Fixtures saved from the live page; the feature test uses a fake fetcher.
