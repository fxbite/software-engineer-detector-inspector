import { FetchError } from '../errors.js';
import type { PageFetcher } from './pageFetcher.js';

/** Wikimedia asks automated clients to identify themselves with a User-Agent. */
const USER_AGENT = 'wikipedia-table-plotter/1.0 (coding challenge)';

export class HttpFetcher implements PageFetcher {
  constructor(private readonly timeoutMs = 15_000) {}

  async get(url: string): Promise<string> {
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (e) {
      throw new FetchError(`could not fetch ${url}: ${(e as Error).message}`);
    }
    if (!res.ok) throw new FetchError(`could not fetch ${url}: HTTP ${res.status}`);
    return res.text();
  }
}
