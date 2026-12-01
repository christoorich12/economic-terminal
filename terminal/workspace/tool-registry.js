// toolType -> { label, category, duplicable, create(container, opts) } registry.
// Single source of truth for what can be mounted into a panel leaf: both the
// launcher's "replace tool" menu and workspace-manager's default templates read
// from here. Seeded with a generic placeholder tool for Phase 1 Step 2; real
// "legacy-*" tools (that reparent existing DOM) are registered in Step 3/4 via
// registerTool(), and widgets/*.js factories can be registered the same way.

export const TOOL_DEFS = {};

export function registerTool(toolType, def) {
  TOOL_DEFS[toolType] = { duplicable: true, category: 'System', label: toolType, ...def };
}

registerTool('placeholder', {
  label: 'Placeholder',
  category: 'System',
  duplicable: true,
  internal: true, // infrastructure type, not a real widget — excluded from the global Add Panel catalog
  create(container, opts = {}) {
    const label = opts.label || 'Panel';
    const tag = opts.tag || 'PLACEHOLDER';
    const icon = opts.icon || '◈';
    const note = opts.note || '';
    container.innerHTML =
      '<div class="wsp-placeholder">' +
        '<div class="wsp-placeholder-icon">' + icon + '</div>' +
        '<div>' + escapeHtml(label) + '</div>' +
        (note ? '<div style="max-width:220px;normal-case;text-transform:none;letter-spacing:normal;">' + escapeHtml(note) + '</div>' : '') +
        '<div class="wsp-placeholder-tag">' + escapeHtml(tag) + '</div>' +
      '</div>';
    return { destroy() { container.innerHTML = ''; } };
  },
});

registerTool('empty', {
  label: 'Empty',
  category: 'System',
  duplicable: false,
  internal: true,
  create(container) {
    container.innerHTML =
      '<div class="wsp-placeholder">' +
        '<div class="wsp-placeholder-icon">◇</div>' +
        '<div>Empty Panel</div>' +
        '<div class="wsp-placeholder-tag">ADD A TOOL</div>' +
      '</div>';
    return { destroy() { container.innerHTML = ''; } };
  },
});

export function getTool(toolType) {
  return TOOL_DEFS[toolType] || TOOL_DEFS.placeholder;
}

export function isDuplicable(toolType) {
  return getTool(toolType).duplicable !== false;
}

export function mountTool(toolType, container, opts) {
  const tool = getTool(toolType);
  return tool.create(container, opts) || null;
}

export function getToolsByCategory() {
  const byCat = {};
  for (const [type, def] of Object.entries(TOOL_DEFS)) {
    if (!byCat[def.category]) byCat[def.category] = [];
    byCat[def.category].push({ type, ...def });
  }
  return byCat;
}

// Every real, user-addable widget across the WHOLE app, grouped by
// category — the single source the global "+ Add Panel" catalog reads from
// (dashboard-tools.js/markets-tools.js/options-*-tools.js/etc all just call
// registerTool() as usual; nothing here is workspace-specific). Excludes
// `internal:true` entries (infrastructure types like 'placeholder'/'empty',
// and singleton DOM-reparenting `legacy-*` tools, which can only ever be
// mounted in one place at a time and would conflict if offered globally).
export function getGlobalCatalog() {
  const byCat = {};
  for (const [cat, items] of Object.entries(getToolsByCategory())) {
    const visible = items.filter((i) => !i.internal);
    if (visible.length) byCat[cat] = visible;
  }
  return byCat;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
