// Markets' config for the free-form canvas engine — same role
// options-canvas.js/dashboard-canvas.js play for their workspaces. The 6
// mkts-* tools (markets-tools.js) and the reparented legacy watchlist
// (legacy-tools.js) are completely unchanged by this file; this module only
// supplies the single default layout preset (a free-form translation of the
// old fixed 3-column tree that used to live in legacy-tools.js's
// marketsWorkspaceLayout()) wired in via setCanvasConfig(). No PLANNED-only
// entries needed here — every widget this workspace ever showed is already
// a real, registered tool.

import { setCanvasConfig } from '/terminal/workspace/workspace-manager.js';

let _seq = 0;
function panel(toolType, title, x, y, w, h) {
  _seq += 1;
  return {
    id: 'mktspreset_' + _seq, toolType, title, x, y, w, h, z: _seq,
    symbol: 'SPY', linkGroup: 'unlinked', minimized: false, locked: false, opts: {},
  };
}

const COL_W = 420;
const GAP_X = 24;
const GAP_Y = 20;

function defaultLayout() {
  _seq = 0;
  const col1 = 0, col2 = COL_W + GAP_X, col3 = (COL_W + GAP_X) * 2;
  const panels = [
    // Column 1
    panel('mkts-overview', 'Market Overview', col1, 0, COL_W, 320),
    panel('legacy-markets-watchlist', 'Watchlist', col1, 320 + GAP_Y, COL_W, 460),
    // Column 2
    panel('mkts-sector-industry', 'Sector & Industry Performance', col2, 0, COL_W, 360),
    panel('mkts-top-movers', 'Top Movers', col2, 360 + GAP_Y, COL_W, 420),
    // Column 3
    panel('mkts-relative-strength', 'Relative Strength', col3, 0, COL_W, 300),
    panel('mkts-breadth', 'Breadth & Internals', col3, 300 + GAP_Y, COL_W, 220),
    panel('mkts-scanner-launcher', 'Scanners', col3, 300 + GAP_Y + 220 + GAP_Y, COL_W, 180),
  ];
  return {
    version: 1,
    camera: null, // fresh-load framing via fitAll() against the real viewport, see freeform-canvas.js
    snap: { enabled: true, grid: 'medium' },
    nextZ: panels.length + 1,
    panels,
  };
}

setCanvasConfig('markets', {
  plannedEntries: {},
  defaultLayoutPresets: {
    default: defaultLayout,
  },
});
