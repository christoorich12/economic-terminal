import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderError } from '/terminal/workspace/panel-states.js';
import { getOptionsExpirations, getOptionsChain, dteFromExpiry } from './options-data.js';
import { bsPrice, DEFAULT_RATE } from './options-math.js';
import { liveTagInline, devCornerBadgeHtml } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtPrice(n) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(2); }

function midPrice(c) { return c ? ((c.bid || 0) + (c.ask || 0)) / 2 || c.last || 0 : 0; }
function nearestStrike(contracts, type, target) {
  const list = contracts.filter((c) => c.type === type);
  if (!list.length) return null;
  return list.reduce((best, c) => (Math.abs(c.strike - target) < Math.abs(best.strike - target) ? c : best), list[0]);
}
function findContract(contracts, strike, type) {
  return contracts.find((c) => c.strike === strike && c.type === type) || null;
}

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false, animation: false,
  plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0d0d0d', borderColor: '#333', borderWidth: 1, titleColor: '#ff8c00', bodyColor: '#999', padding: 6 } },
  scales: {
    x: { grid: { color: 'rgba(255,140,0,0.07)' }, ticks: { color: '#555', font: { size: 8 } } },
    y: { grid: { color: 'rgba(255,140,0,0.07)' }, ticks: { color: '#555', font: { size: 8 } } },
  },
};

// Each builder receives (spot, contracts, atmStrike, step) and returns an
// array of legs: { type:'call'|'put'|'stock', strike, premium, qty, action,
// remainingDte? } — remainingDte is only set for a leg that still has time
// value at the settlement date being graphed (Calendar's back leg).
const STRATEGIES = {
  longCall: {
    label: 'Long Call',
    build: (spot, contracts, atm) => {
      const c = findContract(contracts, atm, 'call');
      return [{ type: 'call', strike: atm, premium: midPrice(c), qty: 1, action: 'buy' }];
    },
  },
  longPut: {
    label: 'Long Put',
    build: (spot, contracts, atm) => {
      const p = findContract(contracts, atm, 'put');
      return [{ type: 'put', strike: atm, premium: midPrice(p), qty: 1, action: 'buy' }];
    },
  },
  coveredCall: {
    label: 'Covered Call',
    build: (spot, contracts, atm, step) => {
      const otmCall = nearestStrike(contracts, 'call', spot + step * 2);
      return [
        { type: 'stock', strike: null, premium: spot, qty: 100, action: 'buy' },
        { type: 'call', strike: otmCall?.strike ?? atm + step * 2, premium: midPrice(otmCall), qty: 1, action: 'sell' },
      ];
    },
  },
  straddle: {
    label: 'Straddle',
    build: (spot, contracts, atm) => {
      const c = findContract(contracts, atm, 'call'), p = findContract(contracts, atm, 'put');
      return [
        { type: 'call', strike: atm, premium: midPrice(c), qty: 1, action: 'buy' },
        { type: 'put', strike: atm, premium: midPrice(p), qty: 1, action: 'buy' },
      ];
    },
  },
  strangle: {
    label: 'Strangle',
    build: (spot, contracts, atm, step) => {
      const otmCall = nearestStrike(contracts, 'call', spot + step * 2);
      const otmPut = nearestStrike(contracts, 'put', spot - step * 2);
      return [
        { type: 'call', strike: otmCall?.strike ?? atm + step * 2, premium: midPrice(otmCall), qty: 1, action: 'buy' },
        { type: 'put', strike: otmPut?.strike ?? atm - step * 2, premium: midPrice(otmPut), qty: 1, action: 'buy' },
      ];
    },
  },
  ironCondor: {
    label: 'Iron Condor',
    build: (spot, contracts, atm, step) => {
      const sellPut = nearestStrike(contracts, 'put', spot - step * 2);
      const buyPut = nearestStrike(contracts, 'put', spot - step * 4);
      const sellCall = nearestStrike(contracts, 'call', spot + step * 2);
      const buyCall = nearestStrike(contracts, 'call', spot + step * 4);
      return [
        { type: 'put', strike: buyPut?.strike ?? atm - step * 4, premium: midPrice(buyPut), qty: 1, action: 'buy' },
        { type: 'put', strike: sellPut?.strike ?? atm - step * 2, premium: midPrice(sellPut), qty: 1, action: 'sell' },
        { type: 'call', strike: sellCall?.strike ?? atm + step * 2, premium: midPrice(sellCall), qty: 1, action: 'sell' },
        { type: 'call', strike: buyCall?.strike ?? atm + step * 4, premium: midPrice(buyCall), qty: 1, action: 'buy' },
      ];
    },
  },
  butterfly: {
    label: 'Butterfly',
    build: (spot, contracts, atm, step) => {
      const lower = nearestStrike(contracts, 'call', spot - step * 2);
      const upper = nearestStrike(contracts, 'call', spot + step * 2);
      const atmC = findContract(contracts, atm, 'call');
      return [
        { type: 'call', strike: lower?.strike ?? atm - step * 2, premium: midPrice(lower), qty: 1, action: 'buy' },
        { type: 'call', strike: atm, premium: midPrice(atmC), qty: 2, action: 'sell' },
        { type: 'call', strike: upper?.strike ?? atm + step * 2, premium: midPrice(upper), qty: 1, action: 'buy' },
      ];
    },
  },
  calendar: {
    label: 'Calendar',
    build: (spot, contracts, atm, step, nearDte, farDte, farIv) => {
      const nearCall = findContract(contracts, atm, 'call');
      return [
        { type: 'call', strike: atm, premium: midPrice(nearCall), qty: 1, action: 'sell' },
        // Back leg still has (farDte - nearDte) days of time value remaining
        // when the front leg expires — priced via Black-Scholes, not treated
        // as already at intrinsic value like the other strategies' legs.
        { type: 'call', strike: atm, premium: midPrice(nearCall) * 1.4, qty: 1, action: 'buy', remainingDte: Math.max(1, farDte - nearDte), iv: farIv },
      ];
    },
  },
};

