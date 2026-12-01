import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderError, renderEmpty, renderUnavailable, withAsyncState } from '/terminal/workspace/panel-states.js';
import { getQuotes, getCandles, getSectors } from '/terminal/services/market-data.js';
import * as regime from './regime.js';
import { computePairAnomaly } from './anomaly.js';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtPrice(n) {
  if (n == null || !isFinite(n)) return '—';
  return n >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : Number(n).toFixed(2);
}
function fmtPct(n) {
  if (n == null || !isFinite(n)) return '—';
  return (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
}
function clsFor(n) {
  return n > 0 ? 'p' : n < 0 ? 'n' : 'gry';
}
function closesFromCandles(data) {
  const candles = data?.candles;
  if (!Array.isArray(candles) || !candles.length) return null;
  return [...candles].sort((a, b) => a.t - b.t).map((c) => c.c).filter((v) => typeof v === 'number');
}
function sparklineSvg(closes, { w = 56, h = 16 } = {}) {
  if (!closes || closes.length < 2) return '';
  const min = Math.min(...closes), max = Math.max(...closes);
  const range = max - min || 1;
  const step = w / (closes.length - 1);
  const pts = closes.map((v, i) => `${(i * step).toFixed(1)},${(h - ((v - min) / range) * h).toFixed(1)}`).join(' ');
  const up = closes[closes.length - 1] >= closes[0];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="wsp-spark"><polyline points="${pts}" fill="none" stroke="${up ? 'var(--pos)' : 'var(--neg)'}" stroke-width="1"/></svg>`;
}

// ── B. Global Market Snapshot ──────────────────────────────────────────────

const SNAPSHOT_SYMBOLS = [
  { sym: '^GSPC', label: 'SPX' }, { sym: 'QQQ', label: 'NDX' }, { sym: '^DJI', label: 'DJI' },
  { sym: '^RUT', label: 'RTY' }, { sym: '^VIX', label: 'VIX' }, { sym: 'DX-Y.NYB', label: 'DXY' },
  { sym: 'BTC-USD', label: 'BTC' }, { sym: 'GC=F', label: 'GOLD' }, { sym: 'CL=F', label: 'OIL' },
  { sym: '^TNX', label: '10Y' },
];

registerTool('dash-global-snapshot', {
  label: 'Global Market Snapshot',
  category: 'Markets',
  duplicable: true,
  create(container) {
    let cancelled = false;
    withAsyncState(container, () => getQuotes(SNAPSHOT_SYMBOLS.map((s) => s.sym).join(',')), (data) => {
      const quotes = data?.quotes;
      if (!quotes || !quotes.length) return false;
      const qMap = new Map(quotes.map((q) => [q.symbol, q]));
      const rows = SNAPSHOT_SYMBOLS.map(({ sym, label }) => {
        const q = qMap.get(sym);
        return `<tr data-sym="${esc(sym)}">
          <td class="wsp-snap-sym">${esc(label)}</td>
          <td class="wsp-snap-num">${q ? fmtPrice(q.price) : '—'}</td>
          <td class="wsp-snap-num ${q ? clsFor(q.change) : 'gry'}">${q ? fmtPct(q.changePercent) : '—'}</td>
          <td class="wsp-snap-spark" data-spark="${esc(sym)}">···</td>
          <td class="wsp-snap-status">${q ? '<span style="color:var(--pos);">SIMULATED</span>' : '<span style="color:var(--text3);">N/A</span>'}</td>
        </tr>`;
      }).join('') + `<tr><td class="wsp-snap-sym">2Y</td><td colspan="4" style="color:var(--text3);font-size:9px;">No reliable 2Y treasury symbol available — not shown to avoid an estimated figure</td></tr>`;
      container.innerHTML =
        '<table class="wsp-snap-table"><thead><tr><th>Sym</th><th>Last</th><th>Chg%</th><th>5d</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>';

      // Progressive enhancement: fill sparklines as candle data arrives, without
      // blocking the initial table paint.
      SNAPSHOT_SYMBOLS.forEach(({ sym }) => {
        getCandles(sym, '1D').then((cd) => {
          if (cancelled) return;
          const closes = closesFromCandles(cd);
          const cell = container.querySelector(`[data-spark="${sym}"]`);
          if (cell && closes) cell.innerHTML = sparklineSvg(closes.slice(-20));
        }).catch(() => {});
      });
      return true;
    }, { emptyLabel: 'No quote data available' });

    return { destroy() { cancelled = true; } };
  },
});

// ── A. Market Regime Summary ────────────────────────────────────────────────

const REGIME_SYMBOLS = ['^VIX', '^GSPC', 'DX-Y.NYB', 'GC=F', 'CL=F', '^TNX', '^IRX'];

registerTool('dash-regime-summary', {
  label: 'Market Regime Summary',
  category: 'Analytics',
  duplicable: true,
  create(container) {
    withAsyncState(container, async () => {
      const [quotesData, ...candles] = await Promise.all([
        getQuotes(REGIME_SYMBOLS.join(',')),
        getCandles('^VIX', '1D'), getCandles('^GSPC', '1D'), getCandles('DX-Y.NYB', '1D'),
        getCandles('GC=F', '1D'), getCandles('CL=F', '1D'), getCandles('^TNX', '1D'),
      ]);
      const qMap = new Map((quotesData?.quotes || []).map((q) => [q.symbol, q.price]));
      const [vixCloses, spxCloses, dxyCloses, goldCloses, oilCloses, tnxCloses] = candles.map(closesFromCandles);
      return { qMap, vixCloses, spxCloses, dxyCloses, goldCloses, oilCloses, tnxCloses };
    }, ({ qMap, vixCloses, spxCloses, dxyCloses, goldCloses, oilCloses, tnxCloses }) => {
      const vol = regime.classifyVolatility(qMap.get('^VIX'), vixCloses);
      const eq = regime.classifyEquityRegime(spxCloses);
      const rates = regime.classifyRatesRegime(qMap.get('^TNX'), qMap.get('^IRX'), tnxCloses);
      const dollar = regime.classifyTrend(qMap.get('DX-Y.NYB'), dxyCloses);
      const gold = regime.classifyTrend(qMap.get('GC=F'), goldCloses, { upLabel: 'Rising', downLabel: 'Falling' });
      const oil = regime.classifyTrend(qMap.get('CL=F'), oilCloses, { upLabel: 'Rising', downLabel: 'Falling' });
      const credit = regime.classifyCredit();
      const overall = regime.computeOverallScore({ equity: eq, volatility: vol, dollarTrendPct: dollar.diffPct, goldTrendPct: gold.diffPct, oilTrendPct: oil.diffPct });

      const row = (label, r) => {
        const badgeCls = r.label === 'Insufficient Data' ? 'unavail' : '';
        return `<div class="wsp-regime-row"><span class="wsp-regime-label">${esc(label)}</span><span class="wsp-regime-measured">${esc(r.measured)}</span><span class="wsp-regime-badge ${badgeCls}">${esc(r.label)}</span></div>`;
      };
      const overallCls = overall.label === 'Risk-On' ? 'risk-on' : overall.label === 'Risk-Off' ? 'risk-off' : overall.label === 'Insufficient Data' ? 'unavail' : '';

      container.innerHTML =
        row('Volatility', vol) + row('Equity', eq) + row('Rates', rates) + row('Dollar', dollar) +
        row('Gold', gold) + row('Oil', oil) + row('Credit', credit) +
        `<div class="wsp-regime-row" style="border-top:1px solid var(--border,#2a2a2a);"><span class="wsp-regime-label">Overall</span><span class="wsp-regime-measured">${esc(overall.measured)}</span><span class="wsp-regime-badge ${overallCls}">${esc(overall.label)}</span></div>` +
        `<div class="wsp-regime-caption">Interpreted labels are rule-based, not predictive.</div>`;
      return true;
    }, { emptyLabel: 'No regime data available' });

    return { destroy() {} };
  },
});

// ── C. What Changed Today ───────────────────────────────────────────────────

const CHANGED_CATEGORY = {
  '^GSPC': { name: 'SPX', cat: 'Index', target: 'markets' }, 'QQQ': { name: 'NDX', cat: 'Index', target: 'markets' },
  '^DJI': { name: 'DJI', cat: 'Index', target: 'markets' }, '^RUT': { name: 'RTY', cat: 'Index', target: 'markets' },
  '^VIX': { name: 'VIX', cat: 'Volatility', target: 'macro' }, 'DX-Y.NYB': { name: 'DXY', cat: 'Currency', target: 'markets' },
  'BTC-USD': { name: 'BTC', cat: 'Crypto', target: 'markets' }, 'GC=F': { name: 'Gold', cat: 'Commodity', target: 'markets' },
  'CL=F': { name: 'Oil', cat: 'Commodity', target: 'markets' }, '^TNX': { name: '10Y Yield', cat: 'Rates', target: 'macro' },
};

function findMatchingHeadline(name) {
  const arts = window._lastNewsData?.articles;
  if (!Array.isArray(arts)) return null;
  const needle = name.toLowerCase();
  return arts.find((a) => (a.title || '').toLowerCase().includes(needle)) || null;
}

registerTool('dash-whats-changed', {
  label: 'What Changed Today',
  category: 'Analytics',
  duplicable: true,
  create(container) {
    withAsyncState(container, async () => {
      const [quotesData, sectorsData] = await Promise.all([
        getQuotes(Object.keys(CHANGED_CATEGORY).join(',')),
        getSectors(),
      ]);
      return { quotes: quotesData?.quotes || [], sectors: sectorsData?.sectors || [] };
    }, ({ quotes, sectors }) => {
      const items = [];
      quotes.forEach((q) => {
        const meta = CHANGED_CATEGORY[q.symbol];
        if (!meta || q.changePercent == null) return;
        items.push({ name: meta.name, cat: meta.cat, target: meta.target, changePercent: q.changePercent });
      });
      sectors.forEach((s) => {
        if (s.changePercent == null) return;
        items.push({ name: s.sector, cat: 'Sector', target: 'markets', changePercent: s.changePercent });
      });
      if (!items.length) return false;
      items.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
      const top = items.slice(0, 6);
      const rows = top.map((it) => {
        const headline = findMatchingHeadline(it.name);
        return `<div class="wsp-changed-row">
          <span class="wsp-changed-cat">${esc(it.cat)}</span>
          <span class="wsp-changed-name">${esc(it.name)}</span>
          <span class="wsp-changed-move ${clsFor(it.changePercent)}">${fmtPct(it.changePercent)}</span>
          <button class="wsp-changed-open" data-target="${esc(it.target)}" title="Open">→</button>
          ${headline ? `<div class="wsp-changed-why">${esc(headline.title)}</div>` : ''}
        </div>`;
      }).join('');
      container.innerHTML = rows;
      container.querySelectorAll('.wsp-changed-open').forEach((btn) => {
        btn.addEventListener('click', () => window.goNav?.(btn.dataset.target));
      });
      return true;
    }, { emptyLabel: 'No market-move data available' });

    return { destroy() {} };
  },
});

// ── D. Anomaly Monitor ──────────────────────────────────────────────────────

const ANOMALY_PAIRS = [
  { a: '^VIX', b: '^GSPC', labelA: 'VIX', labelB: 'SPX', title: 'VIX vs SPX' },
  { a: 'DX-Y.NYB', b: 'GC=F', labelA: 'DXY', labelB: 'Gold', title: 'DXY vs Gold' },
  { a: '^TNX', b: 'QQQ', labelA: '10Y', labelB: 'QQQ', title: '10Y vs QQQ' },
  { a: '^VIX', b: 'QQQ', labelA: 'VIX', labelB: 'QQQ', title: 'VIX vs QQQ' },
];

registerTool('dash-anomaly-monitor', {
  label: 'Anomaly Monitor',
  category: 'Analytics',
  duplicable: true,
  create(container) {
    let cancelled = false;
    let refreshTimer = null;

    async function load() {
      const uniqueSymbols = [...new Set(ANOMALY_PAIRS.flatMap((p) => [p.a, p.b]))];
      const results = await Promise.all(uniqueSymbols.map((s) => getCandles(s, '1D').then((cd) => closesFromCandles(cd)).catch(() => null)));
      const closesMap = new Map(uniqueSymbols.map((s, i) => [s, results[i]]));
      return ANOMALY_PAIRS.map((p) => ({ ...p, result: computePairAnomaly(closesMap.get(p.a), closesMap.get(p.b), { labelA: p.labelA, labelB: p.labelB }) }));
    }

    function render(pairs) {
      container.innerHTML = pairs.map((p) => {
        const r = p.result;
        const badgeCls = r.label === 'Insufficient Data' ? 'unavail' : r.label === 'Strong Divergence' ? 'risk-off' : r.label === 'Diverging' ? '' : 'risk-on';
        return `<div class="wsp-regime-row">
          <span class="wsp-regime-label">${esc(p.title)}</span>
          <span class="wsp-regime-measured">${esc(r.measured)}${r.direction ? ' · ' + esc(r.direction) : ''}</span>
          <span class="wsp-regime-badge ${badgeCls}">${esc(r.label)}</span>
        </div>`;
      }).join('') + `<div class="wsp-regime-caption">Statistical divergence only — not a mispricing signal.</div>`;
    }

    function scheduleRefresh() {
      refreshTimer = setTimeout(async () => {
        if (cancelled) return;
        if (document.visibilityState === 'visible') {
          try { render(await load()); } catch { /* keep last good render */ }
        }
        scheduleRefresh();
      }, 15 * 60 * 1000);
    }

    withAsyncState(container, load, (pairs) => { render(pairs); return true; }, { emptyLabel: 'No anomaly data available' });
    scheduleRefresh();

    return { destroy() { cancelled = true; clearTimeout(refreshTimer); } };
  },
});

// ── E. Upcoming Risk ─────────────────────────────────────────────────────────

registerTool('dash-upcoming-risk', {
  label: 'Upcoming Risk',
  category: 'Research',
  duplicable: true,
  create(container) {
    try {
      const now = new Date();
      const opexEvents = (window.generateOpex ? window.generateOpex(1) : []).slice(0, 2).map((e) => ({
        date: e.date, name: 'OPEX (' + (e.tags || []).join('/') + ')', importance: 'med', source: 'computed',
      }));
      const econEvents = (window.ECON_EVENTS || []).filter((e) => new Date(e.date + 'T00:00') >= now).slice(0, 3).map((e) => ({
        date: e.date, name: e.name, importance: e.impact === 'hi' ? 'high' : 'med', source: 'static',
      }));
      const combined = [...opexEvents, ...econEvents].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

      const rows = combined.map((e) => {
        const d = new Date(e.date + 'T00:00');
        const daysAway = Math.round((d - now) / 86400000);
        const countdown = daysAway <= 0 ? 'TODAY' : daysAway === 1 ? 'TMW' : daysAway + 'd';
        return `<div class="wsp-changed-row">
          <span class="wsp-changed-cat">${e.source === 'computed' ? 'OPEX' : 'CAL'}</span>
          <span class="wsp-changed-name">${esc(e.name)}</span>
          <span class="wsp-changed-move gry">${esc(countdown)}</span>
        </div>`;
      }).join('');

      container.innerHTML =
        (rows || '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>No near-term events</div></div>') +
        `<div class="wsp-regime-caption">OPEX is computed date math. Calendar dates are a static reference list, not a live feed.<br>Earnings &amp; central-bank meeting calendars: <span style="color:var(--text3);">not yet connected</span>.</div>`;
    } catch (err) {
      renderError(container, err.message);
    }
    return { destroy() {} };
  },
});

// ── F. Market Breadth (Dashboard) ───────────────────────────────────────────

registerTool('dash-breadth', {
  label: 'Market Breadth',
  category: 'Analytics',
  duplicable: true,
  create(container) {
    renderUnavailable(container, 'Market Breadth', 'Advance/decline, new highs-lows, and %-above-moving-average data require a market-internals feed that is not yet connected to the backend.');
    return { destroy() {} };
  },
});

// ── G. Financial Intelligence (Dashboard, consolidated) ─────────────────────

registerTool('dash-financial-intel', {
  label: 'Financial Intelligence',
  category: 'Research',
  duplicable: true,
  create(container) {
    // Deliberately does NOT register as a news-bridge target — that mechanism
    // delivers renderNews()'s unfiltered output, but this panel wants only the
    // FIN/GEO-tagged subset (dropping the catch-all "BRK" tag, which is where
    // unrelated entertainment/sports headlines were surfacing on the old
    // Dashboard). It reads the same shared window._lastNewsData the classic
    // script's own loadNews() cadence (init + 60s interval) already populates,
    // and never fetches independently.
    let lastRendered = null;

    function renderFiltered() {
      const d = window._lastNewsData;
      if (!d || d === lastRendered) return;
      lastRendered = d;
      const arts = (d.articles || []).filter((a) => {
        const tag = window.classifyNews ? window.classifyNews(a.title || '').tag : 'FIN';
        return tag === 'FIN' || tag === 'GEO';
      });
      if (!arts.length) { renderEmpty(container, 'No filtered headlines yet', 'NO DATA'); return; }
      container.innerHTML = arts.slice(0, 12).map((a) => {
        const tag = window.classifyNews ? window.classifyNews(a.title || '').tag : 'FIN';
        const time = a.publishedAt ? new Date(a.publishedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';
        return `<div class="wsp-changed-row" style="flex-direction:column;align-items:flex-start;">
          <div style="display:flex;gap:6px;align-items:center;width:100%;">
            <span class="wsp-changed-cat">${esc(tag)}</span>
            <span style="color:var(--text3,#606060);font-size:9px;">${esc(a.source || '')} · ${esc(time)}</span>
          </div>
          <div style="color:var(--text,#e8e8e8);">${esc(a.title)}</div>
        </div>`;
      }).join('');
    }

    container.innerHTML = '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Loading news…</div></div>';
    renderFiltered();
    // 1s poll is cheap — it's just an in-memory reference check against
    // window._lastNewsData, never a network call, so this is only about
    // catching the real fetch (init or the 60s interval) promptly rather
    // than showing a stale "Loading…" state for up to several seconds.
    const pollTimer = setInterval(renderFiltered, 1000);

    return { destroy() { clearInterval(pollTimer); } };
  },
});
