// Shared Dev Mode banner/badge helpers. This is the ONLY place that inspects
// a data-getter's `.tier` field to decide whether to show "Development
// Preview" chrome — render code in options-*-tools.js files never hardcodes
// per-panel knowledge of what's real, it just calls renderWithTier()/reads
// `.tier` and lets this module decide the visual treatment.
//
// OPTIONS_DEV_MODE_ALL is the single workspace-wide switch: while true, the
// entire Options workspace (including views that have real client-side
// Black-Scholes math behind them, like Chain/Overview/Greeks) runs on
// generated placeholder data instead of the live backend, so the full UI can
// be built and evaluated before an institutional data provider is wired up.
// Flipping this back to false (once real data is connected) restores the
// prior LIVE/DEV split with zero other code changes — every call site below
// and every options-data.js fetch already branches on this one constant.
export const OPTIONS_DEV_MODE_ALL = true;

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function devBannerHtml(label = 'Development Preview — Placeholder Data') {
  return '<div class="wsp-opt-devbanner">' + escapeHtml(label) + '</div>';
}

export function devBadgeInline(label = 'DEV') {
  return '<span class="wsp-opt-devbadge" title="Development Preview — Placeholder Data">' + escapeHtml(label) + '</span>';
}

// Small two-line badge pinned to the upper-right corner of a panel body.
// Callers just append this once to their rendered HTML — it self-gates on
// OPTIONS_DEV_MODE_ALL and renders nothing once live data is reconnected.
export function devCornerBadgeHtml() {
  if (!OPTIONS_DEV_MODE_ALL) return '';
  return '<div class="wsp-opt-corner-badge" title="Development Preview — Placeholder Data">' +
    '<span class="wsp-opt-corner-badge-l1">DEVELOPMENT PREVIEW</span>' +
    '<span class="wsp-opt-corner-badge-l2">Placeholder Data</span>' +
    '</div>';
}

export function liveTagInline(label = 'MARKET DATA') {
  if (OPTIONS_DEV_MODE_ALL) return devBadgeInline();
  return '<span class="wsp-opt-live-tag" title="Provider data; availability and delay depend on your data subscription">' + escapeHtml(label) + '</span>';
}

// For panels that are WHOLLY one tier: prepends the Dev Mode banner (if
// tier==='dev') to renderFn's output, or just renders it plain for 'live'.
export function renderWithTier(container, tierResult, renderFn) {
  const banner = tierResult.tier === 'dev' ? devBannerHtml() : '';
  container.innerHTML = banner + renderFn(tierResult.data, tierResult.tier);
}

