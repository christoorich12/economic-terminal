// Pure Black-Scholes pricing + Greeks. No DOM, no fetching, no globals.
//
// First-order Greeks (delta/gamma/theta/vega/rho) use closed-form formulas
// that deliberately match freeflow_proxy.js's server-side bsGreeks() exactly
// (same _erf/_normCdf/_normPdf approximation, same risk-free-rate convention,
// same /365 theta and /100 vega scaling) — so a client-computed Greek and the
// server-side scanner's Greek never silently disagree for the same inputs.
//
// Higher-order Greeks (vanna/charm/vomma/speed/zomma/color) are computed via
// central finite-difference numerical differentiation of the already-verified
// first-order functions, rather than hand-transcribed closed-form third-order
// formulas. This is a deliberate choice: third-order Black-Scholes formulas
// are easy to get subtly wrong, and a silently-wrong "real" number is worse
// than a slightly-approximated-but-self-consistent one. Numerical
// differentiation of bsDelta/bsGamma/bsVega is guaranteed to be the actual
// derivative of THIS module's own (verified) functions.

// Risk-free rate: matches freeflow_proxy.js's SCANNER_RISK_FREE exactly, so
// Chain/Greeks/Expected-Move views never contradict the existing options
// scanner for the same symbol. Not fetched live from ^IRX: building every
// Greek off a rate that might itself be momentarily stale/missing adds a
// failure mode for a well under 1% pricing impact at typical option DTEs.
export const DEFAULT_RATE = 0.05;

export function erf(x) {
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - y * Math.exp(-x * x));
}
export function normCdf(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }
export function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }

function _d1d2(S, K, T, r, sigma) {
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  return { d1, d2, sqrtT };
}

function _degenerate(S, K, T, sigma, type) {
  // Mirrors the server's guard: at/near expiry or zero vol, Greeks collapse
  // to their intrinsic-value limits rather than dividing by ~0.
  return T <= 0 || sigma < 0.001 || S <= 0 || K <= 0;
}

export function bsPrice(S, K, T, r, sigma, type) {
  const isCall = type === 'call';
  if (_degenerate(S, K, T, sigma, type)) {
    const intrinsic = isCall ? Math.max(0, S - K) : Math.max(0, K - S);
    return intrinsic;
  }
  const { d1, d2 } = _d1d2(S, K, T, r, sigma);
  return isCall
    ? S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2)
    : K * Math.exp(-r * T) * normCdf(-d2) - S * normCdf(-d1);
}

export function bsDelta(S, K, T, r, sigma, type) {
  const isCall = type === 'call';
  if (_degenerate(S, K, T, sigma, type)) return isCall ? (S > K ? 1 : 0) : (S < K ? -1 : 0);
  const { d1 } = _d1d2(S, K, T, r, sigma);
  const Nd1 = normCdf(d1);
  return isCall ? Nd1 : Nd1 - 1;
}

export function bsGamma(S, K, T, r, sigma) {
  if (_degenerate(S, K, T, sigma)) return 0;
  const { d1, sqrtT } = _d1d2(S, K, T, r, sigma);
  return normPdf(d1) / (S * sigma * sqrtT);
}

export function bsVega(S, K, T, r, sigma) {
  if (_degenerate(S, K, T, sigma)) return 0;
  const { d1, sqrtT } = _d1d2(S, K, T, r, sigma);
  return S * normPdf(d1) * sqrtT / 100;
}

export function bsTheta(S, K, T, r, sigma, type) {
  const isCall = type === 'call';
  if (_degenerate(S, K, T, sigma, type)) return 0;
  const { d1, d2, sqrtT } = _d1d2(S, K, T, r, sigma);
  const nd1 = normPdf(d1);
  const Nd2 = normCdf(d2);
  return isCall
    ? (-S * nd1 * sigma / (2 * sqrtT) - r * K * Math.exp(-r * T) * Nd2) / 365
    : (-S * nd1 * sigma / (2 * sqrtT) + r * K * Math.exp(-r * T) * (1 - Nd2)) / 365;
}

