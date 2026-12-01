// Registry of extra render targets for the existing classic-script news fetch
// loop (loadNews()/renderNews()/classifyNews() in index.html — unchanged,
// still the sole /api/news fetch owner, still respecting its backend rate
// limit). New panel instances register their body element's id here instead
// of index.html hardcoding a fixed list of target ids — lets any number of
// panels (0, 1, or many, added via the launcher) receive the same single
// fetch without a second independent polling loop.

const targets = new Set();

export function registerNewsTarget(elId) {
  targets.add(elId);
}

export function unregisterNewsTarget(elId) {
  targets.delete(elId);
}

export function getNewsTargets() {
  return [...targets];
}

// Bridge for the classic script (window-global, non-module) to reach this
// module without index.html itself becoming a module-only file.
window._newsBridge = { registerNewsTarget, unregisterNewsTarget, getNewsTargets };
