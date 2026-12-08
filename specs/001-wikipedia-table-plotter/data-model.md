# Data Model

- **Table**: `{ position: number; caption?: string; section?: string; headers: string[]; rows: string[][] }` (`position` is 1-based among the page's data tables). Rows are rectangular after rowspan expansion; cells are raw text. `section` is the nearest heading above the table without its `[edit]` link. Title order: `caption`, then `section`, then `<column> (table N)`.
- **Column**: `{ header: string; values: string[]; numericValues: (number|null)[]; isNumeric: boolean }`. Cleaned via `cleanCell`; `isNumeric` when ≥ threshold (0.8) of non-empty cells parse.
- **Series**: `{ label: string; unit?: string; title: string; values: number[]; skipped: number }`. Unparsable cells are dropped and counted in `skipped`; empty after dropping → `NoNumericColumnError`. X values are implicit: 1..values.length.
- **TableResult** (one per plotted table): `{ position: number; title: string; column: string; unit?: string; plotted: number; skipped: number; total: number; file: string }`.
- **SkippedTable**: `{ position: number; title: string; reason: string }` (e.g. `no numeric column`).
- **RunResult**: `{ plotted: TableResult[]; skipped: SkippedTable[] }`, returned by `pipeline.run`. At least one `plotted` entry, else `NoNumericColumnError`.
- **ChartRenderer**: `render(series): Promise<Buffer>`.
- **PageFetcher**: `get(url): Promise<string>`.

Flow: html → Table[] → for each table: Column[] → Series → Buffer → `<domain>_table_<N>.png`; tables without a numeric column become `SkippedTable`.
