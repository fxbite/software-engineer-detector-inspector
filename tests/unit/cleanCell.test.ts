import { describe, expect, it } from 'vitest';
import { cleanCell } from '../../src/parse/cleanCell.js';

describe('cleanCell', () => {
  it('strips numeric, letter and note footnote markers', () => {
    expect(cleanCell('Simsbury[1]')).toBe('Simsbury');
    expect(cleanCell('Paris[a]')).toBe('Paris');
    expect(cleanCell('Rome[note 1]')).toBe('Rome');
  });
  it('strips several markers in a row', () => {
    expect(cleanCell('Englewood, New Jersey[1][3]')).toBe('Englewood, New Jersey');
  });
  it('turns non-breaking spaces into spaces, collapses whitespace and trims', () => {
    expect(cleanCell('  1.46 m \n (4 ft)  ')).toBe('1.46 m (4 ft)');
  });
});
