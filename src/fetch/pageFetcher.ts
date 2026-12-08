/** Seam: tests swap the network for saved HTML by implementing this. */
export interface PageFetcher {
  get(url: string): Promise<string>;
}
