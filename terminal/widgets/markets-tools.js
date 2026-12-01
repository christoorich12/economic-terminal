import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderUnavailable, withAsyncState } from '/terminal/workspace/panel-states.js';
import { getQuotes, getCandles, getSectors, getMovers } from '/terminal/services/market-data.js';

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
function fmtVol(n) {
  if (!n || !isFinite(n)) return '—';
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K';
  return String(Math.round(n));
}
function clsFor(n) {
  return n > 0 ? 'p' : n < 0 ? 'n' : 'gry';
}
function closesFromCandles(data) {
  const candles = data?.candles;
  if (!Array.isArray(candles) || !candles.length) return null;
  return [...candles].sort((a, b) => a.t - b.t).map((c) => c.c).filter((v) => typeof v === 'number');
}
function periodReturn(closes, days) {
  if (!closes || closes.length < days + 1) return null;
  const start = closes[closes.length - 1 - days];
  const end = closes[closes.length - 1];
  if (!start) return null;
  return ((end - start) / start) * 100;
}

// ── A. Market Overview ──────────────────────────────────────────────────────

const OVERVIEW_SYMBOLS = [
  { sym: '^GSPC', label: 'SPX' }, { sym: 'QQQ', label: 'NDX' }, { sym: '^DJI', label: 'DJI' },
  { sym: '^RUT', label: 'RTY' }, { sym: '^VIX', label: 'VIX' }, { sym: 'DX-Y.NYB', label: 'DXY' },
  { sym: 'BTC-USD', label: 'BTC' }, { sym: 'GC=F', label: 'GOLD' }, { sym: 'CL=F', label: 'OIL' },
];
const YIELD_SYMBOLS = [
  { sym: '^IRX', label: '3M' }, { sym: '^FVX', label: '5Y' }, { sym: '^TNX', label: '10Y' }, { sym: '^TYX', label: '30Y' },
];

registerTool('mkts-overview', {
  label: 'Market Overview',
  category: 'Markets',
  duplicable: true,
  create(container) {
    const allSymbols = [...OVERVIEW_SYMBOLS.map((s) => s.sym), ...YIELD_SYMBOLS.map((s) => s.sym)];
    withAsyncState(container, () => getQuotes(allSymbols.join(',')), (data) => {
      const quotes = data?.quotes;
      if (!quotes || !quotes.length) return false;
      const qMap = new Map(quotes.map((q) => [q.symbol, q]));
      const row = ({ sym, label }) => {
        const q = qMap.get(sym);
        return `<tr><td class="wsp-snap-sym">${esc(label)}</td><td class="wsp-snap-num">${q ? fmtPrice(q.price) : '—'}</td><td class="wsp-snap-num ${q ? clsFor(q.change) : 'gry'}">${q ? fmtPct(q.changePercent) : '—'}</td></tr>`;
      };
      container.innerHTML =
        '<table class="wsp-snap-table"><thead><tr><th>Instrument</th><th>Last</th><th>Chg%</th></tr></thead><tbody>' +
        OVERVIEW_SYMBOLS.map(row).join('') +
        '<tr><td colspan="3" style="color:var(--cyan,#00bcd4);font-size:9px;padding-top:6px;border-bottom:none;">TREASURY YIELDS</td></tr>' +
        YIELD_SYMBOLS.map(row).join('') +
        '</tbody></table>' +
        '<div class="wsp-regime-caption">Global (non-US) indices and futures are not shown — no verified backend symbol set exists for them yet.</div>';
      return true;
    }, { emptyLabel: 'No quote data available' });
    return { destroy() {} };
  },
});

// ── B. Sector & Industry Performance ────────────────────────────────────────

