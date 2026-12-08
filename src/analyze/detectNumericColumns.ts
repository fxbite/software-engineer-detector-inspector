import type { Column, Table } from '../types.js';
import { parseNumber } from './parseNumber.js';

/**
 * 80% rather than 100%: real tables have the odd "n/a" or a note in a number
 * column, and rejecting the whole column for it would make the tool brittle.
 * Empty cells are ignored so a sparse column is judged on what it contains.
 */
export const NUMERIC_THRESHOLD = 0.8;

export function detectNumericColumns(table: Table, threshold = NUMERIC_THRESHOLD): Column[] {
  return table.headers.map((header, i) => {
    const values = table.rows.map((r) => r[i] ?? '');
    const numericValues = values.map(parseNumber);
    const nonEmpty = values.filter((v) => v !== '').length;
    const parsed = numericValues.filter((n) => n !== null).length;
    return { header, values, numericValues, isNumeric: nonEmpty > 0 && parsed / nonEmpty >= threshold };
  });
}
