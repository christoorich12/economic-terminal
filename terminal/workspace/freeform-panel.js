// Free-form panel chrome — sibling to panel.js, reusing its CSS classes
// (.wsp-panel/.wsp-panel-hdr/.wsp-pbtn/etc, so it's visually identical to
// tree-mode panels) but with its own absolute-position/resize/z-order model
// instead of LayoutTree's flex-based sizing.
//
// Mirrors panel.js's own established convention: this module mostly just
// emits events — the owning FreeformCanvas performs the actual world-
// coordinate mutation and mousemove/mouseup tracking, exactly like
// LayoutTree owns divider-drag today while panel.js only emits 'drag-start'.
// The one exception is move/resize initiation, which needs to consult the
// canvas's live pan-mode state (`canvas.isSpacePanning` / `canvas.mode`)
// before deciding whether to start a panel-drag or let the mousedown bubble
// up to the canvas's own pan listener — so a `canvas` reference is passed in.

export const LINK_COLORS = ['unlinked', 'red', 'blue', 'green', 'yellow', 'purple'];
const HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

function nextLinkColor(color) {
  const i = LINK_COLORS.indexOf(color);
  return LINK_COLORS[(i + 1) % LINK_COLORS.length];
}

let _ctxMenuEl = null;
function closePanelMenu() { _ctxMenuEl?.remove(); _ctxMenuEl = null; }
document.addEventListener('click', closePanelMenu);

function openPanelMenu(e, id, onEvent) {
  closePanelMenu();
  const menu = document.createElement('div');
  menu.className = 'wsp-ctxmenu';
  const items = [
    { label: 'Bring to Front', action: () => onEvent?.('z-order', { id, action: 'front' }) },
    { label: 'Send Backward', action: () => onEvent?.('z-order', { id, action: 'backward' }) },
    { label: 'Send to Back', action: () => onEvent?.('z-order', { id, action: 'back' }) },
    { label: 'Reset Position', action: () => onEvent?.('reset-position', { id }) },
  ];
  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'wsp-ctxmenu-item';
    row.textContent = item.label;
    row.addEventListener('click', (ev) => { ev.stopPropagation(); item.action(); closePanelMenu(); });
    menu.appendChild(row);
  }
  document.body.appendChild(menu);
  const x = Math.min(e.clientX, window.innerWidth - 170);
  const y = Math.min(e.clientY, window.innerHeight - 100);
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  _ctxMenuEl = menu;
}

