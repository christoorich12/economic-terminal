import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderError } from '/terminal/workspace/panel-states.js';
import { getChainAcrossExpirations } from './options-data.js';
import { getCandles } from '/terminal/services/market-data.js';
import { getIvRankPercentile, getMockCandles } from './options-mock.js';
import { liveTagInline, devCornerBadgeHtml, OPTIONS_DEV_MODE_ALL } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtPct(n, d = 1) { return n == null || !isFinite(n) ? '—' : (n * 100).toFixed(d) + '%'; }

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false, animation: false,
  plugins: { legend: { display: true, labels: { color: '#909090', font: { size: 9 } } }, tooltip: { backgroundColor: '#0d0d0d', borderColor: '#333', borderWidth: 1, titleColor: '#ff8c00', bodyColor: '#999', padding: 6 } },
  scales: {
    x: { grid: { color: 'rgba(255,140,0,0.07)' }, ticks: { color: '#555', font: { size: 8 } } },
    y: { grid: { color: 'rgba(255,140,0,0.07)' }, ticks: { color: '#555', font: { size: 8 } } },
  },
};

function nearestAtmIv(contracts, spot) {
  const calls = contracts.filter((c) => c.type === 'call' && c.iv > 0);
  if (!calls.length) return null;
  let best = calls[0], bestDiff = Math.abs(calls[0].strike - spot);
  for (const c of calls) {
    const diff = Math.abs(c.strike - spot);
    if (diff < bestDiff) { bestDiff = diff; best = c; }
  }
  return best.iv;
}

function closesFromCandles(data) {
  const candles = data?.candles;
  if (!Array.isArray(candles) || !candles.length) return null;
  return [...candles].sort((a, b) => a.t - b.t).map((c) => c.c).filter((v) => typeof v === 'number');
}

function annualizedVol(closes, window) {
  if (!closes || closes.length < window + 1) return null;
  const slice = closes.slice(-(window + 1));
  const rets = [];
  for (let i = 1; i < slice.length; i++) if (slice[i - 1]) rets.push(Math.log(slice[i] / slice[i - 1]));
  if (rets.length < 2) return null;
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1);
  return Math.sqrt(variance) * Math.sqrt(252);
}

function loadPlotly() {
  if (window.Plotly) return Promise.resolve();
  if (window._plotlyLoadPromise) return window._plotlyLoadPromise;
  window._plotlyLoadPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/plotly.js-dist-min@2.26.0/plotly.min.js';
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return window._plotlyLoadPromise;
}

const TABS = [
  { id: 'smile', label: 'IV Smile', tier: 'live' },
  { id: 'skew', label: 'IV Skew', tier: 'live' },
  { id: 'term', label: 'Term Structure', tier: 'live' },
  { id: 'histvol', label: 'HV / RV', tier: 'live' },
  { id: 'surface', label: '3D Surface', tier: 'live' },
  { id: 'rank', label: 'IV Rank', tier: 'dev' },
];

