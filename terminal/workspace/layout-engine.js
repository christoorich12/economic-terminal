// Generic recursive flex split-pane layout engine.
// Knows nothing about panel *content* — callers supply a renderLeaf(leafNode, slotEl)
// function that mounts whatever they want into a leaf's slot and may return a handle
// with a destroy() method, called when that leaf is removed/replaced/torn down.
//
// Node shapes (plain, JSON-serializable):
//   split: { type:'split', id, direction:'row'|'column', children:[node,...] }
//   leaf:  { type:'leaf',  id, size, panel:{ id, toolType, title, linkGroup, minimized } }
// `size` on any node (except the tree root) is either a number of px (fixed flex-basis)
// or the string 'auto' (flex:1 1 0, absorbs remaining space). Each split should have at
// most one 'auto' child — dragging a divider always resizes the child immediately
// before it (matches the legacy .splitter-v/.splitter-h behavior), leaving the next
// sibling to grow/shrink implicitly.

export function uid(prefix = 'n') {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export class LayoutTree {
  constructor(root, opts = {}) {
    this.root = root || LayoutTree.leaf();
    this.opts = { minLeafPx: 120, dividerPx: 4, onChange: null, renderLeaf: null, ...opts };
    this.mountEl = null;
    this._nodeEls = new Map();   // node.id -> rendered wrapper element
    this._leafMounts = new Map(); // leaf.id -> handle returned by renderLeaf
    this._maximizedId = null;
  }

  static leaf(panel = {}, size = 'auto') {
    const panelId = panel.id || uid('panel');
    return {
      type: 'leaf',
      id: uid('leaf'),
      size,
      panel: { id: panelId, toolType: 'placeholder', title: 'Panel', linkGroup: 'unlinked', minimized: false, ...panel },
    };
  }

  static split(direction, children = [], size = 'auto') {
    return { type: 'split', id: uid('split'), direction, children, size };
  }

  // ── Rendering ──────────────────────────────────────────────────────────

  render(mountEl) {
    this.mountEl = mountEl;
    mountEl.classList.add('wsp-layout-root');
    mountEl.innerHTML = '';
    this._nodeEls.clear();
    mountEl.appendChild(this._renderNode(this.root));
    this._applyMaximize();
  }

  _renderNode(node) {
    if (node.type === 'leaf') return this._renderLeaf(node);
    const wrap = document.createElement('div');
    wrap.className = 'wsp-split wsp-split-' + node.direction;
    wrap.dataset.nodeId = node.id;
    this._applySize(wrap, node);
    this._nodeEls.set(node.id, wrap);

    node.children.forEach((child, i) => {
      wrap.appendChild(this._renderNode(child));
      if (i < node.children.length - 1) {
        wrap.appendChild(this._makeDivider(node, i));
      }
    });
    return wrap;
  }

  _renderLeaf(node) {
    const slot = document.createElement('div');
    slot.className = 'wsp-leaf';
    slot.dataset.nodeId = node.id;
    slot.dataset.panelId = node.panel.id;
    if (node.panel.minimized) slot.classList.add('wsp-leaf-minimized');
    this._applySize(slot, node);
    this._nodeEls.set(node.id, slot);

    if (typeof this.opts.renderLeaf === 'function') {
      const handle = this.opts.renderLeaf(node, slot);
      if (handle) this._leafMounts.set(node.id, handle);
    }
    return slot;
  }

  _applySize(el, node) {
    if (node.size === 'auto' || node.size == null) {
      el.style.flex = '1 1 0';
    } else {
      const px = Math.max(0, Math.round(node.size));
      el.style.flex = '0 0 ' + px + 'px';
    }
    el.style.minWidth = '0';
    el.style.minHeight = '0';
  }

  _makeDivider(parentNode, index) {
    const isRow = parentNode.direction === 'row';
    const div = document.createElement('div');
    div.className = 'wsp-divider ' + (isRow ? 'wsp-divider-v' : 'wsp-divider-h');
    div.addEventListener('mousedown', (e) => this._startDividerDrag(e, parentNode, index, isRow));
    return div;
  }

  _startDividerDrag(e, parentNode, index, isRow) {
    e.preventDefault();
    const childA = parentNode.children[index];
    const elA = this._nodeEls.get(childA.id);
    if (!elA) return;
    const rectA = elA.getBoundingClientRect();
    const startSize = isRow ? rectA.width : rectA.height;
    const startPos = isRow ? e.clientX : e.clientY;
    const min = this.opts.minLeafPx;
    const divEl = e.currentTarget;
    divEl.classList.add('dragging');
    document.body.classList.add('wsp-resizing');

    const onMove = (ev) => {
      const pos = isRow ? ev.clientX : ev.clientY;
      const next = clamp(startSize + (pos - startPos), min, 100000);
      childA.size = Math.round(next);
      elA.style.flex = '0 0 ' + childA.size + 'px';
    };
    const onUp = () => {
      divEl.classList.remove('dragging');
      document.body.classList.remove('wsp-resizing');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      this._emitChange();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  // ── Tree queries ──────────────────────────────────────────────────────

  findNode(id, node = this.root, parent = null) {
    if (node.id === id) return { node, parent };
    if (node.type === 'split') {
      for (const child of node.children) {
        const found = this.findNode(id, child, node);
        if (found) return found;
      }
    }
    return null;
  }

  findLeafByPanelId(panelId, node = this.root) {
    if (node.type === 'leaf' && node.panel.id === panelId) return node;
    if (node.type === 'split') {
      for (const child of node.children) {
        const found = this.findLeafByPanelId(panelId, child);
        if (found) return found;
      }
    }
    return null;
  }

  // ── Mutation ──────────────────────────────────────────────────────────

  splitLeaf(leafId, direction, newPanel, after = true) {
    const found = this.findNode(leafId);
    if (!found || found.node.type !== 'leaf') return null;
    const { node: leaf, parent } = found;
    const newLeaf = LayoutTree.leaf(newPanel, 'auto');

    if (parent && parent.direction === direction) {
      const idx = parent.children.indexOf(leaf);
      parent.children.splice(after ? idx + 1 : idx, 0, newLeaf);
    } else {
      const wrapChildren = after ? [leaf, newLeaf] : [newLeaf, leaf];
      const newSplit = LayoutTree.split(direction, wrapChildren, leaf.size);
      leaf.size = 'auto';
      if (parent) {
        const idx = parent.children.indexOf(leaf);
        parent.children[idx] = newSplit;
      } else {
        this.root = newSplit;
      }
    }
    this._rerender();
    this._emitChange();
    return newLeaf.id;
  }

  removeLeaf(leafId) {
    const found = this.findNode(leafId);
    if (!found) return;
    const { node: leaf, parent } = found;
    if (leaf.type !== 'leaf') return;

    const mount = this._leafMounts.get(leafId);
    mount?.destroy?.();
    this._leafMounts.delete(leafId);

    if (!parent) {
      // Root leaf removed — replace with an empty placeholder leaf.
      this.root = LayoutTree.leaf({ toolType: 'empty', title: 'Empty' });
      this._rerender();
      this._emitChange();
      return;
    }

    parent.children = parent.children.filter((c) => c !== leaf);
    this._collapseSingleChild(parent);
    this._rerender();
    this._emitChange();
  }

  // If a split ends up with exactly one child, promote that child in place of the split.
  _collapseSingleChild(splitNode) {
    if (splitNode.children.length !== 1) return;
    const only = splitNode.children[0];
    only.size = splitNode.size;
    const grand = this.findNode(splitNode.id)?.parent;
    if (!grand) {
      this.root = only;
      return;
    }
    const idx = grand.children.indexOf(splitNode);
    if (idx !== -1) grand.children[idx] = only;
  }

  swapLeaves(idA, idB) {
    const a = this.findNode(idA);
    const b = this.findNode(idB);
    if (!a || !b || a.node.type !== 'leaf' || b.node.type !== 'leaf') return;
    const ai = a.parent ? a.parent.children.indexOf(a.node) : -1;
    const bi = b.parent ? b.parent.children.indexOf(b.node) : -1;
    if (ai === -1 || bi === -1) return;
    const sizeA = a.node.size, sizeB = b.node.size;
    a.parent.children[ai] = b.node;
    b.parent.children[bi] = a.node;
    b.node.size = sizeA;
    a.node.size = sizeB;
    this._rerender();
    this._emitChange();
  }

  replaceLeafTool(leafId, newPanelFields) {
    const found = this.findNode(leafId);
    if (!found || found.node.type !== 'leaf') return;
    const mount = this._leafMounts.get(leafId);
    mount?.destroy?.();
    this._leafMounts.delete(leafId);
    Object.assign(found.node.panel, newPanelFields);
    const slotEl = this._nodeEls.get(leafId);
    if (slotEl && typeof this.opts.renderLeaf === 'function') {
      slotEl.innerHTML = '';
      const handle = this.opts.renderLeaf(found.node, slotEl);
      if (handle) this._leafMounts.set(leafId, handle);
    }
    this._emitChange();
  }

  setMinimized(leafId, minimized) {
    const found = this.findNode(leafId);
    if (!found || found.node.type !== 'leaf') return;
    found.node.panel.minimized = minimized;
    const el = this._nodeEls.get(leafId);
    el?.classList.toggle('wsp-leaf-minimized', minimized);
    this._emitChange();
  }

  // ── Maximize (position:absolute overlay — no reparenting, no remount) ──

  maximizeLeaf(leafId) {
    this._maximizedId = leafId;
    this._applyMaximize();
    this._emitChange();
  }

  restoreMaximized() {
    this._maximizedId = null;
    this._applyMaximize();
    this._emitChange();
  }

  get maximizedLeafId() { return this._maximizedId; }

  _applyMaximize() {
    if (!this.mountEl) return;
    this.mountEl.classList.toggle('wsp-has-maximized', !!this._maximizedId);
    for (const [id, el] of this._nodeEls) {
      el.classList.toggle('wsp-leaf-maximized', id === this._maximizedId);
    }
  }

  // ── Serialization ─────────────────────────────────────────────────────

  serialize() {
    return this._cloneNode(this.root);
  }

  _cloneNode(node) {
    if (node.type === 'leaf') {
      return { type: 'leaf', id: node.id, size: node.size, panel: { ...node.panel } };
    }
    return {
      type: 'split', id: node.id, direction: node.direction, size: node.size,
      children: node.children.map((c) => this._cloneNode(c)),
    };
  }

  static deserialize(json) {
    return json;
  }

  // ── Internal ──────────────────────────────────────────────────────────

  _rerender() {
    if (!this.mountEl) return;
    // render() wipes the mount point via innerHTML='' — anything still parented
    // under it at that point is destroyed, not just detached. So every tracked
    // leaf must be torn down via its real destroy() first: for ordinary tool
    // content that just discards state, but for reparenting "legacy" tools
    // (see legacy-tools.js) destroy() is what moves the live DOM node back out
    // to safety before the wipe, instead of losing it.
    for (const [, handle] of this._leafMounts) handle?.destroy?.();
    this._leafMounts.clear();
    this.render(this.mountEl);
  }

  _emitChange() {
    this.opts.onChange?.(this.serialize());
  }

  destroy() {
    for (const [, handle] of this._leafMounts) handle?.destroy?.();
    this._leafMounts.clear();
    this._nodeEls.clear();
    if (this.mountEl) this.mountEl.innerHTML = '';
  }
}