function legValueAt(leg, ST) {
  if (leg.type === 'stock') return ST;
  if (leg.remainingDte != null) {
    return bsPrice(ST, leg.strike, leg.remainingDte / 365, DEFAULT_RATE, leg.iv ?? 0.3, leg.type);
  }
  if (leg.type === 'call') return Math.max(0, ST - leg.strike);
  return Math.max(0, leg.strike - ST);
}

// Options are quoted per-share but trade in 100-share contracts; the stock
// leg's qty is already a real share count (100 for a standard covered call).
// Applying the ×100 contract multiplier a second time to the stock leg would
// silently 100x its dollar contribution — keep the multiplier scoped to
// option legs only.
function payoffAt(legs, ST) {
  return legs.reduce((total, leg) => {
    const sign = leg.action === 'buy' ? 1 : -1;
    const value = legValueAt(leg, ST);
    const contractMultiplier = leg.type === 'stock' ? 1 : 100;
    return total + sign * (value - leg.premium) * (leg.qty || 1) * contractMultiplier;
  }, 0);
}

registerTool('opt-strategy-builder', {
  label: 'Strategy Builder',
  category: 'Options',
  duplicable: true,
  create(container, opts = {}) {
    let cancelled = false;
    let currentSymbol = opts.symbol || 'SPY';
    let strategyId = 'longCall';
    let spot = null, atm = null, step = 5, contracts = [], nearDte = 30, chartInstance = null;

    function render() {
      const strat = STRATEGIES[strategyId];
      const legs = strat.build(spot, contracts, atm, step, nearDte, nearDte + 30, 0.3);

      const lowBound = spot * 0.8, highBound = spot * 1.2;
      const points = [];
      for (let i = 0; i <= 60; i++) {
        const ST = lowBound + ((highBound - lowBound) * i) / 60;
        points.push({ x: ST, y: payoffAt(legs, ST) }); // payoffAt already applies the per-contract multiplier
      }
      // Strategies whose payoff plateaus near zero beyond their outer strikes
      // (e.g. a butterfly whose wing cost happens to net to almost exactly
      // zero) leave that flat region sitting at floating-point-residual
      // magnitude (~1e-13) around true zero, which flips sign randomly from
      // one grid point to the next — a real numerical crossing, but noise
      // financially. Round to cent precision before sign-testing so the
      // whole plateau reads as a uniform $0.00 instead of oscillating.
      const cents = (v) => Math.round(v * 100) / 100;
      const breakeven = [];
      for (let i = 1; i < points.length; i++) {
        const yPrev = cents(points[i - 1].y), yCur = cents(points[i].y);
        if (yPrev === 0 || yCur === 0) continue;
        if ((yPrev < 0) !== (yCur < 0)) {
          const t = -points[i - 1].y / (points[i].y - points[i - 1].y);
          breakeven.push(points[i - 1].x + t * (points[i].x - points[i - 1].x));
        }
      }
      const maxProfit = Math.max(...points.map((p) => p.y));
      const maxLoss = Math.min(...points.map((p) => p.y));

      const stratButtons = Object.entries(STRATEGIES).map(([id, s]) =>
        '<button class="wsp-movers-tab' + (id === strategyId ? ' act' : '') + '" data-strat="' + id + '">' + esc(s.label) + '</button>'
      ).join('');

      const legRows = legs.map((l) =>
        '<div style="font-size:9px;color:var(--text2,#909090);">' + l.action.toUpperCase() + ' ' + (l.qty || 1) + ' ' + esc(l.type) +
        (l.strike ? ' @' + l.strike : '') + ' premium ' + fmtPrice(l.premium) + '</div>'
      ).join('');

      container.innerHTML = devCornerBadgeHtml() +
        '<div class="wsp-movers-toolbar" style="flex-wrap:wrap;">' + stratButtons + liveTagInline() + '</div>' +
        '<div class="wsp-opt-stat-grid">' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">Max Profit</span><span class="wsp-opt-stat-value p">' + (isFinite(maxProfit) ? '$' + fmtPrice(maxProfit) : 'Unlimited') + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">Max Loss</span><span class="wsp-opt-stat-value n">$' + fmtPrice(maxLoss) + '</span></div>' +
          '<div class="wsp-opt-stat-tile"><span class="wsp-opt-stat-label">Breakeven(s)</span><span class="wsp-opt-stat-value">' + (breakeven.length ? breakeven.map((b) => fmtPrice(b)).join(', ') : '—') + '</span></div>' +
        '</div>' +
        '<div style="padding:4px 8px;">' + legRows + '</div>' +
        '<div style="height:220px;padding:0 8px;"><canvas id="opt-strategy-canvas"></canvas></div>';

      chartInstance?.destroy?.();
      const ctx = container.querySelector('#opt-strategy-canvas');
      chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: points.map((p) => p.x.toFixed(0)),
          datasets: [{
            data: points.map((p) => p.y), borderColor: 'var(--orange, #ff8c00)', pointRadius: 0, tension: 0, fill: { target: { value: 0 }, above: 'rgba(0,230,118,0.12)', below: 'rgba(255,51,51,0.12)' },
          }],
        },
        options: { ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, tooltip: { ...CHART_OPTS.plugins.tooltip, callbacks: { label: (i) => 'P/L $' + i.parsed.y.toFixed(0) } } } },
      });

      container.querySelectorAll('[data-strat]').forEach((btn) => btn.addEventListener('click', () => {
        strategyId = btn.dataset.strat;
        render();
      }));
    }

    async function init() {
      container.innerHTML = '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Loading chain…</div></div>';
      try {
        const expData = await getOptionsExpirations(currentSymbol);
        const nearestExpiry = expData?.expirations?.[0];
        if (!nearestExpiry) return renderError(container, 'No expirations available for ' + currentSymbol, { retry: init });
        const chain = await getOptionsChain(currentSymbol, nearestExpiry);
        if (cancelled) return;
        spot = chain?.underlying;
        contracts = chain?.contracts || [];
        nearDte = dteFromExpiry(nearestExpiry);
        if (!spot || !contracts.length) return renderError(container, 'No chain data for this symbol', { retry: init });
        const strikes = [...new Set(contracts.map((c) => c.strike))].sort((a, b) => a - b);
        step = strikes.length > 1 ? Math.abs(strikes[1] - strikes[0]) : 5;
        atm = nearestStrike(contracts, 'call', spot)?.strike ?? Math.round(spot);
        render();
      } catch (err) {
        renderError(container, err?.message || 'Failed to load chain', { retry: init });
      }
    }
    init();

    const unsub = opts.onSymbolChange?.((sym) => { currentSymbol = sym; if (!cancelled) init(); }) || (() => {});

    return { destroy() { cancelled = true; unsub(); chartInstance?.destroy?.(); } };
  },
});
