import { registerTool } from '/terminal/workspace/tool-registry.js';
import { getOptionsExpirations, getOptionsChain } from './options-data.js';
import { getValuator } from '/terminal/services/market-data.js';
import { getScannerMockRows, getMockEarningsCalendar } from './options-mock.js';
import { liveTagInline, devCornerBadgeHtml, OPTIONS_DEV_MODE_ALL } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtInt(n) { return n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('en-US'); }
function fmtPct(n) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(1) + '%'; }

// Small curated universe — sequential fetches (one chain call per symbol),
// cached via fetchCached, kept short to bound scan latency/rate-limit impact.
const SCAN_UNIVERSE = ['AAPL', 'NVDA', 'TSLA', 'MSFT', 'AMZN', 'SPY'];

const SCAN_TABS = [
  { id: 'unusual', label: 'Unusual Volume', tier: 'live' },
  { id: 'skew', label: 'Put/Call Skew', tier: 'live' },
  { id: 'earnings', label: 'Earnings', tier: 'live' },
  { id: 'highIvRank', label: 'High IV Rank', tier: 'dev' },
  { id: 'lowIvRank', label: 'Low IV Rank', tier: 'dev' },
  { id: 'gammaSqueeze', label: 'Gamma Squeeze', tier: 'dev' },
  { id: 'blockTrades', label: 'Block Trades', tier: 'dev' },
  { id: 'sweepOrders', label: 'Sweep Orders', tier: 'dev' },
  { id: 'ivExpansion', label: 'IV Expansion', tier: 'dev' },
  { id: 'ivCrush', label: 'IV Crush', tier: 'dev' },
];

async function scanUnusualVolume() {
  const rows = [];
  let failures = 0;
  for (const symbol of SCAN_UNIVERSE) {
    try {
      const expData = await getOptionsExpirations(symbol);
      const expiry = expData?.expirations?.[0];
      if (!expiry) continue;
      const chain = await getOptionsChain(symbol, expiry);
      (chain?.contracts || []).forEach((c) => {
        const ratio = c.openInterest > 0 ? (c.volume || 0) / c.openInterest : null;
        if (ratio != null && ratio > 1.5 && (c.volume || 0) > 50) {
          rows.push({ symbol, strike: c.strike, type: c.type, volume: c.volume, openInterest: c.openInterest, ratio });
        }
      });
    } catch { failures++; }
  }
  if (failures) throw new Error('Scan incomplete: one or more symbols could not be loaded. Please retry.');
  return rows.sort((a, b) => b.ratio - a.ratio).slice(0, 15);
}

async function scanPutCallSkew() {
  const rows = [];
  let failures = 0;
  for (const symbol of SCAN_UNIVERSE) {
    try {
      const expData = await getOptionsExpirations(symbol);
      const expiry = expData?.expirations?.[0];
      if (!expiry) continue;
      const chain = await getOptionsChain(symbol, expiry);
      const contracts = chain?.contracts || [];
      const callVol = contracts.filter((c) => c.type === 'call').reduce((a, c) => a + (c.volume || 0), 0);
      const putVol = contracts.filter((c) => c.type === 'put').reduce((a, c) => a + (c.volume || 0), 0);
      if (callVol + putVol > 0) rows.push({ symbol, callVol, putVol, ratio: callVol ? putVol / callVol : null });
    } catch { failures++; }
  }
  if (failures) throw new Error('Scan incomplete: one or more symbols could not be loaded. Please retry.');
  return rows.sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));
}

async function scanEarnings() {
  if (OPTIONS_DEV_MODE_ALL) return getMockEarningsCalendar(SCAN_UNIVERSE);
  const rows = [];
  let failures = 0;
  const now = Date.now();
  for (const symbol of SCAN_UNIVERSE) {
    try {
      const data = await getValuator(symbol);
      const dateStr = data?.catalysts?.nextEarnings;
      if (!dateStr) continue;
      const daysAway = Math.round((new Date(dateStr + 'T00:00') - now) / 86400000);
      if (daysAway >= 0 && daysAway <= 45) rows.push({ symbol, date: dateStr, daysAway });
    } catch { failures++; }
  }
  if (failures) throw new Error('Scan incomplete: one or more symbols could not be loaded. Please retry.');
  return rows.sort((a, b) => a.daysAway - b.daysAway);
}

function tableFromRows(rows, columns) {
  if (!rows.length) return '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◇</div><div>No matches in the current universe</div></div>';
  const head = columns.map((c) => '<th>' + esc(c.label) + '</th>').join('');
  const body = rows.map((r) => '<tr>' + columns.map((c) => '<td>' + esc(c.render(r)) + '</td>').join('') + '</tr>').join('');
  return '<table class="wsp-snap-table"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
}

