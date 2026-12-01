// Development Mode data generators for options analytics that have no real
// backend path yet (dealer positioning, IV history, tick-level scan types).
// Every export returns { tier:'dev', data, meta } — the uniform shape LIVE
// getters (options-data.js) also use — so render code never hardcodes which
// panel is real; it just checks `.tier` (see options-devbanner.js).
//
// Values are seeded per-symbol (never Math.random() unseeded, never zero) so
// re-renders of the same symbol are stable within a session while still
// varying meaningfully across symbols. Magnitude ranges are hand-tuned to
// "look plausible," not calibrated to any real dealer-positioning methodology
// — this is explicitly a placeholder data source per the Phase 4 plan, meant
// to be swapped for a real provider later without touching any render code.

import { DEFAULT_RATE, bsPrice, bsDelta, bsGamma, bsTheta, bsVega } from './options-math.js';

function hashSeed(str) {
  let seed = 0;
  for (const ch of String(str)) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  return seed || 1;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededRng(key) {
  return mulberry32(hashSeed(key));
}

function roundToStrike(price, step = 5) {
  return Math.round(price / step) * step;
}

export function getDealerPositioning(symbol, spot = 100) {
  const rng = seededRng('dealer:' + symbol);
  const scale = spot * 1_000_000; // loosely ties notional magnitude to price level
  const gex = (rng() - 0.45) * 6 * scale; // biased slightly positive, wide range
  const vex = (rng() - 0.5) * 2 * scale;
  const dex = (rng() - 0.5) * 4 * scale;
  const cex = (rng() - 0.5) * 3 * scale;
  const strikeStep = spot > 500 ? 10 : spot > 100 ? 5 : 1;
  const gammaFlip = roundToStrike(spot * (0.97 + rng() * 0.02), strikeStep);
  const callWall = roundToStrike(spot * (1.03 + rng() * 0.04), strikeStep);
  const putWall = roundToStrike(spot * (0.90 + rng() * 0.04), strikeStep);
  const zeroGamma = roundToStrike(spot * (0.98 + rng() * 0.02), strikeStep);
  const dealerBias = gex >= 0 ? 'Long Gamma' : 'Short Gamma';
  const expectedFlow = gex >= 0
    ? 'Dealers likely stabilize price action — buy dips, sell rallies'
    : 'Dealers likely amplify moves — sell dips, buy rallies';

  const history = [];
  let running = gex;
  for (let i = 0; i < 24; i++) {
    running += (rng() - 0.5) * 0.4 * scale;
    history.push(Math.round(running));
  }
  history.push(Math.round(gex));

  return {
    tier: 'dev',
    data: { gex, vex, dex, cex, gammaFlip, callWall, putWall, zeroGamma, dealerBias, expectedFlow, history },
    meta: { source: 'dev-mock', generatedAt: Date.now() },
  };
}

export function getIvRankPercentile(symbol, currentIv = 0.30) {
  const rng = seededRng('ivrank:' + symbol);
  const ivHistory = [];
  let level = currentIv * (0.7 + rng() * 0.6);
  for (let i = 0; i < 252; i++) {
    level += (rng() - 0.5) * 0.015;
    level = Math.max(0.05, Math.min(1.5, level));
    // gently mean-revert toward currentIv so the series stays plausible
    level += (currentIv - level) * 0.01;
    ivHistory.push(level);
  }
  ivHistory[ivHistory.length - 1] = currentIv;
  const min = Math.min(...ivHistory);
  const max = Math.max(...ivHistory);
  const ivRank = max > min ? ((currentIv - min) / (max - min)) * 100 : 50;
  const below = ivHistory.filter((v) => v <= currentIv).length;
  const ivPercentile = (below / ivHistory.length) * 100;

  return {
    tier: 'dev',
    data: { ivRank, ivPercentile, ivHistory, min, max },
    meta: { source: 'dev-mock', generatedAt: Date.now() },
  };
}

const SCAN_SYMBOL_POOL = ['AAPL', 'NVDA', 'TSLA', 'AMD', 'MSFT', 'META', 'AMZN', 'GOOGL', 'SPY', 'QQQ', 'NFLX', 'COIN'];

export function getScannerMockRows(kind) {
  const rng = seededRng('scan:' + kind);
  const count = 6 + Math.floor(rng() * 4);
  const rows = [];
  for (let i = 0; i < count; i++) {
    const symbol = SCAN_SYMBOL_POOL[Math.floor(rng() * SCAN_SYMBOL_POOL.length)];
    const strike = roundToStrike(50 + rng() * 450, 5);
    const base = { symbol, strike, type: rng() > 0.5 ? 'call' : 'put' };
    switch (kind) {
      case 'gammaSqueeze':
        rows.push({ ...base, gammaScore: (rng() * 100).toFixed(1), note: 'Elevated concentrated gamma near spot' });
        break;
      case 'blockTrades':
        rows.push({ ...base, size: Math.round(500 + rng() * 4500), premium: (rng() * 2_000_000).toFixed(0), time: '—' });
        break;
      case 'sweepOrders':
        rows.push({ ...base, exchanges: 1 + Math.floor(rng() * 5), aggressorSide: rng() > 0.5 ? 'Buy' : 'Sell', premium: (rng() * 800_000).toFixed(0) });
        break;
      case 'ivExpansion':
        rows.push({ ...base, ivChangePct: (rng() * 40).toFixed(1) });
        break;
      case 'ivCrush':
        rows.push({ ...base, ivChangePct: (-rng() * 40).toFixed(1) });
        break;
      case 'highIvRank':
        rows.push({ ...base, ivRank: (70 + rng() * 30).toFixed(0) });
        break;
      case 'lowIvRank':
        rows.push({ ...base, ivRank: (rng() * 20).toFixed(0) });
        break;
      default:
        rows.push(base);
    }
  }
  return { tier: 'dev', data: rows, meta: { source: 'dev-mock', generatedAt: Date.now() } };
}

// ── Full mock options chain generator ───────────────────────────────────
//
// Feeds OPTIONS_DEV_MODE_ALL (options-devbanner.js) via options-data.js's
// getOptionsExpirations/getOptionsChain — the single choke point every
// Options view already reads through. Shaped to match the real backend's
// response exactly (same field names as the Massive/Yahoo-backed
// /api/options/expirations and /api/options/chain payloads) so no view code
// needs to know it's looking at generated data. Greeks are computed with the
// same Black-Scholes functions options-data.js's enrichContractGreeks uses
// for the real backfill path, so Chain/Greeks/Expected Move/Volatility all
// agree on the same numbers for the same symbol — not independently random.

function mockSpotPrice(symbol) {
  const rng = seededRng('spot:' + symbol);
  const ranges = [[15, 60], [60, 150], [150, 350], [350, 600], [600, 1200]];
  const [lo, hi] = ranges[hashSeed(symbol) % ranges.length];
  return +(lo + rng() * (hi - lo)).toFixed(2);
}

function symbolBaseIv(symbol) {
  const rng = seededRng('iv:' + symbol);
  return 0.18 + rng() * 0.35; // 18%–53%, a plausible single-stock IV range
}

// Standard equity vol-surface shape: downside (OTM put) strikes richer than
// upside (OTM call) strikes (skew), curvature increasing toward both wings
// (smile), and a mild upward slope with tenor (term structure/contango).
function mockIv(baseIv, moneyness, dte) {
  const termFactor = 1 + 0.06 * Math.log(1 + dte / 30);
  const skew = -0.55 * moneyness;
  const smile = 1.1 * moneyness * moneyness;
  const raw = baseIv * termFactor * (1 + skew + smile);
  return Math.max(0.04, Math.min(2.5, raw));
}

function strikeStep(spot) {
  if (spot < 25) return 1;
  if (spot < 100) return 2.5;
  if (spot < 250) return 5;
  if (spot < 700) return 10;
  return 25;
}

function strikeLadder(spot, count = 17) {
  const step = strikeStep(spot);
  const atm = Math.round(spot / step) * step;
  const half = Math.floor(count / 2);
  const strikes = [];
  for (let i = -half; i <= half; i++) strikes.push(+(atm + i * step).toFixed(2));
  return strikes;
}

function fridayOnOrAfter(date) {
  const d = new Date(date);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return d;
}

// Six ascending Friday-dated expirations spanning roughly one week to three
// months out — a realistic weekly+monthly OPEX cadence.
function mockExpiryDates() {
  const now = new Date();
  const targets = [5, 12, 19, 26, 40, 60];
  const seen = new Set();
  const result = [];
  for (const days of targets) {
    const key = fridayOnOrAfter(new Date(now.getTime() + days * 86400000)).toISOString().slice(0, 10);
    if (!seen.has(key)) { seen.add(key); result.push(key); }
  }
  return result.sort();
}

function mockSpreadFraction(moneyness, dte) {
  const base = 0.02 + Math.abs(moneyness) * 0.08;
  const dteAdj = dte < 3 ? 0.02 : 0;
  return Math.min(0.35, base + dteAdj);
}

function mockVolumeOi(rng, moneyness, dte) {
  const atmFactor = Math.exp(-((moneyness / 0.25) ** 2));
  const dteFactor = Math.max(0.3, 1 - dte / 90);
  const baseVol = 50 + atmFactor * dteFactor * 3000 * (0.4 + rng() * 1.2);
  const openInterest = Math.round(baseVol * (3 + rng() * 8));
  // ~6% of contracts get an outright volume/OI spike (ratio well above the
  // scanner's 1.5x "unusual" threshold) so Unusual Volume has something to
  // find — deriving it from openInterest directly, not from baseVol, so the
  // spike isn't diluted by however wide the OI multiplier happened to land.
  const isSpike = rng() < 0.06;
  const volume = isSpike ? Math.round(openInterest * (1.6 + rng() * 3)) : Math.round(baseVol);
  return { volume, openInterest };
}

export function getMockExpirations(symbol) {
  return { symbol, expirations: mockExpiryDates(), provider: 'DEV-MOCK' };
}

export function getMockChain(symbol, expiry) {
  const spot = mockSpotPrice(symbol);
  const baseIv = symbolBaseIv(symbol);
  const dte = Math.max(1, (new Date(expiry + 'T16:00:00') - new Date()) / 86400000);
  const T = dte / 365;
  const rng = seededRng('chain:' + symbol + ':' + expiry);
  const contracts = [];
  strikeLadder(spot).forEach((K) => {
    const moneyness = Math.log(K / spot);
    const iv = mockIv(baseIv, moneyness, dte);
    ['call', 'put'].forEach((type) => {
      const mid = Math.max(0.01, bsPrice(spot, K, T, DEFAULT_RATE, iv, type));
      const half = Math.max(0.01, (mid * mockSpreadFraction(moneyness, dte)) / 2);
      const bid = Math.max(0.01, mid - half);
      const ask = mid + half;
      const last = +(bid + rng() * (ask - bid)).toFixed(2);
      const { volume, openInterest } = mockVolumeOi(rng, moneyness, dte);
      contracts.push({
        ticker: symbol + type[0].toUpperCase() + K, type, strike: K, expiry,
        bid: +bid.toFixed(2), ask: +ask.toFixed(2), last, volume, openInterest,
        iv,
        delta: bsDelta(spot, K, T, DEFAULT_RATE, iv, type),
        gamma: bsGamma(spot, K, T, DEFAULT_RATE, iv),
        theta: bsTheta(spot, K, T, DEFAULT_RATE, iv, type),
        vega: bsVega(spot, K, T, DEFAULT_RATE, iv),
      });
    });
  });
  return { symbol, underlying: spot, provider: 'DEV-MOCK', contracts };
}

// Synthetic daily-close series for a symbol, shaped like /api/chart/candles'
// response — used by Volatility's Historical/Realized Vol tabs and Expected
// Move's realized-move column so those computations never depend on the real
// candle endpoint while the whole workspace is in Dev Mode.
export function getMockCandles(symbol, days = 252) {
  const rng = seededRng('candles:' + symbol);
  const spot = mockSpotPrice(symbol);
  let price = spot * (0.75 + rng() * 0.2);
  const candles = [];
  const nowSec = Math.floor(Date.now() / 1000);
  for (let i = days; i >= 0; i--) {
    const drift = (rng() - 0.48) * spot * 0.018;
    price = Math.max(1, price + drift);
    const o = price;
    const c = Math.max(1, price + (rng() - 0.5) * spot * 0.006);
    const h = Math.max(o, c) + rng() * spot * 0.004;
    const l = Math.max(0.5, Math.min(o, c) - rng() * spot * 0.004);
    candles.push({ t: nowSec - i * 86400, o, h, l, c, v: Math.round(1_000_000 + rng() * 8_000_000) });
    price = c;
  }
  candles[candles.length - 1].c = spot; // anchor the last close to the mock chain's spot
  return { symbol, interval: '1D', candles };
}

// Synthetic near-term earnings calendar for the Scanner's Earnings tab —
// roughly 60% of the universe gets an upcoming date within ~6 weeks.
export function getMockEarningsCalendar(universe) {
  const rows = [];
  universe.forEach((symbol) => {
    const rng = seededRng('earnings:' + symbol);
    if (rng() < 0.6) {
      const daysAway = Math.round(2 + rng() * 40);
      const date = new Date(Date.now() + daysAway * 86400000).toISOString().slice(0, 10);
      rows.push({ symbol, date, daysAway });
    }
  });
  return rows.sort((a, b) => a.daysAway - b.daysAway);
}
