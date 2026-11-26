// NusaStat router + boot. Hash routes only; no network, no framework.
import { renderOverview, renderIndicators, renderIndicatorDetail, renderProvinces, renderSources } from './views.js';

// Parse "#/indicators?theme=Economy" into { path: ['indicators'], params: { theme: 'Economy' } }.
function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart.split('/').filter(Boolean);
  const params = {};
  if (queryPart) {
    for (const pair of queryPart.split('&')) {
      const [k, v] = pair.split('=');
      if (k) params[decodeURIComponent(k)] = v === undefined ? '' : decodeURIComponent(v);
    }
  }
  return { path, params };
}

function route() {
  const { path, params } = parseHash();
  if (path.length === 0) { renderOverview(); return; }
  if (path[0] === 'indicators' && path.length === 1) { renderIndicators(params); return; }
  if (path[0] === 'indicator' && path[1]) { renderIndicatorDetail(decodeURIComponent(path[1])); return; }
  if (path[0] === 'provinces' && path.length === 1) { renderProvinces(); return; }
  if (path[0] === 'sources' && path.length === 1) { renderSources(); return; }
  renderOverview();
}

window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
route();