registerTool('opt-vol-hub', {
  label: 'Volatility',
  category: 'Options',
  duplicable: true,
  create(container, opts = {}) {
    let cancelled = false;
    let currentSymbol = opts.symbol || 'SPY';
    let activeTab = 'smile';
    let expiries = [];
    let closes = null;
    let chartInstance = null;

    function destroyChart() {
      chartInstance?.destroy?.();
      chartInstance = null;
    }

    function shell(bodyHtml, tierBadgeHtml) {
      const tabsHtml = TABS.map((t) =>
        '<button class="wsp-movers-tab' + (t.id === activeTab ? ' act' : '') + '" data-tab="' + t.id + '">' + esc(t.label) + '</button>'
      ).join('');
      container.innerHTML = devCornerBadgeHtml() +
        '<div class="wsp-movers-toolbar">' + tabsHtml + '<span style="margin-left:auto;">' + (tierBadgeHtml || liveTagInline()) + '</span></div>' +
        '<div class="wsp-vol-body" style="flex:1;min-height:0;overflow:auto;position:relative;">' + bodyHtml + '</div>';
      container.querySelectorAll('[data-tab]').forEach((btn) => btn.addEventListener('click', () => {
        if (btn.dataset.tab === activeTab) return;
        activeTab = btn.dataset.tab;
        renderActiveTab();
      }));
    }

    function renderSmile() {
      const e = expiries[0];
      if (!e || !e.contracts.length) { shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>No chain data</div></div>'); return; }
      shell('<canvas id="opt-vol-smile-canvas"></canvas>');
      destroyChart();
      const calls = e.contracts.filter((c) => c.type === 'call' && c.iv > 0).sort((a, b) => a.strike - b.strike);
      const puts = e.contracts.filter((c) => c.type === 'put' && c.iv > 0).sort((a, b) => a.strike - b.strike);
      const strikes = [...new Set([...calls, ...puts].map((c) => c.strike))].sort((a, b) => a - b);
      const ctx = container.querySelector('#opt-vol-smile-canvas');
      chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: strikes,
          datasets: [
            { label: 'Call IV', data: strikes.map((k) => { const c = calls.find((x) => x.strike === k); return c ? c.iv * 100 : null; }), borderColor: 'var(--pos, #00e676)', pointRadius: 3, tension: 0.15, fill: false },
            { label: 'Put IV', data: strikes.map((k) => { const p = puts.find((x) => x.strike === k); return p ? p.iv * 100 : null; }), borderColor: 'var(--neg, #ff3333)', pointRadius: 3, tension: 0.15, fill: false },
          ],
        },
        options: { ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, tooltip: { ...CHART_OPTS.plugins.tooltip, callbacks: { label: (i) => i.dataset.label + ': ' + i.parsed.y.toFixed(1) + '%' } } } },
      });
    }

    function renderSkew() {
      const e = expiries[0];
      if (!e || !e.contracts.length || !e.underlying) { shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>No chain data</div></div>'); return; }
      const spot = e.underlying;
      const calls = e.contracts.filter((c) => c.type === 'call' && c.iv > 0);
      const puts = e.contracts.filter((c) => c.type === 'put' && c.iv > 0);
      const otmCall = calls.filter((c) => c.strike > spot).sort((a, b) => a.strike - b.strike)[0];
      const otmPut = puts.filter((c) => c.strike < spot).sort((a, b) => b.strike - a.strike)[0];
      const skew = otmCall && otmPut ? otmPut.iv - otmCall.iv : null;
      shell(
        '<div class="wsp-opt-stat-grid">' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">Nearest OTM Put IV</span><span class="wsp-opt-stat-value">' + (otmPut ? fmtPct(otmPut.iv) : '—') + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">Nearest OTM Call IV</span><span class="wsp-opt-stat-value">' + (otmCall ? fmtPct(otmCall.iv) : '—') + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">Skew (Put − Call)</span><span class="wsp-opt-stat-value' + (skew != null && skew > 0 ? ' p' : skew != null && skew < 0 ? ' n' : '') + '">' + (skew != null ? fmtPct(skew) : '—') + '</span></div>' +
        '</div>' +
        '<div class="wsp-regime-caption">Positive skew (put IV &gt; call IV) is typical — reflects higher demand for downside protection.</div>'
      );
    }

    function renderTerm() {
      const points = expiries.filter((e) => e.contracts.length && e.underlying).map((e) => ({ dte: e.dte, iv: nearestAtmIv(e.contracts, e.underlying) })).filter((p) => p.iv != null);
      if (!points.length) { shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>No term-structure data</div></div>'); return; }
      shell('<canvas id="opt-vol-term-canvas"></canvas>');
      destroyChart();
      const ctx = container.querySelector('#opt-vol-term-canvas');
      chartInstance = new Chart(ctx, {
        type: 'line',
        data: { labels: points.map((p) => Math.round(p.dte) + 'd'), datasets: [{ label: 'ATM IV', data: points.map((p) => p.iv * 100), borderColor: 'var(--orange, #ff8c00)', pointRadius: 4, tension: 0.2, fill: false }] },
        options: { ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, tooltip: { ...CHART_OPTS.plugins.tooltip, callbacks: { label: (i) => i.parsed.y.toFixed(1) + '%' } } } },
      });
    }

    function renderHistVol() {
      const windows = [10, 20, 30, 60];
      const rows = windows.map((w) => {
        const hv = annualizedVol(closes, w);
        return '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">' + w + 'd Volatility</span><span class="wsp-opt-stat-value">' + (hv != null ? fmtPct(hv) : '—') + '</span></div>';
      }).join('');
      shell('<div class="wsp-opt-stat-grid">' + rows + '</div>' +
        '<div class="wsp-regime-caption">Annualized standard deviation of daily log returns over each trailing window (historical/realized volatility — same computation, different window lengths).</div>');
    }

    async function renderSurface() {
      shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Loading 3D surface…</div></div>');
      try {
        await loadPlotly();
      } catch {
        shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">!</div><div>Plotly failed to load from CDN</div><div class="wsp-placeholder-tag wsp-placeholder-tag-err">ERROR</div></div>');
        return;
      }
      if (cancelled) return;
      const points = [];
      expiries.forEach((e) => {
        e.contracts.filter((c) => c.type === 'call' && c.iv > 0).forEach((c) => points.push({ x: c.strike, y: e.dte, z: c.iv * 100 }));
      });
      if (points.length < 4) { shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>Not enough data points for a surface</div></div>'); return; }
      shell('<div id="opt-vol-surface-plot" style="width:100%;height:100%;min-height:320px;"></div>');
      const el = container.querySelector('#opt-vol-surface-plot');
      window.Plotly.newPlot(el, [{
        type: 'mesh3d',
        x: points.map((p) => p.x), y: points.map((p) => p.y), z: points.map((p) => p.z),
        intensity: points.map((p) => p.z), colorscale: 'YlOrRd', opacity: 0.9,
      }], {
        paper_bgcolor: '#0c0c0c', plot_bgcolor: '#0c0c0c', font: { color: '#909090', size: 9 },
        margin: { l: 0, r: 0, t: 10, b: 0 },
        scene: {
          xaxis: { title: 'Strike', color: '#606060', gridcolor: '#2a2a2a' },
          yaxis: { title: 'DTE', color: '#606060', gridcolor: '#2a2a2a' },
          zaxis: { title: 'IV %', color: '#606060', gridcolor: '#2a2a2a' },
        },
      }, { displayModeBar: false, responsive: true });
    }

    function renderRank() {
      if (!OPTIONS_DEV_MODE_ALL) return shell('<div class="wsp-placeholder">IV Rank is unavailable until a historical implied-volatility feed is connected.</div>', '<span>UNAVAILABLE</span>');
      const spot = expiries[0]?.underlying;
      const atmIv = expiries[0] ? nearestAtmIv(expiries[0].contracts, spot) : null;
      const result = getIvRankPercentile(currentSymbol, atmIv ?? 0.3);
      shell(
        '<div class="wsp-opt-stat-grid">' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">IV Rank</span><span class="wsp-opt-stat-value">' + result.data.ivRank.toFixed(0) + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">IV Percentile</span><span class="wsp-opt-stat-value">' + result.data.ivPercentile.toFixed(0) + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">52W Low</span><span class="wsp-opt-stat-value">' + fmtPct(result.data.min) + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">52W High</span><span class="wsp-opt-stat-value">' + fmtPct(result.data.max) + '</span></div>' +
        '</div>'
      );
    }

    function renderActiveTab() {
      destroyChart();
      if (activeTab === 'smile') return renderSmile();
      if (activeTab === 'skew') return renderSkew();
      if (activeTab === 'term') return renderTerm();
      if (activeTab === 'histvol') return renderHistVol();
      if (activeTab === 'surface') return renderSurface();
      if (activeTab === 'rank') return renderRank();
    }

    async function init() {
      container.innerHTML = '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Loading volatility data…</div></div>';
      try {
        const [exp, candleData] = await Promise.all([
          getChainAcrossExpirations(currentSymbol, 6),
          OPTIONS_DEV_MODE_ALL ? Promise.resolve(getMockCandles(currentSymbol)) : getCandles(currentSymbol, '1D').catch(() => null),
        ]);
        if (cancelled) return;
        expiries = exp;
        closes = closesFromCandles(candleData);
        renderActiveTab();
      } catch (err) {
        renderError(container, err?.message || 'Failed to load volatility data', { retry: init });
      }
    }
    init();

    const unsub = opts.onSymbolChange?.((sym) => { currentSymbol = sym; if (!cancelled) init(); }) || (() => {});

    return { destroy() { cancelled = true; unsub(); destroyChart(); } };
  },
});

