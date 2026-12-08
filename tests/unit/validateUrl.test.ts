import { describe, expect, it } from 'vitest';
import { validateUrl } from '../../src/validateUrl.js';
import { InvalidUrlError } from '../../src/errors.js';

describe('validateUrl', () => {
  it('accepts a Wikipedia article URL', () => {
    expect(validateUrl('https://en.wikipedia.org/wiki/Foo')).toBe('https://en.wikipedia.org/wiki/Foo');
  });
  it('upgrades http to https', () => {
    expect(validateUrl('http://en.wikipedia.org/wiki/Foo')).toBe('https://en.wikipedia.org/wiki/Foo');
  });
  it('accepts mobile and other-language hosts', () => {
    expect(() => validateUrl('https://en.m.wikipedia.org/wiki/Foo')).not.toThrow();
    expect(() => validateUrl('https://fr.wikipedia.org/wiki/Foo')).not.toThrow();
  });
  it.each(['not-a-url', 'http://example.com/x', 'https://wikipedia.org.evil.com/wiki/Foo', 'https://en.wikipedia.org/', 'ftp://en.wikipedia.org/wiki/Foo'])(
    'rejects %s', (u) => {
      expect(() => validateUrl(u)).toThrow(InvalidUrlError);
    },
  );
});
