// Options-specific extension of market-data.js's fetch/cache pattern, plus
// the one choke point that backfills Greeks client-side when the backend
// returns the Yahoo-fallback zero-Greeks signature.

import { fetchCached } from '/terminal/services/market-data.js';
import {
  DEFAULT_RATE, bsDelta, bsGamma, bsTheta, bsVega,
  bsVanna, bsCharm, bsVomma, bsSpeed, bsZomma, bsColor,
} from './options-math.js';
import { OPTIONS_DEV_MODE_ALL } from './options-devbanner.js';
import { getMockExpirations, getMockChain } from './options-mock.js';

// While OPTIONS_DEV_MODE_ALL is on, every view in the Options workspace
// reads through these two functions â€” gating here means Chain/Overview/
// Greeks/Expected Move/Volatility all get realistic generated data with zero
// changes to their own fetch/render logic, and flipping the flag back is the
// only change needed to reconnect the real backend.
export function getOptionsExpirations(symbol, ttlMs = 5 * 60_000) {
  if (OPTIONS_DEV_MODE_ALL) return Promise.resolve(getMockExpirations(symbol));
  return fetchCached('/api/options/expirations', { symbol }, ttlMs);
}

export function getOptionsChain(symbol, expiry, ttlMs = 30_000) {
  if (OPTIONS_DEV_MODE_ALL) return Promise.resolve(getMockChain(symbol, expiry));
  return fetchCached('/api/options/chain', { symbol, expiry }, ttlMs);
}

export function expiryCloseMs(expiry) {
  // Approximate 4pm New York close, independent of the viewer's timezone.
  // Instrument-specific AM settlement and holiday calendars are not modeled.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) throw new Error('Invalid expiry');
  const nominal = new Date(expiry + 'T16:00:00Z');
  if (Number.isNaN(nominal.getTime()) || nominal.toISOString().slice(0, 10) !== expiry) {
    throw new Error('Invalid expiry');
  }
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(nominal);
  const get = type => Number(parts.find(part => part.type === type).value);
  const local = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return nominal.getTime() + (nominal.getTime() - local);
}

export function dteFromExpiry(expiry) {
  return Math.max(0, (expiryCloseMs(expiry) - Date.now()) / 86400000);
}

// Fetches the chain across up to N nearby expirations. Sequential, not
// Promise.all â€” the chain endpoint has no batch mode, and firing N requests
// in parallel would burst past the same 30s cache/rate ceiling every other
// panel shares. Missing expirations fail explicitly rather than presenting an
// incomplete surface as if it covered the entire requested range.
export async function getChainAcrossExpirations(symbol, maxExpirations = 6, ttlMs = 30_000) {
  const expData = await getOptionsExpirations(symbol);
  const expiries = (expData?.expirations || []).slice(0, maxExpirations);
  const results = [];
  for (const expiry of expiries) {
    try {
      const chain = await getOptionsChain(symbol, expiry, ttlMs);
      results.push({ expiry, dte: dteFromExpiry(expiry), contracts: chain?.contracts || [], underlying: chain?.underlying });
    } catch {
      throw new Error('Options data is incomplete. Please retry when the feed is available.');
    }
  }
  return results;
}

const ZERO_EPS = 1e-9;
function looksLikeZeroFallback(c) {
  // The Yahoo-fallback path hardcodes ALL FOUR base Greeks to exactly 0 â€”
  // a real contract essentially never has delta, gamma, theta, AND vega all
  // simultaneously zero while iv > 0, so this signature is safe to treat as
  // "the backend didn't compute Greeks for this contract."
  return Math.abs(c.delta || 0) < ZERO_EPS && Math.abs(c.gamma || 0) < ZERO_EPS &&
    Math.abs(c.theta || 0) < ZERO_EPS && Math.abs(c.vega || 0) < ZERO_EPS && (c.iv || 0) > 0;
}

// The single choke point every LIVE options view routes through for Greeks.
// - Base Greeks (delta/gamma/theta/vega) are only recomputed when the
//   contract shows the Yahoo-fallback zero signature â€” real Massive-provided
//   Greeks are never overwritten.
// - Higher-order Greeks (vanna/charm/vomma/speed/zomma/color) are ALWAYS
//   computed client-side, since neither backend path ever supplies them.
export function enrichContractGreeks(contract, spot, dte, rate = DEFAULT_RATE) {
  if (!contract) return contract;
  const K = contract.strike;
  const sigma = contract.iv;
  const T = Math.max(dte, 0) / 365;
  const type = contract.type === 'put' ? 'put' : 'call';

  if (!spot || !K || !sigma || T <= 0) {
    return { ...contract, _greeksSource: 'unavailable' };
  }

  const needsBaseBackfill = looksLikeZeroFallback(contract);
  const base = needsBaseBackfill ? {
    delta: bsDelta(spot, K, T, rate, sigma, type),
    gamma: bsGamma(spot, K, T, rate, sigma),
    theta: bsTheta(spot, K, T, rate, sigma, type),
    vega: bsVega(spot, K, T, rate, sigma),
  } : {};

  return {
    ...contract,
    ...base,
    vanna: bsVanna(spot, K, T, rate, sigma),
    charm: bsCharm(spot, K, T, rate, sigma),
    vomma: bsVomma(spot, K, T, rate, sigma),
    speed: bsSpeed(spot, K, T, rate, sigma),
    zomma: bsZomma(spot, K, T, rate, sigma),
    color: bsColor(spot, K, T, rate, sigma),
    _greeksSource: needsBaseBackfill ? 'computed' : 'provider',
  };
}

