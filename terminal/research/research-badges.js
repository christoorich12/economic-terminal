// Development Preview / Sample Research badge helpers for the Research
// workspace. Reuses the EXISTING generic theme.css classes options-
// devbanner.js already introduced (wsp-opt-corner-badge / wsp-opt-devbadge)
// — those rules are purely visual and not actually Options-specific despite
// the class-name prefix, so no new CSS is needed here. This module is
// intentionally separate from options-devbanner.js rather than importing
// it: that module's badge visibility is gated on OPTIONS_DEV_MODE_ALL,
// which has nothing to do with Research (everything here is placeholder by
// definition this phase, with no live/dev toggle of its own).

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Small two-line badge, pinned to a panel's upper-right corner.
export function devCornerBadgeHtml() {
  return '<div class="wsp-opt-corner-badge" title="Development Preview — Sample Research">' +
    '<span class="wsp-opt-corner-badge-l1">DEVELOPMENT PREVIEW</span>' +
    '<span class="wsp-opt-corner-badge-l2">Sample Research</span>' +
    '</div>';
}

// Inline tag, e.g. next to a document title or list row.
export function sampleResearchTagHtml(label = 'SAMPLE RESEARCH') {
  return '<span class="wsp-opt-devbadge" title="Development Preview — Sample Research">' + escapeHtml(label) + '</span>';
}
