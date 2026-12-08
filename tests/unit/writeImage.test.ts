import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { writeImage } from '../../src/io/writeImage.js';
import { WriteError } from '../../src/errors.js';

describe('writeImage', () => {
  it('creates missing folders and writes the bytes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'wtp-'));
    const out = join(dir, 'a', 'b', 'c.png');
    await writeImage(Buffer.from('abc'), out);
    expect(readFileSync(out, 'utf8')).toBe('abc');
  });
  it('throws WriteError naming the path when it cannot write', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'wtp-'));
    const file = join(dir, 'plain-file');
    writeFileSync(file, 'x');
    await expect(writeImage(Buffer.from('a'), join(file, 'x.png'))).rejects.toThrow(WriteError);
    await expect(writeImage(Buffer.from('a'), join(file, 'x.png'))).rejects.toThrow(/x\.png/);
  });
});

describe('writeImage: re-runs', () => {
  it('replaces an existing file', async () => {
    const out = join(mkdtempSync(join(tmpdir(), 'wtp-')), 'c.png');
    await writeImage(Buffer.from('first'), out);
    await writeImage(Buffer.from('second'), out);
    expect(readFileSync(out, 'utf8')).toBe('second');
  });
});
