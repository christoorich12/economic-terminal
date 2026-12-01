// Registers "legacy-*" panel tools that reparent existing pre-built DOM blocks
// from dashboard/index.html into the new panel framework, instead of rebuilding
// their content. Each tool is a singleton (duplicable:false) since it moves a
// unique DOM node rather than constructing fresh content — see risk notes in
// the Phase 1 plan re: duplicate-panel vs. singleton legacy DOM.
//
// Reparenting is non-destructive: destroy() always moves the block back to its
// designated home container (rather than deleting it), so it survives being
// unmounted (panel closed, tree restructured, workspace tab switched away from
// and later reactivated) and can be re-grabbed by create() next time.

import { registerTool } from '/terminal/workspace/tool-registry.js';

function reparentTool(blockId, label, homeContainerId, category = 'Markets') {
  return {
    label,
    category,
    duplicable: false,
    // Singleton, DOM-reparenting tools can only ever live in one place at a
    // time — offering them in the global Add Panel catalog would let a user
    // "add" one from a different workspace and silently rip it out of
    // wherever it's already mounted. Still directly registerTool()-able by
    // id (e.g. a workspace's own default layout), just not catalog-listed.
    internal: true,
    create(container) {
      const block = document.getElementById(blockId);
      if (!block) {
        container.innerHTML =
          '<div class="wsp-placeholder">' +
            '<div class="wsp-placeholder-icon">!</div>' +
            '<div>' + label + '</div>' +
            '<div class="wsp-placeholder-tag">MISSING BLOCK</div>' +
          '</div>';
        return { destroy() { container.innerHTML = ''; } };
      }
      container.appendChild(block);
      return {
        destroy() {
          const home = document.getElementById(homeContainerId);
          block.remove();
          home?.appendChild(block);
        },
      };
    },
  };
}

// Whole-.pane reparenting for still-real, previously-orphaned legacy content
// (Macro/Research/Chat/Admin) — distinct from reparentTool() above because
// these targets are governed by index.html's old .pane{display:none}/
// .pane.active{display:flex} CSS rule, which WorkspaceManager's
// legacyActivate bridge keeps re-toggling on every workspace switch (it
// calls gotoTab() there for its lazy-init side effects — initMacroCharts(),
// loadCorr(), _loadChat(), _loadAdmin() — then immediately strips .active
// back off, since the new shell, not .pane classes, now owns visibility).
// An inline display style wins over that class rule regardless of which way
// .active gets toggled, so it's forced on mount and cleared (falling back
// to the dormant default) on destroy.
function reparentPaneTool(paneId, label, category) {
  return {
    label,
    category,
    duplicable: false,
    internal: true, // singleton, same reasoning as reparentTool() above
    create(container) {
      const block = document.getElementById(paneId);
      if (!block) {
        container.innerHTML =
          '<div class="wsp-placeholder">' +
            '<div class="wsp-placeholder-icon">!</div>' +
            '<div>' + label + '</div>' +
            '<div class="wsp-placeholder-tag">MISSING BLOCK</div>' +
          '</div>';
        return { destroy() { container.innerHTML = ''; } };
      }
      block.style.display = 'flex';
      container.appendChild(block);
      return {
        destroy() {
          block.style.display = '';
          block.remove();
          document.getElementById('tcHome')?.appendChild(block);
        },
      };
    },
  };
}

registerTool('legacy-macro-content', reparentPaneTool('pane-macro', 'Macro Dashboard', 'Macro'));
registerTool('legacy-research-content', reparentPaneTool('pane-research', 'Research Workspace', 'Research'));


const DASHBOARD_HOME = 'pane-dashboard';
const MARKETS_HOME = 'pane-markets';

// legacy-top-movers/legacy-live-broadcast (Bloomberg video panel) are dropped
// entirely in Phase 2 — not reused in the new Dashboard, not kept as a
// launcher-selectable fallback (per the task's explicit "remove from Dashboard"
// list). Their underlying #blk-top-movers/#blk-live-broadcast DOM blocks stay
// in index.html, unparented and dormant, in case they're useful elsewhere later.
registerTool('legacy-market-indices', reparentTool('blk-market-indices', 'Market Indices', DASHBOARD_HOME));
registerTool('legacy-sector-strength', reparentTool('blk-sector-strength', 'Sector Strength', DASHBOARD_HOME));
registerTool('legacy-news-dashboard', reparentTool('blk-news-dashboard', 'Financial Intelligence (legacy)', DASHBOARD_HOME));
registerTool('legacy-econ-calendar', reparentTool('blk-econ-calendar', 'Economic Calendar', DASHBOARD_HOME));
registerTool('legacy-opex-calendar', reparentTool('blk-opex-calendar', 'OPEX Calendar', DASHBOARD_HOME));
registerTool('legacy-markets-watchlist', reparentTool('blk-watchlist', 'Watchlist', MARKETS_HOME));

// Dashboard now runs on the free-form canvas engine (see dashboard-
// canvas.js's default layout preset, which supersedes the old fixed
// 3-column tree that used to live here) — legacy-market-indices/
// -sector-strength/-news-dashboard stay registered above (internal:true,
// no longer part of any default layout) purely so their underlying DOM
// blocks remain grabbable if ever needed again; the econ/OPEX calendar
// reparented tools are still real and are part of dashboard-canvas.js's
// preset.

// Markets now runs on the free-form canvas engine (see markets-canvas.js's
// default layout preset, which supersedes the old fixed 3-column tree that
// used to live here) — the reparented Watchlist tool above is still real
// and is part of markets-canvas.js's preset.

