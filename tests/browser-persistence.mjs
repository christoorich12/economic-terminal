import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  // Same-origin text document avoids application bootstrap writes during this test.
  await page.goto('http://127.0.0.1:8000/README.md');
  const result = await page.evaluate(async () => {
    const store = await import('/terminal/workspace/persistence.js');
    window._financialUserId = 'persistence-regression';
    const key = store.STORAGE_KEY + ':' + window._financialUserId;
    const defaults = () => ({ schemaVersion: store.SCHEMA_VERSION, workspaces: [{ id: 'default' }] });
    const old = { schemaVersion: store.SCHEMA_VERSION, workspaces: [{ id: 'old' }] };
    store.save(old, 20);
    store.clear();
    await new Promise(resolve => setTimeout(resolve, 80));
    const afterClear = localStorage.getItem(key);
    const afterClearLoad = store.load(defaults);
    store.save(old, 20);
    const newest = { schemaVersion: store.SCHEMA_VERSION, workspaces: [{ id: 'newest' }] };
    store.saveNow(newest);
    await new Promise(resolve => setTimeout(resolve, 80));
    const immediate = store.load(defaults);
    localStorage.setItem(key, JSON.stringify({ schemaVersion: -1, workspaces: [] }));
    const recovered = store.load(defaults);
    const backups = Object.keys(localStorage).filter(name => name.startsWith(key + '_broken_'));
    store.clear();
    return { afterClear, afterClearLoad, immediate, recovered, backups: backups.length };
  });
  assert.equal(result.afterClear, null, 'a pending save must not resurrect cleared state');
  assert.equal(result.afterClearLoad.workspaces[0].id, 'default');
  assert.equal(result.immediate.workspaces[0].id, 'newest', 'saveNow supersedes pending saves');
  assert.equal(result.recovered._recovered, true);
  assert.equal(result.recovered.workspaces[0].id, 'default');
  assert.equal(result.backups, 1, 'invalid state is preserved for recovery');
  await context.close();
} finally { await browser.close(); }
console.log('Workspace pending-save cancellation and schema recovery checks passed.');
