import { describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../../src/pipeline.js';
import { main } from '../../src/cli.js';
import { FetchError } from '../../src/errors.js';
import type { PageFetcher } from '../../src/fetch/pageFetcher.js';
import { FakeFetcher, FakeRenderer, fixture } from '../helpers/fakes.js';

const WIKI = 'https://en.wikipedia.org/wiki/Example';
const folder = () => mkdtempSync(join(tmpdir(), 'wtp-'));
const page = (name: string) => new FakeFetcher(fixture(name));

/** Runs the command line in-process with a fake page and renderer, and captures what the user would see. */
async function cli(argv: string[], fetcher: PageFetcher, extra: { outDir?: string } = {}) {
  const seen = { out: '', err: '' };
  const renderer = new FakeRenderer();
  const code = await main(argv, {
    fetcher, renderer, ...extra,
    stdout: (s) => { seen.out += s + '\n'; },
    stderr: (s) => { seen.err += s + '\n'; },
  });
  return { code, ...seen, renderer };
}
const oneLine = (s: string) => s.trim().split('\n').length === 1;

describe('Feature: plot the numeric column of every table on a Wikipedia page', () => {
  describe('Given a table with a mixed-type column set (text, date and one numeric)', () => {
    describe('When the page is processed', () => {
      it('Then the numeric column is detected and plotted in metres, as wikipedia_table_1.png', async () => {
        const renderer = new FakeRenderer();
        const dir = folder();
        const result = await run(WIKI, dir, { fetcher: page('mixed-columns.html'), renderer });
        expect(result.plotted).toHaveLength(1);
        expect(result.plotted[0].column).toBe('Mark');
        expect(renderer.received?.values).toEqual([1.46, 1.485, 1.485, 1.524]);
        expect(renderer.received?.unit).toBe('m');
        expect(existsSync(join(dir, 'wikipedia_table_1.png'))).toBe(true);
      });
    });
  });

  describe("Given the saved Women's high jump page, which has an indoor and an outdoor table", () => {
    describe('When the page is processed', () => {
      it('Then one image per table is saved: 39 indoor points and 57 outdoor points', async () => {
        const renderer = new FakeRenderer();
        const dir = folder();
        const result = await run(WIKI, dir, { fetcher: page('high-jump.html'), renderer });
        expect(result.plotted.map((t) => [t.position, t.plotted, t.skipped])).toEqual([[1, 39, 0], [2, 57, 0]]);
        expect(existsSync(join(dir, 'wikipedia_table_1.png'))).toBe(true);
        expect(existsSync(join(dir, 'wikipedia_table_2.png'))).toBe(true);
        expect(renderer.all.map((s) => s.title)).toEqual(["Women's high jump indoor world record progression", 'Outdoor']);
        expect(renderer.all[0].values[0]).toBe(1.482);
        expect(renderer.all[1].values[0]).toBe(1.46);
        expect(renderer.all[1].values).toContain(1.485);
      });
    });
  });

  describe('Given a page where table 2 has no numeric column but tables 1 and 3 do', () => {
    describe('When the page is processed', () => {
      it('Then wikipedia_table_1.png and wikipedia_table_3.png are saved and table 2 is reported as skipped', async () => {
        const dir = folder();
        const result = await run(WIKI, dir, { fetcher: page('three-tables.html'), renderer: new FakeRenderer() });
        expect(result.plotted.map((t) => t.position)).toEqual([1, 3]);
        expect(result.skipped.map((t) => t.position)).toEqual([2]);
        expect(existsSync(join(dir, 'wikipedia_table_1.png'))).toBe(true);
        expect(existsSync(join(dir, 'wikipedia_table_2.png'))).toBe(false);
        expect(existsSync(join(dir, 'wikipedia_table_3.png'))).toBe(true);
      });
    });
  });

  describe('Given the command line is used with an output folder', () => {
    describe('When the tool runs on a page with three tables', () => {
      it('Then the output lists every table, says which was skipped, and exits 0', async () => {
        const r = await cli([WIKI, '--out', folder()], page('three-tables.html'));
        expect(r.code).toBe(0);
        expect(r.out).toContain('table 1');
        expect(r.out).toMatch(/table 2: skipped/);
        expect(r.out).toContain('table 3');
        expect(r.out).toContain('wrote 2 images');
      });
    });
  });

  describe('Given a column where some cells cannot be read as numbers', () => {
    describe('When the page is processed', () => {
      it('Then the chart is drawn from the readable cells and the skipped count is reported', async () => {
        const rows = [...Array.from({ length: 37 }, (_, i) => `${i + 1} m`), 'oops', 'huh', 'n/a'];
        const html = `<table class="wikitable"><tr><th>v</th></tr>${rows.map((r) => `<tr><td>${r}</td></tr>`).join('')}</table>`;
        const r = await cli([WIKI, '--out', folder()], new FakeFetcher(html));
        expect(r.code).toBe(0);
        expect(r.renderer.received?.values).toHaveLength(37);
        expect(r.out).toContain('plotted 37, skipped 3 of 40 rows');
      });
    });
  });

  describe('Given a table without a caption', () => {
    describe('When the page is processed', () => {
      it('Then the title is the section heading above it, or "<column> (table N)" when there is none', async () => {
        const withHeading = new FakeRenderer();
        await run(WIKI, folder(), { fetcher: page('three-tables.html'), renderer: withHeading });
        expect(withHeading.all.map((s) => s.title)).toEqual(['First records', 'Sprints']);

        const bare = new FakeRenderer();
        const html = '<table class="wikitable"><tr><th>v</th></tr><tr><td>1 m</td></tr></table>';
        await run(WIKI, folder(), { fetcher: new FakeFetcher(html), renderer: bare });
        expect(bare.received?.title).toBe('v (table 1)');
      });
    });
  });

  describe('Given no --out option', () => {
    describe('When the tool runs', () => {
      it('Then the images go to the default output folder', async () => {
        const outDir = folder();
        const r = await cli([WIKI], page('mixed-columns.html'), { outDir });
        expect(r.code).toBe(0);
        expect(existsSync(join(outDir, 'wikipedia_table_1.png'))).toBe(true);
      });
    });
  });

  describe('Given the user asks for help', () => {
    describe('When the tool runs with --help', () => {
      it('Then usage, the file name pattern and the exit codes are shown, and nothing is fetched', async () => {
        let fetched = 0;
        const r = await cli(['--help'], { get: async () => { fetched++; return ''; } });
        expect(r.code).toBe(0);
        expect(r.out).toContain('<domain>_table_<N>.png');
        expect(r.out).toMatch(/--out <folder>/);
        expect(fetched).toBe(0);
      });
    });
  });

  describe('Failure scenarios: one clear line on stderr, a distinct exit code, and no image', () => {
    describe('Given a page without any data table', () => {
      it('Then it exits 4', async () => {
        const dir = folder();
        const r = await cli([WIKI, '--out', dir], page('no-table.html'));
        expect(r.code).toBe(4);
        expect(oneLine(r.err)).toBe(true);
        expect(readdirSync(dir)).toEqual([]);
      });
    });

    describe('Given tables but none with a numeric column', () => {
      it('Then it exits 5', async () => {
        const dir = folder();
        const r = await cli([WIKI, '--out', dir], page('text-only.html'));
        expect(r.code).toBe(5);
        expect(oneLine(r.err)).toBe(true);
        expect(readdirSync(dir)).toEqual([]);
      });
    });

    describe('Given a URL that is not a Wikipedia address', () => {
      it('Then it exits 2 without fetching anything', async () => {
        let fetched = 0;
        const r = await cli(['not-a-url'], { get: async () => { fetched++; return ''; } });
        expect(r.code).toBe(2);
        expect(oneLine(r.err)).toBe(true);
        expect(fetched).toBe(0);
      });
    });

    describe('Given the network is down', () => {
      it('Then it exits 3', async () => {
        const down: PageFetcher = { get: async () => { throw new FetchError('could not reach en.wikipedia.org'); } };
        const r = await cli([WIKI, '--out', folder()], down);
        expect(r.code).toBe(3);
        expect(oneLine(r.err)).toBe(true);
      });
    });

    describe('Given an output location that cannot be written', () => {
      it('Then it exits 6', async () => {
        const blocker = join(folder(), 'file');
        writeFileSync(blocker, 'x'); // a file where a folder is needed
        const r = await cli([WIKI, '--out', join(blocker, 'sub')], page('mixed-columns.html'));
        expect(r.code).toBe(6);
        expect(oneLine(r.err)).toBe(true);
      });
    });

    describe('Given --out is given a file name such as chart.png', () => {
      it('Then it exits 2, names the folder rule, and creates nothing', async () => {
        const cwd = process.cwd();
        const r = await cli([WIKI, '--out', 'chart.png'], page('mixed-columns.html'));
        expect(r.code).toBe(2);
        expect(r.err).toMatch(/folder/);
        expect(oneLine(r.err)).toBe(true);
        expect(existsSync(join(cwd, 'chart.png'))).toBe(false);
      });
    });
  });
});
