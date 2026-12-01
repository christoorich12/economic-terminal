// Compact "+" workspace launcher popover — a dense category-grouped list, not a
// card grid. Selecting an entry either activates an existing default workspace
// (if one matches) or opens a new placeholder workspace via the manager.

export const LAUNCHER_CATALOG = {
  Markets: [
    { id: 'markets', label: 'Market Overview', existing: true },
    { id: 'equities', label: 'Equities' },
    { id: 'etfs', label: 'ETFs' },
    { id: 'futures', label: 'Futures' },
    { id: 'bonds', label: 'Bonds' },
    { id: 'fx', label: 'FX' },
    { id: 'commodities', label: 'Commodities' },
    { id: 'crypto', label: 'Crypto' },
    { id: 'derivatives', label: 'Derivatives' },
    { id: 'options', label: 'Options Trading', existing: true },
    { id: 'vol-lab', label: 'Volatility Lab' },
    { id: 'dealer-positioning', label: 'Dealer Positioning' },
    { id: 'opex-analytics', label: 'OPEX Analytics' },
    { id: 'strategy-builder', label: 'Strategy Builder' },
  ],
  Research: [
    { id: 'research', label: 'Company Research', existing: true },
    { id: 'cross-asset', label: 'Cross-Asset' },
    { id: 'macro', label: 'Macro', existing: true },
    { id: 'econ-calendar', label: 'Economic Calendar' },
    { id: 'news', label: 'News Intelligence', existing: true },
    { id: 'analyst-workspace', label: 'Analyst Workspace' },
    { id: 'historical-cases', label: 'Historical Cases' },
  ],
  Analytics: [
    { id: 'market-scanner', label: 'Market Scanner' },
    { id: 'correlation-matrix', label: 'Correlation Matrix' },
    { id: 'relative-strength', label: 'Relative Strength' },
    { id: 'credit-spreads', label: 'Credit Spreads' },
    { id: 'yield-curves', label: 'Yield Curves' },
    { id: 'seasonality', label: 'Seasonality' },
    { id: 'risk-analytics', label: 'Risk Analytics' },
  ],
  Portfolio: [
    { id: 'watchlists', label: 'Watchlists' },
    { id: 'positions', label: 'Positions' },
    { id: 'portfolio', label: 'Portfolio Analytics', existing: true },
    { id: 'alerts', label: 'Alerts' },
    { id: 'trade-journal', label: 'Trade Journal' },
  ],
  System: [
    { id: 'custom', label: 'Custom Workspace', existing: true },
    { id: 'global-map', label: 'Global Map' },

    { id: 'settings', label: 'Settings' },
  ],
};

export function createLauncher({ isAdmin = false, onSelect } = {}) {
  const el = document.createElement('div');
  el.className = 'wsp-launcher';
  el.style.display = 'none';

  function render(filter = '') {
    el.innerHTML = '';
    const q = filter.trim().toLowerCase();
    for (const [cat, items] of Object.entries(LAUNCHER_CATALOG)) {
      const visible = items.filter((it) => (!it.adminOnly || isAdmin) && (!q || it.label.toLowerCase().includes(q)));
      if (!visible.length) continue;
      const catEl = document.createElement('div');
      catEl.className = 'wsp-launcher-cat';
      catEl.textContent = cat;
      el.appendChild(catEl);
      for (const item of visible) {
        const row = document.createElement('div');
        row.className = 'wsp-launcher-item';
        row.textContent = item.label;
        if (!item.existing) {
          const tag = document.createElement('span');
          tag.className = 'wsp-launcher-tag';
          tag.textContent = 'PLANNED';
          row.appendChild(tag);
        }
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelect?.(item);
          close();
        });
        el.appendChild(row);
      }
    }
    if (!el.children.length) {
      const empty = document.createElement('div');
      empty.className = 'wsp-launcher-empty';
      empty.textContent = 'No matches';
      el.appendChild(empty);
    }
  }

  function open(anchorEl) {
    render();
    el.style.display = '';
    if (anchorEl) {
      const r = anchorEl.getBoundingClientRect();
      const maxLeft = window.innerWidth - 240;
      el.style.left = Math.min(r.left, maxLeft) + 'px';
      el.style.bottom = (window.innerHeight - r.top) + 'px';
      el.style.top = 'auto';
    }
    setTimeout(() => document.addEventListener('click', onOutsideClick), 0);
  }

  function close() {
    el.style.display = 'none';
    document.removeEventListener('click', onOutsideClick);
  }

  function onOutsideClick(e) {
    if (!el.contains(e.target)) close();
  }

  function toggle(anchorEl) {
    if (el.style.display === 'none') open(anchorEl);
    else close();
  }

  document.body.appendChild(el);
  return { el, open, close, toggle, destroy: () => el.remove() };
}

