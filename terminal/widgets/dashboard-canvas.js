// Dashboard's config for the free-form canvas engine — same role
// options-canvas.js plays for Options. The 7 dash-* tools (dashboard-
// tools.js) and the 2 reparented legacy calendars (legacy-tools.js) are
// completely unchanged by this file; this module only supplies the single
// default layout preset (a free-form translation of the old fixed 3-column
// tree from legacy-tools.js's dashboardWorkspaceLayout(), now replaced by
// this canvas config) wired in via setCanvasConfig(). No PLANNED-only
// entries needed here — every widget this workspace ever showed is already
// a real, registered tool.

import { setCanvasConfig } from '/terminal/workspace/workspace-manager.js';

let _seq = 0;
function panel(toolType, title, x, y, w, h) {
  _seq += 1;
  return {
    id: 'dashpreset_' + _seq, toolType, title, x, y, w, h, z: _seq,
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
    panel('dash-global-snapshot', 'Global Market Snapshot', col1, 0, COL_W, 300),
    panel('dash-breadth', 'Market Breadth', col1, 300 + GAP_Y, COL_W, 200),
    panel('dash-financial-intel', 'Financial Intelligence', col1, 300 + GAP_Y + 200 + GAP_Y, COL_W, 360),
    // Column 2
    panel('dash-regime-summary', 'Market Regime Summary', col2, 0, COL_W, 280),
    panel('dash-whats-changed', 'What Changed Today', col2, 280 + GAP_Y, COL_W, 320),
    panel('dash-anomaly-monitor', 'Anomaly Monitor', col2, 280 + GAP_Y + 320 + GAP_Y, COL_W, 240),
    // Column 3
    panel('dash-upcoming-risk', 'Upcoming Risk', col3, 0, COL_W, 220),
    panel('legacy-econ-calendar', 'Economic Calendar', col3, 220 + GAP_Y, COL_W, 380),
    panel('legacy-opex-calendar', 'OPEX Calendar', col3, 220 + GAP_Y + 380 + GAP_Y, COL_W, 260),
  ];
  return {
    version: 1,
    camera: null, // fresh-load framing via fitAll() against the real viewport, see freeform-canvas.js
    snap: { enabled: true, grid: 'medium' },
    nextZ: panels.length + 1,
    panels,
  };
}

setCanvasConfig('dashboard', {
  plannedEntries: {},
  defaultLayoutPresets: {
    default: defaultLayout,
  },
});
