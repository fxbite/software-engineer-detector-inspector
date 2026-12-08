import { InvalidUrlError } from './errors.js';

/**
 * Checked before any network call so typos fail instantly and so the tool
 * cannot be pointed at arbitrary hosts. The host test is on the dot-boundary:
 * "wikipedia.org.evil.com" must not pass.
 */
export function validateUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new InvalidUrlError(`not a valid Wikipedia URL: ${input}`);
  }
  const host = url.hostname.toLowerCase();
  const wikipedia = host === 'wikipedia.org' || host.endsWith('.wikipedia.org');
  const article = url.pathname.startsWith('/wiki/') && url.pathname.length > '/wiki/'.length;
  if (!['http:', 'https:'].includes(url.protocol) || !wikipedia || !article) {
    throw new InvalidUrlError(`not a valid Wikipedia article URL: ${input}`);
  }
  url.protocol = 'https:';
  return url.href;
}
