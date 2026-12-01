// Tiny pub-sub keyed by link-group color. Panels in the same color group share a
// selected symbol. Runtime-only in Phase 1 (not persisted across reload).

export const LINK_COLORS = ['unlinked', 'red', 'blue', 'green', 'yellow', 'purple'];

const symbols = new Map(); // color -> symbol
const listeners = new Map(); // color -> Set<fn>

export function setSymbol(color, symbol) {
  if (color === 'unlinked' || !symbol) return;
  symbols.set(color, symbol);
  const fns = listeners.get(color);
  if (fns) for (const fn of fns) fn(symbol);
}

export function getSymbol(color) {
  return symbols.get(color) || null;
}

export function onSymbol(color, fn) {
  if (color === 'unlinked') return () => {};
  if (!listeners.has(color)) listeners.set(color, new Set());
  listeners.get(color).add(fn);
  return () => listeners.get(color)?.delete(fn);
}
