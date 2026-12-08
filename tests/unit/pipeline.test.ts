import { describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../../src/pipeline.js';
import { FakeFetcher, FakeRenderer, fixture } from '../helpers/fakes.js';

const folder = () => mkdtempSync(join(tmpdir(), 'wtp-'));
const U = 'https://en.wikipedia.org/wiki/Example';
const page = (rows: string[]) =>
  `<table class="wikitable"><caption>T</caption><tr><th>v</th></tr>${rows.map((r) => `<tr><td>${r}</td></tr>`).join('')}</table>`;

describe('run: unreadable and large data', () => {
  it('skips unreadable cells, plots the rest and reports both counts', async () => {
    const rows = [...Array.from({ length: 37 }, (_, i) => `${i + 1} m`), 'oops', 'huh', 'n/a'];
    const r = new FakeRenderer();
    const { plotted } = await run(U, folder(), { fetcher: new FakeFetcher(page(rows)), renderer: r });
    expect(r.received?.values).toHaveLength(37);
    expect(plotted[0]).toMatchObject({ plotted: 37, skipped: 3, total: 40 });
  });
  it('plots a 500-row table', async () => {
    const rows = Array.from({ length: 500 }, (_, i) => `${i + 1} m`);
    const r = new FakeRenderer();
    await run(U, folder(), { fetcher: new FakeFetcher(page(rows)), renderer: r });
    expect(r.received?.values).toHaveLength(500);
  });
});

describe('run: chart titles and file names', () => {
  it('uses the table caption as the title', async () => {
    const r = new FakeRenderer();
    await run(U, folder(), { fetcher: new FakeFetcher(page(['1 m'])), renderer: r });
    expect(r.received?.title).toBe('T');
  });
  it('uses the section heading above the table when it has no caption', async () => {
    const r = new FakeRenderer();
    await run(U, folder(), { fetcher: new FakeFetcher(fixture('three-tables.html')), renderer: r });
    expect(r.all.map((s) => s.title)).toEqual(['First records', 'Sprints']);
  });
  it('uses "<column> (table N)" when there is neither caption nor heading', async () => {
    const html = '<table class="wikitable"><tr><th>v</th></tr><tr><td>1 m</td></tr></table>';
    const r = new FakeRenderer();
    await run(U, folder(), { fetcher: new FakeFetcher(html), renderer: r });
    expect(r.received?.title).toBe('v (table 1)');
  });
  it('returns the file path of each image as <folder>/<domain>_table_<N>.png', async () => {
    const dir = folder();
    const { plotted } = await run(U, dir, { fetcher: new FakeFetcher(fixture('three-tables.html')), renderer: new FakeRenderer() });
    expect(plotted.map((t) => t.file)).toEqual([join(dir, 'wikipedia_table_1.png'), join(dir, 'wikipedia_table_3.png')]);
  });
  it('overwrites the same files when run again on the same page', async () => {
    const dir = folder();
    const deps = { fetcher: new FakeFetcher(fixture('three-tables.html')), renderer: new FakeRenderer() };
    const a = await run(U, dir, deps);
    const b = await run(U, dir, deps);
    expect(b.plotted.map((t) => t.file)).toEqual(a.plotted.map((t) => t.file));
  });
});
