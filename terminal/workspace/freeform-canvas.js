// Generic, workspace-agnostic free-form pan/zoom canvas engine. Renders a
// large virtual "world" (CSS-transformed for pan/zoom) inside a fixed
// "viewport", with panels as position:absolute children of the world.
//
// Has ZERO hardcoded knowledge of any specific workspace's tool types — the
// Add Panel catalog is GLOBAL (tool-registry.js's getGlobalCatalog(), every
// registered widget app-wide), not supplied per-canvas. Callers only supply
// `plannedEntries` (small, workspace-specific PLANNED/not-yet-built catalog
// additions, e.g. options-canvas.js's IV Smile/GEX/Delta sub-component
// entries) + `defaultLayoutPresets`. Options-specific wiring lives in
// options-canvas.js, not here, so this same engine powers every workspace.
//
// Stage 1 scope: viewport/world/camera, pan (middle-mouse, spacebar+drag,
// trackpad wheel), zoom (Ctrl/Cmd+wheel, centered on cursor), background
// grid, empty-state overlay, serialize/deserialize of camera+snap+panels
// (panels themselves are mounted starting Stage 2 — freeform-panel.js).

import { mountTool, isDuplicable } from './tool-registry.js';
import { createFreeformPanel } from './freeform-panel.js';
import { createFreeformToolbar, openAddToolLauncher } from './freeform-toolbar.js';
import { setSymbol, onSymbol } from './link-store.js';

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.0;
export const ZOOM_STEPS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
export const GRID_SIZES = { off: null, fine: 8, medium: 20, large: 40 };
const MAJOR_GRID_MULTIPLE = 5;
const MIN_PANEL_W = 200;
const MIN_PANEL_H = 120;
const DEFAULT_PANEL_W = 360;
const DEFAULT_PANEL_H = 260;
const SNAP_THRESHOLD_PX = 8; // world px — post screen->world conversion, so tighter zoomed in, looser zoomed out

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function uid() { return 'fpanel_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Resize math: edges you're not dragging stay anchored. N/W-family handles
// move the origin as well as the size; S/E-family only change size.
function applyHandleDelta(handle, r, dx, dy) {
  let { x, y, w, h } = r;
  if (handle.includes('e')) w = r.w + dx;
  if (handle.includes('w')) { w = r.w - dx; x = r.x + dx; }
  if (handle.includes('s')) h = r.h + dy;
  if (handle.includes('n')) { h = r.h - dy; y = r.y + dy; }
  return { x, y, w, h };
}

export class FreeformCanvas {
  constructor({ mountEl, plannedEntries = {}, defaultLayoutPresets = {}, onChange = null, onAddToolRequest = null, onSaveRequest = null, showToolbar = true, workspaceTemplateId = null }) {
    this.mountEl = mountEl;
    this.plannedEntries = plannedEntries;
    this.defaultLayoutPresets = defaultLayoutPresets;
    // Which "type" of workspace this canvas belongs to (e.g. 'options') —
    // shared by every tab duplicated from the same origin, distinct from
    // this specific tab's own workspace id. Scopes layout-library.js's
    // saved layouts so a saved layout can be loaded into any tab of the
    // same type. Purely a passthrough for the toolbar's LAYOUTS popover —
    // the canvas itself never reads this.
    this.workspaceTemplateId = workspaceTemplateId;
    this.opts = { onChange, onAddToolRequest, onSaveRequest, showToolbar };
    this.toolbar = null;

    this.camera = { x: 0, y: 0, zoom: 1 };
    this.snap = { enabled: true, grid: 'medium' };
    this.nextZ = 1;
    this.panels = [];
    this.mode = 'select'; // 'select' | 'pan'
    this.layoutLocked = false; // workspace-wide — overrides per-panel `locked` when true

    this._isSpaceDown = false;
    this._isPanning = false;
    this._undoStack = []; // { type:'close', panel:{...snapshot} }
    this._redoStack = [];

    this.viewportEl = null;
    this.worldEl = null;
    this.emptyStateEl = null;
    this._onKeyDown = null;
    this._onKeyUp = null;
    this._needsInitialFrame = false;

    this._panelChrome = new Map(); // panelId -> handle from createFreeformPanel
    this._panelMounts = new Map(); // panelId -> handle from mountTool
  }

  // ── Mount / lifecycle ────────────────────────────────────────────────

  mount(json) {
    const isFresh = !json || !json.camera;
    this._loadFromJson(json);
    this._buildDom();
    this._wireEvents();
    for (const rec of this.panels) this._mountPanel(rec);
    this._updateDock();
    if (isFresh) {
      // No real persisted camera to trust — frame using the ACTUAL runtime
      // viewport size (fitAll/center both read getBoundingClientRect() at
      // call time) rather than any hardcoded guess a preset factory might
      // have baked in, since that guess can't know the real app's chrome
      // height and would misplace panels near/above the visible top edge.
      // WorkspaceManager mounts every workspace up front, including ones
      // still hidden (display:none) behind an inactive tab — a hidden
      // container reports zero size, which would make fitAll() compute a
      // garbage camera. Defer framing until this workspace is actually
      // shown (see ensureFramed(), called from gotoWorkspace()).
      if (this._isVisible()) this._frameForFreshLoad();
      else this._needsInitialFrame = true;
    } else {
      this._applyTransform();
    }
    this._renderEmptyState();
    if (this.opts.showToolbar) {
      this.toolbar = createFreeformToolbar(this, {
        // Passed through as-is (not wrapped) — the toolbar does its own
        // `onAddToolRequest || openAddToolLauncher(...)` fallback, which
        // only works if a genuinely-unset override stays falsy here.
        onAddToolRequest: this.opts.onAddToolRequest,
        onSaveRequest: this.opts.onSaveRequest,
      });
      this.viewportEl.appendChild(this.toolbar.el);
    }
  }

  destroy() {
    this.toolbar?.destroy();
    this.toolbar = null;
    for (const [, mount] of this._panelMounts) mount?.destroy?.();
    this._panelMounts.clear();
    for (const [, chrome] of this._panelChrome) chrome.destroy();
    this._panelChrome.clear();
    if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
    if (this._onKeyUp) window.removeEventListener('keyup', this._onKeyUp);
    this.mountEl.innerHTML = '';
  }

  // ── Panel CRUD ───────────────────────────────────────────────────────

  addPanel(toolType, fields = {}) {
    const w = fields.w || DEFAULT_PANEL_W, h = fields.h || DEFAULT_PANEL_H;
    const pos = fields.x != null && fields.y != null ? { x: fields.x, y: fields.y } : this._findFreeArea(w, h);
    const rec = {
      id: uid(),
      toolType,
      title: fields.title || toolType,
      x: pos.x, y: pos.y, w, h,
      // Captured once, immutable afterward — what "Reset Position" reverts to.
      origX: pos.x, origY: pos.y, origW: w, origH: h,
      z: this.nextZ++,
      symbol: fields.symbol || 'SPY',
      linkGroup: fields.linkGroup || 'unlinked',
      minimized: false,
      docked: false,
      locked: false,
      opts: fields.opts || {},
    };
    this.panels.push(rec);
    this._mountPanel(rec);
    this._renderEmptyState();
    if (!fields._fromUndo) this._redoStack = [];
    this._emitChange();
    return rec.id;
  }

  removePanel(panelId, { skipUndo = false } = {}) {
    const idx = this.panels.findIndex((p) => p.id === panelId);
    if (idx === -1) return;
    if (!skipUndo) {
      this._undoStack.push({ type: 'close', panel: { ...this.panels[idx] } });
      if (this._undoStack.length > 10) this._undoStack.shift();
      this._redoStack = [];
    }
    this._panelMounts.get(panelId)?.destroy?.();
    this._panelMounts.delete(panelId);
    this._panelChrome.get(panelId)?.destroy();
    this._panelChrome.delete(panelId);
    this.panels.splice(idx, 1);
    this._renderEmptyState();
    this._updateDock();
    this._emitChange();
  }

  // ── Undo / Redo (close only, per requirement 1's own "where practical") ─

  undo() {
    const action = this._undoStack.pop();
    if (!action || action.type !== 'close') return;
    const rec = { ...action.panel };
    const overlaps = this.panels.some((p) => rec.x < p.x + p.w && rec.x + rec.w > p.x && rec.y < p.y + p.h && rec.y + rec.h > p.y);
    if (overlaps) { const pos = this._findFreeArea(rec.w, rec.h); rec.x = pos.x; rec.y = pos.y; }
    rec.z = this.nextZ++;
    this.panels.push(rec);
    this._mountPanel(rec);
    this._renderEmptyState();
    this._updateDock();
    this._redoStack.push({ type: 'close', panel: { ...rec } });
    this._emitChange();
  }

  redo() {
    const action = this._redoStack.pop();
    if (!action || action.type !== 'close') return;
    this.removePanel(action.panel.id, { skipUndo: true });
    this._undoStack.push(action);
  }

  // ── Focus / navigator support ────────────────────────────────────────

  focusPanel(panelId) {
    const rec = this.panels.find((p) => p.id === panelId);
    if (!rec) return;
    rec.z = this.nextZ++;
    const chrome = this._panelChrome.get(panelId);
    chrome?.setZ(rec.z);
    const r = this.viewportEl.getBoundingClientRect();
    const cx = rec.x + rec.w / 2, cy = rec.y + rec.h / 2;
    this.camera.x = r.width / 2 - cx * this.camera.zoom;
    this.camera.y = r.height / 2 - cy * this.camera.zoom;
    this._applyTransform();
    this._emitChange();
    if (chrome) {
      chrome.el.classList.add('wsp-panel-flash');
      setTimeout(() => chrome.el.classList.remove('wsp-panel-flash'), 600);
    }
  }

  // ── Restore default / reset ─────────────────────────────────────────

  _teardownAllPanels() {
    for (const [, mount] of this._panelMounts) mount?.destroy?.();
    this._panelMounts.clear();
    for (const [, chrome] of this._panelChrome) chrome.destroy();
    this._panelChrome.clear();
  }

  restoreDefault(presetId = 'default') {
    const factory = this.defaultLayoutPresets[presetId];
    this.loadLayoutJson(factory ? factory() : { panels: [] });
  }

  // Replaces the canvas's entire current layout with an arbitrary
  // serialized layout — from serialize(), a layout-library entry
  // (layout-library.js), or an imported file. Same mounting path
  // restoreDefault() uses for its own preset factories.
  loadLayoutJson(json) {
    this._teardownAllPanels();
    this._loadFromJson(json);
    for (const rec of this.panels) this._mountPanel(rec);
    this._updateDock();
    this._renderEmptyState();
    this._undoStack = [];
    this._redoStack = [];
    this._frameForFreshLoad(); // always reframe on load, regardless of any camera the layout itself provided
    this._emitChange();
  }

  _isVisible() {
    const r = this.viewportEl.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  // Called by WorkspaceManager.gotoWorkspace() right after making this
  // workspace's container visible — completes whatever framing mount()
  // deferred because the container was still hidden (zero-size) at load
  // time. A no-op once framing has actually happened (or was never needed).
  ensureFramed() {
    if (this._needsInitialFrame && this._isVisible()) {
      this._needsInitialFrame = false;
      this._frameForFreshLoad();
    }
  }

  // Frames newly-loaded content using the ACTUAL runtime viewport size
  // (fitAll/center both read getBoundingClientRect() at call time) — used
  // whenever there's no real persisted camera to trust, since a preset
  // factory can't know the real app's chrome height ahead of time and a
  // hardcoded guess would misplace panels near/above the visible top edge.
  _frameForFreshLoad() {
    if (this.panels.length) {
      this.fitAll();
    } else {
      const r = this.viewportEl.getBoundingClientRect();
      this.camera.x = r.width / 2;
      this.camera.y = r.height / 2;
      this.camera.zoom = 1;
      this._applyTransform();
    }
  }

  resetWorkspace() {
    this._teardownAllPanels();
    this.panels = [];
    this.nextZ = 1;
    this._undoStack = [];
    this._redoStack = [];
    const r = this.viewportEl.getBoundingClientRect();
    this.camera = { x: r.width / 2, y: r.height / 2, zoom: 1 };
    this._applyTransform();
    this._renderEmptyState();
    this._updateDock();
    this._emitChange();
  }

  _mountPanel(rec) {
    const chrome = createFreeformPanel({
      canvas: this,
      id: rec.id, title: rec.title, linkGroup: rec.linkGroup,
      duplicable: isDuplicable(rec.toolType), locked: rec.locked,
      x: rec.x, y: rec.y, w: rec.w, h: rec.h, z: rec.z,
      showSymbolInput: !!rec.opts?._showSymbolInput,
      symbol: rec.symbol,
      onEvent: (act, data) => this._handlePanelEvent(rec.id, act, data),
    });
    chrome.setMinimized(rec.minimized);
    chrome.setDocked(rec.docked);
    this.worldEl.appendChild(chrome.el);
    this._panelChrome.set(rec.id, chrome);
    const mount = mountTool(rec.toolType, chrome.bodyEl, {
      ...rec.opts,
      label: rec.title,
      symbol: rec.symbol,
      onSymbolChange: (fn) => this._subscribePanelSymbol(rec, fn),
      onSymbolPick: (sym) => this._handleSymbolPick(rec, sym),
    });
    this._panelMounts.set(rec.id, mount);
  }

  // Each panel carries its OWN symbol; an optional shared link-group (via
  // the existing app-wide link-store.js pub-sub, same mechanism Dashboard/
  // Markets panels already use) lets several panels track one symbol
  // together. 'unlinked' panels get no cross-panel subscription at all —
  // matches link-store.js's own documented semantics.
  _subscribePanelSymbol(rec, toolFn) {
    if (rec.linkGroup === 'unlinked') return () => {};
    return onSymbol(rec.linkGroup, (sym) => {
      rec.symbol = sym;
      this._panelChrome.get(rec.id)?.setSymbol(sym);
      toolFn(sym);
      this._emitChange();
    });
  }

  _handleSymbolPick(rec, sym) {
    const clean = String(sym || '').trim().toUpperCase();
    if (!clean) return;
    if (rec.linkGroup !== 'unlinked') {
      setSymbol(rec.linkGroup, clean); // fires every panel's own subscription in this group, including this one
    } else {
      rec.symbol = clean;
      this._panelChrome.get(rec.id)?.setSymbol(clean);
      this._remountPanel(rec);
      this._emitChange();
    }
  }

  _remountPanel(rec) {
    this._panelMounts.get(rec.id)?.destroy?.();
    const mount = mountTool(rec.toolType, this._panelChrome.get(rec.id).bodyEl, {
      ...rec.opts,
      label: rec.title,
      symbol: rec.symbol,
      onSymbolChange: (fn) => this._subscribePanelSymbol(rec, fn),
      onSymbolPick: (sym) => this._handleSymbolPick(rec, sym),
    });
    this._panelMounts.set(rec.id, mount);
  }

  _findFreeArea(w = DEFAULT_PANEL_W, h = DEFAULT_PANEL_H) {
    const r = this.viewportEl.getBoundingClientRect();
    const topLeft = this.screenToWorld(r.left, r.top);
    const botRight = this.screenToWorld(r.right, r.bottom);
    const visW = botRight.x - topLeft.x, visH = botRight.y - topLeft.y;
    const cx = topLeft.x + visW / 2 - w / 2;
    const cy = topLeft.y + visH / 2 - h / 2;
    const overlaps = (x, y) => this.panels.some((p) => x < p.x + p.w && x + w > p.x && y < p.y + p.h && y + h > p.y);
    if (!overlaps(cx, cy)) return { x: cx, y: cy };
    const step = Math.round(Math.max(w, h) * 0.35);
    for (let ring = 1; ring <= 12; ring++) {
      const offsets = [
        [ring * step, 0], [-ring * step, 0], [0, ring * step], [0, -ring * step],
        [ring * step, ring * step], [-ring * step, -ring * step], [ring * step, -ring * step], [-ring * step, ring * step],
      ];
      for (const [dx, dy] of offsets) {
        const x = cx + dx, y = cy + dy;
        if (!overlaps(x, y)) return { x, y };
      }
    }
    return { x: cx, y: cy };
  }

  // ── Panel events ─────────────────────────────────────────────────────

  _handlePanelEvent(panelId, act, data) {
    const rec = this.panels.find((p) => p.id === panelId);
    if (!rec) return;
    switch (act) {
      case 'close':
        this.removePanel(panelId);
        break;
      case 'bring-to-front':
        rec.z = this.nextZ++;
        this._panelChrome.get(panelId)?.setZ(rec.z);
        this._emitChange();
        break;
      case 'z-order':
        if (data.action === 'front') rec.z = this.nextZ++;
        else if (data.action === 'backward') rec.z = Math.max(0, rec.z - 1);
        else if (data.action === 'back') rec.z = 0;
        this._panelChrome.get(panelId)?.setZ(rec.z);
        this._emitChange();
        break;
      case 'minimize-toggle':
        rec.minimized = !rec.minimized;
        this._panelChrome.get(panelId)?.setMinimized(rec.minimized);
        this._emitChange();
        break;
      case 'lock-toggle':
        rec.locked = !rec.locked;
        this._panelChrome.get(panelId)?.setLocked(rec.locked);
        this._emitChange();
        break;
      case 'dock-toggle':
        rec.docked = !rec.docked;
        if (!rec.docked) rec.z = this.nextZ++; // bring to front on restore
        this._panelChrome.get(panelId)?.setDocked(rec.docked);
        this._panelChrome.get(panelId)?.setZ(rec.z);
        this._updateDock();
        this._emitChange();
        break;
      case 'reset-position':
        rec.x = rec.origX; rec.y = rec.origY; rec.w = rec.origW; rec.h = rec.origH;
        this._panelChrome.get(panelId)?.setRect(rec.x, rec.y, rec.w, rec.h);
        this._emitChange();
        break;
      case 'maximize-toggle':
        this._toggleMaximize(rec);
        break;
      case 'duplicate':
        if (!isDuplicable(rec.toolType)) return;
        this.addPanel(rec.toolType, { title: rec.title, x: rec.x + 24, y: rec.y + 24, w: rec.w, h: rec.h, symbol: rec.symbol, opts: rec.opts });
        break;
      case 'link-cycle':
        rec.linkGroup = data.linkGroup;
        this._remountPanel(rec); // re-subscribe (or unsubscribe) under the new link group
        this._emitChange();
        break;
      case 'symbol-change':
        this._handleSymbolPick(rec, data.symbol);
        break;
      case 'move-start':
        this._startMove(rec, data.event);
        break;
      case 'resize-start':
        this._startResize(rec, data.handle, data.event);
        break;
    }
  }

  _toggleMaximize(rec) {
    if (rec._maximized) {
      Object.assign(rec, rec._preMaximize);
      delete rec._preMaximize;
      rec._maximized = false;
    } else {
      rec._preMaximize = { x: rec.x, y: rec.y, w: rec.w, h: rec.h };
      const r = this.viewportEl.getBoundingClientRect();
      const topLeft = this.screenToWorld(r.left, r.top);
      const botRight = this.screenToWorld(r.right, r.bottom);
      rec.x = topLeft.x; rec.y = topLeft.y;
      rec.w = botRight.x - topLeft.x; rec.h = botRight.y - topLeft.y;
      rec._maximized = true;
    }
    rec.z = this.nextZ++;
    const chrome = this._panelChrome.get(rec.id);
    chrome?.setRect(rec.x, rec.y, rec.w, rec.h);
    chrome?.setZ(rec.z);
    this._emitChange();
  }

  _startMove(rec, e) {
    const startWorld = this.screenToWorld(e.clientX, e.clientY);
    const startX = rec.x, startY = rec.y;
    const onMove = (ev) => {
      const cur = this.screenToWorld(ev.clientX, ev.clientY);
      let x = startX + (cur.x - startWorld.x);
      let y = startY + (cur.y - startWorld.y);
      if (this.snap.enabled && !ev.altKey) ({ x, y } = this._applySnap(rec, x, y, rec.w, rec.h));
      else this._clearActiveGuides();
      rec.x = x; rec.y = y;
      this._panelChrome.get(rec.id)?.setRect(x, y, rec.w, rec.h);
      this._updateSnapGuides();
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      this._clearSnapGuides();
      this._emitChange();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  _startResize(rec, handle, e) {
    const startWorld = this.screenToWorld(e.clientX, e.clientY);
    const startRect = { x: rec.x, y: rec.y, w: rec.w, h: rec.h };
    const onMove = (ev) => {
      const cur = this.screenToWorld(ev.clientX, ev.clientY);
      const dx = cur.x - startWorld.x, dy = cur.y - startWorld.y;
      let { x, y, w, h } = applyHandleDelta(handle, startRect, dx, dy);
      w = Math.max(MIN_PANEL_W, w);
      h = Math.max(MIN_PANEL_H, h);
      if (this.snap.enabled && !ev.altKey) ({ x, y, w, h } = this._applySnapResize(rec, handle, x, y, w, h));
      else this._clearActiveGuides();
      rec.x = x; rec.y = y; rec.w = w; rec.h = h;
      this._panelChrome.get(rec.id)?.setRect(x, y, w, h);
      this._updateSnapGuides();
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      this._clearSnapGuides();
      this._emitChange();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  // ── Snapping ─────────────────────────────────────────────────────────
  //
  // Lightweight, synchronous, computed fresh on every drag/resize mousemove
  // tick — no separate animation loop. Grid candidates come from the
  // current snap.grid setting; panel-edge candidates come from every OTHER
  // panel's left/right/top/bottom. Equal-spacing guides (offered, not
  // forced, per the plan) are deferred to a later polish pass — grid +
  // panel-edge snapping covers the primary interaction this stage verifies.

  _nearestCandidate(value, candidates) {
    let best = null, bestDist = SNAP_THRESHOLD_PX;
    for (const c of candidates) {
      const d = Math.abs(value - c.v);
      if (d < bestDist) { bestDist = d; best = c; }
    }
    return best;
  }

  _gridCandidatesAround(pos, size, gridPx) {
    if (!gridPx) return [];
    return [
      { v: Math.round(pos / gridPx) * gridPx, source: 'grid' },
      { v: Math.round((pos + size) / gridPx) * gridPx - size, source: 'grid' },
    ];
  }

  _applySnap(rec, x, y, w, h) {
    const gridPx = GRID_SIZES[this.snap.grid];
    const others = this.panels.filter((p) => p.id !== rec.id);
    const xCands = others.flatMap((p) => [{ v: p.x, source: 'panel' }, { v: p.x + p.w, source: 'panel' }]).concat(this._gridCandidatesAround(x, w, gridPx));
    const yCands = others.flatMap((p) => [{ v: p.y, source: 'panel' }, { v: p.y + p.h, source: 'panel' }]).concat(this._gridCandidatesAround(y, h, gridPx));

    const snapLeft = this._nearestCandidate(x, xCands);
    const snapRight = this._nearestCandidate(x + w, xCands);
    let sx = x, guideX = null;
    if (snapLeft && (!snapRight || Math.abs(x - snapLeft.v) <= Math.abs(x + w - snapRight.v))) {
      sx = snapLeft.v; guideX = snapLeft;
    } else if (snapRight) {
      sx = snapRight.v - w; guideX = snapRight;
    }

    const snapTop = this._nearestCandidate(y, yCands);
    const snapBottom = this._nearestCandidate(y + h, yCands);
    let sy = y, guideY = null;
    if (snapTop && (!snapBottom || Math.abs(y - snapTop.v) <= Math.abs(y + h - snapBottom.v))) {
      sy = snapTop.v; guideY = snapTop;
    } else if (snapBottom) {
      sy = snapBottom.v - h; guideY = snapBottom;
    }

    this._activeGuides = { x: guideX, y: guideY };
    return { x: sx, y: sy };
  }

  _applySnapResize(rec, handle, x, y, w, h) {
    const gridPx = GRID_SIZES[this.snap.grid];
    const others = this.panels.filter((p) => p.id !== rec.id);
    const xCands = others.flatMap((p) => [{ v: p.x, source: 'panel' }, { v: p.x + p.w, source: 'panel' }]);
    const yCands = others.flatMap((p) => [{ v: p.y, source: 'panel' }, { v: p.y + p.h, source: 'panel' }]);
    let sx = x, sy = y, sw = w, sh = h;
    const guides = { x: null, y: null };

    if (handle.includes('e')) {
      const cands = gridPx ? xCands.concat([{ v: Math.round((x + w) / gridPx) * gridPx, source: 'grid' }]) : xCands;
      const snap = this._nearestCandidate(x + w, cands);
      if (snap) { sw = snap.v - x; guides.x = snap; }
    }
    if (handle.includes('w')) {
      const cands = gridPx ? xCands.concat([{ v: Math.round(x / gridPx) * gridPx, source: 'grid' }]) : xCands;
      const snap = this._nearestCandidate(x, cands);
      if (snap) { sw = w + (x - snap.v); sx = snap.v; guides.x = snap; }
    }
    if (handle.includes('s')) {
      const cands = gridPx ? yCands.concat([{ v: Math.round((y + h) / gridPx) * gridPx, source: 'grid' }]) : yCands;
      const snap = this._nearestCandidate(y + h, cands);
      if (snap) { sh = snap.v - y; guides.y = snap; }
    }
    if (handle.includes('n')) {
      const cands = gridPx ? yCands.concat([{ v: Math.round(y / gridPx) * gridPx, source: 'grid' }]) : yCands;
      const snap = this._nearestCandidate(y, cands);
      if (snap) { sh = h + (y - snap.v); sy = snap.v; guides.y = snap; }
    }

    this._activeGuides = guides;
    return { x: sx, y: sy, w: Math.max(MIN_PANEL_W, sw), h: Math.max(MIN_PANEL_H, sh) };
  }

  _clearActiveGuides() {
    this._activeGuides = null;
    this._updateSnapGuides();
  }

  _updateSnapGuides() {
    if (!this._guideEls) {
      const gx = document.createElement('div');
      const gy = document.createElement('div');
      gx.className = 'wsp-canvas-guide wsp-canvas-guide-v';
      gy.className = 'wsp-canvas-guide wsp-canvas-guide-h';
      this.viewportEl.appendChild(gx);
      this.viewportEl.appendChild(gy);
      this._guideEls = { x: gx, y: gy };
    }
    const guides = this._activeGuides || {};
    const r = this.viewportEl.getBoundingClientRect();
    if (guides.x) {
      const screenX = this.worldToScreen(guides.x.v, 0).x - r.left;
      this._guideEls.x.style.left = screenX + 'px';
      this._guideEls.x.style.background = guides.x.source === 'grid' ? 'var(--orange, #ff8c00)' : 'var(--cyan, #00bcd4)';
      this._guideEls.x.style.display = 'block';
    } else {
      this._guideEls.x.style.display = 'none';
    }
    if (guides.y) {
      const screenY = this.worldToScreen(0, guides.y.v).y - r.top;
      this._guideEls.y.style.top = screenY + 'px';
      this._guideEls.y.style.background = guides.y.source === 'grid' ? 'var(--orange, #ff8c00)' : 'var(--cyan, #00bcd4)';
      this._guideEls.y.style.display = 'block';
    } else {
      this._guideEls.y.style.display = 'none';
    }
  }

  _clearSnapGuides() {
    this._activeGuides = null;
    if (this._guideEls) {
      this._guideEls.x.style.display = 'none';
      this._guideEls.y.style.display = 'none';
    }
  }

  _buildDom() {
    this.mountEl.innerHTML = '';
    this.mountEl.classList.add('wsp-canvas-root');

    const viewport = document.createElement('div');
    viewport.className = 'wsp-canvas-viewport';
    this.mountEl.appendChild(viewport);
    this.viewportEl = viewport;

    const world = document.createElement('div');
    world.className = 'wsp-canvas-world';
    viewport.appendChild(world);
    this.worldEl = world;

    const dock = document.createElement('div');
    dock.className = 'wsp-canvas-dock';
    dock.style.display = 'none';
    viewport.appendChild(dock);
    this._dockEl = dock;
  }

  // ── Coordinate conversion ────────────────────────────────────────────

  screenToWorld(clientX, clientY) {
    const r = this.viewportEl.getBoundingClientRect();
    return {
      x: (clientX - r.left - this.camera.x) / this.camera.zoom,
      y: (clientY - r.top - this.camera.y) / this.camera.zoom,
    };
  }

  worldToScreen(worldX, worldY) {
    const r = this.viewportEl.getBoundingClientRect();
    return {
      x: worldX * this.camera.zoom + this.camera.x + r.left,
      y: worldY * this.camera.zoom + this.camera.y + r.top,
    };
  }

  // ── Pan ──────────────────────────────────────────────────────────────

  get isSpacePanning() { return this._isSpaceDown; }

  _wireEvents() {
    this.viewportEl.addEventListener('mousedown', (e) => this._onViewportMouseDown(e));
    this.viewportEl.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
    this._onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && !this._isTypingTarget(e.target)) {
        this._isSpaceDown = true;
        this.viewportEl.classList.add('wsp-canvas-space');
      }
    };
    this._onKeyUp = (e) => {
      if (e.code === 'Space') {
        this._isSpaceDown = false;
        this.viewportEl.classList.remove('wsp-canvas-space');
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _isTypingTarget(el) {
    const tag = el?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable;
  }

  _onViewportMouseDown(e) {
    const isMiddle = e.button === 1;
    const isSpaceLeft = e.button === 0 && this._isSpaceDown;
    const isPanModeLeft = e.button === 0 && this.mode === 'pan';
    if (!isMiddle && !isSpaceLeft && !isPanModeLeft) return;
    e.preventDefault();
    this._startPan(e);
  }

  _startPan(e) {
    this._isPanning = true;
    this.viewportEl.classList.add('wsp-canvas-panning');
    const startX = e.clientX, startY = e.clientY;
    const startCamX = this.camera.x, startCamY = this.camera.y;
    const onMove = (ev) => {
      this.camera.x = startCamX + (ev.clientX - startX);
      this.camera.y = startCamY + (ev.clientY - startY);
      this._applyTransform();
    };
    const onUp = () => {
      this._isPanning = false;
      this.viewportEl.classList.remove('wsp-canvas-panning');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      this._emitChange();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  // ── Zoom ─────────────────────────────────────────────────────────────

  _onWheel(e) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const newZoom = this.camera.zoom * (1 - e.deltaY * 0.0015);
      this.zoomToPoint(newZoom, e.clientX, e.clientY);
      return;
    }
    // Plain wheel / trackpad two-finger pan.
    e.preventDefault();
    this.camera.x -= e.deltaX;
    this.camera.y -= e.deltaY;
    this._applyTransform();
    this._emitChange();
  }

  zoomToPoint(newZoom, clientX, clientY) {
    const r = this.viewportEl.getBoundingClientRect();
    const ax = clientX - r.left;
    const ay = clientY - r.top;
    const w = this.screenToWorld(clientX, clientY); // uses OLD zoom
    this.camera.zoom = clamp(newZoom, MIN_ZOOM, MAX_ZOOM);
    this.camera.x = ax - w.x * this.camera.zoom;
    this.camera.y = ay - w.y * this.camera.zoom;
    this._applyTransform();
    this._emitChange();
  }

  zoomToViewportCenter(newZoom) {
    const r = this.viewportEl.getBoundingClientRect();
    this.zoomToPoint(newZoom, r.left + r.width / 2, r.top + r.height / 2);
  }

  resetZoom() {
    this.zoomToViewportCenter(1);
  }

  fitAll() {
    if (!this.panels.length) return this.resetZoom();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of this.panels) {
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x + p.w); maxY = Math.max(maxY, p.y + p.h);
    }
    const bboxW = Math.max(1, maxX - minX), bboxH = Math.max(1, maxY - minY);
    const r = this.viewportEl.getBoundingClientRect();
    const newZoom = clamp(Math.min(r.width / bboxW, r.height / bboxH) * 0.9, MIN_ZOOM, MAX_ZOOM);
    const cx = minX + bboxW / 2, cy = minY + bboxH / 2;
    this.camera.zoom = newZoom;
    this.camera.x = r.width / 2 - cx * newZoom;
    this.camera.y = r.height / 2 - cy * newZoom;
    this._applyTransform();
    this._emitChange();
  }

  // ── Rendering ────────────────────────────────────────────────────────

  _applyTransform() {
    this.worldEl.style.transform = `translate(${this.camera.x}px, ${this.camera.y}px) scale(${this.camera.zoom})`;
    this._updateGridBackground();
  }

  _updateGridBackground() {
    const gridPx = GRID_SIZES[this.snap.grid] || GRID_SIZES.medium;
    const scaled = gridPx * this.camera.zoom;
    const majorScaled = scaled * MAJOR_GRID_MULTIPLE;
    const posX = ((this.camera.x % scaled) + scaled) % scaled;
    const posY = ((this.camera.y % scaled) + scaled) % scaled;
    const majPosX = ((this.camera.x % majorScaled) + majorScaled) % majorScaled;
    const majPosY = ((this.camera.y % majorScaled) + majorScaled) % majorScaled;
    this.viewportEl.style.backgroundImage =
      'radial-gradient(circle, rgba(255,255,255,0.05) 1px, transparent 1px),' +
      'radial-gradient(circle, rgba(255,140,0,0.10) 1.2px, transparent 1.2px)';
    this.viewportEl.style.backgroundSize = `${scaled}px ${scaled}px, ${majorScaled}px ${majorScaled}px`;
    this.viewportEl.style.backgroundPosition = `${posX}px ${posY}px, ${majPosX}px ${majPosY}px`;
  }

  _renderEmptyState() {
    if (this.panels.length > 0) {
      this.emptyStateEl?.remove();
      this.emptyStateEl = null;
      return;
    }
    if (this.emptyStateEl) return;
    const el = document.createElement('div');
    el.className = 'wsp-canvas-empty';
    el.innerHTML =
      '<div class="wsp-placeholder-icon">◇</div>' +
      '<div>Canvas is empty</div>' +
      '<button class="wsp-canvas-addtool-btn" type="button">+ ADD TOOL</button>';
    const addBtn = el.querySelector('.wsp-canvas-addtool-btn');
    addBtn.addEventListener('click', () => {
      (this.opts.onAddToolRequest || ((b) => openAddToolLauncher(this, b)))(addBtn);
    });
    this.viewportEl.appendChild(el);
    this.emptyStateEl = el;
  }

  // Small fixed strip at the bottom of the viewport listing one chip per
  // docked (minimized-to-dock) panel — distinct from "collapse to header",
  // which stays in place on the canvas. Rebuilt on any dock-state change
  // rather than diffed; panel counts here are small (dozens at most).
  _updateDock() {
    if (!this._dockEl) return;
    const docked = this.panels.filter((p) => p.docked);
    if (!docked.length) {
      this._dockEl.style.display = 'none';
      this._dockEl.innerHTML = '';
      return;
    }
    this._dockEl.style.display = 'flex';
    this._dockEl.innerHTML = docked.map((p) =>
      '<button class="wsp-canvas-dock-chip" data-id="' + p.id + '" title="Restore">' + escHtml(p.title) + '</button>'
    ).join('');
    this._dockEl.querySelectorAll('.wsp-canvas-dock-chip').forEach((btn) => {
      btn.addEventListener('click', () => this._handlePanelEvent(btn.dataset.id, 'dock-toggle', {}));
    });
  }

  // ── Serialization ────────────────────────────────────────────────────

  serialize() {
    return {
      version: 1,
      camera: { ...this.camera },
      snap: { ...this.snap },
      nextZ: this.nextZ,
      panels: this.panels.map((p) => ({ ...p })),
    };
  }

  _loadFromJson(json) {
    if (json && json.camera) this.camera = { ...json.camera };
    if (json && json.snap) this.snap = { ...json.snap };
    if (json && typeof json.nextZ === 'number') this.nextZ = json.nextZ;
    this.panels = json && Array.isArray(json.panels) ? json.panels.map((p) => ({ ...p })) : [];
  }

  _emitChange() {
    this.opts.onChange?.(this.serialize());
  }
}

// Regenerates every panel id in a serialized canvas layout — used by
// WorkspaceManager.duplicateWorkspace() for canvas-engine workspaces,
// analogous to layout-engine.js's regenerateIds() for tree-mode.
export function regenerateCanvasIds(layoutJson) {
  if (!layoutJson || !Array.isArray(layoutJson.panels)) return layoutJson;
  return {
    ...layoutJson,
    panels: layoutJson.panels.map((p) => ({ ...p, id: 'fpanel_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) })),
  };
}