registerTool('mkts-sector-industry', {
  label: 'Sector & Industry Performance',
  category: 'Markets',
  duplicable: true,
  create(container) {
    let heatmap = false;
    let lastSectors = null;

    function render() {
      if (!lastSectors) return;
      if (heatmap) {
        container.innerHTML = '<div class="wsp-heatmap">' + lastSectors.map((s) => {
          const c = s.changePercent ?? 0;
          const intensity = Math.min(1, Math.abs(c) / 2);
          const bg = c >= 0 ? `rgba(0,230,118,${0.15 + intensity * 0.5})` : `rgba(255,51,51,${0.15 + intensity * 0.5})`;
          return `<div class="wsp-heatmap-cell" style="background:${bg};"><div class="wsp-heatmap-name">${esc(s.sector)}</div><div class="wsp-heatmap-pct">${fmtPct(c)}</div></div>`;
        }).join('') + '</div>' + toolbarHtml();
      } else {
        container.innerHTML = '<table class="wsp-snap-table"><thead><tr><th>Sector</th><th>Day</th><th>1W</th><th>1M</th><th>vs SPX</th></tr></thead><tbody>' +
          lastSectors.map((s) => `<tr><td class="wsp-snap-sym">${esc(s.sector)}</td><td class="wsp-snap-num ${clsFor(s.changePercent)}">${fmtPct(s.changePercent)}</td><td class="wsp-snap-num ${clsFor(s.week)}">${s.week != null ? fmtPct(s.week) : '—'}</td><td class="wsp-snap-num ${clsFor(s.month)}">${s.month != null ? fmtPct(s.month) : '—'}</td><td class="wsp-snap-num ${clsFor(s.rs)}">${s.rs != null ? fmtPct(s.rs) : '—'}</td></tr>`).join('') +
          '</tbody></table>' + toolbarHtml() +
          '<div class="wsp-regime-caption">Industry-level breakdown is not available — the backend only provides one ETF per GICS sector.</div>';
      }
      container.querySelector('[data-act="toggle-heatmap"]')?.addEventListener('click', () => { heatmap = !heatmap; render(); });
    }
    function toolbarHtml() {
      return `<div style="padding:4px 8px;"><button class="wsp-placeholder-retry" data-act="toggle-heatmap">${heatmap ? 'Table Mode' : 'Heatmap Mode'}</button></div>`;
    }

    withAsyncState(container, async () => {
      const [sectorsData, spxCandles] = await Promise.all([getSectors(), getCandles('^GSPC', '1D')]);
      const sectors = sectorsData?.sectors || [];
      const spxCloses = closesFromCandles(spxCandles);
      const spxWeek = periodReturn(spxCloses, 5);
      const spxMonth = periodReturn(spxCloses, 20);
      const enriched = await Promise.all(sectors.map(async (s) => {
        const cd = await getCandles(s.etf, '1D').catch(() => null);
        const closes = closesFromCandles(cd);
        const week = periodReturn(closes, 5);
        const month = periodReturn(closes, 20);
        const rs = week != null && spxWeek != null ? week - spxWeek : null;
        return { ...s, week, month, rs };
      }));
      return enriched;
    }, (enriched) => {
      if (!enriched.length) return false;
      lastSectors = enriched;
      render();
      return true;
    }, { emptyLabel: 'No sector data available' });

    return { destroy() {} };
  },
});

// ── C. Top Movers (rich, with filters) ──────────────────────────────────────

registerTool('mkts-top-movers', {
  label: 'Top Movers',
  category: 'Markets',
  duplicable: true,
  create(container) {
    let data = null;
    let tab = 'gainers';
    let minPrice = 0, minVolume = 0;

    function filtered(list) {
      return (list || []).filter((s) => (s.price ?? 0) >= minPrice && (s.volume ?? 0) >= minVolume);
    }

    function render() {
      if (!data) return;
      const list = filtered(data[tab] || []);
      const tabs = ['gainers', 'losers', 'actives', 'unusual'];
      container.innerHTML =
        `<div class="wsp-movers-toolbar">
          ${tabs.map((t) => `<button class="wsp-movers-tab${t === tab ? ' act' : ''}" data-tab="${t}">${t.toUpperCase()}</button>`).join('')}
          <span style="margin-left:auto;font-size:9px;color:var(--text3,#606060);">Filters: price ≥ <input type="number" class="wsp-movers-input" id="mv-minprice" value="${minPrice}" min="0" style="width:44px;"> vol ≥ <input type="number" class="wsp-movers-input" id="mv-minvol" value="${minVolume}" min="0" style="width:60px;"></span>
        </div>
        <div style="font-size:9px;color:var(--text3,#606060);padding:2px 8px;">Sector / exchange / market-cap filters not shown — those fields aren't in the movers response.</div>` +
        (list.length
          ? '<table class="wsp-snap-table"><thead><tr><th>Sym</th><th>Price</th><th>Chg%</th><th>Vol</th></tr></thead><tbody>' +
            list.map((s) => `<tr><td class="wsp-snap-sym">${esc(s.symbol)}</td><td class="wsp-snap-num">${fmtPrice(s.price)}</td><td class="wsp-snap-num ${clsFor(s.changePercent)}">${fmtPct(s.changePercent)}</td><td class="wsp-snap-num">${fmtVol(s.volume)}</td></tr>`).join('') +
            '</tbody></table>'
          : '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>No movers match these filters</div><div class="wsp-placeholder-tag">NO DATA</div></div>');

      container.querySelectorAll('.wsp-movers-tab').forEach((btn) => btn.addEventListener('click', () => { tab = btn.dataset.tab; render(); }));
      container.querySelector('#mv-minprice')?.addEventListener('change', (e) => { minPrice = Number(e.target.value) || 0; render(); });
      container.querySelector('#mv-minvol')?.addEventListener('change', (e) => { minVolume = Number(e.target.value) || 0; render(); });
    }

    withAsyncState(container, () => getMovers(), (d) => {
      const hasAny = (d?.gainers?.length || d?.losers?.length || d?.actives?.length || d?.unusual?.length);
      if (!hasAny) return false;
      data = d;
      render();
      return true;
    }, { emptyLabel: 'Movers data unavailable from provider (see console for diagnostics)' });

    return { destroy() {} };
  },
});

