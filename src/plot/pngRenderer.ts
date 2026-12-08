import { createCanvas } from '@napi-rs/canvas';
import { Chart, registerables } from 'chart.js';
import type { Series } from '../types.js';
import type { ChartRenderer } from './chartRenderer.js';

Chart.register(...registerables);

/**
 * chart.js on @napi-rs/canvas: prebuilt binaries, so no system libraries are
 * needed to install. Animation is off because we snapshot immediately.
 */
export class PngRenderer implements ChartRenderer {
  async render(series: Series): Promise<Buffer> {
    const canvas = createCanvas(1000, 600);
    const yLabel = series.unit ? `${series.label} (${series.unit})` : series.label;
    const chart = new Chart(canvas as unknown as HTMLCanvasElement, {
      type: 'line',
      data: {
        labels: series.values.map((_, i) => String(i + 1)),
        datasets: [{
          label: series.label,
          data: series.values,
          borderColor: '#b4501f',
          backgroundColor: '#b4501f',
          pointRadius: series.values.length > 100 ? 1 : 3,
          borderWidth: 2,
        }],
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {
          title: { display: true, text: series.title, font: { size: 18 } },
          legend: { display: false },
        },
        scales: {
          x: { title: { display: true, text: 'Record #' }, ticks: { maxTicksLimit: 20 } },
          y: { title: { display: true, text: yLabel } },
        },
      },
      // White background: PNG defaults to transparent, unreadable in dark viewers.
      plugins: [{
        id: 'whiteBackground',
        beforeDraw: (c) => {
          c.ctx.save();
          c.ctx.fillStyle = '#ffffff';
          c.ctx.fillRect(0, 0, c.width, c.height);
          c.ctx.restore();
        },
      }],
    });
    const png = canvas.toBuffer('image/png');
    chart.destroy();
    return png;
  }
}
