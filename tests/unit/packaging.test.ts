import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');

describe('packaging (FR-001b: runnable without npm and its "--")', () => {
  const pkg = JSON.parse(read('package.json'));
  it('exposes the command name (wtp) through bin', () => {
    expect(pkg.bin['wtp']).toBe('dist/cli.js');
    expect(pkg.scripts.build).toBeTruthy();
  });
  it('starts cli.ts with a node shebang so the bin entry is executable', () => {
    expect(read('src/cli.ts').split('\n')[0]).toBe('#!/usr/bin/env node');
  });
});