// ── D. Relative Strength ────────────────────────────────────────────────────

registerTool('mkts-relative-strength', {
  label: 'Relative Strength',
  category: 'Analytics',
  duplicable: true,
  create(container) {
    let symA = 'QQQ', symB = '^GSPC';

    async function load() {
      const [ca, cb] = await Promise.all([getCandles(symA, '1D'), getCandles(symB, '1D')]);
      return { closesA: closesFromCandles(ca), closesB: closesFromCandles(cb) };
    }

    function render({ closesA, closesB }) {
      const windows = [{ label: '1W', days: 5 }, { label: '1M', days: 20 }];
      const rows = windows.map(({ label, days }) => {
        const ra = periodReturn(closesA, days);
        const rb = periodReturn(closesB, days);
        const rel = ra != null && rb != null ? ra - rb : null;
        return `<tr><td class="wsp-snap-sym">${esc(label)}</td><td class="wsp-snap-num ${clsFor(ra)}">${ra != null ? fmtPct(ra) : '—'}</td><td class="wsp-snap-num ${clsFor(rb)}">${rb != null ? fmtPct(rb) : '—'}</td><td class="wsp-snap-num ${clsFor(rel)}">${rel != null ? fmtPct(rel) : '—'}</td></tr>`;
      }).join('');
      container.innerHTML =
        `<div style="display:flex;gap:6px;padding:6px 8px;align-items:center;font-size:10px;">
          <input class="wsp-movers-input" id="rs-a" value="${esc(symA)}" style="width:70px;">vs<input class="wsp-movers-input" id="rs-b" value="${esc(symB)}" style="width:70px;">
          <button class="wsp-placeholder-retry" id="rs-go">Compare</button>
        </div>
        <table class="wsp-snap-table"><thead><tr><th>Window</th><th id="rs-a-lbl">${esc(symA)}</th><th id="rs-b-lbl">${esc(symB)}</th><th>Rel.</th></tr></thead><tbody>${rows}</tbody></table>`;
      container.querySelector('#rs-go')?.addEventListener('click', () => {
        symA = container.querySelector('#rs-a').value.trim().toUpperCase() || symA;
        symB = container.querySelector('#rs-b').value.trim().toUpperCase() || symB;
        withAsyncState(container, load, (d) => { render(d); return true; }, { emptyLabel: 'No comparison data available' });
      });
    }

    withAsyncState(container, load, (d) => { render(d); return true; }, { emptyLabel: 'No comparison data available' });
    return { destroy() {} };
  },
});

// ── E. Breadth & Internals ──────────────────────────────────────────────────

registerTool('mkts-breadth', {
  label: 'Breadth & Internals',
  category: 'Analytics',
  duplicable: true,
  create(container) {
    renderUnavailable(container, 'Breadth & Internals', 'Advance/decline, TICK, TRIN, and %-above-moving-average data require a market-internals feed that is not yet connected to the backend.');
    return { destroy() {} };
  },
});

// ── F. Scanner Launcher ──────────────────────────────────────────────────────

const SCANNERS = ['Equity Scanner', 'Options Scanner', 'Bond Scanner', 'Cross-Asset Scanner', 'Macro Scanner'];

registerTool('mkts-scanner-launcher', {
  label: 'Scanners',
  category: 'Markets',
  duplicable: true,
  create(container) {
    container.innerHTML = SCANNERS.map((s) =>
      `<div class="wsp-changed-row"><span class="wsp-changed-name">${esc(s)}</span><span class="wsp-changed-cat" style="color:var(--text3,#606060);border-color:var(--text3,#606060);">PLANNED</span></div>`
    ).join('') + '<div class="wsp-regime-caption">Full scanner system is planned for a later phase.</div>';
    return { destroy() {} };
  },
});