export function bsRho(S, K, T, r, sigma, type) {
  const isCall = type === 'call';
  if (_degenerate(S, K, T, sigma, type)) return 0;
  const { d2 } = _d1d2(S, K, T, r, sigma);
  return isCall
    ? K * T * Math.exp(-r * T) * normCdf(d2) / 100
    : -K * T * Math.exp(-r * T) * normCdf(-d2) / 100;
}

// ── Higher-order Greeks (numerical differentiation, see module docstring) ──

export function bsVanna(S, K, T, r, sigma) {
  const h = Math.max(1e-4, sigma * 1e-3);
  return (bsDelta(S, K, T, r, sigma + h, 'call') - bsDelta(S, K, T, r, sigma - h, 'call')) / (2 * h);
}

export function bsCharm(S, K, T, r, sigma) {
  // ∂delta/∂(calendar time) — delta decay per day. Identical for calls and
  // puts (delta_put = delta_call − 1, a constant offset, so its time
  // derivative is the same). T shrinks as calendar time advances, so this is
  // -∂delta/∂T, converted to a per-day figure.
  const h = Math.min(T / 4, 1 / 365 / 2);
  if (h <= 0) return 0;
  const dPlus = bsDelta(S, K, Math.max(1e-6, T + h), r, sigma, 'call');
  const dMinus = bsDelta(S, K, Math.max(1e-6, T - h), r, sigma, 'call');
  return -((dPlus - dMinus) / (2 * h)) / 365;
}

export function bsVomma(S, K, T, r, sigma) {
  const h = Math.max(1e-4, sigma * 1e-3);
  return (bsVega(S, K, T, r, sigma + h) - bsVega(S, K, T, r, sigma - h)) / (2 * h);
}

export function bsSpeed(S, K, T, r, sigma) {
  const h = Math.max(1e-3, S * 1e-4);
  return (bsGamma(S + h, K, T, r, sigma) - bsGamma(S - h, K, T, r, sigma)) / (2 * h);
}

export function bsZomma(S, K, T, r, sigma) {
  const h = Math.max(1e-4, sigma * 1e-3);
  return (bsGamma(S, K, T, r, sigma + h) - bsGamma(S, K, T, r, sigma - h)) / (2 * h);
}

export function bsColor(S, K, T, r, sigma) {
  const h = Math.min(T / 4, 1 / 365 / 2);
  if (h <= 0) return 0;
  const gPlus = bsGamma(S, K, Math.max(1e-6, T + h), r, sigma);
  const gMinus = bsGamma(S, K, Math.max(1e-6, T - h), r, sigma);
  return -((gPlus - gMinus) / (2 * h)) / 365;
}

// ── Expected move / probability ─────────────────────────────────────────────

export function expectedMove(spot, iv, dte) {
  const oneSigma = spot * iv * Math.sqrt(Math.max(0, dte) / 365);
  return { oneSigma, twoSigma: oneSigma * 2 };
}

export function impliedRange(spot, iv, dte) {
  const { oneSigma, twoSigma } = expectedMove(spot, iv, dte);
  return {
    low1: spot - oneSigma, high1: spot + oneSigma,
    low2: spot - twoSigma, high2: spot + twoSigma,
  };
}

export function probabilityITM(S, K, T, r, sigma, type) {
  if (_degenerate(S, K, T, sigma, type)) {
    const isCall = type === 'call';
    return isCall ? (S > K ? 1 : 0) : (S < K ? 1 : 0);
  }
  const { d2 } = _d1d2(S, K, T, r, sigma);
  return type === 'call' ? normCdf(d2) : normCdf(-d2);
}

// Standard reflection-principle approximation for probability of touching K
// before expiry (ignoring drift), used only as an illustrative "chance of
// reaching this level" figure alongside probabilityITM, not a precise barrier
// price.
export function probabilityOfTouch(S, K, T, r, sigma) {
  if (_degenerate(S, K, T, sigma)) return S === K ? 1 : 0;
  const { d2 } = _d1d2(S, K, T, r, sigma);
  return Math.min(1, 2 * normCdf(-Math.abs(d2)));
}
