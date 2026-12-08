import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PageFetcher } from '../../src/fetch/pageFetcher.js';
import type { ChartRenderer } from '../../src/plot/chartRenderer.js';
import type { Series } from '../../src/types.js';

export function fixture(name: string): string {
  return readFileSync(fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url)), 'utf8');
}

/** Returns a saved page for any URL, so tests never touch the network. */
export class FakeFetcher implements PageFetcher {
  constructor(private readonly html: string) {}
  async get(): Promise<string> { return this.html; }
}

/** Records every chart it was asked to draw (one per table) instead of drawing it. */
export class FakeRenderer implements ChartRenderer {
  /** All series, in the order they were rendered. */
  all: Series[] = [];
  /** The last one, for single-table tests. */
  get received(): Series | undefined { return this.all[this.all.length - 1]; }
  async render(series: Series): Promise<Buffer> {
    this.all.push(series);
    return Buffer.from('fake-png');
  }
}