export function createFreeformPanel({
  canvas, id, title, linkGroup = 'unlinked', duplicable = true, locked = false,
  x, y, w, h, z, showSymbolInput = false, symbol = '', onEvent,
}) {
  const el = document.createElement('div');
  el.className = 'wsp-panel wsp-fpanel';
  el.dataset.panelId = id;

  const hdr = document.createElement('div');
  hdr.className = 'wsp-panel-hdr';
  hdr.innerHTML =
    '<span class="wsp-panel-drag" title="Drag to move">⠠⠃</span>' +
    '<span class="wsp-panel-dot" title=""></span>' +
    '<span class="wsp-panel-title"></span>' +
    (showSymbolInput ? '<input class="wsp-movers-input wsp-fpanel-syminput" title="Symbol" style="width:54px;">' : '') +
    '<span class="wsp-panel-link" title="Link group: unlinked"></span>' +
    '<span class="wsp-panel-btns">' +
      '<button class="wsp-pbtn" data-act="lock-toggle" title="Lock position">🔓</button>' +
      '<button class="wsp-pbtn" data-act="duplicate" title="Duplicate">⧉</button>' +
      '<button class="wsp-pbtn" data-act="minimize-toggle" title="Collapse (shrink to header, stays in place)">_</button>' +
      '<button class="wsp-pbtn" data-act="dock-toggle" title="Minimize to dock">▾</button>' +
      '<button class="wsp-pbtn" data-act="maximize-toggle" title="Maximize">□</button>' +
      '<button class="wsp-pbtn wsp-pbtn-close" data-act="close" title="Close">✕</button>' +
    '</span>';

  const titleEl = hdr.querySelector('.wsp-panel-title');
  const dotEl = hdr.querySelector('.wsp-panel-dot');
  const linkEl = hdr.querySelector('.wsp-panel-link');
  const btnsEl = hdr.querySelector('.wsp-panel-btns');
  const dupBtn = hdr.querySelector('[data-act="duplicate"]');
  const lockBtn = hdr.querySelector('[data-act="lock-toggle"]');
  const symInput = hdr.querySelector('.wsp-fpanel-syminput');

  titleEl.textContent = title || '';
  if (symInput) symInput.value = symbol;

  const body = document.createElement('div');
  body.className = 'wsp-panel-body';

  el.appendChild(hdr);
  el.appendChild(body);

  HANDLES.forEach((hn) => {
    const hEl = document.createElement('div');
    hEl.className = 'wsp-fpanel-handle wsp-fpanel-handle-' + hn;
    hEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || locked || canvas.layoutLocked) return;
      e.stopPropagation();
      onEvent?.('resize-start', { id, handle: hn, event: e });
    });
    el.appendChild(hEl);
  });

  function setLocked(v) {
    locked = !!v;
    el.classList.toggle('wsp-fpanel-locked', locked);
    lockBtn.textContent = locked ? '🔒' : '🔓';
    lockBtn.title = locked ? 'Unlock position' : 'Lock position';
  }
  setLocked(locked);

  function setLinkGroup(color) {
    linkGroup = LINK_COLORS.includes(color) ? color : 'unlinked';
    linkEl.dataset.color = linkGroup;
    linkEl.title = 'Link group: ' + linkGroup;
  }
  setLinkGroup(linkGroup);

  function setDuplicable(v) {
    duplicable = !!v;
    dupBtn.disabled = !duplicable;
    dupBtn.title = duplicable ? 'Duplicate' : 'Duplicate (unavailable for this tool)';
  }
  setDuplicable(duplicable);

  function setRect(nx, ny, nw, nh) {
    x = nx; y = ny; w = nw; h = nh;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.width = w + 'px'; el.style.height = h + 'px';
  }
  setRect(x, y, w, h);

  function setZ(nz) {
    z = nz;
    el.style.zIndex = String(z);
  }
  setZ(z);

  btnsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.wsp-pbtn');
    if (!btn || btn.disabled) return;
    if (btn.dataset.act === 'lock-toggle') { onEvent?.('lock-toggle', { id }); return; }
    onEvent?.(btn.dataset.act, { id });
  });

  linkEl.addEventListener('click', (e) => {
    e.stopPropagation();
    setLinkGroup(nextLinkColor(linkGroup));
    onEvent?.('link-cycle', { id, linkGroup });
  });

  if (symInput) {
    symInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') symInput.blur(); });
    symInput.addEventListener('blur', () => onEvent?.('symbol-change', { id, symbol: symInput.value }));
    symInput.addEventListener('mousedown', (e) => e.stopPropagation());
  }

  // Any mousedown inside the panel brings it to front, before move/resize logic runs.
  el.addEventListener('mousedown', () => onEvent?.('bring-to-front', { id }), { capture: true });

  hdr.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('.wsp-pbtn') || e.target.closest('.wsp-panel-link') || e.target.closest('.wsp-fpanel-syminput')) return;
    if (locked || canvas.layoutLocked) return;
    if (canvas.isSpacePanning || canvas.mode === 'pan') return; // let it bubble to the canvas's own pan listener
    e.stopPropagation();
    onEvent?.('move-start', { id, event: e });
  });

  hdr.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openPanelMenu(e, id, onEvent);
  });

  return {
    id, el, headerEl: hdr, bodyEl: body,
    setTitle: (t) => { titleEl.textContent = t; },
    setStatus: (color, label) => { dotEl.style.background = color || ''; dotEl.title = label || ''; },
    setLinkGroup, setDuplicable, setLocked, setRect, setZ,
    setMinimized: (m) => el.classList.toggle('wsp-panel-minimized', !!m),
    // Docked panels are hidden entirely (not just collapsed) — they render
    // as a chip in the canvas-level dock strip instead (see
    // freeform-canvas.js's _updateDock()).
    setDocked: (d) => { el.style.display = d ? 'none' : ''; },
    setSymbol: (s) => { if (symInput) symInput.value = s; },
    destroy: () => { el.remove(); },
  };
}
