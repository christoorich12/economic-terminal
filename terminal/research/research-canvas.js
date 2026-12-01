// Research's config for the free-form canvas engine — same role
// dashboard-canvas.js/markets-canvas.js/options-canvas.js play for their
// workspaces. The 5 new res-* widgets (research-library-tools.js,
// research-reader-tools.js, research-context-tools.js, research-ai-
// tools.js, research-notebook-tools.js) already register themselves with
// category:'Research', so they show up in the global Add Panel catalog
// automatically — nothing here needs to re-list them. This module
// supplies: the PLANNED/not-yet-built entries from the Phase 5 spec (every
// document type, standalone widget, and future backend integration not
// built as a real widget this phase), and the default layout preset,
// wired in via setCanvasConfig().
//
// Replaces Research's entry in legacy-panes-canvas.js — that file's
// trivial single-reparented-panel treatment was always meant to be
// superseded once Research got real content, same as Dashboard/Markets
// before it. legacy-research-content (real Asset Correlation chart + real
// /api/valuator Company Valuator) is kept, not discarded — it's still one
// of this workspace's default panels.

import { setCanvasConfig } from '/terminal/workspace/workspace-manager.js';

function planned(label, note) {
  return { type: 'placeholder', label, tag: 'PLANNED', panelOpts: { label, tag: 'PLANNED', note } };
}

export const RESEARCH_PLANNED_ENTRIES = {
  Documents: [
    planned('PDF Viewer', 'No PDF rendering engine connected yet.'),
    planned('Spreadsheet Viewer', 'No spreadsheet rendering engine connected yet.'),
    planned('Chart Viewer', 'Standalone chart document type — use the Charts workspace for live charting today.'),
    planned('Investor Presentation Viewer', 'No slide-deck rendering engine connected yet.'),
  ],
  Widgets: [
    planned('Financial Statements', 'A future standalone widget — Key Metrics already shows inside Research Context.'),
    planned('Watchlists', 'Not yet built for this workspace.'),
    planned('Saved Reports', 'Not yet built for this workspace.'),
    planned('Search Results', 'Search already lives inside the Research Library widget\'s filter box.'),
    planned('Tags', 'A future standalone tag browser — tags already show inside Research Context.'),
    planned('Bookmarks', 'A future standalone widget — bookmarks already show inside the Research Library sidebar.'),
    planned('References', 'A future standalone widget — references already show inside Research Context.'),
  ],
  Integrations: [
    planned('SEC EDGAR', 'Not yet connected — future backend integration.'),
    planned('Federal Reserve', 'Not yet connected — future backend integration.'),
    planned('Treasury', 'Not yet connected — future backend integration.'),
    planned('ECB', 'Not yet connected — future backend integration.'),
    planned('Bank of Canada', 'Not yet connected — future backend integration.'),
    planned('IMF', 'Not yet connected — future backend integration.'),
    planned('BIS', 'Not yet connected — future backend integration.'),
    planned('Investor Relations Feeds', 'Not yet connected — future backend integration.'),
    planned('Earnings Call Transcripts (Live)', 'Not yet connected — sample transcripts ship as static documents today.'),
    planned('Academic Papers', 'Not yet connected — future backend integration.'),
    planned('PDF Uploads', 'Not yet connected — future backend integration.'),
    planned('Excel Uploads', 'Not yet connected — future backend integration.'),
    planned('PowerPoint Uploads', 'Not yet connected — future backend integration.'),
    planned('GitHub', 'Not yet connected — future backend integration.'),
    planned('Internal Research', 'Not yet connected — future backend integration.'),
  ],
};

let _seq = 0;
function panel(toolType, title, x, y, w, h) {
  _seq += 1;
  return {
    id: 'respreset_' + _seq, toolType, title, x, y, w, h, z: _seq,
    symbol: 'SPY', linkGroup: 'unlinked', minimized: false, locked: false, opts: {},
  };
}

const GAP_X = 24;
const GAP_Y = 20;

function defaultLayout() {
  _seq = 0;
  const col1 = 0, col2 = 360 + GAP_X, col3 = col2 + 760 + GAP_X, col4 = col3 + 380 + GAP_X;
  const panels = [
    panel('res-library', 'Research Library', col1, 0, 360, 920),
    panel('res-reader', 'Research Reader', col2, 0, 760, 920),
    panel('res-context', 'Research Context', col3, 0, 380, 440),
    panel('res-ai-summary', 'AI Analysis', col3, 440 + GAP_Y, 380, 440),
    panel('res-notebook', 'Notebook', col4, 0, 460, 440),
    panel('legacy-research-content', 'Legacy Research Tools', col4, 440 + GAP_Y, 460, 440),
  ];
  return {
    version: 1,
    camera: null, // fresh-load framing via fitAll() against the real viewport, see freeform-canvas.js
    snap: { enabled: true, grid: 'medium' },
    nextZ: panels.length + 1,
    panels,
  };
}

setCanvasConfig('research', {
  plannedEntries: RESEARCH_PLANNED_ENTRIES,
  defaultLayoutPresets: {
    default: defaultLayout,
    blank: () => ({ version: 1, camera: null, snap: { enabled: true, grid: 'medium' }, nextZ: 1, panels: [] }),
  },
});
