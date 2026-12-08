/**
 * Wikipedia cells carry footnote markers ("Simsbury[1]") and non-breaking
 * spaces that would otherwise break number parsing and make equal values
 * look different, so we normalise them before anything else reads the text.
 */
const FOOTNOTE = /\[(?:\d+|[a-z]|note \d+)\]/gi;

export function cleanCell(raw: string): string {
  return raw.replace(FOOTNOTE, '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}
