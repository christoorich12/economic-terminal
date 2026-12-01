import {retireChatWorkspace} from './retire-chat.mjs';
import { LayoutTree, uid } from './layout-engine.js';
import { createPanel } from './panel.js';
import { mountTool, isDuplicable } from './tool-registry.js';
import { setSymbol, onSymbol } from './link-store.js';
import * as persistence from './persistence.js';
import { FreeformCanvas, regenerateCanvasIds } from './freeform-canvas.js';

function mkLeaf(toolType, title, opts, size) {
  return LayoutTree.leaf({ toolType, title, opts: opts || {} }, size ?? 'auto');
}

function placeholderWorkspace(id, name, note) {
  return { type: 'split', id: uid('split'), direction: 'row', size: 'auto', children: [
    mkLeaf('placeholder', name, { label: name, tag: 'PLANNED', note: note || 'This workspace is not built yet.' }, 'auto'),
  ] };
}

function emptyWorkspace() {
  return { type: 'split', id: uid('split'), direction: 'row', size: 'auto', children: [
    mkLeaf('empty', 'Empty', {}, 'auto'),
  ] };
}

function mkWorkspace({ id, name, pinned = false, isDefault = false, layout, engine = 'tree', templateId = null }) {
  return {
    id, name, pinned, isDefault, engine,
    // Which "type" of workspace this is, for layout-library.js's saved-
    // layout scoping — defaults to this tab's own id (default templates
    // and freshly-created custom tabs are each their own type);
    // duplicateWorkspace() below carries the ORIGIN's templateId forward
    // instead, so a saved "options" layout still applies to a duplicated
    // Options tab.
    templateId: templateId || id,
    layout: layout || (engine === 'canvas' ? null : placeholderWorkspace(id, name)),
    maximizedPanelId: null,
  };
}

// The default bottom tabs. Real content for a given id is registered by that
// page's own module (see legacy-tools.js for "dashboard") via setDefaultLayout()
// — this file stays generic and has no built-in knowledge of index.html's DOM.
export const DEFAULT_WORKSPACE_TEMPLATES = [
  { id: 'dashboard', name: 'Dashboard', pinned: true, isDefault: true, engine: 'canvas' },
  { id: 'markets', name: 'Markets', isDefault: true, engine: 'canvas' },
  { id: 'options', name: 'Options', isDefault: true, engine: 'canvas' },
  { id: 'macro', name: 'Macro', isDefault: true, engine: 'canvas' },
  { id: 'research', name: 'Research', isDefault: true, engine: 'canvas' },
  { id: 'news', name: 'News', isDefault: true, engine: 'canvas' },
  { id: 'custom', name: 'Custom Workspace', isDefault: true, engine: 'canvas' },
  { id: 'portfolio', name: 'Portfolio', isDefault: true, engine: 'canvas' },

];

const layoutOverrides = new Map(); // workspaceId -> () => layoutTreeJSON (tree engine)
const canvasConfigOverrides = new Map(); // workspaceId -> { plannedEntries, defaultLayoutPresets } (canvas engine)

export function setDefaultLayout(workspaceId, layoutFactory) {
  layoutOverrides.set(workspaceId, layoutFactory);
}

// Registers the non-serializable config (tool catalog + default-layout
// presets) a canvas-engine workspace needs — mirrors setDefaultLayout()'s
// own module-scoped-override pattern, since neither can live on the
// serializable `ws` object itself. Called once by that workspace's own
// config module (e.g. options-canvas.js), same as setDefaultLayout().
export function setCanvasConfig(workspaceId, config) {
  canvasConfigOverrides.set(workspaceId, config);
}

