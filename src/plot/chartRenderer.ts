import type { Series } from '../types.js';

/** Seam: the pipeline never touches a chart library directly. */
export interface ChartRenderer {
  render(series: Series): Promise<Buffer>;
}
