// Thin wrapper around the marked/DOMPurify CDN scripts (loaded in
// index.html next to the existing Chart.js <script> tag) — the single
// place every Research widget goes through to turn markdown text into
// safe HTML. Notebook content is user-typed and stored in localStorage, so
// sanitizing before innerHTML is not optional: marked itself does not
// sanitize embedded raw HTML, only DOMPurify does.
//
// Falls back to plain escaped text if the CDN scripts haven't loaded
// (defensive only — both are plain synchronous <script src> tags that run
// before this module, same load-order guarantee Chart.js already relies on
// elsewhere in the app).

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderMarkdown(text) {
  const src = text || '';
  if (!window.marked || !window.DOMPurify) return '<p>' + escapeHtml(src) + '</p>';
  const html = window.marked.parse(src);
  return window.DOMPurify.sanitize(html);
}

