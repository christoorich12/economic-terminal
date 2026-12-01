// Panel chrome: a compact Financial-styled header (drag grip, status dot, link-group
// swatch, settings/duplicate/replace/minimize/maximize/close) plus a body mount point.
// Knows nothing about workspaces or the layout tree — emits events, that's it.

export const LINK_COLORS = ['unlinked', 'red', 'blue', 'green', 'yellow', 'purple'];

export const PANEL_EVENTS = [
  'close', 'maximize-toggle', 'minimize-toggle', 'duplicate',
  'replace-tool', 'settings', 'drag-start', 'link-cycle',
];

function nextLinkColor(color) {
  const i = LINK_COLORS.indexOf(color);
  return LINK_COLORS[(i + 1) % LINK_COLORS.length];
}

export function createPanel({ id, title, linkGroup = 'unlinked', duplicable = true, onEvent }) {
  const el = document.createElement('div');
  el.className = 'wsp-panel';
  el.dataset.panelId = id;

  const hdr = document.createElement('div');
  hdr.className = 'wsp-panel-hdr';
  hdr.innerHTML =
    '<span class="wsp-panel-drag" title="Drag to move">⠠⠃</span>' +
    '<span class="wsp-panel-dot" title=""></span>' +
    '<span class="wsp-panel-title"></span>' +
    '<span class="wsp-panel-link" title="Link group: unlinked"></span>' +
    '<span class="wsp-panel-btns">' +
      '<button class="wsp-pbtn" data-act="settings" title="Settings">⚙</button>' +
      '<button class="wsp-pbtn" data-act="duplicate" title="Duplicate">⧉</button>' +
      '<button class="wsp-pbtn" data-act="replace-tool" title="Replace Tool">⇄</button>' +
      '<button class="wsp-pbtn" data-act="minimize-toggle" title="Minimize">_</button>' +
      '<button class="wsp-pbtn" data-act="maximize-toggle" title="Maximize">□</button>' +
      '<button class="wsp-pbtn wsp-pbtn-close" data-act="close" title="Close">✕</button>' +
    '</span>';

  const titleEl = hdr.querySelector('.wsp-panel-title');
  const dotEl = hdr.querySelector('.wsp-panel-dot');
  const linkEl = hdr.querySelector('.wsp-panel-link');
  const btnsEl = hdr.querySelector('.wsp-panel-btns');
  const dupBtn = hdr.querySelector('[data-act="duplicate"]');

  titleEl.textContent = title || '';

  const body = document.createElement('div');
  body.className = 'wsp-panel-body';

  el.appendChild(hdr);
  el.appendChild(body);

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

  btnsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.wsp-pbtn');
    if (!btn || btn.disabled) return;
    onEvent?.(btn.dataset.act, { id });
  });

  linkEl.addEventListener('click', (e) => {
    e.stopPropagation();
    setLinkGroup(nextLinkColor(linkGroup));
    onEvent?.('link-cycle', { id, linkGroup });
  });

  hdr.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('.wsp-pbtn') || e.target.closest('.wsp-panel-link')) return;
    onEvent?.('drag-start', { id, event: e });
  });

  hdr.addEventListener('dblclick', (e) => {
    if (e.target.closest('.wsp-pbtn') || e.target.closest('.wsp-panel-link')) return;
    onEvent?.('maximize-toggle', { id });
  });

  return {
    id, el, headerEl: hdr, bodyEl: body,
    setTitle: (t) => { titleEl.textContent = t; },
    setStatus: (color, label) => { dotEl.style.background = color || ''; dotEl.title = label || ''; },
    setLinkGroup,
    setDuplicable,
    setMinimized: (m) => el.classList.toggle('wsp-panel-minimized', !!m),
    destroy: () => { el.remove(); },
  };
}
