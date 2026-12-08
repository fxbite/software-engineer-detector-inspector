# CLI Contract

How to invoke (all equivalent):
- `node dist/cli.js <args>`: primary, works right after `npm run build`.
- `wtp <args>`: after `npm link` (package.json `bin`).
- `npm start -- <args>`: works, but the `--` is required so npm does not take `--out`/`--help` for itself.

```
wtp <url> [--out <folder>]
wtp --help | -h
```
- `<url>`: required, Wikipedia article URL (`http` is upgraded to `https`; host must be `wikipedia.org` or a subdomain of it).
- `--help`, `-h`: print usage, an example command and the exit-code table to stdout; exit 0. With no URL or an unknown option: `error: <reason>. Run with --help for usage` on stderr; exit 2.
- `--out`: optional output **folder**, default `output`. Created if missing. A value ending in `.png` is rejected: `error: --out is a folder, not a file name. Run with --help for usage` (exit 2). Images are named `<domain>_table_<N>.png`: `<domain>` is the second-to-last host label (`en.wikipedia.org` → `wikipedia`), `<N>` the table's 1-based position among the page's data tables. Existing files with the same name are overwritten.
- One image per data table that has a numeric column. Tables without one are skipped and reported; the run still succeeds if at least one table was plotted.
- stdout on success, one block per table: `table N: <caption or position>`, `column: <name> (<unit>)`, `plotted P, skipped S of T rows`, `wrote <path>`; skipped tables as `table N: skipped (no numeric column)`; last line `wrote K images`.
- stderr on failure: one line, `error: <message>`.

| Exit | Meaning |
|------|---------|
| 0 | at least one image written |
| 1 | unexpected error |
| 2 | invalid URL or usage |
| 3 | fetch failed |
| 4 | no data table on the page |
| 5 | tables found, but none has a plottable numeric column |
| 6 | an output image could not be written |

Internal interfaces: `PageFetcher.get(url)`, `ChartRenderer.render(series)`.
