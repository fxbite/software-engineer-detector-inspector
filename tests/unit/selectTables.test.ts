import { describe, expect, it } from 'vitest';
import { extractTables } from '../../src/parse/extractTables.js';
import { selectTables } from '../../src/parse/selectTable.js';
import { NoNumericColumnError, NoTableError } from '../../src/errors.js';
import { fixture } from '../helpers/fakes.js';

describe('selectTables: every table with a numeric column is plotted', () => {
  it('returns the indoor (1) and outdoor (2) tables of the real page, Mark column each', () => {
    const { plottable, skipped } = selectTables(extractTables(fixture('high-jump.html')));
    expect(plottable.map((s) => s.table.position)).toEqual([1, 2]);
    expect(plottable.every((s) => s.column.header === 'Mark')).toBe(true);
    expect(skipped).toEqual([]);
  });
  it('skips a table without a numeric column, reports why, and keeps the page numbering', () => {
    const { plottable, skipped } = selectTables(extractTables(fixture('three-tables.html')));
    expect(plottable.map((s) => s.table.position)).toEqual([1, 3]);
    expect(skipped).toHaveLength(1);
    expect(skipped[0].position).toBe(2);
    expect(skipped[0].reason).toMatch(/no numeric column/i);
  });
  it('picks the first numeric column in each table when several qualify', () => {
    const { plottable } = selectTables([{ position: 1, headers: ['a', 'b'], rows: [['1', '2'], ['3', '4']] }]);
    expect(plottable[0].column.header).toBe('a');
  });
  it('throws NoTableError when the page has no data tables', () => {
    expect(() => selectTables([])).toThrow(NoTableError);
  });
  it('throws NoNumericColumnError when tables exist but none has a numeric column', () => {
    expect(() => selectTables(extractTables(fixture('text-only.html')))).toThrow(NoNumericColumnError);
  });
});

describe('selectTables: skipped table names', () => {
  const textTable = (extra: object) => ({ position: 4, headers: ['a'], rows: [['x'], ['y']], ...extra });
  const numeric = { position: 1, headers: ['n'], rows: [['1'], ['2']] };
  it('uses the caption first, then the section heading, then "table N"', () => {
    const { skipped } = selectTables([
      numeric,
      textTable({ position: 2, caption: 'Cap', section: 'Sec' }),
      textTable({ position: 3, section: 'Sec' }),
      textTable({ position: 4 }),
    ]);
    expect(skipped.map((s) => s.title)).toEqual(['Cap', 'Sec', 'table 4']);
  });
});
