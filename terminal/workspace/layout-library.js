import { accountStorageKey } from '/terminal/shared/account-storage.js';
// Named, user-saved canvas layouts — Bloomberg Launchpad / TWS Workspaces
// style. A layout belongs to a workspace TEMPLATE TYPE (e.g. 'options'),
// not one specific tab instance, so a saved layout can be loaded into any
// tab of that type, including freshly duplicated ones (see
// FreeformCanvas's workspaceTemplateId / WorkspaceManager's ws.templateId).
// Stored under its own standalone key, separate from the main
// workspace-shell state (persistence.js's ft_workspace_shell_v1) — saved
// layouts are user-authored artifacts, not live tab session state, and
// keeping them separate avoids complicating that file's schema-version
// mechanics.

const STORAGE_KEY = 'ft_saved_layouts_v1';

function uid() {
  return 'layout_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function readAll() {
  try {
    const raw = localStorage.getItem(accountStorageKey(STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(list) {
  try { localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(list)); } catch { /* best-effort — never throw from a save path */ }
}

export function listLayouts(templateId) {
  return readAll()
    .filter((l) => l.workspaceTemplateId === templateId)
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function saveLayout(templateId, name, layoutJson) {
  const list = readAll();
  const entry = {
    id: uid(),
    name: (name || 'Untitled Layout').trim().slice(0, 60) || 'Untitled Layout',
    workspaceTemplateId: templateId,
    savedAt: Date.now(),
    layout: layoutJson,
  };
  list.push(entry);
  writeAll(list);
  return entry;
}

export function loadLayout(id) {
  return readAll().find((l) => l.id === id)?.layout || null;
}

export function deleteLayout(id) {
  writeAll(readAll().filter((l) => l.id !== id));
}

export function renameLayout(id, name) {
  if (!name || !name.trim()) return;
  const list = readAll();
  const entry = list.find((l) => l.id === id);
  if (!entry) return;
  entry.name = name.trim().slice(0, 60);
  writeAll(list);
}

export function exportLayout(id) {
  const entry = readAll().find((l) => l.id === id);
  if (!entry) return;
  const blob = new Blob([JSON.stringify(entry, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (entry.name || 'layout').replace(/[^\w\- ]+/g, '_').trim().slice(0, 60) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Accepts either a full previously-exported entry ({id,name,
// workspaceTemplateId,savedAt,layout}) or a bare canvas layout JSON
// ({version,camera,snap,nextZ,panels}) — robust against a user hand-editing
// or re-saving the file. Returns the new saved entry, or null if the JSON
// is malformed / doesn't look like a layout (never throws — callers show
// their own error UI on null).
export function importLayout(templateId, jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return null;
  }
  const layout = parsed?.layout && Array.isArray(parsed.layout.panels)
    ? parsed.layout
    : (Array.isArray(parsed?.panels) ? parsed : null);
  if (!layout) return null;
  const name = typeof parsed?.name === 'string' && parsed.name.trim() ? parsed.name : 'Imported Layout';
  return saveLayout(templateId, name, layout);
}

