import { describe, expect, it } from 'vitest';
import { detectNumericColumns } from '../../src/analyze/detectNumericColumns.js';
import type { Table } from '../../src/types.js';

const table = (headers: string[], rows: string[][]): Table => ({ position: 1, headers, rows });

describe('Given a table with a mixed-type column set', () => {
  const t = table(
    ['Mark', 'Athlete', 'Date'],
    [
      ['1.46 m (4 ft 9 in)', 'Ann (USA)', '20 May 1922'],
      ['1.50 m (4 ft 11 in)', 'Bea (GBR)', '26 May 1923'],
    ],
  );
  describe('When the columns are examined', () => {
    const cols = detectNumericColumns(t);
    it('Then only the measurement column is numeric', () => {
      expect(cols.map((c) => c.isNumeric)).toEqual([true, false, false]);
    });
  });
});

describe('detectNumericColumns', () => {
  it('treats a column as numeric when at least 80% of non-empty cells parse', () => {
    const rows = [['1'], ['2'], ['3'], ['4'], ['n/a']].map((r) => r);
    expect(detectNumericColumns(table(['v'], rows))[0].isNumeric).toBe(true);
    const bad = [['1'], ['x'], ['y']];
    expect(detectNumericColumns(table(['v'], bad))[0].isNumeric).toBe(false);
  });
  it('ignores empty cells when computing the ratio', () => {
    const rows = [['1'], [''], ['2'], ['']];
    expect(detectNumericColumns(table(['v'], rows))[0].isNumeric).toBe(true);
  });
  it('keeps the numeric values, with null for unreadable cells', () => {
    const rows = [['1'], ['2'], ['3'], ['4'], ['oops']];
    expect(detectNumericColumns(table(['v'], rows))[0].numericValues).toEqual([1, 2, 3, 4, null]);
  });
  it('reports every numeric column, in left-to-right order', () => {
    const cols = detectNumericColumns(table(['a', 'b'], [['1', '2'], ['3', '4']]));
    expect(cols.filter((c) => c.isNumeric).map((c) => c.header)).toEqual(['a', 'b']);
  });
});

describe('detectNumericColumns: threshold boundary', () => {
  const col = (ok: number, bad: number) =>
    table(['v'], [...Array.from({ length: ok }, (_, i) => [`${i + 1}`]), ...Array.from({ length: bad }, () => ['x'])]);
  it('is numeric at exactly 80% readable cells (4 of 5)', () => {
    expect(detectNumericColumns(col(4, 1))[0].isNumeric).toBe(true);
  });
  it('is not numeric just under 80% (19 of 24)', () => {
    expect(detectNumericColumns(col(19, 5))[0].isNumeric).toBe(false);
  });
});
