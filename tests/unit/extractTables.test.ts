import { describe, expect, it } from 'vitest';
import { extractTables } from '../../src/parse/extractTables.js';
import { fixture } from '../helpers/fakes.js';

describe('extractTables', () => {
  const tables = extractTables(fixture('mixed-columns.html'));

  it('ignores notice and navigation boxes, keeping only wikitables', () => {
    expect(tables).toHaveLength(1);
  });
  it('reads caption and headers', () => {
    expect(tables[0].caption).toBe('Sample record progression');
    expect(tables[0].headers).toEqual(['Mark', 'Athlete', 'Date', 'Venue']);
  });
  it('skips rows without cells', () => {
    expect(tables[0].rows).toHaveLength(4);
  });
  it('repeats a rowspan cell on every row it spans', () => {
    expect(tables[0].rows[1][0]).toContain('1.485 m');
    expect(tables[0].rows[2][0]).toBe(tables[0].rows[1][0]);
    expect(tables[0].rows[2][1]).toBe('Sophie Eliott-Lynn (GBR)');
  });
  it('numbers tables from 1', () => {
    expect(tables[0].position).toBe(1);
  });
  it('returns no tables for a page without wikitables', () => {
    expect(extractTables(fixture('no-table.html'))).toEqual([]);
  });
});

describe('extractTables on the real page', () => {
  const tables = extractTables(fixture('high-jump.html'));
  it('finds exactly the indoor and outdoor data tables', () => {
    expect(tables).toHaveLength(2);
  });
  it('has 39 indoor and 57 outdoor data rows, with no empty row', () => {
    expect(tables[0].rows).toHaveLength(39);
    expect(tables[1].rows).toHaveLength(57);
    expect(tables[1].rows.every((r) => r.length === 4 && r[0] !== '')).toBe(true);
  });
  it('repeats the 1.485 m mark on both rows of its rowspan', () => {
    const rows = tables[1].rows.filter((r) => r[0].startsWith('1.485'));
    expect(rows).toHaveLength(2);
  });
});

describe('extractTables numbering on a page with several tables', () => {
  const tables = extractTables(fixture('three-tables.html'));
  it('numbers data tables in page order, ignoring notice and navigation boxes', () => {
    expect(tables.map((t) => t.position)).toEqual([1, 2, 3]);
    expect(tables.map((t) => t.caption)).toEqual(['First records', 'Names', undefined]);
  });
  it('records the nearest heading above a table as its section, without the [edit] link', () => {
    expect(tables.map((t) => t.section)).toEqual([undefined, undefined, 'Sprints']);
  });
  it('does not number a header-only table', () => {
    expect(tables.some((t) => t.headers[0] === 'Header only')).toBe(false);
  });
});

describe('extractTables: section headings', () => {
  const wrap = (body: string) => `${body}`;
  const tbl = '<table class="wikitable"><tr><th>v</th></tr><tr><td>1</td></tr></table>';
  it('gives two tables under one heading the same section', () => {
    const t = extractTables(wrap(`<h2>Outdoor</h2>${tbl}${tbl}`));
    expect(t.map((x) => x.section)).toEqual(['Outdoor', 'Outdoor']);
  });
  it('uses the nearest heading, h2 to h4', () => {
    const t = extractTables(wrap(`<h2>Records</h2><h3>Indoor</h3>${tbl}<h4>Detail</h4>${tbl}`));
    expect(t.map((x) => x.section)).toEqual(['Indoor', 'Detail']);
  });
  it('does not let a heading below a table leak upwards', () => {
    const t = extractTables(wrap(`${tbl}<h2>Later</h2>`));
    expect(t[0].section).toBeUndefined();
  });
  it('treats a heading that is only an [edit] link as no heading', () => {
    const t = extractTables(wrap(`<h2>Old</h2><h2><span class="mw-editsection">[edit]</span></h2>${tbl}`));
    expect(t[0].section).toBeUndefined();
  });
  it('ignores headings deeper than h4', () => {
    const t = extractTables(wrap(`<h2>Top</h2><h5>Tiny</h5>${tbl}`));
    expect(t[0].section).toBe('Top');
  });
});

describe('extractTables: colspan', () => {
  it('repeats a cell that spans columns so every row stays rectangular', () => {
    const html = '<table class="wikitable"><tr><th>A</th><th>B</th><th>C</th></tr>' +
      '<tr><td colspan="2">5 m</td><td>x</td></tr></table>';
    const [t] = extractTables(html);
    expect(t.rows).toEqual([['5 m', '5 m', 'x']]);
    expect(t.rows.every((r) => r.length === t.headers.length)).toBe(true);
  });
});
