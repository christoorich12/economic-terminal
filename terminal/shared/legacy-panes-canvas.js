// Canvas config for the three workspaces whose only content, for now, is a
// single salvaged legacy .pane (see legacy-tools.js's reparentPaneTool()
// registrations) — Macro, Chat, and Admin. Each gets a trivial one-panel
// default layout; real, independently-addable widgets for these
// workspaces are future scope. Research graduated out of this file into
// its own research-canvas.js once it got real content (same as Dashboard/
// Markets before it) — legacy-research-content is still one of its
// default panels there, just no longer the ONLY one.

import { setCanvasConfig } from '/terminal/workspace/workspace-manager.js';

function singlePanelLayout(toolType, title, w, h) {
  return () => ({
    version: 1,
    camera: null, // fresh-load framing via fitAll() against the real viewport, see freeform-canvas.js
    snap: { enabled: true, grid: 'medium' },
    nextZ: 2,
    panels: [{
      id: toolType + '_preset', toolType, title, x: 0, y: 0, w, h, z: 1,
      symbol: 'SPY', linkGroup: 'unlinked', minimized: false, locked: false, opts: {},
    }],
  });
}

setCanvasConfig('macro', {
  plannedEntries: {},
  defaultLayoutPresets: { default: singlePanelLayout('legacy-macro-content', 'Macro Dashboard', 1180, 860) },
});




