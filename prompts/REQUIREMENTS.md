The task

- Input is the Wikipedia URL for Women's high jump world record progression. The program scrapes the page table, picks out the numeric column(s), plots them, and saves the plot as an image.
- Use any language or framework.
- Time-box it to about 3 hours. They say that if you're short on time, showing your plan matters more than finishing.

What they say they value

1. A holistic approach to the problem.
2. Evidence of TDD and BDD.
3. Good software engineering practices.
4. Valuable comments.

They also ask for documented assumptions, a design write-up, and run and test instructions written as if they know nothing about your stack.

What to focus on

1. Tests that show a test-first approach.
   - This is the clearest gap in your CV: you have no Jest or Mocha, and TDD is named explicitly.
   - Use TypeScript with Jest or Vitest, or Python with pytest.
   - Write failing tests first, and make the commit history show it: tests, then implementation, then refactor.
   - Include one BDD-style test in Given/When/Then form, for example: given a table with a mixed-type column, the numeric column is detected.
   - Test the numeric-column detection against a saved HTML fixture, not the live site.
2. A simple pipeline with clear seams. For example: fetch, then parse the table, then detect numeric columns, then plot, then write the file. Each step is a small testable function, and the HTTP fetch sits behind an interface so tests can use fixtures.
3. The messy part of the data. Wikipedia tables contain footnote markers like [1], heights written like 1.97 m (6 ft 5½ in), dates, and possibly multiple tables on the page. The assumptions section should say:
   - which table you pick
   - how you clean the values
   - which unit you plot
   - how you choose among several numeric columns
   - what happens if there are none
4. Error handling. Handle bad URLs, a missing table, an empty numeric column and network failures, with clear messages instead of stack traces.
5. A README they can follow without guessing. Include prerequisites, install, run and test commands, and example output.
6. Short design notes. Cover why you chose this stack, what you left out because of the 3-hour limit, and what you'd do next (CLI flags, other URLs, chart options).
7. Comments that explain why, such as why you pick the first numeric column or how you strip footnotes, not what the line does.
8. Don't fork the repo. They ask you to copy it into your own repo, or to zip it.


wikipedia-table-plotter/
├── README.md                  # prerequisites, install, run, test, example output
├── DESIGN.md                  # assumptions, design, trade-offs, next steps
├── package.json               # scripts: build, start, test, test:watch
├── tsconfig.json              # strict: true
├── vitest.config.ts           # or jest.config.ts
├── .gitignore                 # node_modules, dist, output/
├── src/
│   ├── cli.ts                 # entry: parse args (url, --out), wire modules, exit codes
│   ├── pipeline.ts            # run(url, outPath): fetch → parse → detect → plot → write
│   ├── fetch/
│   │   ├── pageFetcher.ts     # PageFetcher interface: get(url): Promise<string>
│   │   └── httpFetcher.ts     # real implementation (Node fetch)
│   ├── parse/
│   │   ├── extractTables.ts   # HTML → Table[] (headers + rows of raw strings)
│   │   ├── selectTable.ts     # rule for choosing the table when the page has several
│   │   └── cleanCell.ts       # strip footnotes "[1]", units "1.97 m (6 ft…)", whitespace
│   ├── analyze/
│   │   ├── parseNumber.ts     # string → number | null
│   │   └── detectNumericColumns.ts  # column is numeric if ≥ N% of cells parse
│   ├── plot/
│   │   ├── chartRenderer.ts   # ChartRenderer interface: render(series): Promise<Buffer>
│   │   └── pngRenderer.ts     # real implementation
│   ├── io/
│   │   └── writeImage.ts      # write Buffer to the output path, create dirs
│   ├── errors.ts              # NoTableError, NoNumericColumnError, FetchError
│   └── types.ts               # Table, Column, Series
├── tests/
│   ├── fixtures/
│   │   ├── high-jump.html     # saved copy of the real page
│   │   ├── mixed-columns.html # hand-written minimal table
│   │   └── no-table.html
│   ├── unit/
│   │   ├── cleanCell.test.ts
│   │   ├── parseNumber.test.ts
│   │   ├── detectNumericColumns.test.ts
│   │   └── extractTables.test.ts
│   ├── features/              # BDD-style, Given/When/Then in test names
│   │   └── plotNumericColumn.test.ts
│   └── helpers/
│       └── fakeFetcher.ts     # returns a fixture instead of hitting the network
├── docs/
│   └── example-output.png     # sample result for the README
└── output/                    # generated images (gitignored)

Suggested stack (not checked against current docs):
- Vitest for tests, since it is TypeScript-native with no extra config.
- cheerio for HTML parsing.
- A Node chart-to-PNG library such as chartjs-node-canvas, or a pure-JS renderer, behind the ChartRenderer interface.