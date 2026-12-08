import { describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../../src/cli.js';
import { FetchError } from '../../src/errors.js';
import type { PageFetcher } from '../../src/fetch/pageFetcher.js';
import { FakeFetcher, FakeRenderer, fixture } from '../helpers/fakes.js';

const U = 'https://en.wikipedia.org/wiki/Example';
function harness(html = fixture('mixed-columns.html')) {
  const o = { out: '', err: '' };
  const deps = {
    fetcher: new FakeFetcher(html) as PageFetcher,
    renderer: new FakeRenderer(),
    stdout: (s: string) => { o.out += s + '\n'; },
    stderr: (s: string) => { o.err += s + '\n'; },
  };
  return { o, deps };
}
const tmpOut = () => mkdtempSync(join(tmpdir(), 'wtp-'));

describe('cli main', () => {
  it.each(['--help', '-h'])('%s prints usage, an example and every exit code, and returns 0', async (flag) => {
    const { o, deps } = harness();
    expect(await main([flag], deps)).toBe(0);
    for (const needle of ['--out', 'Example', '0', '2', '3', '4', '5', '6']) expect(o.out).toContain(needle);
  });
  it.each([[[]], [['--bogus']]])('usage errors %j return 2 with one line pointing to --help', async (argv) => {
    const { o, deps } = harness();
    expect(await main(argv, deps)).toBe(2);
    expect(o.err.trim().split('\n')).toHaveLength(1);
    expect(o.err).toContain('--help');
  });
  it('succeeds with a summary on stdout', async () => {
    const { o, deps } = harness();
    expect(await main([U, '--out', tmpOut()], deps)).toBe(0);
    expect(o.out).toMatch(/plotted 4, skipped 0 of 4 rows/);
    expect(o.out).toContain('Mark');
    expect(o.out).toContain('wrote 1 image');
  });
  it('without --out saves into the default output folder (outDir), as <domain>_table_<N>.png', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'wtp-'));
    const { o, deps } = harness();
    expect(await main([U], { ...deps, outDir })).toBe(0);
    expect(existsSync(join(outDir, 'wikipedia_table_1.png'))).toBe(true);
    expect(o.out).toContain(join(outDir, 'wikipedia_table_1.png'));
  });
  it('treats --out as a folder: a value ending in .png is a usage error (exit 2)', async () => {
    const { o, deps } = harness();
    expect(await main([U, '--out', 'chart.png'], deps)).toBe(2);
    expect(o.err).toMatch(/folder/);
    expect(o.err).toContain('--help');
    expect(o.err.trim().split('\n')).toHaveLength(1);
  });
  it('lists every table, one block each, and the number of images written', async () => {
    const { o, deps } = harness(fixture('high-jump.html'));
    expect(await main([U, '--out', tmpOut()], deps)).toBe(0);
    expect(o.out).toMatch(/table 1:.*indoor/i);
    expect(o.out).toMatch(/table 2:/);
    expect(o.out).toMatch(/wrote .*wikipedia_table_1\.png/);
    expect(o.out).toMatch(/wrote .*wikipedia_table_2\.png/);
    expect(o.out).toContain('wrote 2 images');
  });
  it('reports a table without a numeric column as skipped and still exits 0', async () => {
    const { o, deps } = harness(fixture('three-tables.html'));
    expect(await main([U, '--out', tmpOut()], deps)).toBe(0);
    expect(o.out).toMatch(/table 2: skipped \(no numeric column\)/);
  });
  it('help describes the output folder and the file name pattern', async () => {
    const { o, deps } = harness();
    await main(['--help'], deps);
    expect(o.out).toContain('<domain>_table_<N>.png');
    expect(o.out).toMatch(/--out <folder>/);
  });
  it('maps an invalid URL to exit 2 without a stack trace', async () => {
    const { o, deps } = harness();
    expect(await main(['not-a-url'], deps)).toBe(2);
    expect(o.err).toMatch(/^error: /);
    expect(o.err).not.toMatch(/\n\s+at /);
  });
  it('maps fetch failure to 3, no table to 4, no numeric column to 5', async () => {
    const h = harness();
    h.deps.fetcher = { get: async () => { throw new FetchError('down'); } };
    expect(await main([U, '--out', tmpOut()], h.deps)).toBe(3);
    expect(await main([U, '--out', tmpOut()], harness(fixture('no-table.html')).deps)).toBe(4);
    expect(await main([U, '--out', tmpOut()], harness(fixture('text-only.html')).deps)).toBe(5);
  });
  it('maps an unwritable output path to 6', async () => {
    const { deps } = harness();
    expect(await main([U, '--out', '/proc/nope/out'], deps)).toBe(6);
  });
  it('maps unexpected errors to 1 with a one-line message', async () => {
    const h = harness();
    h.deps.renderer = { render: async () => { throw new Error('boom'); } } as never;
    expect(await main([U, '--out', tmpOut()], h.deps)).toBe(1);
    expect(h.o.err).toContain('boom');
  });
});