function defaultLayoutFor(template) {
  if (template.engine === 'canvas') {
    // Canvas config is registered separately (setCanvasConfig) since it's
    // non-serializable (functions) — its own "default" preset factory, if
    // registered, is this template's real default layout; otherwise a
    // fresh empty canvas (FreeformCanvas.mount(null)) is the fallback.
    const config = canvasConfigOverrides.get(template.id);
    const factory = config?.defaultLayoutPresets?.default;
    return factory ? factory() : null;
  }
  const override = layoutOverrides.get(template.id);
  if (override) return override();
  return template.empty ? emptyWorkspace() : placeholderWorkspace(template.id, template.name);
}

export function defaultState() {
  return {
    schemaVersion: persistence.SCHEMA_VERSION,
    activeWorkspaceId: 'dashboard',
    tabOrder: DEFAULT_WORKSPACE_TEMPLATES.map((t) => t.id),
    workspaces: DEFAULT_WORKSPACE_TEMPLATES.map((t) =>
      mkWorkspace({ id: t.id, name: t.name, pinned: !!t.pinned, isDefault: true, engine: t.engine || 'tree', layout: defaultLayoutFor(t) })
    ),
  };
}

function regenerateIds(node) {
  if (node.type === 'leaf') {
    return { ...node, id: uid('leaf'), panel: { ...node.panel, id: uid('panel') } };
  }
  return { ...node, id: uid('split'), children: node.children.map(regenerateIds) };
}

export class WorkspaceManager {
  constructor({ tabBarEl, tabsListEl, addBtnEl, viewportEl, isAdmin = false, legacyActivate = null }) {
    this.tabBarEl = tabBarEl;
    this.tabsListEl = tabsListEl;
    this.addBtnEl = addBtnEl;
    this.viewportEl = viewportEl;
    this.isAdmin = isAdmin;
    this.legacyActivate = legacyActivate; // (workspaceId) => void, hook for gotoTab bridging (Step 3+)
    this.state = null;
    this.trees = new Map();      // workspaceId -> LayoutTree (engine:'tree' workspaces)
    this.canvases = new Map();   // workspaceId -> FreeformCanvas (engine:'canvas' workspaces)
    this.containers = new Map(); // workspaceId -> mounted container div (kept alive, display toggled)
    this._linkUnsubs = new Map(); // panelId -> unsubscribe fn
    this._mounts = new Map();    // panelId -> handle returned by mountTool
    this._dragTab = null;
    this._ctxMenuEl = null;
    this.onLauncherRequest = null; // set externally by launcher.js wiring
    this.onCanvasAddToolRequest = null; // (workspaceId, btnEl) => void — set externally per canvas-engine workspace's own Add Tool launcher
  }

