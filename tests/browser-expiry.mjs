import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true });
try {
  // The close must not depend on the viewer's browser timezone.
  for (const timezoneId of ['America/Los_Angeles', 'Asia/Tokyo']) {
    const context = await browser.newContext({ timezoneId });
    try {
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:8000/terminal/', { waitUntil: 'domcontentloaded' });
      const results = await page.evaluate(async () => {
        const { expiryCloseMs } = await import('/terminal/options/options-data.js');
        const dates = ['2026-01-16', '2026-07-17', '2026-03-06', '2026-03-13', '2028-02-29'];
        const invalid = ['2026-02-29', '2026-02-31', '2026-04-31', '2026-00-15', '2026-13-01', '2026-01-00', '2026-1-16', '', null, undefined];
        return {
          closes: dates.map(date => new Date(expiryCloseMs(date)).toISOString()),
          rejected: invalid.map(date => {
            try { expiryCloseMs(date); return false; }
            catch (error) { return error.message === 'Invalid expiry'; }
          }),
        };
      });
      assert.deepEqual(results.closes, [
        '2026-01-16T21:00:00.000Z', '2026-07-17T20:00:00.000Z',
        '2026-03-06T21:00:00.000Z', '2026-03-13T20:00:00.000Z', '2028-02-29T21:00:00.000Z',
      ], timezoneId);
      assert.ok(results.rejected.every(Boolean), `invalid calendar dates rejected in ${timezoneId}`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
console.log('Expiry calendar validation and New York close checks passed in two viewer timezones.');
