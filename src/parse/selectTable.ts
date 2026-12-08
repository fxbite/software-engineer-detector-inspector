import { detectNumericColumns } from '../analyze/detectNumericColumns.js';
import { NoNumericColumnError, NoTableError } from '../errors.js';
import type { Column, SkippedTable, Table } from '../types.js';

export interface Selection {
  table: Table;
  column: Column;
}

export interface Selected {
  plottable: Selection[];
  skipped: SkippedTable[];
}

/**
 * Every table with a numeric column is plotted (the brief says to scan the page
 * for tables, and a page can hold many); within a table the first numeric
 * column wins. A table without one is skipped and reported instead of failing
 * the run, so one text-only table cannot cost the charts of the others.
 */
export function selectTables(tables: Table[]): Selected {
  if (tables.length === 0) throw new NoTableError();
  const plottable: Selection[] = [];
  const skipped: SkippedTable[] = [];
  for (const table of tables) {
    const column = detectNumericColumns(table).find((c) => c.isNumeric);
    if (column) plottable.push({ table, column });
    else skipped.push({ position: table.position, title: table.caption ?? table.section ?? `table ${table.position}`, reason: 'no numeric column' });
  }
  if (plottable.length === 0) throw new NoNumericColumnError();
  return { plottable, skipped };
}
