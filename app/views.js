// Page renderers for NusaStat. Each view returns an HTML string for #app.
// All controls are wired here: theme filter, search, column sort, province sort.
import { INDICATORS, THEMES, PROVINCES, KPI_SLUGS, KPI_CHANGE, SOURCES, findIndicator } from './data.js';
import { fmtValue, fmtDecimal, fmtInt } from './format.js';
import { lineChart, barChart } from './charts.js';

const app = document.getElementById('app');

// --- shared bits -----------------------------------------------------------

function sourceLine(source, year) {
  return `<p class="source-line">Source: ${esc(source)}, ${year}</p>`;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function setActiveNav(name) {
  document.querySelectorAll('.site-nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === name);
  });
}

function kpiCard(ind) {
  const change = KPI_CHANGE[ind.slug] || { text: '', kind: 'flat' };
  return `<a class="kpi" href="#/indicator/${ind.slug}">
    <span class="kpi-label">${esc(ind.name)}</span>
    <span class="kpi-value">${esc(fmtValue(ind))}</span>
    <span class="kpi-unit">${esc(ind.unit)}</span>
    <span class="kpi-change ${change.kind}">${esc(change.text)}</span>
    ${sourceLine(ind.source, ind.year)}
  </a>`;
}

// --- overview ---------------------------------------------------------------

export function renderOverview() {
  setActiveNav('home');
  const kpis = KPI_SLUGS.map((s) => findIndicator(s)).filter(Boolean);
  const pop = findIndicator('population');
  const gdp = findIndicator('gdp');
  const poverty = findIndicator('poverty');
  const withPoverty = PROVINCES.filter((p) => p.poverty !== null);
  const lowestPoverty = withPoverty.reduce((a, b) => (a.poverty < b.poverty ? a : b));
  const highestPoverty = withPoverty.reduce((a, b) => (a.poverty > b.poverty ? a : b));
  const biggest = PROVINCES.reduce((a, b) => (a.pop > b.pop ? a : b));
  const themeLinks = THEMES.map((t) => {
    const n = INDICATORS.filter((i) => i.theme === t).length;
    return `<a class="theme-link" href="#/indicators?theme=${encodeURIComponent(t)}">${esc(t)}<span>${n} indicators</span></a>`;
  }).join('');
  app.innerHTML = `
  <div class="page-head">
    <p class="eyebrow">National statistics · Indonesia</p>
    <h1>Indonesia in numbers</h1>
    <p>The headline figures for the world's fourth most populous country — population, economy,
    work, prices, trade, health, education and poverty — each with its source and year.</p>
  </div>
  <div class="kpi-grid">${kpis.map(kpiCard).join('')}</div>
  <div class="chart-grid">
    <section class="card chart-card">
      <h3>Population, 2019–2024</h3>
      <p class="chart-sub">Mid-year population, millions of people</p>
      ${lineChart(pop.series, { color: '#0f4c4c' })}
      ${sourceLine(pop.source, pop.year)}
    </section>
    <section class="card chart-card">
      <h3>GDP, 2019–2024</h3>
      <p class="chart-sub">Gross domestic product, US$ billion</p>
      ${barChart(gdp.series, { color: '#c77f1a' })}
      ${sourceLine(gdp.source, gdp.year)}
    </section>
  </div>
  <div class="two-col">
    <section class="card">
      <h2>At a glance</h2>
      <ul class="highlight-list">
        <li><span class="hl-num">${esc(fmtValue(pop))}</span> <span class="hl-text">people live in Indonesia, across 38 provinces and more than 17,000 islands.</span></li>
        <li><span class="hl-num">${esc(biggest.name)}</span> <span class="hl-text">is the most populous province, with ${fmtDecimal(biggest.pop, 1)} million people — about 18% of the country.</span></li>
        <li><span class="hl-num">${fmtDecimal(poverty.value, 1)}%</span> <span class="hl-text">of Indonesians live below the national poverty line, down from 9.4% in 2023.</span></li>
        <li><span class="hl-num">${esc(lowestPoverty.name)}</span> <span class="hl-text">has the lowest provincial poverty rate at ${fmtDecimal(lowestPoverty.poverty, 1)}%; ${esc(highestPoverty.name)} the highest at ${fmtDecimal(highestPoverty.poverty, 1)}%.</span></li>
        <li><span class="hl-num">5.0%</span> <span class="hl-text">GDP growth in 2024 — the economy has grown around 5% a year since the pandemic rebound.</span></li>
      </ul>
      <p class="source-line">Sources: BPS, 2024; World Bank, 2024. See <a href="#/sources">Sources &amp; methods</a>.</p>
    </section>
    <section class="card">
      <h2>Browse by theme</h2>
      <div class="theme-links">${themeLinks}</div>
      <p class="small muted" style="margin-top:14px">Every indicator has its own page with a trend
      chart, a data table, a definition and a method note.</p>
    </section>
  </div>`;
}

