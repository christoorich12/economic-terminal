// Pure z-score cross-asset divergence engine — no DOM, no fetching. Never
// claims a mispricing; only reports a statistical divergence label computed
// from real historical closes. Returns "Insufficient Data" rather than a
// partial/misleading score when there isn't enough history.

export function dailyReturns(closes) {
  const rets = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1]) rets.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }
  return rets;
}

function meanStd(series) {
  const mean = series.reduce((a, b) => a + b, 0) / series.length;
  const variance = series.reduce((a, b) => a + (b - mean) ** 2, 0) / series.length;
  return { mean, std: Math.sqrt(variance) };
}

const MIN_POINTS = 15;

export function computePairAnomaly(closesA, closesB, { labelA, labelB, window = 20 } = {}) {
  if (!closesA || !closesB || closesA.length < MIN_POINTS + 1 || closesB.length < MIN_POINTS + 1) {
    return { label: 'Insufficient Data', measured: '—', direction: null, duration: 0 };
  }
  const retsA = dailyReturns(closesA).slice(-window);
  const retsB = dailyReturns(closesB).slice(-window);
  const n = Math.min(retsA.length, retsB.length);
  if (n < MIN_POINTS) return { label: 'Insufficient Data', measured: '—', direction: null, duration: 0 };

  const spread = [];
  for (let i = 0; i < n; i++) spread.push(retsA[retsA.length - n + i] - retsB[retsB.length - n + i]);
  const { mean, std } = meanStd(spread);
  if (std === 0) return { label: 'Insufficient Data', measured: '—', direction: null, duration: 0 };

  const last = spread[spread.length - 1];
  const z = (last - mean) / std;
  const absZ = Math.abs(z);
  const label = absZ < 1 ? 'Normal' : absZ < 2 ? 'Diverging' : 'Strong Divergence';

  let duration = 0;
  for (let i = spread.length - 1; i >= 0; i--) {
    if (Math.abs((spread[i] - mean) / std) >= 1) duration++;
    else break;
  }

  const direction = z >= 0 ? `${labelA} relatively elevated vs ${labelB}` : `${labelB} relatively elevated vs ${labelA}`;
  return { label, z, duration, measured: 'z=' + z.toFixed(2) + ' · ' + duration + 'd', direction };
}
