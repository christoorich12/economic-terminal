// Shared loading/error/empty/unavailable renderers so every new Phase 2 panel
// doesn't invent its own markup. Reuses the .wsp-placeholder* CSS already
// shipped in theme.css (Phase 1) plus a couple of small state-tag modifiers.

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderLoading(container, label = 'Loading') {
  container.innerHTML =
    '<div class="wsp-placeholder">' +
      '<div class="wsp-placeholder-icon">◌</div>' +
      '<div>' + escapeHtml(label) + '…</div>' +
    '</div>';
}

export function renderEmpty(container, label = 'No Data', tag = 'NO DATA') {
  container.innerHTML =
    '<div class="wsp-placeholder">' +
      '<div class="wsp-placeholder-icon">◇</div>' +
      '<div>' + escapeHtml(label) + '</div>' +
      '<div class="wsp-placeholder-tag">' + escapeHtml(tag) + '</div>' +
    '</div>';
}

export function renderUnavailable(container, label, note) {
  container.innerHTML =
    '<div class="wsp-placeholder">' +
      '<div class="wsp-placeholder-icon">◈</div>' +
      '<div>' + escapeHtml(label) + '</div>' +
      (note ? '<div style="max-width:220px;text-transform:none;letter-spacing:normal;">' + escapeHtml(note) + '</div>' : '') +
      '<div class="wsp-placeholder-tag wsp-placeholder-tag-unavail">DATA UNAVAILABLE</div>' +
    '</div>';
}

export function renderError(container, message, { retry } = {}) {
  container.innerHTML =
    '<div class="wsp-placeholder">' +
      '<div class="wsp-placeholder-icon">!</div>' +
      '<div>' + escapeHtml(message || 'Failed to load') + '</div>' +
      '<div class="wsp-placeholder-tag wsp-placeholder-tag-err">ERROR</div>' +
      (retry ? '<button class="wsp-placeholder-retry">Retry</button>' : '') +
    '</div>';
  if (retry) {
    container.querySelector('.wsp-placeholder-retry')?.addEventListener('click', retry);
  }
}

// Convenience wrapper: shows loading, awaits loadFn(), renders via renderFn(data)
// on success (or renderEmpty if renderFn signals no data by returning false),
// renderError with a working retry on throw. Every new panel's create() should
// be a thin call to this rather than hand-rolling the loading/error dance.
export async function withAsyncState(container, loadFn, renderFn, { emptyLabel = 'No Data', loadingLabel = 'Loading' } = {}) {
  renderLoading(container, loadingLabel);
  try {
    const data = await loadFn();
    const rendered = renderFn(data);
    if (rendered === false) renderEmpty(container, emptyLabel);
  } catch (err) {
    renderError(container, err?.message || 'Failed to load', {
      retry: () => withAsyncState(container, loadFn, renderFn, { emptyLabel, loadingLabel }),
    });
  }
}