  init() {
    this.state = persistence.load(defaultState);
    // Guard against a corrupt/partial persisted state (e.g. missing tabOrder entries).
    if (!this.state.workspaces?.length) this.state = defaultState();

    this.state = retireChatWorkspace(this.state, defaultState);
    for (const ws of this.state.workspaces) this._mountWorkspace(ws);
    this.renderTabs();
    this.gotoWorkspace(this.state.activeWorkspaceId || this.state.tabOrder[0], { silent: true });

    if (this.state._recovered) this._showRecoveryBanner();

    document.addEventListener('click', () => this._closeCtxMenu());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this._closeCtxMenu(); });

    if (this.addBtnEl) {
      this.addBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onLauncherRequest?.(this.addBtnEl);
      });
    }
  }

  // ── Workspace container lifecycle ────────────────────────────────────

  _mountWorkspace(ws) {
    const container = document.createElement('div');
    container.className = 'wsp-workspace-container';
    container.style.display = 'none';
    container.dataset.workspaceId = ws.id;
    this.viewportEl.appendChild(container);
    this.containers.set(ws.id, container);
    if (ws.engine === 'canvas') this._buildCanvas(ws, container);
    else this._buildTree(ws, container);
  }

  _buildCanvas(ws, container) {
    const config = canvasConfigOverrides.get(ws.id) || {};
    const canvas = new FreeformCanvas({
      mountEl: container,
      plannedEntries: config.plannedEntries || {},
      defaultLayoutPresets: config.defaultLayoutPresets || {},
      onChange: (json) => { ws.layout = json; this._persist(); },
      // null unless the app explicitly overrides it — FreeformCanvas falls
      // back to its own built-in global-catalog launcher popover when this
      // is null, so no per-workspace wiring is required for Add Tool to work.
      onAddToolRequest: this.onCanvasAddToolRequest ? (btn) => this.onCanvasAddToolRequest(ws.id, btn) : null,
      onSaveRequest: () => persistence.saveNow(this.state),
      workspaceTemplateId: ws.templateId,
    });
    this.canvases.set(ws.id, canvas);
    canvas.mount(ws.layout);
  }

  _showRecoveryBanner() {
    const banner = document.createElement('div');
    banner.className = 'wsp-recovery-banner';
    banner.innerHTML =
      '<span>Saved layout could not be loaded — restored defaults.</span>' +
      '<button class="wsp-recovery-dismiss" type="button" title="Dismiss">✕</button>';
    banner.querySelector('.wsp-recovery-dismiss').addEventListener('click', () => banner.remove());
    (this.viewportEl.parentElement || document.body).insertBefore(banner, this.viewportEl);
  }

  _buildTree(ws, container) {
    const tree = new LayoutTree(ws.layout, {
      minLeafPx: 120,
      renderLeaf: (node, slotEl) => this._renderLeaf(ws, node, slotEl),
      onChange: (json) => { ws.layout = json; this._persist(); },
    });
    // Must be set BEFORE tree.render(): render() synchronously calls
    // renderLeaf() for every leaf during this same call, and _renderLeaf()
    // reads this.trees.get(ws.id) to hand tools their own tree instance
    // (opts._tree) — if this ran after render(), every leaf mounted during
    // initial construction would receive opts._tree === undefined.
    this.trees.set(ws.id, tree);
    tree.render(container);
    if (ws.maximizedPanelId) {
      const leaf = tree.findLeafByPanelId(ws.maximizedPanelId);
      if (leaf) tree.maximizeLeaf(leaf.id);
    }
  }

  _renderLeaf(ws, node, slotEl) {
    const panel = createPanel({
      id: node.panel.id,
      title: node.panel.title,
      linkGroup: node.panel.linkGroup || 'unlinked',
      duplicable: isDuplicable(node.panel.toolType),
      onEvent: (act, data) => this._handlePanelEvent(ws, node, act, data),
    });
    panel.setMinimized(!!node.panel.minimized);
    slotEl.appendChild(panel.el);
    const mount = mountTool(node.panel.toolType, panel.bodyEl, {
      ...(node.panel.opts || {}),
      label: node.panel.title,
      onSymbolPick: (sym) => {
        if (node.panel.linkGroup && node.panel.linkGroup !== 'unlinked') this.publishLinkedSymbol(node.panel.linkGroup, sym);
      },
      // Internal wiring for tools that need to reach outside their own leaf
      // (currently only the Options workspace's sub-nav rail, which swaps the
      // content leaf's tool via tree.replaceLeafTool()). Additive-only —
      // every other registered tool ignores these unknown opts keys.
      _tree: this.trees.get(ws.id),
      _leafId: node.id,
    });
    this._mounts.set(node.panel.id, mount);

    if (node.panel.linkGroup && node.panel.linkGroup !== 'unlinked') {
      this._subscribeLink(node.panel.id, node.panel.linkGroup, mount);
    }

    return {
      destroy: () => {
        this._linkUnsubs.get(node.panel.id)?.();
        this._linkUnsubs.delete(node.panel.id);
        this._mounts.delete(node.panel.id);
        mount?.destroy?.();
        panel.destroy();
      },
    };
  }

  _subscribeLink(panelId, color, mount) {
    this._linkUnsubs.get(panelId)?.();
    const unsub = onSymbol(color, (sym) => mount?.setSymbol?.(sym));
    this._linkUnsubs.set(panelId, unsub);
  }

  _handlePanelEvent(ws, node, act, data) {
    const tree = this.trees.get(ws.id);
    if (!tree) return;
    switch (act) {
      case 'close':
        tree.removeLeaf(node.id);
        break;
      case 'maximize-toggle':
        if (tree.maximizedLeafId === node.id) tree.restoreMaximized();
        else tree.maximizeLeaf(node.id);
        ws.maximizedPanelId = tree.maximizedLeafId
          ? tree.findNode(tree.maximizedLeafId)?.node.panel.id
          : null;
        this._persist();
        break;
      case 'minimize-toggle':
        tree.setMinimized(node.id, !node.panel.minimized);
        break;
      case 'duplicate':
        if (!isDuplicable(node.panel.toolType)) return;
        tree.splitLeaf(node.id, 'row', { toolType: node.panel.toolType, title: node.panel.title, opts: node.panel.opts });
        break;
      case 'replace-tool':
        this.onReplaceToolRequest?.(ws.id, node.id);
        break;
      case 'settings':
        this.onPanelSettingsRequest?.(ws.id, node.id);
        break;
      case 'link-cycle':
        node.panel.linkGroup = data.linkGroup;
        this._persist();
        if (data.linkGroup !== 'unlinked') {
          this._subscribeLink(node.panel.id, data.linkGroup, this._mounts.get(node.panel.id));
        } else {
          this._linkUnsubs.get(node.panel.id)?.();
          this._linkUnsubs.delete(node.panel.id);
        }
        break;
      case 'drag-start':
        this.onPanelDragStart?.(ws.id, node.id, data.event);
        break;
    }
  }

  publishLinkedSymbol(color, symbol) {
    setSymbol(color, symbol);
  }

  // ── Navigation ────────────────────────────────────────────────────────

  gotoWorkspace(id, { silent = false } = {}) {
    if (!this.containers.has(id)) return;
    const changed = this.state.activeWorkspaceId !== id;
    for (const [wid, el] of this.containers) el.style.display = wid === id ? '' : 'none';
    this.state.activeWorkspaceId = id;
    // Completes any framing a canvas-engine workspace deferred at mount
    // time because its container was still hidden (zero-size) then.
    this.canvases.get(id)?.ensureFramed();
    if (changed) this._updateActiveTabClasses();
    if (!silent) this._persist();
    this.legacyActivate?.(id);
  }

  // Toggles .active on existing tab DOM nodes without rebuilding the tab bar —
  // avoids nuking in-progress UI (e.g. an open rename input) on every switch.
  _updateActiveTabClasses() {
    if (!this.tabsListEl) return;
    for (const el of this.tabsListEl.children) {
      el.classList.toggle('active', el.dataset.id === this.state.activeWorkspaceId);
    }
  }

  getActiveWorkspace() {
    return this.state.workspaces.find((w) => w.id === this.state.activeWorkspaceId) || null;
  }

  // ── Tab CRUD ──────────────────────────────────────────────────────────

  addWorkspace({ name = 'New Workspace', layout = null, isDefault = false, id = null, engine = 'canvas' } = {}) {
    const wsId = id || uid('ws');
    const ws = mkWorkspace({ id: wsId, name, isDefault, engine, layout: layout || (engine === 'canvas' ? null : emptyWorkspace()) });
    this.state.workspaces.push(ws);
    this.state.tabOrder.push(wsId);
    this._mountWorkspace(ws);
    this.renderTabs();
    this.gotoWorkspace(wsId);
    return wsId;
  }

  closeWorkspace(id) {
    const ws = this.state.workspaces.find((w) => w.id === id);
    if (!ws || ws.pinned) return;
    if (ws.engine === 'canvas') {
      this.canvases.get(id)?.destroy();
      this.canvases.delete(id);
    } else {
      this.trees.get(id)?.destroy();
      this.trees.delete(id);
    }
    this.containers.get(id)?.remove();
    this.containers.delete(id);
    this.state.workspaces = this.state.workspaces.filter((w) => w.id !== id);
    const idx = this.state.tabOrder.indexOf(id);
    this.state.tabOrder = this.state.tabOrder.filter((t) => t !== id);
    if (this.state.activeWorkspaceId === id) {
      const next = this.state.tabOrder[Math.max(0, idx - 1)] || this.state.tabOrder[0];
      if (next) this.gotoWorkspace(next, { silent: true });
    }
    this.renderTabs();
    this._persist();
  }

  renameWorkspace(id, name) {
    const ws = this.state.workspaces.find((w) => w.id === id);
    if (!ws || !name || !name.trim()) return;
    ws.name = name.trim().slice(0, 40);
    this.renderTabs();
    this._persist();
  }

  duplicateWorkspace(id) {
    const ws = this.state.workspaces.find((w) => w.id === id);
    if (!ws) return;
    const newId = uid('ws');
    const clone = mkWorkspace({
      id: newId, name: ws.name + ' (copy)', isDefault: false, engine: ws.engine,
      layout: ws.engine === 'canvas' ? regenerateCanvasIds(ws.layout) : regenerateIds(ws.layout),
      templateId: ws.templateId,
    });
    this.state.workspaces.push(clone);
    const idx = this.state.tabOrder.indexOf(id);
    this.state.tabOrder.splice(idx + 1, 0, newId);
    if (ws.engine === 'canvas') canvasConfigOverrides.set(newId, canvasConfigOverrides.get(id) || {});
    this._mountWorkspace(clone);
    this.renderTabs();
    this.gotoWorkspace(newId);
    return newId;
  }

  pinWorkspace(id, pinned) {
    const ws = this.state.workspaces.find((w) => w.id === id);
    if (!ws) return;
    ws.pinned = pinned;
    this.renderTabs();
    this._persist();
  }

  reorderTab(id, newIndex) {
    const cur = this.state.tabOrder.indexOf(id);
    if (cur === -1) return;
    this.state.tabOrder.splice(cur, 1);
    this.state.tabOrder.splice(Math.max(0, Math.min(newIndex, this.state.tabOrder.length)), 0, id);
    this.renderTabs();
    this._persist();
  }

  restoreDefaultLayout(id) {
    const template = DEFAULT_WORKSPACE_TEMPLATES.find((t) => t.id === id);
    const ws = this.state.workspaces.find((w) => w.id === id);
    if (!template || !ws) return;
    if (ws.engine === 'canvas') {
      this.canvases.get(id)?.restoreDefault();
      return; // FreeformCanvas.restoreDefault() already persists via its own onChange
    }
    this.trees.get(id)?.destroy();
    ws.layout = defaultLayoutFor(template);
    ws.maximizedPanelId = null;
    this._buildTree(ws, this.containers.get(id));
    this._persist();
  }

  // ── Tab bar rendering ─────────────────────────────────────────────────

  renderTabs() {
    if (!this.tabsListEl) return;
    this.tabsListEl.innerHTML = '';
    for (const id of this.state.tabOrder) {
      const ws = this.state.workspaces.find((w) => w.id === id);
      if (!ws) continue;
      this.tabsListEl.appendChild(this._buildTabEl(ws));
    }
  }

  _buildTabEl(ws) {
    const tab = document.createElement('div');
    tab.className = 'wsp-tab' + (ws.id === this.state.activeWorkspaceId ? ' active' : '') + (ws.pinned ? ' pinned' : '');
    tab.dataset.id = ws.id;
    tab.draggable = false;

    const label = document.createElement('span');
    label.className = 'wsp-tab-label';
    label.textContent = ws.name;
    tab.appendChild(label);

    if (!ws.pinned) {
      const closeBtn = document.createElement('span');
      closeBtn.className = 'wsp-tab-close';
      closeBtn.textContent = '✕';
      closeBtn.title = 'Close';
      closeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.closeWorkspace(ws.id); });
      tab.appendChild(closeBtn);
    } else {
      const pin = document.createElement('span');
      pin.className = 'wsp-tab-pin';
      pin.textContent = '●';
      pin.title = 'Pinned';
      tab.appendChild(pin);
    }

    tab.addEventListener('click', () => this.gotoWorkspace(ws.id));
    tab.addEventListener('auxclick', (e) => { if (e.button === 1 && !ws.pinned) { e.preventDefault(); this.closeWorkspace(ws.id); } });
    tab.addEventListener('dblclick', () => this._startRename(tab, label, ws));
    tab.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this._openCtxMenu(e, ws); });
    tab.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target !== tab && e.target !== label) return;
      this._startTabDrag(e, ws);
    });

    return tab;
  }

  _startRename(tabEl, labelEl, ws) {
    const input = document.createElement('input');
    input.className = 'wsp-tab-rename';
    input.value = ws.name;
    labelEl.replaceWith(input);
    input.focus();
    input.select();
    const commit = () => { this.renameWorkspace(ws.id, input.value || ws.name); };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'Escape') { input.value = ws.name; input.blur(); }
    });
    input.addEventListener('blur', commit, { once: true });
  }

  _startTabDrag(e, ws) {
    const startX = e.clientX;
    let dragging = false;
    const onMove = (ev) => {
      if (!dragging && Math.abs(ev.clientX - startX) < 4) return;
      dragging = true;
      const tabs = [...this.tabsListEl.children];
      const overIdx = tabs.findIndex((t) => {
        const r = t.getBoundingClientRect();
        return ev.clientX >= r.left && ev.clientX <= r.right;
      });
      if (overIdx !== -1) {
        const overId = tabs[overIdx].dataset.id;
        if (overId !== ws.id) this.reorderTab(ws.id, this.state.tabOrder.indexOf(overId));
      }
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  // ── Context menu ─────────────────────────────────────────────────────

  _openCtxMenu(e, ws) {
    this._closeCtxMenu();
    const menu = document.createElement('div');
    menu.className = 'wsp-ctxmenu';
    const items = [
      { label: 'Switch To', action: () => this.gotoWorkspace(ws.id) },
      { label: 'Rename', action: () => { const tab = this.tabsListEl.querySelector(`[data-id="${ws.id}"]`); const lbl = tab?.querySelector('.wsp-tab-label'); if (tab && lbl) this._startRename(tab, lbl, ws); } },
      { label: 'Duplicate', action: () => this.duplicateWorkspace(ws.id) },
      { label: ws.pinned ? 'Unpin' : 'Pin', action: () => this.pinWorkspace(ws.id, !ws.pinned) },
      ...(ws.isDefault ? [{ label: 'Restore Default Layout', action: () => this.restoreDefaultLayout(ws.id) }] : []),
      { label: 'Close', action: () => this.closeWorkspace(ws.id), disabled: ws.pinned },
    ];
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'wsp-ctxmenu-item' + (item.disabled ? ' disabled' : '');
      row.textContent = item.label;
      if (!item.disabled) row.addEventListener('click', (ev) => { ev.stopPropagation(); item.action(); this._closeCtxMenu(); });
      menu.appendChild(row);
    }
    document.body.appendChild(menu);
    const x = Math.min(e.clientX, window.innerWidth - menu.offsetWidth - 8);
    const y = Math.min(e.clientY, window.innerHeight - menu.offsetHeight - 8);
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    this._ctxMenuEl = menu;
  }

  _closeCtxMenu() {
    this._ctxMenuEl?.remove();
    this._ctxMenuEl = null;
  }

  // ── Persistence ──────────────────────────────────────────────────────

  _persist() {
    persistence.save(this.state);
  }
}

