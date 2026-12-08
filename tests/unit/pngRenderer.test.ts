import { describe, expect, it } from 'vitest';
import { PngRenderer } from '../../src/plot/pngRenderer.js';
import type { Series } from '../../src/types.js';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const series = (n: number): Series => ({
  label: 'Mark', unit: 'm', title: 'Sample', skipped: 0,
  values: Array.from({ length: n }, (_, i) => 1.4 + i * 0.001),
});

describe('PngRenderer', () => {
  it.each([1, 300])('returns a PNG for %i values', async (n) => {
    const png = await new PngRenderer().render(series(n));
    expect(png.subarray(0, 8).equals(SIGNATURE)).toBe(true);
  });
});

describe('PngRenderer: image size', () => {
  it('draws a 1000 x 600 image (width and height are in the PNG header)', async () => {
    const png = await new PngRenderer().render(series(10));
    expect(png.readUInt32BE(16)).toBe(1000);
    expect(png.readUInt32BE(20)).toBe(600);
  });
});
