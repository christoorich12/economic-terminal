import { registerTool } from '/terminal/workspace/tool-registry.js';
import { withAsyncState } from '/terminal/workspace/panel-states.js';
import { getOptionsExpirations, getOptionsChain, dteFromExpiry, enrichContractGreeks } from './options-data.js';
import { expectedMove } from './options-math.js';
import { liveTagInline, devCornerBadgeHtml } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtNum(n, d = 2) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(d); }
function fmtInt(n) { return n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('en-US'); }

function computeMaxPain(contracts) {
  if (!contracts.some(c => c.openInterest > 0)) return null;
  const strikes = [...new Set(contracts.map((c) => c.strike))].sort((a, b) => a - b);
  if (!strikes.length) return null;
  let bestStrike = null, bestPain = Infinity;
  for (const K of strikes) {
    let total = 0;
    for (const c of contracts) {
      if (c.type === 'call' && c.strike < K) total += (K - c.strike) * (c.openInterest || 0);
      else if (c.type === 'put' && c.strike > K) total += (c.strike - K) * (c.openInterest || 0);
    }
    if (total < bestPain) { bestPain = total; bestStrike = K; }
  }
  return bestStrike;
}

function computeLargestGammaStrike(contracts, spot, dte) {
  const byStrike = new Map();
  for (const c of contracts) {
    const enriched = enrichContractGreeks(c, spot, dte);
    const g = Math.abs(enriched.gamma || 0) * (c.openInterest || 0);
    byStrike.set(c.strike, (byStrike.get(c.strike) || 0) + g);
  }
  let best = null, bestVal = -Infinity;
  for (const [k, v] of byStrike) if (v > bestVal) { bestVal = v; best = k; }
  return bestVal > 0 ? best : null;
}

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

function statTile(label, value, opts = {}) {
  return '<div class="wsp-opt-stat-tile">' +
    '<span class="wsp-opt-stat-label">' + esc(label) + (opts.badge || '') + '</span>' +
    '<span class="wsp-opt-stat-value' + (opts.cls ? ' ' + opts.cls : '') + '">' + esc(value) + '</span>' +
    '</div>';
}

registerTool('opt-overview', {
  label: 'Options Overview',
  category: 'Options',
  duplicable: true,
  create(container, opts = {}) {
    let cancelled = false;
    let currentSymbol = opts.symbol || 'SPY';

    async function load() {
      const symbol = currentSymbol;
      const expData = await getOptionsExpirations(symbol);
      const nearestExpiry = expData?.expirations?.[0];
      if (!nearestExpiry) return null;
      const chain = await getOptionsChain(symbol, nearestExpiry);
      const contracts = chain?.contracts || [];
      const spot = chain?.underlying;
      const dte = dteFromExpiry(nearestExpiry);
      return { symbol, nearestExpiry, contracts, spot, dte };
    }

    function render({ symbol, nearestExpiry, contracts, spot, dte }) {
      if (!contracts.length || !spot) return false;

      const atmIv = nearestAtmIv(contracts, spot);
      const move = atmIv != null ? expectedMove(spot, atmIv, dte) : null;
      const callVol = contracts.filter((c) => c.type === 'call').reduce((a, c) => a + (c.volume || 0), 0);
      const putVol = contracts.filter((c) => c.type === 'put').reduce((a, c) => a + (c.volume || 0), 0);
      const callOi = contracts.filter((c) => c.type === 'call').reduce((a, c) => a + (c.openInterest || 0), 0);
      const putOi = contracts.filter((c) => c.type === 'put').reduce((a, c) => a + (c.openInterest || 0), 0);
      const totalVol = callVol + putVol;
      const maxPain = computeMaxPain(contracts);
      const largestGammaStrike = computeLargestGammaStrike(contracts, spot, dte);
      const opex = window.generateOpex ? window.generateOpex(1)[0] : null;
      const opexCountdown = opex ? Math.max(0, Math.round((opex.d - new Date()) / 86400000)) + 'd' : '—';

      container.innerHTML = devCornerBadgeHtml() +
        '<div style="padding:4px 8px;font-size:9px;color:var(--text3,#606060);">' + esc(symbol) + ' · Spot ' + fmtNum(spot) + ' · Nearest expiry ' + esc(nearestExpiry) + liveTagInline() + '</div>' +
        '<div class="wsp-opt-stat-grid">' +
          statTile('ATM IV', atmIv != null ? (atmIv * 100).toFixed(1) + '%' : '—') +
          statTile('IV Rank', 'Unavailable') +
          statTile('IV Percentile', 'Unavailable') +
          statTile('Expected Move (1σ)', move ? '±' + fmtNum(move.oneSigma) : '—') +
          statTile('Put/Call Ratio (Vol)', callVol ? fmtNum(putVol / callVol) : '—') +
          statTile('Total OI', fmtInt(callOi + putOi)) +
          statTile('Call OI', fmtInt(callOi), { cls: 'p' }) +
          statTile('Put OI', fmtInt(putOi), { cls: 'n' }) +
          statTile('Volume', fmtInt(totalVol)) +
          statTile('Largest Gamma Strike', largestGammaStrike != null ? fmtNum(largestGammaStrike, 0) : '—') +
          statTile('Call Wall', 'Unavailable') +
          statTile('Put Wall', 'Unavailable') +
          statTile('Gamma Flip', 'Unavailable') +
          statTile('Max Pain', maxPain != null ? fmtNum(maxPain, 0) : '—') +
          statTile('Dealer Bias', 'Unavailable') +
          statTile('Next Expiration', nearestExpiry || '—') +
          statTile('OPEX Countdown', opexCountdown) +
        '</div>';
      return true;
    }

    withAsyncState(container, load, (data) => data && render(data), { emptyLabel: 'No options data available for this symbol/expiry' });

    const unsub = opts.onSymbolChange?.((sym) => {
      currentSymbol = sym;
      if (!cancelled) withAsyncState(container, load, (data) => data && render(data), { emptyLabel: 'No options data available for this symbol/expiry' });
    }) || (() => {});

    return { destroy() { cancelled = true; unsub(); } };
  },
});

