// Options-specific config for the free-form canvas engine. Registers
// nothing tool-related itself — the 8 opt-* tools already register
// themselves in their own files (options-{overview,chain,volatility,
// greeks,dealer,scanner,strategy,expected-move}-tools.js) and are
// completely unchanged by this file. Those 8 tools are already
// `registerTool()`-ed with category:'Options', so they show up in the
// global Add Panel catalog (tool-registry.js's getGlobalCatalog())
// automatically — nothing here needs to re-list them. This module only
// supplies: the PLANNED/not-yet-built entries specific to Options (sub-
// components of an already-real panel, e.g. "IV Smile" is a tab inside the
// real Volatility panel, not an independent tool), and the 5 named
// default-layout presets, wired in via setCanvasConfig().
//
// Replaces options-nav.js entirely: there is no more shared "active symbol"
// singleton or fixed nav rail — each canvas panel now carries its own
// symbol (and optional link-group), exactly like Dashboard/Markets panels.

import { setCanvasConfig } from '/terminal/workspace/workspace-manager.js';

function planned(label, note) {
  return { type: 'placeholder', label, tag: 'PLANNED', panelOpts: { label, tag: 'PLANNED', note } };
}

export const OPTIONS_PLANNED_ENTRIES = {
  Core: [
    planned('Expiration Monitor', 'Not yet an independent panel — OPEX countdown already shows inside Options Overview.'),
  ],
  Volatility: [
    planned('IV Smile', 'A tab inside the Volatility panel, not yet independently mountable.'),
    planned('IV Skew', 'A tab inside the Volatility panel, not yet independently mountable.'),
    planned('IV Term Structure', 'A tab inside the Volatility panel, not yet independently mountable.'),
    planned('Historical vs Realized Volatility', 'A tab inside the Volatility panel, not yet independently mountable.'),
    planned('IV Rank', 'A tab inside the Volatility panel (Development Preview data), not yet independently mountable.'),
    planned('3D IV Surface', 'A tab inside the Volatility panel, not yet independently mountable.'),
  ],
  Greeks: [
    planned('Delta', 'One tile inside the Greeks Dashboard, not yet an independent panel.'),
    planned('Gamma', 'One tile inside the Greeks Dashboard, not yet an independent panel.'),
    planned('Theta', 'One tile inside the Greeks Dashboard, not yet an independent panel.'),
    planned('Vega', 'One tile inside the Greeks Dashboard, not yet an independent panel.'),
    planned('Higher-Order Greeks', 'Charm/Vanna/Vomma/Speed/Zomma/Color already show inside the Greeks Dashboard.'),
  ],
  'Dealer Positioning': [
    planned('GEX', 'A stat tile inside Dealer Positioning, not yet an independent panel.'),
    planned('DEX', 'A stat tile inside Dealer Positioning, not yet an independent panel.'),
    planned('VEX', 'A stat tile inside Dealer Positioning, not yet an independent panel.'),
    planned('CEX', 'A stat tile inside Dealer Positioning, not yet an independent panel.'),
    planned('Gamma Flip', 'A stat tile inside Dealer Positioning (and Overview), not yet an independent panel.'),
    planned('Call Wall', 'A stat tile inside Dealer Positioning, not yet an independent panel.'),
    planned('Put Wall', 'A stat tile inside Dealer Positioning, not yet an independent panel.'),
    planned('Dealer Exposure Chart', 'The GEX history chart already shows inside Dealer Positioning.'),
  ],
  'Trading & Scanning': [
    planned('Order Entry', 'No execution/brokerage connectivity yet.'),
    planned('Watchlist', 'Not yet built for the Options workspace.'),
    planned('Notes', 'Not yet built.'),
  ],
};

let _presetSeq = 0;
function panel(toolType, title, x, y, w = 640, h = 440, opts = {}) {
  _presetSeq += 1;
  return {
    id: 'optpreset_' + _presetSeq, toolType, title, x, y, w, h, z: _presetSeq,
    symbol: 'SPY', linkGroup: 'unlinked', minimized: false, locked: false,
    // Real opt-* tools are fundamentally symbol-driven — show the per-panel
    // symbol box by default (placeholders have no data to key by symbol).
    opts: { ...(toolType.startsWith('opt-') ? { _showSymbolInput: true } : {}), ...opts },
  };
}

// No baked-in camera here on purpose: a data factory can't know the real
// app's actual viewport size (chrome height varies), so a hardcoded guess
// would misplace panels near/above the visible top edge. Leaving camera
// null makes FreeformCanvas treat this as a fresh load and frame it with
// fitAll() against the real runtime viewport instead (see
// freeform-canvas.js's _frameForFreshLoad()).
function buildLayout(panels) {
  return {
    version: 1,
    camera: null,
    snap: { enabled: true, grid: 'medium' },
    nextZ: panels.length + 1,
    panels,
  };
}

export const OPTIONS_LAYOUT_PRESETS = {
  blank: () => ({ version: 1, camera: null, snap: { enabled: true, grid: 'medium' }, nextZ: 1, panels: [] }),

  research: () => buildLayout([
    panel('opt-chain', 'Options Chain', 0, 0),
    panel('opt-vol-hub', 'Volatility', 680, 0),
    panel('opt-expected-move', 'Expected Move', 0, 480),
    panel('opt-greeks', 'Greeks Dashboard', 680, 480),
  ]),

  volatilityLab: () => buildLayout([
    panel('opt-vol-hub', 'Volatility', 0, 0, 780, 560),
    panel('placeholder', '3D IV Surface', 820, 0, 400, 300, { label: '3D IV Surface', tag: 'PLANNED', note: 'A tab inside the Volatility panel, not yet independently mountable.' }),
  ]),

  dealerPositioning: () => buildLayout([
    panel('opt-dealer-positioning', 'Dealer Positioning', 0, 0, 780, 560),
    panel('placeholder', 'Dealer Exposure Chart', 820, 0, 400, 300, { label: 'Dealer Exposure Chart', tag: 'PLANNED', note: 'The GEX history chart already shows inside Dealer Positioning.' }),
  ]),

  trading: () => buildLayout([
    panel('opt-chain', 'Options Chain', 0, 0),
    panel('opt-strategy-builder', 'Strategy Builder', 680, 0),
    panel('opt-expected-move', 'Expected Move', 0, 480),
    panel('placeholder', 'Order Entry', 680, 480, 640, 440, { label: 'Order Entry', tag: 'PLANNED', note: 'No execution/brokerage connectivity yet.' }),
  ]),
};

setCanvasConfig('options', {
  plannedEntries: OPTIONS_PLANNED_ENTRIES,
  defaultLayoutPresets: {
    default: OPTIONS_LAYOUT_PRESETS.research, // first-run / "Restore Default Layout" target
    blank: OPTIONS_LAYOUT_PRESETS.blank,
    research: OPTIONS_LAYOUT_PRESETS.research,
    volatilityLab: OPTIONS_LAYOUT_PRESETS.volatilityLab,
    dealerPositioning: OPTIONS_LAYOUT_PRESETS.dealerPositioning,
    trading: OPTIONS_LAYOUT_PRESETS.trading,
  },
});
