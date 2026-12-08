import { describe, expect, it } from 'vitest';
import { outputName } from '../../src/io/outputName.js';

describe('outputName (<domain>_table_<N>.png)', () => {
  it('uses the site name and the table number', () => {
    expect(outputName('https://en.wikipedia.org/wiki/X', 1)).toBe('wikipedia_table_1.png');
    expect(outputName('https://en.wikipedia.org/wiki/X', 3)).toBe('wikipedia_table_3.png');
  });
  it('ignores language and mobile subdomains', () => {
    expect(outputName('https://fr.wikipedia.org/wiki/X', 2)).toBe('wikipedia_table_2.png');
    expect(outputName('https://en.m.wikipedia.org/wiki/X', 2)).toBe('wikipedia_table_2.png');
  });
  it('is stable: the same URL and number always give the same name', () => {
    expect(outputName('https://en.wikipedia.org/wiki/A', 2)).toBe(outputName('https://en.wikipedia.org/wiki/B', 2));
  });
});

describe('outputName: other hosts', () => {
  it('works for a bare two-label host', () => {
    expect(outputName('https://wikipedia.org/wiki/X', 1)).toBe('wikipedia_table_1.png');
  });
  it('lower-cases the host', () => {
    expect(outputName('https://EN.Wikipedia.ORG/wiki/X', 1)).toBe('wikipedia_table_1.png');
  });
});
