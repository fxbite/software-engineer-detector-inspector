# Detector Inspector Software Engineer Challenge

Thank you for taking the time to complete this challenge. It helps us understand your experience and the way you approach and solve problems.

Please read the [CHALLENGE](docs/CHALLENGE.md) document for the details of the challenge task.

## Getting started

We would recommend that you clone or download this repository to your local computer. Please don't fork the repository as others will be able to see your answers.

You can then create your own repository and copy this repository to that (exclude the `.git` folder).

## Submitting

If you have created your own repository please reply to the email you received with a link to your repository.

You can also send us back a `zip` file with your answers.

---

# Solution: Wikipedia Table Plotter

`wtp` takes a Wikipedia article URL, finds every data table on the page, plots the numeric column of each one and saves one PNG per table. For the reference page it writes two images in about a second.

![A chart written by wtp: the Mark column of the indoor world record table](docs/assets/example-output.png)

*`wikipedia_table_1.png`, made from the indoor table of the reference page: 39 records, plotted in metres in record order.*

**Contents:** [Quick start](#quick-start) · [Using the CLI](#using-the-cli) · [How it works](#how-it-works) · [Source code layout](#source-code-layout) · [Tested examples](#tested-examples) · [What it does not do](#what-it-does-not-do) · [Test](#test) · [Troubleshooting](#troubleshooting)

## Quick start

You need Node.js 20 or newer (`node -v`) and an internet connection. Tests run offline.

```bash
git clone <this repository>
cd <repository folder>
npm install
npm run build
npm link        # registers the command `wtp`; run it once
wtp "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"
```

The last line prints a block for each table and writes the images to `./output`:

```
table 1: Women's high jump indoor world record progression
  column:  Mark (m)
  plotted 39, skipped 0 of 39 rows
  wrote    output/wikipedia_table_1.png
table 2: Outdoor
  column:  Mark (m)
  plotted 57, skipped 0 of 57 rows
  wrote    output/wikipedia_table_2.png
wrote 2 images
```

## Using the CLI

```
wtp <url> [--out <folder>]
wtp --help | -h
```

| Part | Meaning |
|------|---------|
| `<url>` | Required. A Wikipedia article address, for example `https://en.wikipedia.org/wiki/Hello`. Quote it, because the address can contain characters such as `%` or `(` that the shell treats specially. `http://` is upgraded to `https://`. Language and mobile hosts such as `fr.wikipedia.org` and `en.m.wikipedia.org` work. Any other site is refused. |
| `--out <folder>` | Optional. The folder for the images. The default is `output` in the current directory. It is created if it does not exist. |
| `--help`, `-h` | Print usage, an example and the exit codes, then stop. |

### What it does, step by step

1. It checks the URL before using the network.
2. It downloads the page.
3. It looks at every data table (`table.wikitable`). Notice boxes and navigation boxes are also `<table>` elements on Wikipedia, and they are ignored.
4. In each table it looks for a numeric column: a column where at least 80% of the non-empty cells are numbers. If a table has several, the first one from the left is plotted.
5. It draws one chart per table that has a numeric column, and saves it.

### What you get

- **One PNG per plotted table**, named `<domain>_table_<N>.png`. The domain is the second-to-last part of the host (`en.wikipedia.org` gives `wikipedia`). `<N>` is the table's position among the data tables on the page, starting at 1.
- **Stable names.** A gap in the numbers means that table had no numeric column. If tables 1 and 3 are plotted and table 2 is text only, you get `wikipedia_table_1.png` and `wikipedia_table_3.png`, and the output says `table 2: skipped (no numeric column)`.
- **Overwrite on re-run.** Running the same command again replaces the same files and leaves other files in the folder alone.
- **Chart title.** The table's caption if it has one. Otherwise the section heading above it (the outdoor table has no caption, so it is titled `Outdoor`). Otherwise `<column> (table N)`.
- **Axes.** The y-axis is the column name and its unit, for example `Mark (m)`. The x-axis is `Record #`, the row order 1 to N. Dates are not read.
- **Values.** A cell such as `1.482 m (4 ft 10 + 1⁄4 in)` is plotted as 1.482, the metric value. Footnote markers like `[1]` are removed first. Imperial-only values are not converted.
- **Unreadable cells.** A cell that is not a number is skipped and counted, for example `plotted 37, skipped 3 of 40 rows`. The chart is drawn from the rest.

For example, on the men's high jump page table 1 has no numeric column, so it is skipped and the images are numbered 2 and 3:

```
table 1: skipped (no numeric column)
table 2: Pre-IAAF
  column:  Mark (m)
  plotted 36, skipped 1 of 37 rows
  wrote    charts/wikipedia_table_2.png
table 3: Post-IAAF
  column:  Mark (m)
  plotted 40, skipped 1 of 41 rows
  wrote    charts/wikipedia_table_3.png
wrote 2 images
```

### Examples

```bash
# Default folder: ./output
wtp "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"

# Your own folder (created if missing)
wtp "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" --out charts

# A page where one table has no numbers: table 1 is skipped, so you get _2 and _3
wtp "https://en.wikipedia.org/wiki/Men%27s_high_jump_world_record_progression" --out charts

# Another language edition
wtp "https://de.wikipedia.org/wiki/Hochsprung" --out charts

# Without `npm link`, from the repository folder
node dist/cli.js "<url>" --out charts

# Through npm: the `--` is needed, otherwise npm reads --out as its own flag
npm start -- "<url>" --out charts
```

### When something goes wrong

Every failure prints one line that starts with `error:`, never a stack trace, and the exit code says what kind of failure it was. Scripts can rely on the code.

| Code | Meaning | Example message |
|------|---------|-----------------|
| 0 | at least one image was written | |
| 1 | unexpected error | `error: unexpected: ...` |
| 2 | invalid URL or usage | `error: not a valid Wikipedia article URL: https://example.com/wiki/X` |
| 3 | fetch failed (offline, 404, timeout) | `error: could not fetch https://en.wikipedia.org/wiki/Nope: HTTP 404` |
| 4 | no data table on the page | `error: no data table found on the page` |
| 5 | tables found, but none with a numeric column | `error: no plottable numeric column found` |
| 6 | an image could not be written | `error: ...` naming the path |

Two usage mistakes are worth knowing. `--out` is a folder, so `--out chart.png` is refused with exit code 2 (`error: --out is a folder, not a file name`) instead of creating a folder called `chart.png`. A run where some tables are skipped still exits 0, as long as one table was plotted.

## How it works

The code is a short pipeline, and each step is its own module: check the URL, fetch the page, extract the tables, pick the numeric columns, draw each chart, name and write each file.

![Module architecture of wtp: the CLI calls pipeline.run, which uses a PageFetcher and a ChartRenderer interface, extractTables, selectTables, outputName and writeImage](docs/assets/wtp-module.png)

*The two orange boxes are the seams. Tests replace the real downloader and the real chart drawer with fakes, so no test needs the network.*

![Workflow of one wtp run, from reading the input to the report, with each failure leading to its exit code](docs/assets/wtp-one-run-url-to-png.png)

*One run. The steps on the left run once; the last steps run for each table. Each failure ends the run with its own exit code.*

The same diagrams are interactive in [docs/architecture.html](docs/architecture.html) and [docs/workflow.html](docs/workflow.html). For the assumptions, the reasons behind them and what comes next, see [docs/DESIGN.md](docs/DESIGN.md).

To open the interactive diagrams in your browser with a live server (nothing is installed in the project; `npx` fetches the server on first use):

```bash
npx live-server docs --open=architecture.html   # module architecture
npx live-server docs --open=workflow.html       # one run, URL to PNGs
```

Stop it with `Ctrl+C`. The server uses port 8080 by default; add `--port=8081` if that port is taken. In VS Code you can instead right-click either file and choose **Open with Live Server** (needs the Live Server extension).

### Source code layout

```
.
├── src/
│   ├── cli.ts                      entry point: parses args, prints results, returns the exit code
│   ├── pipeline.ts                 run(): validate, fetch, extract, select, then render + write each table
│   ├── validateUrl.ts              accepts Wikipedia article URLs only, before any network call
│   ├── errors.ts                   typed errors, each with its exit code (2 to 6)
│   ├── types.ts                    Table, Column, Series, TableResult, RunResult
│   ├── fetch/
│   │   ├── pageFetcher.ts          seam: interface for getting a page
│   │   └── httpFetcher.ts          real downloader (User-Agent, timeout, HTTP errors)
│   ├── parse/
│   │   ├── extractTables.ts        wikitables to Table[]: rowspans, colspans, numbering, section headings
│   │   ├── cleanCell.ts            removes footnote markers and odd spaces
│   │   └── selectTable.ts          selectTables(): which tables to plot, which to skip and why
│   ├── analyze/
│   │   ├── parseNumber.ts          "1.482 m (4 ft 10 in)" becomes 1.482
│   │   └── detectNumericColumns.ts a column is numeric at 80% readable cells
│   ├── plot/
│   │   ├── chartRenderer.ts        seam: interface for drawing a chart
│   │   └── pngRenderer.ts          chart.js drawn on @napi-rs/canvas, 1000 x 600 PNG
│   └── io/
│       ├── outputName.ts           <domain>_table_<N>.png
│       └── writeImage.ts           creates the folder and writes the file
├── tests/
│   ├── unit/                       one test file per module (TDD)
│   ├── features/
│   │   └── plotNumericColumn.test.ts   the BDD feature: Given / When / Then
│   ├── helpers/fakes.ts            fake fetcher and fake renderer
│   └── fixtures/                   saved pages: high-jump, mixed-columns, three-tables, text-only, no-table
├── docs/
│   ├── DESIGN.md                   assumptions, design, trade-offs, next steps
│   ├── CHALLENGE.md                the original task
│   ├── architecture.html           interactive module diagram
│   ├── workflow.html               interactive one-run diagram
│   └── assets/                     images used in this README
├── specs/001-wikipedia-table-plotter/   spec, plan, tasks and the other Spec Kit documents
├── package.json                    scripts and the `wtp` command (`bin`)
├── tsconfig.json                   strict TypeScript, builds to dist/
└── vitest.config.ts                test runner settings
```

`npm run build` writes the compiled code to `dist/`, and `dist/cli.js` is what the `wtp` command runs. The two seams (`pageFetcher.ts` and `chartRenderer.ts`) are interfaces, so tests replace the real downloader and chart drawer with the fakes in `tests/helpers/fakes.ts`.

## Tested examples

These pages were run with `wtp` on 2026-12-08. Wikipedia pages change, so the counts can drift. Each URL starts with `https://en.wikipedia.org/wiki/`.

| Page | Images | Note |
|------|--------|------|
| `Women%27s_high_jump_world_record_progression` | 2 | The reference page: indoor (39 points) and outdoor (57 points). |
| `Men%27s_high_jump_world_record_progression` | 2 | Table 1 has no numeric column, so the files are `_2` and `_3`. |
| `Men%27s_100_metres_world_record_progression` | 4 | Table 2 is skipped, so the files are `_1`, `_3`, `_4` and `_5`. |
| `Men%27s_pole_vault_world_record_progression` | 1 | A good single-table check. |
| `Women%27s_heptathlon_world_record_progression` | 1 | A single-table check. |
| `Triple_jump_world_record_progression` | 5 | |
| `Men%27s_javelin_throw_world_record_progression` | 3 | |
| `Progression_of_the_deadlift_world_record` | 8 | |
| `Progression_of_the_squat_world_record` | 4 | |
| `World_record_progression_50m_freestyle` | 14 | A page with many tables. |
| `World_record_progression_women%27s_weightlifting` | 33 | The most tables seen so far. |

Pages that are known to give exit code 5 today, and why:

| Page | Why |
|------|-----|
| `Marathon_world_record_progression`, `Mile_run_world_record_progression`, and the other running-time pages (800 m to 100K) | Times such as `2:55:18.4` or `4:28` are not read as numbers. |
| `Decathlon_world_record_progression` | Points such as `7,485.61` have a thousands separator. |
| `Circumnavigation_world_record_progression` | The durations are text ("2 years, 11 months and 17 days"). |

To try one:

```bash
wtp "https://en.wikipedia.org/wiki/Men%27s_100_metres_world_record_progression" --out charts
```

## What it does not do

- It reads `table.wikitable` only. A page that builds its tables another way gives exit code 4.
- It plots one numeric column per table, the first. Choosing a column or a table by flag is not built.
- Numbers with thousands separators (`1,000 m`) are not read, and imperial values are not converted.
- Times such as `2:01:09` or `4:28` are not read as numbers, so running-time record pages give exit code 5 (see [Tested examples](#tested-examples)).
- It makes one chart type: a line over record order. There is no date axis.
- There are no retries; a failed download ends the run with exit code 3.

## Test

```bash
npm test            # run everything once
npm run test:watch  # re-run on change
npm run test:bdd    # only the BDD feature (Given / When / Then), one line per scenario
npm run test:unit   # only the unit tests
```

The suite has 117 tests, runs offline in a few seconds and uses saved copies of the page in `tests/fixtures/`.

- `tests/unit/` has the unit tests, one file per module.
- `tests/features/plotNumericColumn.test.ts` is the BDD feature. Its 14 scenarios cover the two-table page, a skipped table, unreadable cells, the title rules and every failure with its exit code.

## Troubleshooting

| You see | What to do |
|---------|------------|
| `command not found: wtp` | Run `npm link` once from the repository folder, or use `node dist/cli.js`. |
| `command not found: node` | Install Node.js 20 or newer. |
| `error: not a valid Wikipedia ...` | Check the address and quote it. Only `wikipedia.org` articles are accepted. |
| `error: could not fetch ... HTTP 404` | The article does not exist. Check the spelling in the URL. |
| `error: no data table found on the page` | The page has no data table, so there is nothing to plot. |
| `error: no plottable numeric column found` | The page has tables, but none has a numeric column. |
| `error: --out is a folder, not a file name` | Give a folder, for example `--out charts`. |

See [docs/DESIGN.md](docs/DESIGN.md) for the assumptions and design, and [docs/CHALLENGE.md](docs/CHALLENGE.md) for the original task.
