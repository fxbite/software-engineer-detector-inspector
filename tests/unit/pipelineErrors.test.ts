import { describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../../src/pipeline.js';
import { FetchError, InvalidUrlError, NoNumericColumnError, NoTableError, WriteError } from '../../src/errors.js';
import type { PageFetcher } from '../../src/fetch/pageFetcher.js';
import { FakeFetcher, FakeRenderer, fixture } from '../helpers/fakes.js';

const U = 'https://en.wikipedia.org/wiki/Example';
const dir = () => mkdtempSync(join(tmpdir(), 'wtp-'));
const out = () => dir();

describe('run: failures', () => {
  it('rejects a bad URL before fetching anything', async () => {
    let called = false;
    const fetcher: PageFetcher = { get: async () => { called = true; return ''; } };
    await expect(run('nope', out(), { fetcher, renderer: new FakeRenderer() })).rejects.toThrow(InvalidUrlError);
    expect(called).toBe(false);
  });
  it('surfaces fetch failures as FetchError', async () => {
    const fetcher: PageFetcher = { get: async () => { throw new FetchError('offline'); } };
    await expect(run(U, out(), { fetcher, renderer: new FakeRenderer() })).rejects.toThrow(FetchError);
  });
  it('throws NoTableError for a page without data tables', async () => {
    await expect(run(U, out(), { fetcher: new FakeFetcher(fixture('no-table.html')), renderer: new FakeRenderer() })).rejects.toThrow(NoTableError);
  });
  it('throws NoNumericColumnError when tables exist but none is plottable', async () => {
    await expect(run(U, out(), { fetcher: new FakeFetcher(fixture('text-only.html')), renderer: new FakeRenderer() })).rejects.toThrow(NoNumericColumnError);
  });
  it('does not fail when only some tables are plottable', async () => {
    const r = await run(U, out(), { fetcher: new FakeFetcher(fixture('three-tables.html')), renderer: new FakeRenderer() });
    expect(r.plotted).toHaveLength(2);
    expect(r.skipped).toHaveLength(1);
  });
  it('does not call the renderer when the column has no readable value', async () => {
    const html = '<table class="wikitable"><tr><th>v</th></tr><tr><td>x</td></tr></table>';
    const renderer = new FakeRenderer();
    await expect(run(U, out(), { fetcher: new FakeFetcher(html), renderer })).rejects.toThrow(NoNumericColumnError);
    expect(renderer.received).toBeUndefined();
  });
  it('surfaces WriteError from the writer', async () => {
    const d = dir();
    const file = join(d, 'f');
    writeFileSync(file, 'x');
    await expect(run(U, join(file, 'sub'), { fetcher: new FakeFetcher(fixture('mixed-columns.html')), renderer: new FakeRenderer() })).rejects.toThrow(WriteError);
  });
});