registerTool('opt-scanner', {
  label: 'Options Scanner',
  category: 'Options',
  duplicable: true,
  create(container) {
    let cancelled = false;
    let activeTab = 'unusual';
    let generation = 0;

    function shell(bodyHtml, tierBadgeHtml) {
      const tabsHtml = SCAN_TABS.map((t) =>
        '<button class="wsp-movers-tab' + (t.id === activeTab ? ' act' : '') + '" data-tab="' + t.id + '">' + esc(t.label) + '</button>'
      ).join('');
      container.innerHTML = devCornerBadgeHtml() +
        '<div class="wsp-movers-toolbar" style="flex-wrap:wrap;">' + tabsHtml + '</div>' +
        '<div style="padding:2px 8px;">' + (tierBadgeHtml || liveTagInline()) + '</div>' +
        '<div style="flex:1;min-height:0;overflow:auto;">' + bodyHtml + '</div>';
      container.querySelectorAll('[data-tab]').forEach((btn) => btn.addEventListener('click', () => {
        if (btn.dataset.tab === activeTab) return;
        activeTab = btn.dataset.tab;
        renderActiveTab();
      }));
    }

    async function renderLiveScan(loadFn, columns, emptyNote) {
      const requestGeneration = ++generation;
      shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Scanning universe of ' + SCAN_UNIVERSE.length + ' symbols…</div></div>');
      try {
        const rows = await loadFn();
        if (cancelled || requestGeneration !== generation) return;
        shell(tableFromRows(rows, columns));
      } catch (err) {
        if (cancelled || requestGeneration !== generation) return;
        shell('<div class="wsp-placeholder"><div class="wsp-placeholder-icon">!</div><div>' + esc(err?.message || 'Scan failed') + '</div><div class="wsp-placeholder-tag wsp-placeholder-tag-err">ERROR</div></div>');
      }
    }

    function renderDevScan(kind, columns) {
      generation++;
      if (!OPTIONS_DEV_MODE_ALL) return shell('<div class="wsp-placeholder">This scan requires a dedicated data feed.</div>', '<span>UNAVAILABLE</span>');
      const result = getScannerMockRows(kind);
      shell(tableFromRows(result.data, columns));
    }

    function renderActiveTab() {
      if (activeTab === 'unusual') {
        return renderLiveScan(scanUnusualVolume, [
          { label: 'Symbol', render: (r) => r.symbol },
          { label: 'Strike', render: (r) => r.strike },
          { label: 'Type', render: (r) => r.type.toUpperCase() },
          { label: 'Volume', render: (r) => fmtInt(r.volume) },
          { label: 'OI', render: (r) => fmtInt(r.openInterest) },
          { label: 'Vol/OI', render: (r) => r.ratio.toFixed(2) + 'x' },
        ]);
      }
      if (activeTab === 'skew') {
        return renderLiveScan(scanPutCallSkew, [
          { label: 'Symbol', render: (r) => r.symbol },
          { label: 'Call Vol', render: (r) => fmtInt(r.callVol) },
          { label: 'Put Vol', render: (r) => fmtInt(r.putVol) },
          { label: 'Put/Call Ratio', render: (r) => r.ratio != null ? r.ratio.toFixed(2) : '—' },
        ]);
      }
      if (activeTab === 'earnings') {
        return renderLiveScan(scanEarnings, [
          { label: 'Symbol', render: (r) => r.symbol },
          { label: 'Earnings Date', render: (r) => r.date },
          { label: 'Days Away', render: (r) => r.daysAway },
        ], 'No earnings in the next 45 days for this universe');
      }
      if (activeTab === 'highIvRank') return renderDevScan('highIvRank', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'Type', render: (r) => r.type.toUpperCase() }, { label: 'IV Rank', render: (r) => r.ivRank }]);
      if (activeTab === 'lowIvRank') return renderDevScan('lowIvRank', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'Type', render: (r) => r.type.toUpperCase() }, { label: 'IV Rank', render: (r) => r.ivRank }]);
      if (activeTab === 'gammaSqueeze') return renderDevScan('gammaSqueeze', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'Gamma Score', render: (r) => r.gammaScore }, { label: 'Note', render: (r) => r.note }]);
      if (activeTab === 'blockTrades') return renderDevScan('blockTrades', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'Type', render: (r) => r.type.toUpperCase() }, { label: 'Size', render: (r) => fmtInt(r.size) }, { label: 'Premium', render: (r) => '$' + fmtInt(r.premium) }]);
      if (activeTab === 'sweepOrders') return renderDevScan('sweepOrders', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'Exchanges', render: (r) => r.exchanges }, { label: 'Side', render: (r) => r.aggressorSide }, { label: 'Premium', render: (r) => '$' + fmtInt(r.premium) }]);
      if (activeTab === 'ivExpansion') return renderDevScan('ivExpansion', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'IV Δ', render: (r) => '+' + r.ivChangePct + '%' }]);
      if (activeTab === 'ivCrush') return renderDevScan('ivCrush', [{ label: 'Symbol', render: (r) => r.symbol }, { label: 'Strike', render: (r) => r.strike }, { label: 'IV Δ', render: (r) => r.ivChangePct + '%' }]);
    }

    renderActiveTab();

    return { destroy() { cancelled = true; } };
  },
});

