import { describe, expect, it } from 'vitest';
import { parseNumber } from '../../src/analyze/parseNumber.js';

describe('parseNumber', () => {
  it('takes the metric value and ignores the imperial text in parentheses', () => {
    expect(parseNumber('1.482 m (4 ft 10 + 1⁄4 in)')).toBe(1.482);
  });
  it('parses a plain measurement', () => {
    expect(parseNumber('1.46 m')).toBe(1.46);
    expect(parseNumber('2')).toBe(2);
  });
  it('does not treat dates as numbers even though they start with one', () => {
    expect(parseNumber('13 February 1926')).toBeNull();
  });
  it('returns null for names, empty cells and thousands separators', () => {
    expect(parseNumber('Eleanor Egg (USA)')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('1,000 m')).toBeNull();
  });
  it('ignores trailing note symbols such as * seen on the real page', () => {
    expect(parseNumber('1.91 m (6 ft 3 in)*')).toBe(1.91);
    expect(parseNumber('2.00 m (6 ft 6+1⁄2 in)†')).toBe(2);
  });
  it('returns null for feet-only values', () => {
    expect(parseNumber('4 ft 10 in')).toBeNull();
  });
  it('ignores a Unicode fraction inside the parentheses', () => {
    expect(parseNumber('1.46 m (4 ft 9 + 1⁄4 in)')).toBe(1.46);
  });
});

describe('parseNumber: units and signs', () => {
  it.each([['150 cm', 150], ['12.5 km', 12.5], ['70 kg', 70], ['9.58 s', 9.58], ['45 %', 45], ['1.5 M', 1.5]])(
    'reads %s as %d', (cell, value) => { expect(parseNumber(cell as string)).toBe(value); });
  it('reads a negative value', () => {
    expect(parseNumber('-3.5')).toBe(-3.5);
  });
  it('rejects an unknown unit', () => {
    expect(parseNumber('5 parsecs')).toBeNull();
  });
});
