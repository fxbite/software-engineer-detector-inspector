import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpFetcher } from '../../src/fetch/httpFetcher.js';
import { FetchError } from '../../src/errors.js';

// fetch is stubbed: these tests never touch the network.
const stubFetch = (impl: (url: string, init: RequestInit) => Promise<Response>) =>
  vi.stubGlobal('fetch', vi.fn(impl));
afterEach(() => vi.unstubAllGlobals());

describe('HttpFetcher', () => {
  it('returns the page body on success', async () => {
    stubFetch(async () => new Response('<html>ok</html>', { status: 200 }));
    expect(await new HttpFetcher().get('https://en.wikipedia.org/wiki/X')).toBe('<html>ok</html>');
  });
  it('sends a User-Agent, as Wikimedia asks automated clients to do', async () => {
    let seen: RequestInit | undefined;
    stubFetch(async (_u, init) => { seen = init; return new Response('x'); });
    await new HttpFetcher().get('https://en.wikipedia.org/wiki/X');
    expect((seen?.headers as Record<string, string>)['User-Agent']).toMatch(/wikipedia-table-plotter/);
  });
  it('throws FetchError naming the status for an HTTP error', async () => {
    stubFetch(async () => new Response('nope', { status: 404 }));
    const call = new HttpFetcher().get('https://en.wikipedia.org/wiki/Missing');
    await expect(call).rejects.toThrow(FetchError);
    await expect(call).rejects.toThrow(/404/);
  });
  it('throws FetchError when the network is unreachable', async () => {
    stubFetch(async () => { throw new TypeError('fetch failed'); });
    const call = new HttpFetcher().get('https://en.wikipedia.org/wiki/X');
    await expect(call).rejects.toThrow(FetchError);
    await expect(call).rejects.toThrow(/fetch failed/);
  });
  it('throws FetchError when the request times out', async () => {
    stubFetch((_u, init) => new Promise((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    }));
    await expect(new HttpFetcher(20).get('https://en.wikipedia.org/wiki/X')).rejects.toThrow(FetchError);
  });
});