// --- indicators -------------------------------------------------------------

const indState = { theme: 'All', query: '', sort: 'name', dir: 1 };

function filteredIndicators() {
  let list = INDICATORS.slice();
  if (indState.theme !== 'All') list = list.filter((i) => i.theme === indState.theme);
  const q = indState.query.trim().toLowerCase();
  if (q) list = list.filter((i) => (i.name + ' ' + i.theme + ' ' + i.source).toLowerCase().includes(q));
  const key = indState.sort;
  const dir = indState.dir;
  list.sort((a, b) => {
    if (key === 'name') return a.name.localeCompare(b.name) * dir;
    if (key === 'value') return (a.value - b.value) * dir;
    if (key === 'year') return (a.year - b.year) * dir;
    return 0;
  });
  return list;
}

export function renderIndicators(params) {
  setActiveNav('indicators');
  if (params.theme && THEMES.includes(params.theme)) indState.theme = params.theme;
  const list = filteredIndicators();
  const chips = ['All', ...THEMES].map((t) =>
    `<button class="chip" type="button" data-theme="${esc(t)}" aria-pressed="${indState.theme === t}">${esc(t)}</button>`).join('');
  const rows = list.map((i) => `<tr>
    <td><a class="row-name" href="#/indicator/${i.slug}">${esc(i.name)}</a></td>
    <td><span class="tag">${esc(i.theme)}</span></td>
    <td class="num"><strong>${esc(fmtValue(i))}</strong><br><span class="muted small">${esc(i.unit)}</span></td>
    <td class="num">${i.year}</td>
    <td>${esc(i.source)}</td>
  </tr>`).join('');
  app.innerHTML = `
  <div class="page-head">
    <p class="eyebrow">All indicators</p>
    <h1>Indicators</h1>
    <p>${INDICATORS.length} headline indicators across ${THEMES.length} themes. Filter by theme,
    search by name, or sort a column. Select any indicator for its trend chart and definition.</p>
  </div>
  <div class="table-tools" role="search">
    <label for="ind-search">Search</label>
    <input type="search" id="ind-search" placeholder="Try “inflation” or “poverty”…" value="${esc(indState.query)}" autocomplete="off">
    <label for="ind-sort">Sort by</label>
    <select id="ind-sort">
      <option value="name" ${indState.sort === 'name' ? 'selected' : ''}>Name</option>
      <option value="value" ${indState.sort === 'value' ? 'selected' : ''}>Value</option>
      <option value="year" ${indState.sort === 'year' ? 'selected' : ''}>Year</option>
    </select>
    <button class="chip" type="button" id="ind-dir" aria-label="Reverse sort order">${indState.dir === 1 ? '↑ A–Z' : '↓ Z–A'}</button>
  </div>
  <div class="chip-row" role="group" aria-label="Filter by theme">${chips}</div>
  <p class="result-count">${list.length} of ${INDICATORS.length} indicators shown</p>
  <div class="table-wrap">
    <table class="data">
      <caption>Headline indicators for Indonesia</caption>
      <thead><tr><th>Indicator</th><th>Theme</th><th class="num">Latest value</th><th class="num">Year</th><th>Source</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="5" class="empty-note">No indicators match. Clear the search or pick another theme.</td></tr>`}</tbody>
    </table>
  </div>
  <p class="source-line">Figures are the latest published year available. See <a href="#/sources">Sources &amp; methods</a>.</p>`;
  const search = document.getElementById('ind-search');
  search.addEventListener('input', () => { indState.query = search.value; renderIndicators(params); restoreFocus('ind-search', search.value.length); });
  document.getElementById('ind-sort').addEventListener('change', (e) => { indState.sort = e.target.value; renderIndicators(params); });
  document.getElementById('ind-dir').addEventListener('click', () => { indState.dir = -indState.dir; renderIndicators(params); });
  document.querySelectorAll('.chip[data-theme]').forEach((chip) => {
    chip.addEventListener('click', () => { indState.theme = chip.dataset.theme; renderIndicators(params); });
  });
}

function restoreFocus(id, pos) {
  const el = document.getElementById(id);
  if (el) { el.focus(); el.setSelectionRange(pos, pos); }
}

// --- indicator detail -------------------------------------------------------

export function renderIndicatorDetail(slug) {
  setActiveNav('indicators');
  const ind = findIndicator(slug);
  if (!ind) {
    app.innerHTML = `<div class="page-head"><h1>Indicator not found</h1>
      <p>No indicator with that name exists. <a href="#/indicators">Browse all indicators</a>.</p></div>`;
    return;
  }
  const chart = ind.series
    ? `<section class="card chart-card"><h3>Trend, ${ind.series[0][0]}–${ind.series[ind.series.length - 1][0]}</h3>
       <p class="chart-sub">${esc(ind.name)} — ${esc(ind.unit)}</p>
       ${lineChart(ind.series, { color: '#0f4c4c' })}
       ${sourceLine(ind.source, ind.year)}</section>`
    : `<section class="card"><h3>Trend</h3><p>No annual series is published for this indicator in the
       series used here — the latest figure above is the most recent published value.</p>
       ${sourceLine(ind.source, ind.year)}</section>`;
  const seriesRows = ind.series
    ? ind.series.map(([y, v]) => `<tr><td>${y}</td><td class="num"><strong>${esc(fmtValue({ ...ind, value: v }))}</strong></td></tr>`).join('')
    : '';
  const seriesTable = ind.series
    ? `<section class="card series-table"><h3>Data table</h3>
       <table class="data"><thead><tr><th>Year</th><th class="num">Value (${esc(ind.unit)})</th></tr></thead>
       <tbody>${seriesRows}</tbody></table>
       ${sourceLine(ind.source, ind.year)}</section>` : '';
  app.innerHTML = `
  <a class="back-link" href="#/indicators">← All indicators</a>
  <div class="page-head">
    <p class="eyebrow">${esc(ind.theme)}</p>
    <h1>${esc(ind.name)}</h1>
  </div>
  <div class="detail-hero">
    <section class="card detail-figure">
      <span class="kpi-label">Latest value · ${ind.year}</span>
      <div><span class="big-figure">${esc(fmtValue(ind))}</span><span class="big-unit">${esc(ind.unit)}</span></div>
      ${sourceLine(ind.source, ind.year)}
    </section>
    <section class="card detail-meta">
      <h3 style="margin-bottom:4px">What it measures</h3>
      <p style="margin-top:0">${esc(ind.definition)}</p>
      <p class="method-note"><strong>Method:</strong> ${esc(ind.method)}</p>
    </section>
  </div>
  <div class="chart-grid" style="margin-top:14px">${chart}
    <section class="card">
      <h3>About this figure</h3>
      <p>${esc(ind.definition)}</p>
      <div class="definition"><strong>How to read it</strong>Compare this indicator with others in the
      <a href="#/indicators?theme=${encodeURIComponent(ind.theme)}">${esc(ind.theme)}</a> theme, or
      browse <a href="#/indicators">all ${INDICATORS.length} indicators</a>.</div>
      <p class="method-note"><strong>Method:</strong> ${esc(ind.method)}</p>
      ${sourceLine(ind.source, ind.year)}
    </section>
  </div>
  ${seriesTable}`;
}

// --- provinces --------------------------------------------------------------

const provState = { sort: 'pop', dir: -1 };

function sortedProvinces() {
  const list = PROVINCES.slice();
  const dir = provState.dir;
  list.sort((a, b) => {
    if (provState.sort === 'name') return a.name.localeCompare(b.name) * dir;
    if (provState.sort === 'pop') return (a.pop - b.pop) * dir;
    if (provState.sort === 'poverty') {
      const av = a.poverty === null ? -Infinity : a.poverty;
      const bv = b.poverty === null ? -Infinity : b.poverty;
      return (av - bv) * dir;
    }
    return 0;
  });
  return list;
}

export function renderProvinces() {
  setActiveNav('provinces');
  const totalPop = PROVINCES.reduce((s, p) => s + p.pop, 0);
  const list = sortedProvinces();
  const arrow = (key) => (provState.sort === key ? (provState.dir === 1 ? ' ↑' : ' ↓') : '');
  const rows = list.map((p) => {
    const share = (p.pop / totalPop) * 100;
    return `<tr>
      <td><strong>${esc(p.name)}</strong></td>
      <td class="num">${fmtDecimal(p.pop, 1)} million</td>
      <td class="num">${fmtDecimal(share, 1)}%</td>
      <td class="num">${p.poverty === null ? '—' : fmtDecimal(p.poverty, 1) + '%'}</td>
    </tr>`;
  }).join('');
  const withPoverty = PROVINCES.filter((p) => p.poverty !== null);
  const lowest = withPoverty.reduce((a, b) => (a.poverty < b.poverty ? a : b));
  const highest = withPoverty.reduce((a, b) => (a.poverty > b.poverty ? a : b));
  const biggest = PROVINCES.reduce((a, b) => (a.pop > b.pop ? a : b));
  const smallest = PROVINCES.reduce((a, b) => (a.pop < b.pop ? a : b));
  app.innerHTML = `
  <div class="page-head">
    <p class="eyebrow">Regional statistics</p>
    <h1>Provinces</h1>
    <p>All 38 provinces, from West Java's 50.3 million people to South Papua's 0.6 million.
    Click a column heading to sort. Poverty rates are the March 2024 round.</p>
  </div>
  <div class="two-col" style="margin-bottom:14px">
    <section class="card">
      <h3>Most populous</h3>
      <p><span class="hl-num" style="font-size:19px;font-weight:800;color:var(--teal-deep)">${esc(biggest.name)}</span>
      — ${fmtDecimal(biggest.pop, 1)} million people, ${fmtDecimal((biggest.pop / totalPop) * 100, 1)}% of Indonesia.</p>
      <p class="muted small">Smallest: ${esc(smallest.name)}, ${fmtDecimal(smallest.pop, 1)} million.</p>
    </section>
    <section class="card">
      <h3>Poverty range</h3>
      <p><span style="font-size:19px;font-weight:800;color:var(--teal-deep)">${esc(lowest.name)}</span>
      has the lowest poverty rate (${fmtDecimal(lowest.poverty, 1)}%); ${esc(highest.name)} the highest
      (${fmtDecimal(highest.poverty, 1)}%). National rate: 9.0%.</p>
      <p class="muted small">Four newly created Papuan provinces have no separate March 2024 rate in the series used here.</p>
    </section>
  </div>
  <div class="table-wrap">
    <table class="data">
      <caption>Provinces of Indonesia — population and poverty</caption>
      <thead><tr>
        <th class="sortable" data-sort="name">Province${arrow('name')}</th>
        <th class="sortable num" data-sort="pop">Population (2024)${arrow('pop')}</th>
        <th class="num">Share of Indonesia</th>
        <th class="sortable num" data-sort="poverty">Poverty rate (Mar 2024)${arrow('poverty')}</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
  <p class="source-line">Population: BPS mid-year estimates, 2024. Poverty: BPS, March 2024. “—” means no separate
  rate was published for that province in the series used here. Provincial populations are rounded estimates and sum to
  about ${fmtDecimal(totalPop, 1)} million.</p>`;
  document.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (provState.sort === key) provState.dir = -provState.dir;
      else { provState.sort = key; provState.dir = key === 'name' ? 1 : -1; }
      renderProvinces();
    });
  });
}

// --- sources ----------------------------------------------------------------

export function renderSources() {
  setActiveNav('sources');
  const blocks = SOURCES.map((s) => `<section class="card source-block">
    <h3>${esc(s.name)}</h3>
    <p><strong>Used for:</strong> ${esc(s.role)}</p>
    <p class="muted">${esc(s.note)}</p>
  </section>`).join('');
  app.innerHTML = `
  <div class="page-head">
    <p class="eyebrow">Transparency</p>
    <h1>Sources &amp; methods</h1>
    <p>Every figure on NusaStat comes from a named public source, and the source and year are shown
    on the page where the figure appears. Nothing here is modelled, estimated by us, or invented.</p>
  </div>
  ${blocks}
  <section class="card source-block">
    <h3>Coverage and honesty</h3>
    <ul class="coverage-list">
      <li>Figures are the latest published year available at the time of writing — typically 2023 or 2024.</li>
      <li>Values are rounded sensibly: population to 0.1 million, GDP to whole billions of dollars, rates to one decimal place.</li>
      <li>Where a series is uncertain or unpublished, the figure is omitted rather than estimated. Four new Papuan provinces show “—” for poverty for that reason.</li>
      <li>Provincial populations are BPS mid-year estimates and are rounded; they sum to about 282.4 million against the national 281.6 million.</li>
      <li>Trend charts show only years for which a published figure exists in the series cited.</li>
    </ul>
  </section>
  <section class="card source-block">
    <h3>About NusaStat</h3>
    <p>NusaStat is an independent reference site built to make Indonesia's headline statistics easy to
    look up: one page per indicator, one table per theme, one table for every province. It works fully
    offline — all data is in the site's own files — and on desktop and phone.</p>
    <p class="muted">NusaStat is not affiliated with BPS, the World Bank, the IMF, Bank Indonesia, or any
    government body. “Nusa” is from <em>nusantara</em>, the Indonesian word for the archipelago.</p>
  </section>`;
}
