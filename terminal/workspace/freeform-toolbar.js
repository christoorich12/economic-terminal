// Compact, terminal-styled canvas toolbar + panel navigator popover for
// FreeformCanvas. A thin fixed strip (NOT a floating rounded modern
// toolbar) reusing the same visual conventions as launcher.js's popover and
// panel.js's .wsp-pbtn buttons — generic, no Options-specific knowledge.

import { ZOOM_STEPS } from './freeform-canvas.js';
import { getGlobalCatalog } from './tool-registry.js';
import { listLayouts, saveLayout, loadLayout, deleteLayout, renameLayout, exportLayout, importLayout } from './layout-library.js';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function mergeCatalogs(base, extra) {
  const merged = {};
  for (const [cat, items] of Object.entries(base || {})) merged[cat] = [...items];
  for (const [cat, items] of Object.entries(extra || {})) merged[cat] = [...(merged[cat] || []), ...items];
  return merged;
}

// GLOBAL "+ Add Tool" palette popover — every registered widget app-wide
// (tool-registry.js's getGlobalCatalog()) merged with this canvas's own
// small set of PLANNED/not-yet-built entries (canvas.plannedEntries, e.g.
// options-canvas.js's IV Smile/GEX/Delta sub-component notes). Reuses
// launcher.js's own .wsp-launcher/.wsp-launcher-cat/.wsp-launcher-item/
// .wsp-launcher-tag CSS for visual consistency, plus a search input using
// the same case-insensitive substring-match technique launcher.js's own
// render(filter) already uses.
let _addLauncherEl = null;
let _addLauncherOutsideHandler = null;
function closeAddToolLauncher() {
  _addLauncherEl?.remove();
  _addLauncherEl = null;
  // Must be removed here too, not just when the handler itself fires —
  // closing via an item click (the common path) never triggers the
  // "outside click" branch below, so without this the listener leaks and
  // fires on the NEXT open's own opening click (it bubbles to document),
  // immediately destroying the just-created menu via this same function.
  if (_addLauncherOutsideHandler) {
    document.removeEventListener('click', _addLauncherOutsideHandler);
    _addLauncherOutsideHandler = null;
  }
}

export function openAddToolLauncher(canvas, anchorEl) {
  closeAddToolLauncher();
  const catalog = mergeCatalogs(getGlobalCatalog(), canvas.plannedEntries);

  const menu = document.createElement('div');
  menu.className = 'wsp-launcher wsp-canvas-add-launcher';
  menu.innerHTML =
    '<input class="wsp-launcher-search" type="text" placeholder="Search widgets…">' +
    '<div class="wsp-launcher-list"></div>';
  const searchInput = menu.querySelector('.wsp-launcher-search');
  const listEl = menu.querySelector('.wsp-launcher-list');

  function renderList(filter = '') {
    const q = filter.trim().toLowerCase();
    let html = '';
    const itemByKey = new Map(); // disambiguates entries that share a type (e.g. many PLANNED items all route to 'placeholder')
    for (const [cat, items] of Object.entries(catalog)) {
      const visible = items.filter((it) => !q || it.label.toLowerCase().includes(q));
      if (!visible.length) continue;
      html += '<div class="wsp-launcher-cat">' + esc(cat) + '</div>' +
        visible.map((item, i) => {
          const key = cat + '::' + i;
          itemByKey.set(key, item);
          return '<div class="wsp-launcher-item" data-key="' + esc(key) + '">' + esc(item.label) +
            (item.tag ? '<span class="wsp-launcher-tag">' + esc(item.tag) + '</span>' : '') +
            '</div>';
        }).join('');
    }
    listEl.innerHTML = html || '<div class="wsp-launcher-empty">No matches</div>';
    listEl.querySelectorAll('[data-key]').forEach((row) => {
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = itemByKey.get(row.dataset.key);
        if (item) canvas.addPanel(item.type, { title: item.label, opts: item.panelOpts || {} });
        closeAddToolLauncher();
      });
    });
  }
  renderList();
  searchInput.addEventListener('input', () => renderList(searchInput.value));
  searchInput.addEventListener('mousedown', (e) => e.stopPropagation());

  document.body.appendChild(menu);
  const r = anchorEl.getBoundingClientRect();
  menu.style.left = Math.min(r.left, window.innerWidth - 240) + 'px';
  menu.style.top = (r.bottom + 4) + 'px';
  menu.style.bottom = 'auto';
  _addLauncherEl = menu;
  searchInput.focus();
  _addLauncherOutsideHandler = (e) => {
    if (!menu.contains(e.target) && e.target !== anchorEl) closeAddToolLauncher();
  };
  setTimeout(() => document.addEventListener('click', _addLauncherOutsideHandler), 0);
}

