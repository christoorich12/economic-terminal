import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderError, renderEmpty } from '/terminal/workspace/panel-states.js';
import { getOptionsExpirations, getOptionsChain, dteFromExpiry, enrichContractGreeks } from './options-data.js';
import { liveTagInline, devCornerBadgeHtml } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtGreek(n, d = 4) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(d); }

const GREEK_DEFS = [
  { key: 'delta', label: 'Delta', d: 4, note: 'Change in option price per $1 move in the underlying.' },
  { key: 'gamma', label: 'Gamma', d: 5, note: 'Change in delta per $1 move in the underlying.' },
  { key: 'vega', label: 'Vega', d: 4, note: 'Change in option price per 1-point change in implied volatility.' },
  { key: 'theta', label: 'Theta', d: 4, note: 'Change in option price per day (time decay), all else equal.' },
  { key: 'charm', label: 'Charm', d: 6, note: 'Change in delta per day — "delta decay".' },
  { key: 'vanna', label: 'Vanna', d: 5, note: 'Change in delta per 1-point change in implied volatility.' },
  { key: 'vomma', label: 'Vomma', d: 5, note: 'Change in vega per 1-point change in implied volatility ("volga").' },
  { key: 'color', label: 'Color', d: 6, note: 'Change in gamma per day — "gamma decay".' },
  { key: 'speed', label: 'Speed', d: 7, note: 'Change in gamma per $1 move in the underlying.' },
  { key: 'zomma', label: 'Zomma', d: 5, note: 'Change in gamma per 1-point change in implied volatility.' },
];

registerTool('opt-greeks', {
  label: 'Greeks Dashboard',
  category: 'Options',
  duplicable: true,
  create(container, opts = {}) {
    let cancelled = false;
    let currentSymbol = opts.symbol || 'SPY';
    let expirations = [];
    let contracts = [];
    let spot = null;
    let dte = 0;
    let selExpiry = null, selStrike = null, selType = 'call';

    function renderToolbarAndGrid() {
      const strikes = [...new Set(contracts.map((c) => c.strike))].sort((a, b) => a - b);
      const contract = contracts.find((c) => c.strike === selStrike && c.type === selType);

      const expOptions = expirations.map((e) => '<option value="' + esc(e) + '"' + (e === selExpiry ? ' selected' : '') + '>' + esc(e) + '</option>').join('');
      const strikeOptions = strikes.map((k) => '<option value="' + k + '"' + (k === selStrike ? ' selected' : '') + '>' + k + '</option>').join('');

      const greekTiles = GREEK_DEFS.map((g) => {
        const val = contract ? fmtGreek(contract[g.key], g.d) : '—';
        return '<div class="wsp-opt-greek-tile" title="' + esc(g.note) + '">' +
          '<span class="wsp-opt-stat-label">' + esc(g.label) + '</span>' +
          '<span class="wsp-opt-stat-value">' + val + '</span>' +
          '</div>';
      }).join('');

      container.innerHTML = devCornerBadgeHtml() +
        '<div style="display:flex;align-items:center;gap:6px;padding:4px 8px;border-bottom:1px solid var(--border,#2a2a2a);flex-wrap:wrap;">' +
          '<select class="wsp-movers-input" id="opt-greeks-expiry">' + expOptions + '</select>' +
          '<select class="wsp-movers-input" id="opt-greeks-strike">' + strikeOptions + '</select>' +
          '<button class="wsp-movers-tab' + (selType === 'call' ? ' act' : '') + '" data-type="call">CALL</button>' +
          '<button class="wsp-movers-tab' + (selType === 'put' ? ' act' : '') + '" data-type="put">PUT</button>' +
          liveTagInline() +
        '</div>' +
        (contract
          ? '<div style="padding:4px 8px;font-size:9px;color:var(--text3,#606060);">Spot ' + (spot != null ? spot.toFixed(2) : '—') + ' · IV ' + (contract.iv != null ? (contract.iv * 100).toFixed(1) + '%' : '—') + ' · Source: ' + esc(contract._greeksSource || 'provider') + '</div>'
          : '') +
        '<div class="wsp-opt-greeks-grid">' + greekTiles + '</div>' +
        '<div class="wsp-regime-caption">Hover any Greek for a one-line explanation. Charm/Vanna/Vomma/Color/Speed/Zomma are computed via numerical differentiation of this module\'s own delta/gamma/vega functions.</div>';

      container.querySelector('#opt-greeks-expiry')?.addEventListener('change', (e) => { selExpiry = e.target.value; loadChainForExpiry(); });
      container.querySelector('#opt-greeks-strike')?.addEventListener('change', (e) => { selStrike = Number(e.target.value); renderToolbarAndGrid(); });
      container.querySelectorAll('[data-type]').forEach((btn) => btn.addEventListener('click', () => { selType = btn.dataset.type; renderToolbarAndGrid(); }));
    }

    async function loadChainForExpiry() {
      if (cancelled) return;
      container.innerHTML = '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Loading…</div></div>';
      try {
        const chain = await getOptionsChain(currentSymbol, selExpiry);
        if (cancelled) return;
        spot = chain?.underlying;
        dte = dteFromExpiry(selExpiry);
        const raw = chain?.contracts || [];
        if (!raw.length || !spot) return renderEmpty(container, 'No contracts for this expiry', 'NO DATA');
        contracts = raw.map((c) => enrichContractGreeks(c, spot, dte));
        const strikes = [...new Set(contracts.map((c) => c.strike))].sort((a, b) => a - b);
        if (!strikes.includes(selStrike)) {
          selStrike = strikes.reduce((best, k) => (Math.abs(k - spot) < Math.abs(best - spot) ? k : best), strikes[0]);
        }
        renderToolbarAndGrid();
      } catch (err) {
        renderError(container, err?.message || 'Failed to load chain', { retry: loadChainForExpiry });
      }
    }

    async function init() {
      try {
        const expData = await getOptionsExpirations(currentSymbol);
        if (cancelled) return;
        expirations = expData?.expirations || [];
        if (!expirations.length) return renderEmpty(container, 'No expirations available for ' + currentSymbol, 'NO DATA');
        selExpiry = expirations[0];
        await loadChainForExpiry();
      } catch (err) {
        renderError(container, err?.message || 'Failed to load expirations', { retry: init });
      }
    }
    init();

    const unsub = opts.onSymbolChange?.((sym) => { currentSymbol = sym; if (!cancelled) init(); }) || (() => {});

    return { destroy() { cancelled = true; unsub(); } };
  },
});
