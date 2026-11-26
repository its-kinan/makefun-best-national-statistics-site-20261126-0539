// Number formatting for NusaStat. All figures are rounded sensibly at the data layer;
// these helpers only render them consistently.
export function fmtInt(n) {
  return Math.round(n).toLocaleString('en-US');
}

export function fmtDecimal(n, places = 1) {
  return n.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places });
}

export function fmtMoneyBn(n) {
  return '$' + fmtInt(n) + 'bn';
}

export function fmtPct(n, places = 1) {
  return fmtDecimal(n, places) + '%';
}

// Render an indicator's stored value with its unit, e.g. 281.6 + "million people".
export function fmtValue(ind) {
  const v = ind.value;
  switch (ind.format) {
    case 'millions': return fmtDecimal(v, 1) + ' million';
    case 'billions-usd': return fmtMoneyBn(v);
    case 'usd': return '$' + fmtInt(v);
    case 'percent': return fmtPct(v, 1);
    case 'percent-1dp': return fmtPct(v, 1);
    case 'gini': return fmtDecimal(v, 3);
    case 'index': return fmtDecimal(v, 3);
    case 'years': return fmtDecimal(v, 1) + ' years';
    case 'per-1000': return fmtDecimal(v, 0) + ' per 1,000';
    case 'people-per-km2': return fmtInt(v) + ' / km²';
    case 'idr-per-usd': return 'Rp ' + fmtInt(v);
    case 'count': return fmtInt(v);
    default: return String(v);
  }
}

// Short display for table cells (same as fmtValue, kept separate for the outline).
export function fmtShort(ind) {
  return fmtValue(ind);
}

export function fmtYear(year) {
  return String(year);
}
