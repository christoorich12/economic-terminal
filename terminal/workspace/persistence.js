import { accountStorageKey } from '/terminal/shared/account-storage.js';
// Load/save/migrate the workspace-shell state. Namespaced key, versioned schema,
// debounced writes, clean fallback to defaults on missing/corrupt data.

export const STORAGE_KEY = 'ft_workspace_shell_v1';
// v2: Phase 2 dropped legacy-top-movers/legacy-live-broadcast from the
// Dashboard's default toolset and replaced them with the new dash-* panels.
// v3: Phase 4 gives the Options workspace a real default layout (nav rail +
// content leaf) for the first time — it previously fell through to the
// generic placeholder. Bumping this forces any already-persisted layout to
// reset to the current default instead of getting stuck on stale tiles.
// v4: the Options workspace switches from the tree engine (nav rail +
// content leaf) to the free-form canvas engine — ws.layout's internal shape
// changes for that workspace, so old persisted state must not be read as-is.
// v5: the Dashboard workspace also switches from the tree engine to the
// free-form canvas engine — same reasoning as v4.
// v6: the Markets workspace also switches from the tree engine to the
// free-form canvas engine — same reasoning as v4/v5.
// v7: Macro/Research/News/Portfolio/Custom Workspace switch to the free-form
// canvas engine, and Chat/Admin join the workspace-tab system as real tabs
// for the first time — the default tab set itself changes shape, so old
// persisted state (missing the new tabs, or still tree-shaped for the
// flipped workspaces) must not be read as-is.
// v8: Research gets its real default layout (Library/Reader/Context/AI
// Analysis/Notebook/legacy panel) for the first time, replacing the
// single-reparented-panel placeholder it fell through to before —
// old persisted state would otherwise get stuck on the stale single tile.
export const SCHEMA_VERSION = 8;

// Stashes a raw (unreadable) persisted blob under a timestamped, never-read-
// again key before falling back to defaults — so a corrupted/stale save is
// not silently discarded, and can still be inspected for debugging.
function preserveBrokenState(raw, reason) {
  try {
    localStorage.setItem(accountStorageKey(STORAGE_KEY) + '_broken_' + Date.now(), JSON.stringify({ reason, raw }));
  } catch { /* best-effort — never throw from a recovery path */ }
}

export function load(defaultStateFn) {
  try {
    const raw = localStorage.getItem(accountStorageKey(STORAGE_KEY));
    if (!raw) return defaultStateFn();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object'
        || parsed.schemaVersion !== SCHEMA_VERSION
        || !Array.isArray(parsed.workspaces) || !parsed.workspaces.length) {
      preserveBrokenState(raw, 'shape-mismatch');
      return { ...defaultStateFn(), _recovered: true };
    }
    return parsed;
  } catch (err) {
    preserveBrokenState(null, 'parse-error: ' + err.message);
    return { ...defaultStateFn(), _recovered: true };
  }
}

let _saveTimer = null;
export function save(state, delay = 300) {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(state));
    } catch {
      /* localStorage unavailable or full — persistence is best-effort */
    }
  }, delay);
}

export function saveNow(state) {
  clearTimeout(_saveTimer);
  try {
    localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(state));
  } catch { /* best-effort */ }
}

export function clear() {
  clearTimeout(_saveTimer);
  _saveTimer = null;
  try { localStorage.removeItem(accountStorageKey(STORAGE_KEY)); } catch { /* best-effort */ }
}

