// Single fetch/cache choke point for all Phase 2 market-data panels. Wraps the
// existing window._rGet (railwayGet bridge, set up in index.html) with an
// in-memory TTL cache and in-flight request de-duplication, so multiple panels
// wanting the same symbol/endpoint don't each issue their own network call.
//
// Deliberately does NOT touch /api/news — that has its own backend rate limit
// (5 calls/10min) and a single existing fetch owner (loadNews() in index.html);
// see news-bridge.js for how new panels receive news without re-fetching it.

const cache = new Map();   // key -> { data, expiresAt }
const inflight = new Map(); // key -> Promise

function cacheKey(path, params) {
  return JSON.stringify([path, Object.entries(params || {}).sort(([a], [b]) => a.localeCompare(b))]);
}

export async function fetchCached(path, params = {}, ttlMs = 60_000) {
  const key = cacheKey(path, params);
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.data;

  const pending = inflight.get(key);
  if (pending) return pending;

  const promise = (async () => {
    if (!window._rGet) throw new Error('Not authenticated yet');
    const data = await window._rGet(path, params);
    if (cache.size >= 200) cache.delete(cache.keys().next().value);
    cache.set(key, { data, expiresAt: Date.now() + ttlMs });
    inflight.delete(key);
    return data;
  })().catch((err) => {
    inflight.delete(key);
    throw err;
  });

  inflight.set(key, promise);
  return promise;
}

export function invalidate(path, params) {
  cache.delete(cacheKey(path, params || {}));
}

export function getQuotes(symbolsCsv, ttlMs = 15_000) {
  return fetchCached('/api/market/quotes', { symbols: symbolsCsv }, ttlMs);
}

export function getSectors(ttlMs = 5 * 60_000) {
  return fetchCached('/api/market/sectors', {}, ttlMs);
}

export function getMovers(ttlMs = 5 * 60_000) {
  return fetchCached('/api/market/movers', {}, ttlMs);
}

export function getCandles(symbol, interval = '1D', ttlMs = 15 * 60_000) {
  return fetchCached('/api/chart/candles', { symbol, interval }, ttlMs);
}

export function getValuator(symbol, ttlMs = 30 * 60_000) {
  return fetchCached('/api/valuator', { symbol }, ttlMs);
}

export function _debugCacheSnapshot() {
  return [...cache.entries()].map(([key, v]) => ({ key, ageMs: Date.now() - (v.expiresAt - 0), expiresAt: v.expiresAt }));
}

