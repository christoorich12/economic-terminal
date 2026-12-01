import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderError, renderEmpty } from '/terminal/workspace/panel-states.js';
import { getOptionsExpirations, getOptionsChain, dteFromExpiry, enrichContractGreeks } from './options-data.js';
import { liveTagInline, devCornerBadgeHtml } from './options-devbanner.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtPrice(n) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(2); }
function fmtGreek(n, d = 3) { return n == null || !isFinite(n) ? '—' : Number(n).toFixed(d); }
function fmtInt(n) { return n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('en-US'); }
function fmtIv(n) { return n == null || !isFinite(n) ? '—' : (n * 100).toFixed(1) + '%'; }

registerTool('opt-chain', {
  label: 'Options Chain',
  category: 'Options',
  duplicable: true,
  create(container, opts = {}) {
    let cancelled = false;
    let selectedExpiry = null;
    let currentSymbol = opts.symbol || 'SPY';

    async function loadExpirations(symbol) {
      const data = await getOptionsExpirations(symbol);
      return { symbol, expirations: data?.expirations || [] };
    }

    async function loadChainFor(symbol, expiry) {
      const chain = await getOptionsChain(symbol, expiry);
      const dte = dteFromExpiry(expiry);
      const spot = chain?.underlying;
      const contracts = (chain?.contracts || []).map((c) => enrichContractGreeks(c, spot, dte));
      return { spot, contracts };
    }

    function renderChainTable(symbol, expiry, spot, contracts) {
      const strikes = [...new Set(contracts.map((c) => c.strike))].sort((a, b) => a - b);
      const byStrikeType = new Map();
      contracts.forEach((c) => byStrikeType.set(c.strike + ':' + c.type, c));

      // One combined <tr> per strike: calls left of the strike column, puts
      // right of it — 11 columns each side (10 real + honest-omission IVΔ).
      const IV_CHANGE_TITLE = 'title="Requires historical IV snapshots — not yet available"';
      const bodyRows = strikes.map((K) => {
        const call = byStrikeType.get(K + ':call');
        const put = byStrikeType.get(K + ':put');
        const callItm = spot != null && K < spot;
        const putItm = spot != null && K > spot;
        const callCells = call
          ? '<td>' + fmtPrice(call.bid) + '</td><td>' + fmtPrice(call.ask) + '</td><td>' + fmtPrice(call.last) + '</td><td>' + fmtInt(call.volume) + '</td><td>' + fmtInt(call.openInterest) + '</td><td>' + fmtGreek(call.delta) + '</td><td>' + fmtGreek(call.gamma, 4) + '</td><td>' + fmtGreek(call.theta) + '</td><td>' + fmtGreek(call.vega) + '</td><td>' + fmtIv(call.iv) + '</td><td ' + IV_CHANGE_TITLE + '>—</td>'
          : '<td colspan="11">—</td>';
        const putCells = put
          ? '<td ' + IV_CHANGE_TITLE + '>—</td><td>' + fmtIv(put.iv) + '</td><td>' + fmtGreek(put.vega) + '</td><td>' + fmtGreek(put.theta) + '</td><td>' + fmtGreek(put.gamma, 4) + '</td><td>' + fmtGreek(put.delta) + '</td><td>' + fmtInt(put.openInterest) + '</td><td>' + fmtInt(put.volume) + '</td><td>' + fmtPrice(put.last) + '</td><td>' + fmtPrice(put.ask) + '</td><td>' + fmtPrice(put.bid) + '</td>'
          : '<td colspan="11">—</td>';
        return '<tr class="' + (callItm || putItm ? 'itm' : '') + '">' + callCells + '<td class="wsp-opt-strike">' + K + '</td>' + putCells + '</tr>';
      });

      const expiryOptions = container._expirations.map((e) =>
        '<option value="' + esc(e) + '"' + (e === expiry ? ' selected' : '') + '>' + esc(e) + '</option>'
      ).join('');

      container.innerHTML = devCornerBadgeHtml() +
        '<div style="display:flex;align-items:center;gap:6px;padding:4px 8px;border-bottom:1px solid var(--border,#2a2a2a);">' +
          '<span style="font-size:10px;color:var(--text2,#909090);">' + esc(symbol) + ' Spot ' + fmtPrice(spot) + '</span>' +
          '<select class="wsp-movers-input" id="opt-chain-expiry">' + expiryOptions + '</select>' +
          liveTagInline() +
        '</div>' +
        '<div style="overflow:auto;flex:1;">' +
        '<table class="wsp-opt-chain-table"><thead>' +
          '<tr><th colspan="11">CALLS</th><th></th><th colspan="11">PUTS</th></tr>' +
          '<tr><th>Bid</th><th>Ask</th><th>Last</th><th>Vol</th><th>OI</th><th>Delta</th><th>Gamma</th><th>Theta</th><th>Vega</th><th>IV</th><th ' + IV_CHANGE_TITLE + '>IVΔ</th>' +
          '<th>Strike</th>' +
          '<th ' + IV_CHANGE_TITLE + '>IVΔ</th><th>IV</th><th>Vega</th><th>Theta</th><th>Gamma</th><th>Delta</th><th>OI</th><th>Vol</th><th>Last</th><th>Ask</th><th>Bid</th></tr>' +
        '</thead><tbody>' + bodyRows.join('') + '</tbody></table>' +
        '</div>';

      container.querySelector('#opt-chain-expiry')?.addEventListener('change', (e) => {
        selectedExpiry = e.target.value;
        activate(symbol, selectedExpiry);
      });
    }

    async function activate(symbol, expiry) {
      if (cancelled) return;
      renderEmptyStateWhileLoading();
      try {
        const { spot, contracts } = await loadChainFor(symbol, expiry);
        if (cancelled) return;
        if (!contracts.length) return renderEmpty(container, 'No contracts for this expiry', 'NO DATA');
        renderChainTable(symbol, expiry, spot, contracts);
      } catch (err) {
        renderError(container, err?.message || 'Failed to load chain', { retry: () => activate(symbol, expiry) });
      }
    }
    function renderEmptyStateWhileLoading() {
      container.innerHTML = '<div class="wsp-placeholder"><div class="wsp-placeholder-icon">◌</div><div>Loading chain…</div></div>';
    }

    async function init() {
      try {
        const { expirations } = await loadExpirations(currentSymbol);
        if (cancelled) return;
        if (!expirations.length) return renderEmpty(container, 'No expirations available for ' + currentSymbol, 'NO DATA');
        container._expirations = expirations;
        selectedExpiry = expirations[0];
        await activate(currentSymbol, selectedExpiry);
      } catch (err) {
        renderError(container, err?.message || 'Failed to load expirations', { retry: init });
      }
    }
    init();

    const unsub = opts.onSymbolChange?.((sym) => { currentSymbol = sym; if (!cancelled) init(); }) || (() => {});

    return { destroy() { cancelled = true; unsub(); } };
  },
});
