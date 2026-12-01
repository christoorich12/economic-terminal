import { registerTool } from '/terminal/workspace/tool-registry.js';
import { withAsyncState } from '/terminal/workspace/panel-states.js';
import { getChainAcrossExpirations } from './options-data.js';
import { getCandles } from '/terminal/services/market-data.js';
import { getMockCandles } from './options-mock.js';
import { expectedMove, impliedRange, probabilityOfTouch, DEFAULT_RATE } from './options-math.js';
import { liveTagInline, devCornerBadgeHtml, OPTIONS_DEV_MODE_ALL } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtPrice(n) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(2); }
function fmtPct(n) { return n == null || !isFinite(n) ? '—' : (n * 100).toFixed(1) + '%'; }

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

function historicalRangeAndMove(closes, lookbackDays) {
  if (!closes || closes.length < 2) return { range: null, move: null };
  const window = closes.slice(-Math.max(2, Math.round(lookbackDays)));
  const high = Math.max(...window);
  const low = Math.min(...window);
  const move = window[window.length - 1] - window[0];
  return { range: { low, high }, move };
}

registerTool('opt-expected-move', {
  label: 'Expected Move',
  category: 'Options',
  duplicable: true,
  create(container, opts = {}) {
    let cancelled = false;
    let currentSymbol = opts.symbol || 'SPY';

    async function load() {
      const symbol = currentSymbol;
      const [expiries, candleData] = await Promise.all([
        getChainAcrossExpirations(symbol, 6),
        OPTIONS_DEV_MODE_ALL ? Promise.resolve(getMockCandles(symbol)) : getCandles(symbol, '1D').catch(() => null),
      ]);
      const closes = closesFromCandles(candleData);
      return { symbol, expiries, closes };
    }

    function render({ symbol, expiries, closes }) {
      const rows = expiries.filter((e) => e.contracts.length && e.underlying).map((e) => {
        const spot = e.underlying;
        const atmIv = nearestAtmIv(e.contracts, spot);
        if (atmIv == null) return null;
        const T = Math.max(e.dte, 0) / 365;
        const move = expectedMove(spot, atmIv, e.dte);
        const range = impliedRange(spot, atmIv, e.dte);
        const touchProb = probabilityOfTouch(spot, range.high1, T, DEFAULT_RATE, atmIv);
        const { range: histRange, move: histMove } = historicalRangeAndMove(closes, e.dte);
        const vsActual = histMove != null
          ? (Math.abs(histMove) <= move.oneSigma ? 'Within 1σ' : 'Exceeded 1σ') + ' (' + (Math.abs(histMove) - move.oneSigma >= 0 ? '+' : '') + fmtPrice(Math.abs(histMove) - move.oneSigma) + ')'
          : null;

        return '<tr>' +
          '<td class="wsp-opt-strike">' + esc(e.expiry) + '</td>' +
          '<td>' + Math.round(e.dte) + '</td>' +
          '<td>' + fmtPrice(move.oneSigma) + '</td>' +
          '<td>' + fmtPrice(move.twoSigma) + '</td>' +
          '<td title="Probability of touching the 1σ boundary before expiry (reflection-principle approximation)">' + fmtPct(touchProb) + '</td>' +
          '<td>' + fmtPrice(range.low1) + ' – ' + fmtPrice(range.high1) + '</td>' +
          '<td>' + (histRange ? fmtPrice(histRange.low) + ' – ' + fmtPrice(histRange.high) : '—') + '</td>' +
          '<td>' + (histMove != null ? (histMove >= 0 ? '+' : '') + fmtPrice(histMove) : '—') + '</td>' +
          '<td class="' + (vsActual && vsActual.startsWith('Within') ? 'p' : vsActual ? 'n' : '') + '" title="Realized move over a trailing window of the same length as DTE, compared against this expiry\'s current 1σ expected move">' + (vsActual || '—') + '</td>' +
          '</tr>';
      }).filter(Boolean);

      if (!rows.length) return false;

      container.innerHTML = devCornerBadgeHtml() +
        '<div style="padding:4px 8px;font-size:9px;color:var(--text3,#606060);">' + esc(symbol) + liveTagInline() + '</div>' +
        '<div style="overflow:auto;flex:1;">' +
        '<table class="wsp-opt-chain-table"><thead><tr>' +
          '<th>Expiry</th><th>DTE</th><th>Exp. Move (1σ)</th><th>2σ</th><th>Prob. Touch</th><th>Implied Range</th><th>Historical Range</th><th>Realized Move</th>' +
          '<th title="Realized move over a trailing window of the same length as DTE, compared against this expiry\'s current 1σ expected move">Exp. vs Historical</th>' +
        '</tr></thead><tbody>' + rows.join('') + '</tbody></table>' +
        '</div>';
      return true;
    }

    withAsyncState(container, load, (data) => render(data), { emptyLabel: 'No expected-move data available' });

    const unsub = opts.onSymbolChange?.((sym) => {
      currentSymbol = sym;
      if (!cancelled) withAsyncState(container, load, (data) => render(data), { emptyLabel: 'No expected-move data available' });
    }) || (() => {});

    return { destroy() { cancelled = true; unsub(); } };
  },
});
