import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bsPrice, bsDelta, bsGamma, bsVega, bsTheta, bsRho,
  normCdf, expectedMove, impliedRange, probabilityITM,
} from '../terminal/options/options-math.js';

const close = (actual, expected, tolerance = 1e-5) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

test('Black-Scholes prices match the standard one-year benchmark', () => {
  close(bsPrice(100, 100, 1, 0.05, 0.2, 'call'), 10.45058357, 2e-5);
  close(bsPrice(100, 100, 1, 0.05, 0.2, 'put'), 5.57352602, 2e-5);
});

test('put-call parity and delta parity hold across moneyness and maturities', () => {
  for (const spot of [60, 100, 150]) {
    for (const time of [1 / 365, 0.25, 2]) {
      const call = bsPrice(spot, 100, time, 0.05, 0.3, 'call');
      const put = bsPrice(spot, 100, time, 0.05, 0.3, 'put');
      close(call - put, spot - 100 * Math.exp(-0.05 * time));
      close(bsDelta(spot, 100, time, 0.05, 0.3, 'call') -
        bsDelta(spot, 100, time, 0.05, 0.3, 'put'), 1);
      assert.ok(call >= -1e-8 && put >= -1e-8);
    }
  }
});

test('Greeks agree with price sensitivity and documented unit scaling', () => {
  const price = (s, t, r, vol) => bsPrice(s, 100, t, r, vol, 'call');
  const h = 0.01;
  const delta = (price(100 + h, 1, 0.05, 0.2) - price(100 - h, 1, 0.05, 0.2)) / (2 * h);
  const gamma = (price(100 + h, 1, 0.05, 0.2) - 2 * price(100, 1, 0.05, 0.2) + price(100 - h, 1, 0.05, 0.2)) / h ** 2;
  close(bsDelta(100, 100, 1, 0.05, 0.2, 'call'), delta, 2e-5);
  close(bsGamma(100, 100, 1, 0.05, 0.2), gamma, 2e-5);
  const step = 1e-4;
  close(bsVega(100, 100, 1, 0.05, 0.2),
    (price(100, 1, 0.05, 0.2 + step) - price(100, 1, 0.05, 0.2 - step)) / (2 * step * 100), 2e-5);
  close(bsRho(100, 100, 1, 0.05, 0.2, 'call'),
    (price(100, 1, 0.05 + step, 0.2) - price(100, 1, 0.05 - step, 0.2)) / (2 * step * 100), 2e-5);
  close(bsTheta(100, 100, 1, 0.05, 0.2, 'call'),
    -(price(100, 1 + step, 0.05, 0.2) - price(100, 1 - step, 0.05, 0.2)) / (2 * step * 365), 2e-5);
});

test('expired contracts use intrinsic value and finite limiting Greeks', () => {
  for (const type of ['call', 'put']) {
    for (const spot of [80, 100, 120]) {
      close(bsPrice(spot, 100, 0, 0.05, 0.2, type),
        Math.max(0, type === 'call' ? spot - 100 : 100 - spot));
      assert.equal(bsGamma(spot, 100, 0, 0.05, 0.2), 0);
      assert.equal(bsVega(spot, 100, 0, 0.05, 0.2), 0);
      assert.equal(bsTheta(spot, 100, 0, 0.05, 0.2, type), 0);
    }
  }
});

test('probabilities remain bounded and complementary', () => {
  close(normCdf(0), 0.5);
  for (const spot of [20, 80, 100, 120, 500]) {
    const call = probabilityITM(spot, 100, 0.5, 0.05, 0.2, 'call');
    const put = probabilityITM(spot, 100, 0.5, 0.05, 0.2, 'put');
    assert.ok(call >= 0 && call <= 1 && put >= 0 && put <= 1);
    close(call + put, 1);
  }
});

test('expected moves scale with volatility and square root of time', () => {
  close(expectedMove(100, 0.2, 365).oneSigma, 20);
  close(expectedMove(100, 0.2, 365 / 4).oneSigma, 10);
  assert.deepEqual(expectedMove(100, 0.2, -1), { oneSigma: 0, twoSigma: 0 });
  assert.deepEqual(impliedRange(100, 0.2, 365), { low1: 80, high1: 120, low2: 60, high2: 140 });
});