// Named multi-layout save/load/rename/delete/export/import popover
// (layout-library.js) — Bloomberg Launchpad / TWS Workspaces style. Scoped
// to this canvas's workspaceTemplateId, so a layout saved from one Options
// tab can be loaded into any other Options tab (including duplicates).
let _layoutsEl = null;
let _layoutsOutsideHandler = null;
function closeLayoutsPopover() {
  _layoutsEl?.remove();
  _layoutsEl = null;
  if (_layoutsOutsideHandler) {
    document.removeEventListener('click', _layoutsOutsideHandler);
    _layoutsOutsideHandler = null;
  }
}

function openLayoutsPopover(canvas, anchorEl) {
  closeLayoutsPopover();
  const templateId = canvas.workspaceTemplateId;

  const menu = document.createElement('div');
  menu.className = 'wsp-launcher wsp-canvas-layouts';
  menu.innerHTML =
    '<div class="wsp-layout-save-row">' +
      '<input class="wsp-layout-name-input" type="text" placeholder="Save current layout as…" maxlength="60">' +
      '<button class="wsp-layout-save-btn" type="button">SAVE</button>' +
    '</div>' +
    '<div class="wsp-layout-list"></div>' +
    '<div class="wsp-layout-import-row">' +
      '<button class="wsp-layout-import-btn" type="button">+ IMPORT LAYOUT…</button>' +
      '<input class="wsp-layout-import-file" type="file" accept="application/json,.json" style="display:none;">' +
    '</div>';
  const nameInput = menu.querySelector('.wsp-layout-name-input');
  const saveBtn = menu.querySelector('.wsp-layout-save-btn');
  const listEl = menu.querySelector('.wsp-layout-list');
  const importBtn = menu.querySelector('.wsp-layout-import-btn');
  const importFile = menu.querySelector('.wsp-layout-import-file');

  function renderList() {
    const layouts = listLayouts(templateId);
    if (!layouts.length) {
      listEl.innerHTML = '<div class="wsp-launcher-empty">No saved layouts</div>';
      return;
    }
    listEl.innerHTML = layouts.map((l) =>
      '<div class="wsp-layout-row" data-id="' + esc(l.id) + '">' +
        '<span class="wsp-layout-name" title="' + esc(l.name) + '">' + esc(l.name) + '</span>' +
        '<span class="wsp-layout-btns">' +
          '<button class="wsp-pbtn" data-act="load" title="Load">▤</button>' +
          '<button class="wsp-pbtn" data-act="rename" title="Rename">✎</button>' +
          '<button class="wsp-pbtn" data-act="export" title="Export">⇩</button>' +
          '<button class="wsp-pbtn wsp-pbtn-close" data-act="delete" title="Delete">✕</button>' +
        '</span>' +
      '</div>'
    ).join('');
    listEl.querySelectorAll('.wsp-layout-row').forEach((row) => {
      const id = row.dataset.id;
      row.querySelector('[data-act="load"]').addEventListener('click', (e) => {
        e.stopPropagation();
        const json = loadLayout(id);
        if (json) canvas.loadLayoutJson(json);
        closeLayoutsPopover();
      });
      row.querySelector('[data-act="rename"]').addEventListener('click', (e) => {
        e.stopPropagation();
        const nameEl = row.querySelector('.wsp-layout-name');
        const input = document.createElement('input');
        input.className = 'wsp-layout-rename-input';
        input.value = nameEl.textContent;
        nameEl.replaceWith(input);
        input.focus();
        input.select();
        const commit = () => { renameLayout(id, input.value); renderList(); };
        input.addEventListener('mousedown', (ev) => ev.stopPropagation());
        input.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') input.blur();
          if (ev.key === 'Escape') { input.value = nameEl.textContent; input.blur(); }
        });
        input.addEventListener('blur', commit, { once: true });
      });
      row.querySelector('[data-act="export"]').addEventListener('click', (e) => {
        e.stopPropagation();
        // exportLayout() synchronously clicks a temporary <a download> to
        // trigger the file save — that .click() dispatches its own
        // bubbling event straight to document, which _layoutsOutsideHandler
        // would otherwise mistake for a real "click outside the popover"
        // and close the menu right after export. Shield against just that
        // one synthetic click.
        if (_layoutsOutsideHandler) document.removeEventListener('click', _layoutsOutsideHandler);
        exportLayout(id);
        if (_layoutsOutsideHandler) setTimeout(() => document.addEventListener('click', _layoutsOutsideHandler), 0);
      });
      row.querySelector('[data-act="delete"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.confirm('Delete this saved layout? This cannot be undone.')) {
          deleteLayout(id);
          renderList();
        }
      });
    });
  }
  renderList();

  saveBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    saveLayout(templateId, nameInput.value, canvas.serialize());
    nameInput.value = '';
    renderList();
  });
  nameInput.addEventListener('mousedown', (e) => e.stopPropagation());
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveBtn.click(); });

  importBtn.addEventListener('click', (e) => { e.stopPropagation(); importFile.click(); });
  importFile.addEventListener('click', (e) => e.stopPropagation());
  importFile.addEventListener('change', () => {
    const file = importFile.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const entry = importLayout(templateId, String(reader.result || ''));
      if (!entry) window.alert('That file doesn\'t look like a valid layout export.');
      renderList();
      importFile.value = '';
    };
    reader.readAsText(file);
  });

  document.body.appendChild(menu);
  const r = anchorEl.getBoundingClientRect();
  menu.style.left = Math.min(r.left, window.innerWidth - 260) + 'px';
  menu.style.top = (r.bottom + 4) + 'px';
  menu.style.bottom = 'auto';
  _layoutsEl = menu;
  _layoutsOutsideHandler = (e) => {
    if (!menu.contains(e.target) && e.target !== anchorEl) closeLayoutsPopover();
  };
  setTimeout(() => document.addEventListener('click', _layoutsOutsideHandler), 0);
}

