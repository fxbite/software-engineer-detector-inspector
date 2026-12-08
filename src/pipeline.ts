import { join } from 'node:path';
import { parseMeasurement } from './analyze/parseNumber.js';
import type { PageFetcher } from './fetch/pageFetcher.js';
import { outputName } from './io/outputName.js';
import { writeImage } from './io/writeImage.js';
import { extractTables } from './parse/extractTables.js';
import { selectTables } from './parse/selectTable.js';
import type { ChartRenderer } from './plot/chartRenderer.js';
import type { RunResult, Series, TableResult } from './types.js';
import { validateUrl } from './validateUrl.js';

export interface Deps {
  fetcher: PageFetcher;
  renderer: ChartRenderer;
}

/** fetch → parse → select → (series → render → write) per table. Each step is its own module. */
export async function run(url: string, outDir: string, deps: Deps): Promise<RunResult> {
  const checked = validateUrl(url); // before any network access
  const html = await deps.fetcher.get(checked);
  const { plottable, skipped } = selectTables(extractTables(html));

  const plotted: TableResult[] = [];
  for (const { table, column } of plottable) {
    // Unreadable cells are skipped, not fatal: one odd row should not cost the chart.
    const values = column.numericValues.filter((n): n is number => n !== null);
    const firstReadable = column.values.find((v) => parseMeasurement(v));
    const unit = firstReadable ? parseMeasurement(firstReadable)?.unit : undefined;
    const total = column.values.length;
    const title = table.caption ?? table.section ?? `${column.header} (table ${table.position})`;
    const series: Series = {
      label: column.header,
      ...(unit ? { unit } : {}),
      title,
      values,
      skipped: total - values.length,
    };
    const file = join(outDir, outputName(checked, table.position));
    await writeImage(await deps.renderer.render(series), file);
    plotted.push({ position: table.position, title, column: column.header, unit, plotted: values.length, skipped: series.skipped, total, file });
  }
  return { plotted, skipped };
}
