import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../terminal/research/research-markdown.js';

function withWindow(value, run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value });
  try { run(); } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else delete globalThis.window;
  }
}

test('missing CDN dependencies escape raw HTML instead of rendering it', () => {
  const input = `<img src=x onerror="alert('x')"> &`;
  const escaped = '<p>&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt; &amp;</p>';
  for (const dependencies of [{}, { marked: {} }, { DOMPurify: {} }]) {
    withWindow(dependencies, () => assert.equal(renderMarkdown(input), escaped));
  }
});

test('the markdown parser output must pass through the sanitizer', () => {
  const calls = [];
  withWindow({
    marked: { parse(input) { calls.push(['parse', input]); return '<p>unsafe parser output</p>'; } },
    DOMPurify: { sanitize(html) { calls.push(['sanitize', html]); return '<p>sanitized</p>'; } },
  }, () => {
    assert.equal(renderMarkdown('**notes**'), '<p>sanitized</p>');
    assert.deepEqual(calls, [['parse', '**notes**'], ['sanitize', '<p>unsafe parser output</p>']]);
  });
});

test('empty markdown has a safe fallback', () => {
  withWindow({}, () => {
    for (const value of ['', null, undefined]) assert.equal(renderMarkdown(value), '<p></p>');
  });
});