export function createFreeformToolbar(canvas, { onAddToolRequest, onSaveRequest } = {}) {
  const el = document.createElement('div');
  el.className = 'wsp-canvas-toolbar';
  el.innerHTML =
    '<button class="wsp-ctbtn" data-act="add-tool" title="Add Tool">+ ADD TOOL</button>' +
    '<button class="wsp-ctbtn" data-act="pan-mode" title="Toggle Pan Mode (or hold Space)">SELECT</button>' +
    '<span class="wsp-ct-sep"></span>' +
    '<button class="wsp-ctbtn" data-act="zoom-out" title="Zoom Out">−</button>' +
    '<span class="wsp-ct-zoom" data-role="zoom-readout">100%</span>' +
    '<button class="wsp-ctbtn" data-act="zoom-in" title="Zoom In">+</button>' +
    '<button class="wsp-ctbtn" data-act="reset-zoom" title="Reset Zoom">1:1</button>' +
    '<button class="wsp-ctbtn" data-act="fit-all" title="Fit All">FIT</button>' +
    '<span class="wsp-ct-sep"></span>' +
    '<button class="wsp-ctbtn" data-act="navigator" title="Panel Navigator">TOOLS</button>' +
    '<button class="wsp-ctbtn" data-act="snap-toggle" title="Toggle Snapping">SNAP</button>' +
    '<button class="wsp-ctbtn" data-act="lock-layout" title="Lock Layout (prevents all drag/resize)">LOCK</button>' +
    '<span class="wsp-ct-sep"></span>' +
    '<button class="wsp-ctbtn" data-act="undo" title="Undo Close">↶</button>' +
    '<button class="wsp-ctbtn" data-act="redo" title="Redo">↷</button>' +
    '<span class="wsp-ct-sep"></span>' +
    '<button class="wsp-ctbtn" data-act="save" title="Save Layout">SAVE</button>' +
    '<button class="wsp-ctbtn" data-act="layouts" title="Saved Layouts">LAYOUTS</button>' +
    '<button class="wsp-ctbtn" data-act="restore-default" title="Restore Default Layout">DEFAULT</button>' +
    '<button class="wsp-ctbtn wsp-ctbtn-danger" data-act="reset-workspace" title="Reset Workspace to a blank canvas">RESET</button>';

  const zoomReadout = el.querySelector('[data-role="zoom-readout"]');
  const panModeBtn = el.querySelector('[data-act="pan-mode"]');
  const snapBtn = el.querySelector('[data-act="snap-toggle"]');
  const lockBtn = el.querySelector('[data-act="lock-layout"]');

  function refresh() {
    zoomReadout.textContent = Math.round(canvas.camera.zoom * 100) + '%';
    panModeBtn.textContent = canvas.mode === 'pan' ? 'PAN' : 'SELECT';
    panModeBtn.classList.toggle('act', canvas.mode === 'pan');
    snapBtn.classList.toggle('act', canvas.snap.enabled);
    lockBtn.classList.toggle('act', !!canvas.layoutLocked);
  }
  refresh();

  let navigatorEl = null;
  let navigatorOutsideHandler = null;
  function closeNavigator() {
    navigatorEl?.remove();
    navigatorEl = null;
    // Same leak-on-item-click hazard as closeAddToolLauncher() above — must
    // clean up here too, not just inside the handler itself.
    if (navigatorOutsideHandler) {
      document.removeEventListener('click', navigatorOutsideHandler);
      navigatorOutsideHandler = null;
    }
  }
  function openNavigator(anchorEl) {
    closeNavigator();
    const menu = document.createElement('div');
    menu.className = 'wsp-launcher wsp-canvas-navigator';
    if (!canvas.panels.length) {
      menu.innerHTML = '<div class="wsp-launcher-empty">No tools on this canvas</div>';
    } else {
      menu.innerHTML = [...canvas.panels].sort((a, b) => b.z - a.z).map((p) =>
        '<div class="wsp-canvas-nav-item" data-id="' + p.id + '">' +
          '<span class="wsp-panel-link" data-color="' + esc(p.linkGroup) + '" style="pointer-events:none;"></span>' +
          '<span>' + esc(p.title) + '</span>' +
        '</div>'
      ).join('');
    }
    document.body.appendChild(menu);
    const r = anchorEl.getBoundingClientRect();
    menu.style.left = Math.min(r.left, window.innerWidth - 240) + 'px';
    menu.style.top = (r.bottom + 4) + 'px';
    menu.querySelectorAll('.wsp-canvas-nav-item').forEach((row) => {
      row.addEventListener('click', () => { canvas.focusPanel(row.dataset.id); closeNavigator(); });
    });
    navigatorEl = menu;
    navigatorOutsideHandler = (e) => {
      if (!menu.contains(e.target) && e.target !== anchorEl) closeNavigator();
    };
    setTimeout(() => document.addEventListener('click', navigatorOutsideHandler), 0);
  }

  el.addEventListener('click', (e) => {
    const btn = e.target.closest('.wsp-ctbtn');
    if (!btn) return;
    switch (btn.dataset.act) {
      case 'add-tool': (onAddToolRequest || ((b) => openAddToolLauncher(canvas, b)))(btn); break;
      case 'pan-mode': canvas.mode = canvas.mode === 'pan' ? 'select' : 'pan'; refresh(); break;
      case 'zoom-out': {
        const next = [...ZOOM_STEPS].reverse().find((z) => z < canvas.camera.zoom - 0.001) || ZOOM_STEPS[0];
        canvas.zoomToViewportCenter(next);
        break;
      }
      case 'zoom-in': {
        const next = ZOOM_STEPS.find((z) => z > canvas.camera.zoom + 0.001) || ZOOM_STEPS[ZOOM_STEPS.length - 1];
        canvas.zoomToViewportCenter(next);
        break;
      }
      case 'reset-zoom': canvas.resetZoom(); break;
      case 'fit-all': canvas.fitAll(); break;
      case 'navigator': navigatorEl ? closeNavigator() : openNavigator(btn); break;
      case 'snap-toggle': canvas.snap.enabled = !canvas.snap.enabled; canvas._emitChange(); refresh(); break;
      case 'lock-layout': canvas.layoutLocked = !canvas.layoutLocked; canvas._emitChange(); refresh(); break;
      case 'undo': canvas.undo(); break;
      case 'redo': canvas.redo(); break;
      case 'save': onSaveRequest ? onSaveRequest() : canvas._emitChange(); break;
      case 'layouts': _layoutsEl ? closeLayoutsPopover() : openLayoutsPopover(canvas, btn); break;
      case 'restore-default': canvas.restoreDefault(); break;
      case 'reset-workspace':
        if (window.confirm('Reset this workspace to a blank canvas? This cannot be undone.')) canvas.resetWorkspace();
        break;
    }
  });

  // Keeps the readout/toggle states live for changes that happen outside
  // the toolbar itself (wheel-zoom, drag-pan, keyboard shortcuts, etc).
  const interval = setInterval(refresh, 200);

  return {
    el,
    refresh,
    destroy: () => { clearInterval(interval); closeNavigator(); closeLayoutsPopover(); el.remove(); },
  };
}
