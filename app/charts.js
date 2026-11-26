// Hand-rolled SVG charts for NusaStat. No library, no network, deterministic output.
// Both builders take a series of [year, value] pairs and return an SVG string.

function niceTicks(min, max, count = 4) {
  const span = max - min || 1;
  const step = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step)));
  const norm = step / mag;
  const nice = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  const tickStep = nice * mag;
  const start = Math.ceil(min / tickStep) * tickStep;
  const ticks = [];
  for (let v = start; v <= max + tickStep * 0.001; v += tickStep) ticks.push(v);
  return ticks;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function chartFrame(width, height, padL, padB, yTicks, min, max, xLabels, body) {
  const plotW = width - padL - 16;
  const plotH = height - 20 - padB;
  const yFor = (v) => 20 + plotH - ((v - min) / (max - min || 1)) * plotH;
  const grid = yTicks.map((t) => {
    const y = yFor(t);
    return `<line x1="${padL}" y1="${y}" x2="${width - 16}" y2="${y}" stroke="#e6e9e2" stroke-width="1"/>` +
      `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6b7a78">${esc(fmtTick(t))}</text>`;
  }).join('');
  const labels = xLabels.map((label, i) => {
    const x = padL + (i + 0.5) * (plotW / xLabels.length);
    return `<text x="${x}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6b7a78">${esc(label)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Chart">
${grid}
${body(padL, plotW, yFor)}
${labels}
</svg>`;
}

function fmtTick(v) {
  if (Math.abs(v) >= 1000) return String(Math.round(v).toLocaleString('en-US'));
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(1);
}

// Line chart with points and value labels on the last point.
export function lineChart(series, opts = {}) {
  const width = opts.width || 520;
  const height = opts.height || 260;
  const color = opts.color || '#0f4c4c';
  const values = series.map((p) => p[1]);
  let min = Math.min(...values);
  let max = Math.max(...values);
  const pad = (max - min || 1) * 0.12;
  // Line charts show the change, not the zero baseline: start the axis just
  // below the lowest point so a slow-moving series still reads as a trend.
  min = min - pad;
  max = max + pad;
  const ticks = niceTicks(min, max, 4);
  const years = series.map((p) => String(p[0]));
  const svg = chartFrame(width, height, 52, 26, ticks, min, max, years, (padL, plotW, yFor) => {
    const xFor = (i) => padL + (i + 0.5) * (plotW / series.length);
    const points = series.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p[1]).toFixed(1)}`).join(' ');
    const dots = series.map((p, i) =>
      `<circle cx="${xFor(i).toFixed(1)}" cy="${yFor(p[1]).toFixed(1)}" r="3.5" fill="${color}"/>`).join('');
    const last = series[series.length - 1];
    const lastLabel = `<text x="${xFor(series.length - 1).toFixed(1)}" y="${(yFor(last[1]) - 10).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="${color}">${esc(fmtTick(last[1]))}</text>`;
    return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${lastLabel}`;
  });
  return svg;
}

// Bar chart with a value label above each bar.
export function barChart(series, opts = {}) {
  const width = opts.width || 520;
  const height = opts.height || 260;
  const color = opts.color || '#c77f1a';
  const values = series.map((p) => p[1]);
  let min = Math.min(0, Math.min(...values));
  let max = Math.max(...values);
  max = max + (max - min) * 0.1;
  const ticks = niceTicks(min, max, 4);
  const years = series.map((p) => String(p[0]));
  const svg = chartFrame(width, height, 52, 26, ticks, min, max, years, (padL, plotW, yFor) => {
    const slot = plotW / series.length;
    const barW = Math.min(44, slot * 0.62);
    return series.map((p, i) => {
      const x = padL + i * slot + (slot - barW) / 2;
      const y = yFor(Math.max(p[1], 0));
      const base = yFor(Math.min(p[1], 0));
      const top = Math.min(y, base);
      const h = Math.abs(base - y);
      const labelY = p[1] >= 0 ? top - 6 : base + 14;
      return `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(h, 1).toFixed(1)}" rx="3" fill="${color}"/>` +
        `<text x="${(x + barW / 2).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#43524f">${esc(fmtTick(p[1]))}</text>`;
    }).join('');
  });
  return svg;
}
