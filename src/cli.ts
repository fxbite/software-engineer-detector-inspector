#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PlotterError } from './errors.js';
import type { PageFetcher } from './fetch/pageFetcher.js';
import { HttpFetcher } from './fetch/httpFetcher.js';
import { run } from './pipeline.js';
import type { ChartRenderer } from './plot/chartRenderer.js';
import { PngRenderer } from './plot/pngRenderer.js';

/** Single source for exit codes: --help prints this table, the code maps errors with it. */
const EXIT_CODES: [number, string][] = [
  [0, 'image written'],
  [1, 'unexpected error'],
  [2, 'invalid URL or usage'],
  [3, 'fetch failed'],
  [4, 'no data table found'],
  [5, 'no plottable numeric column'],
  [6, 'output image could not be written'],
];

const DEFAULT_OUT_DIR = 'output';

export const USAGE = `Usage: wtp <url> [--out <folder>]
       wtp --help | -h

  <url>         Wikipedia article URL
  --out <folder>  output folder (default ${DEFAULT_OUT_DIR}); one image per table,
                  named <domain>_table_<N>.png, e.g. wikipedia_table_1.png

Example: wtp "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" --out charts

Exit codes:
${EXIT_CODES.map(([c, m]) => `  ${c}  ${m}`).join('\n')}`;

export interface CliDeps {
  fetcher: PageFetcher;
  renderer: ChartRenderer;
  stdout: (s: string) => void;
  stderr: (s: string) => void;
  /** Default output folder; overridable so tests do not write into ./output. */
  outDir: string;
}

/**
 * Returns the exit code instead of calling process.exit, so tests can drive
 * the CLI in-process. Only the bootstrap at the bottom exits the process.
 */
export async function main(argv: string[], deps?: Partial<CliDeps>): Promise<number> {
  const d: CliDeps = {
    fetcher: new HttpFetcher(),
    renderer: new PngRenderer(),
    stdout: (s) => console.log(s),
    stderr: (s) => console.error(s),
    outDir: DEFAULT_OUT_DIR,
    ...deps,
  };
  const usageError = (msg: string) => {
    d.stderr(`error: ${msg}. Run with --help for usage`);
    return 2;
  };

  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { out: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    });
  } catch (e) {
    return usageError((e as Error).message.split('.')[0]);
  }
  if (parsed.values.help) {
    d.stdout(USAGE);
    return 0;
  }
  const [url] = parsed.positionals;
  if (!url || parsed.positionals.length > 1) return usageError('expected exactly one <url>');

  // --out is a folder because one page can produce many images. A ".png" value is almost
  // certainly the old file-path habit; creating a folder named chart.png would be a nasty surprise.
  const out = parsed.values.out;
  if (out !== undefined && /\.png$/i.test(out)) return usageError('--out is a folder, not a file name');

  try {
    const r = await run(url, out ?? d.outDir, d);
    const rows = [...r.plotted.map((t) => ({ position: t.position, t })), ...r.skipped.map((t) => ({ position: t.position, t }))].sort((x, y) => x.position - y.position);
    for (const { t } of rows) {
      if ('file' in t) {
        d.stdout(`table ${t.position}: ${t.title}`);
        d.stdout(`  column:  ${t.column}${t.unit ? ` (${t.unit})` : ''}`);
        d.stdout(`  plotted ${t.plotted}, skipped ${t.skipped} of ${t.total} rows`);
        d.stdout(`  wrote    ${t.file}`);
      } else {
        d.stdout(`table ${t.position}: skipped (${t.reason})`);
      }
    }
    d.stdout(`wrote ${r.plotted.length} image${r.plotted.length === 1 ? '' : 's'}`);
    return 0;
  } catch (e) {
    if (e instanceof PlotterError) {
      d.stderr(`error: ${e.message}`);
      return e.exitCode;
    }
    d.stderr(`error: unexpected: ${(e as Error).message}`);
    return 1;
  }
}

// Run only when executed directly (also through the npm-link symlink), not when imported by tests.
const entry = process.argv[1] ? realpathSync(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
