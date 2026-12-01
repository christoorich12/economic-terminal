// Pure rule-based regime classification — no DOM, no fetching. Every function
// returns { label, measured, badgeClass? } so the caller can render "measured"
// (plain numbers) and "interpreted" (label) in visually separate zones, per
// the Phase 2 requirement to never blend the two. Every rule is a simple,
// defensible heuristic over real fetched numbers — never a fabricated value.
// Credit has no backing data source anywhere in the app and always returns
// "Insufficient Data" — this is intentional, not a placeholder to fill in later
// without a real data source behind it.

export function sma(values, period) {
  if (!values || values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

function pctChange(a, b) {
  if (a == null || b == null || b === 0) return null;
  return ((a - b) / Math.abs(b)) * 100;
}

export function classifyVolatility(vixLevel, closes) {
  if (vixLevel == null) return { label: 'Insufficient Data', measured: '—' };
  let label;
  if (vixLevel < 15) label = 'Low';
  else if (vixLevel < 20) label = 'Normal';
  else if (vixLevel < 28) label = 'Elevated';
  else label = 'High';
  const trend5d = closes && closes.length >= 6 ? pctChange(vixLevel, closes[closes.length - 6]) : null;
  const measured = 'VIX ' + vixLevel.toFixed(1) + (trend5d != null ? ' ' + (trend5d >= 0 ? '+' : '') + trend5d.toFixed(1) + '% 5d' : '');
  return { label, measured, score: label === 'Low' ? 1 : label === 'High' || label === 'Elevated' ? -1 : 0 };
}

export function classifyEquityRegime(closes) {
  if (!closes || closes.length < 50) return { label: 'Insufficient Data', measured: '—', score: 0 };
  const last = closes[closes.length - 1];
  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);
  const sma20Prev = sma(closes.slice(0, -5), 20);
  const rising = sma20Prev != null && sma20 > sma20Prev;
  const aboveBoth = last > sma20 && last > sma50;
  const belowBoth = last < sma20 && last < sma50;
  let label;
  if (aboveBoth && rising) label = 'Uptrend';
  else if (belowBoth && !rising) label = 'Downtrend';
  else label = 'Choppy/Mixed';
  const measured = 'SPX ' + last.toFixed(0) + ' · 20d ' + sma20.toFixed(0) + ' · 50d ' + sma50.toFixed(0);
  return { label, measured, score: label === 'Uptrend' ? 1 : label === 'Downtrend' ? -1 : 0 };
}

export function classifyRatesRegime(tnxLevel, irxLevel, tnxCloses) {
  if (tnxLevel == null || irxLevel == null) return { label: 'Insufficient Data', measured: '—' };
  const slope = tnxLevel - irxLevel;
  const trend5d = tnxCloses && tnxCloses.length >= 6 ? pctChange(tnxLevel, tnxCloses[tnxCloses.length - 6]) : null;
  let label;
  if (slope < 0) label = 'Inverted-Stable';
  else if (trend5d != null && trend5d > 1) label = 'Steepening';
  else if (trend5d != null && trend5d < -1) label = 'Flattening';
  else label = 'Stable';
  const measured = '10Y ' + tnxLevel.toFixed(2) + '% · 3M ' + irxLevel.toFixed(2) + '% · slope ' + (slope >= 0 ? '+' : '') + slope.toFixed(2);
  return { label, measured };
}

export function classifyTrend(level, closes, { upLabel = 'Rising', downLabel = 'Falling', flatLabel = 'Flat', period = 20, thresholdPct = 0.5 } = {}) {
  if (level == null || !closes || closes.length < period) return { label: 'Insufficient Data', measured: '—' };
  const avg = sma(closes, period);
  const diffPct = pctChange(level, avg);
  let label;
  if (diffPct == null || Math.abs(diffPct) < thresholdPct) label = flatLabel;
  else label = diffPct > 0 ? upLabel : downLabel;
  return { label, measured: level.toFixed(2) + ' vs ' + period + 'd avg ' + avg.toFixed(2), diffPct };
}

export function classifyCredit() {
  return { label: 'Insufficient Data', measured: '—' };
}

// Weighted composite. Each input is a regime result with an optional `score`
// in [-1, 1]; Credit is never included (no fallback-to-neutral — it's simply
// absent from the sum, with a footnote in the UI explaining why).
export function computeOverallScore({ equity, volatility, dollarTrendPct, goldTrendPct, oilTrendPct }) {
  let score = 0;
  let weight = 0;
  if (equity?.score != null) { score += equity.score * 1.0; weight += 1.0; }
  if (volatility?.score != null) { score += volatility.score * 1.0; weight += 1.0; }
  if (dollarTrendPct != null) { score += Math.max(-1, Math.min(1, -dollarTrendPct / 2)) * 0.5; weight += 0.5; }
  if (goldTrendPct != null) { score += Math.max(-1, Math.min(1, -goldTrendPct / 2)) * 0.5; weight += 0.5; }
  if (oilTrendPct != null) { score += Math.max(-1, Math.min(1, oilTrendPct / 2)) * 0.5; weight += 0.5; }
  if (weight === 0) return { label: 'Insufficient Data', measured: '—' };
  const normalized = score / weight;
  const label = normalized >= 0.25 ? 'Risk-On' : normalized <= -0.25 ? 'Risk-Off' : 'Neutral';
  return { label, measured: 'Composite score ' + normalized.toFixed(2) + ' (excludes Credit — data unavailable)' };
}
