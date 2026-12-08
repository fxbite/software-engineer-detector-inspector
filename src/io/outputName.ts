/**
 * <site>_table_<N>.png. The site is the second-to-last host label, so
 * "en.wikipedia.org" and "fr.m.wikipedia.org" both give "wikipedia". N is the
 * table's page position, not a run counter: a table keeps its name on every
 * run, and a gap in the numbers means that table had no numeric column.
 */
export function outputName(url: string, position: number): string {
  const labels = new URL(url).hostname.toLowerCase().split('.');
  const site = labels.length >= 2 ? labels[labels.length - 2] : labels[0];
  return `${site}_table_${position}.png`;
}
