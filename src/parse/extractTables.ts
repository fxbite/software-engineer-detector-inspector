import * as cheerio from 'cheerio';
import type { Table } from '../types.js';
import { cleanCell } from './cleanCell.js';

/**
 * Only `table.wikitable` holds data on Wikipedia. Notice boxes (ambox) and
 * navigation boxes (navbox) are also <table> elements, so selecting by tag
 * alone would hand us decoration.
 */
export function extractTables(html: string): Table[] {
  const $ = cheerio.load(html);
  const tables: Table[] = [];

  // Walk headings and tables in document order so each table knows the heading above it.
  // A caption is rare on Wikipedia; the section heading ("Outdoor") is the usual human label.
  let section: string | undefined;
  $('h2, h3, h4, table.wikitable').each((_, el) => {
    if (el.tagName !== 'table') {
      // The "[edit]" link lives inside the heading wrapper, not the <h2>, but strip it
      // defensively for older markup where it is inside.
      const h = $(el).clone();
      h.find('.mw-editsection').remove();
      section = cleanCell(h.text()) || undefined;
      return;
    }
    const grid = readGrid($, $(el));
    if (grid.length < 2) return; // header only: nothing to plot, and no number is used
    const [headers, ...rows] = grid;
    const caption = cleanCell($(el).find('caption').first().text());
    // Position counts only tables that made it here, so the name "table 2" always means
    // the second data table of the page, never a header-only shell or a notice box.
    tables.push({
      position: tables.length + 1,
      ...(caption ? { caption } : {}),
      ...(section ? { section } : {}),
      headers,
      rows,
    });
  });
  return tables;
}

/**
 * Builds a rectangular grid, repeating a cell that spans several rows or
 * columns. Without this a rowspan'd value (one mark shared by two athletes)
 * would shift every later cell in the row one column left.
 */
function readGrid($: cheerio.CheerioAPI, table: cheerio.Cheerio<any>): string[][] {
  const grid: string[][] = [];
  const pending: Map<number, { text: string; left: number }> = new Map();

  table.find('tr').each((_, tr) => {
    const cells = $(tr).children('th, td');
    if (cells.length === 0 && pending.size === 0) return; // empty row under the header

    const row: string[] = [];
    let col = 0;
    const fillPending = () => {
      while (pending.has(col)) {
        const p = pending.get(col)!;
        row[col] = p.text;
        if (--p.left === 0) pending.delete(col);
        col++;
      }
    };
    cells.each((__, cell) => {
      fillPending();
      const text = cleanCell($(cell).text());
      const colspan = Number($(cell).attr('colspan') ?? 1) || 1;
      const rowspan = Number($(cell).attr('rowspan') ?? 1) || 1;
      for (let i = 0; i < colspan; i++) {
        row[col] = text;
        if (rowspan > 1) pending.set(col, { text, left: rowspan - 1 });
        col++;
      }
    });
    fillPending();
    if (cells.length > 0) grid.push(row);
  });

  const width = grid[0]?.length ?? 0;
  return grid.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''));
}
