import { accountStorageKey } from '/terminal/shared/account-storage.js';
// Local bookmark list for the Research workspace — localStorage-backed,
// same pattern as layout-library.js's own standalone key. Callers supply
// the display label at toggle time (they already have the resolved
// instrument/document in hand); this module stays decoupled from
// research-data.js.

import { refKey } from './research-store.js';

const STORAGE_KEY = 'ft_research_bookmarks_v1';
const changeSubs = new Set();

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
  try { localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(list)); } catch { /* best-effort */ }
  changeSubs.forEach((fn) => fn(list));
}

export function isBookmarked(ref) {
  const key = refKey(ref);
  return readAll().some((b) => b.key === key);
}

export function toggleBookmark(ref, label) {
  const key = refKey(ref);
  const list = readAll();
  const idx = list.findIndex((b) => b.key === key);
  if (idx !== -1) {
    list.splice(idx, 1);
  } else {
    list.push({ key, ref, label, addedAt: Date.now() });
  }
  writeAll(list);
}

export function getBookmarks() {
  return readAll();
}

export function onBookmarksChange(fn) {
  changeSubs.add(fn);
  return () => changeSubs.delete(fn);
}

