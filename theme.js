// theme.js — runtime theme application + color mode management

const COLOR_MODE_KEY = 'financial-color-mode'

// Comprehensive light-mode overrides — applied via html[data-light]
// Declared first so _applyColorModeNow() can safely reference it at module load.
const _LIGHT_CSS = `
html[data-light] #db-bg::before {
  background: radial-gradient(ellipse 90% 90% at 50% 50%, transparent 15%, rgba(224,230,248,0.72) 100%), rgba(215,224,244,0.86) !important;
}
html[data-light] #db-bg::after {
  background-image:
    linear-gradient(rgba(0,0,20,0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,0,20,0.03) 1px, transparent 1px) !important;
}
html[data-light] body { color: rgba(8,14,36,0.85) !important; }

/* Topbar */
html[data-light] .topbar {
  background: rgba(248,250,255,0.93) !important;
  border-bottom-color: rgba(0,0,0,0.08) !important;
  box-shadow: 0 1px 18px rgba(0,0,0,0.1) !important;
}
html[data-light] .topbar-financial-logo { filter: brightness(0) invert(0) opacity(0.65) !important; }
html[data-light] .topbar-context { color: rgba(8,14,36,0.38) !important; }
html[data-light] .topbar-divider { background: rgba(0,0,0,0.09) !important; }
html[data-light] #topbar-user { color: rgba(8,14,36,0.38) !important; }
html[data-light] .status-pill { color: rgba(8,14,36,0.42) !important; }
html[data-light] .topbar-avatar {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.1) !important;
}
html[data-light] .topbar-avatar:hover { border-color: rgba(0,0,0,0.22) !important; }
html[data-light] .topbar-avatar svg { stroke: rgba(8,14,36,0.4) !important; }
html[data-light] .btn-add-widget {
  border-color: rgba(0,0,0,0.15) !important;
  background: rgba(0,0,0,0.05) !important;
  color: rgba(8,14,36,0.75) !important;
}
html[data-light] .btn-add-widget:hover {
  background: rgba(0,0,0,0.09) !important;
  border-color: rgba(0,0,0,0.22) !important;
}

/* Sidebar */
html[data-light] .sidebar {
  background: rgba(240,244,255,0.92) !important;
  border-right-color: rgba(0,0,0,0.07) !important;
}
html[data-light] .sidebar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1) !important; }
html[data-light] .nav-group-label { color: rgba(8,14,36,0.28) !important; }
html[data-light] .nav-item { color: rgba(8,14,36,0.42) !important; }
html[data-light] .nav-item:hover { color: rgba(8,14,36,0.75) !important; background: rgba(0,0,0,0.04) !important; }
html[data-light] .nav-item.active {
  color: rgba(8,14,36,0.88) !important;
  background: rgba(0,0,0,0.055) !important;
  border-left-color: rgba(8,14,36,0.42) !important;
}
html[data-light] .sidebar-footer {
  color: rgba(8,14,36,0.22) !important;
  border-top-color: rgba(0,0,0,0.06) !important;
}

/* Generic panels */
html[data-light] .panel {
  background: rgba(255,255,255,0.72) !important;
  border-color: rgba(0,0,0,0.07) !important;
  box-shadow: 0 0 0 1px rgba(255,255,255,0.4) inset, 0 6px 28px rgba(0,0,0,0.1) !important;
}
html[data-light] .panel-body .s-label { color: rgba(8,14,36,0.35) !important; }
html[data-light] .panel-body .s-hint  { color: rgba(8,14,36,0.35) !important; }
html[data-light] .section-head-title  { color: rgba(8,14,36,0.35) !important; }
html[data-light] .section-head-rule   { background: rgba(0,0,0,0.07) !important; }

/* Settings-specific */
html[data-light] .field label { color: rgba(8,14,36,0.5) !important; }
html[data-light] .field input[type="url"] {
  background: rgba(0,0,0,0.04) !important;
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.88) !important;
}
html[data-light] .field input[type="url"]:focus {
  background: rgba(0,0,0,0.07) !important;
  border-color: rgba(0,0,0,0.22) !important;
}
html[data-light] .bg-preview {
  background: rgba(0,0,0,0.04) !important;
  border-color: rgba(0,0,0,0.08) !important;
  color: rgba(8,14,36,0.25) !important;
}
html[data-light] .file-pick-label {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.12) !important;
  color: rgba(8,14,36,0.6) !important;
}
html[data-light] .file-pick-label:hover {
  background: rgba(0,0,0,0.09) !important;
  border-color: rgba(0,0,0,0.2) !important;
  color: rgba(8,14,36,0.85) !important;
}
html[data-light] .file-name { color: rgba(8,14,36,0.35) !important; }
html[data-light] .toggle-label { color: rgba(8,14,36,0.55) !important; }
html[data-light] .color-hex    { color: rgba(8,14,36,0.5) !important; }
html[data-light] .range-value  { color: rgba(8,14,36,0.5) !important; }
html[data-light] .range-slider { background: rgba(0,0,0,0.12) !important; }
html[data-light] .range-slider::-webkit-slider-thumb { background: rgba(8,14,36,0.65) !important; }
html[data-light] .range-slider::-webkit-slider-thumb:hover { background: rgba(8,14,36,0.9) !important; }
html[data-light] .btn-primary {
  background: rgba(0,0,0,0.07) !important;
  border-color: rgba(0,0,0,0.15) !important;
  color: rgba(8,14,36,0.85) !important;
}
html[data-light] .btn-primary:hover:not(:disabled) {
  background: rgba(0,0,0,0.12) !important;
  border-color: rgba(0,0,0,0.24) !important;
}
html[data-light] .btn-ghost {
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.45) !important;
}
html[data-light] .btn-ghost:hover:not(:disabled) {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.18) !important;
  color: rgba(8,14,36,0.72) !important;
}
html[data-light] .btn-inline {
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.42) !important;
}
html[data-light] .btn-inline:hover {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.18) !important;
  color: rgba(8,14,36,0.65) !important;
}
html[data-light] .s-rule { background: rgba(0,0,0,0.07) !important; }

/* News page */
html[data-light] .news-toolbar {
  background: rgba(255,255,255,0.65) !important;
  border-color: rgba(0,0,0,0.07) !important;
}
html[data-light] .search-wrap {
  background: rgba(0,0,0,0.04) !important;
  border-color: rgba(0,0,0,0.09) !important;
}
html[data-light] .search-wrap:focus-within { border-color: rgba(0,0,0,0.2) !important; }
html[data-light] .search-wrap svg { stroke: rgba(8,14,36,0.3) !important; }
html[data-light] .search-wrap input { color: rgba(8,14,36,0.88) !important; }
html[data-light] .search-wrap input::placeholder { color: rgba(8,14,36,0.25) !important; }
html[data-light] .pill {
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.4) !important;
  background: rgba(0,0,0,0.03) !important;
}
html[data-light] .pill:hover { color: rgba(8,14,36,0.7) !important; background: rgba(0,0,0,0.07) !important; }
html[data-light] .pill.active { color: rgba(8,14,36,0.9) !important; background: rgba(0,0,0,0.1) !important; border-color: rgba(0,0,0,0.25) !important; }
html[data-light] .count-badge { color: rgba(8,14,36,0.35) !important; }
html[data-light] .count-badge strong { color: rgba(8,14,36,0.55) !important; }
html[data-light] .feed-col, html[data-light] .detail-col {
  background: rgba(255,255,255,0.62) !important;
  border-color: rgba(0,0,0,0.07) !important;
}
html[data-light] .feed-col-header, html[data-light] .detail-col-header {
  border-bottom-color: rgba(0,0,0,0.06) !important;
}
html[data-light] .feed-col-title, html[data-light] .detail-col-title { color: rgba(8,14,36,0.3) !important; }
html[data-light] .feed-item { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .feed-item:hover { background: rgba(0,0,0,0.03) !important; }
html[data-light] .feed-item.selected { background: rgba(0,0,0,0.05) !important; border-left-color: rgba(8,14,36,0.35) !important; }
html[data-light] .feed-headline { color: rgba(8,14,36,0.82) !important; }
html[data-light] .feed-summary  { color: rgba(8,14,36,0.42) !important; }
html[data-light] .feed-source   { color: rgba(8,14,36,0.38) !important; }
html[data-light] .feed-ts       { color: rgba(8,14,36,0.3) !important; }
html[data-light] .detail-source { color: rgba(8,14,36,0.48) !important; }
html[data-light] .detail-ts     { color: rgba(8,14,36,0.32) !important; }
html[data-light] .detail-separator { background: rgba(0,0,0,0.1) !important; }
html[data-light] .detail-headline { color: rgba(8,14,36,0.88) !important; }
html[data-light] .detail-summary-text { color: rgba(8,14,36,0.55) !important; }
html[data-light] .detail-section-label { color: rgba(8,14,36,0.28) !important; }
html[data-light] .detail-placeholder {
  background: rgba(0,0,0,0.03) !important;
  border-color: rgba(0,0,0,0.07) !important;
  color: rgba(8,14,36,0.3) !important;
}
html[data-light] .detail-kv {
  background: rgba(0,0,0,0.03) !important;
  border-color: rgba(0,0,0,0.07) !important;
}
html[data-light] .detail-kv-label { color: rgba(8,14,36,0.3) !important; }
html[data-light] .detail-kv-value { color: rgba(8,14,36,0.72) !important; }
html[data-light] .impact-bar-track { background: rgba(0,0,0,0.07) !important; }
html[data-light] .impact-label { color: rgba(8,14,36,0.35) !important; }
html[data-light] .feed-empty svg { stroke: rgba(8,14,36,0.12) !important; }
html[data-light] .feed-empty-msg { color: rgba(8,14,36,0.25) !important; }
html[data-light] .detail-empty svg { stroke: rgba(8,14,36,0.1) !important; }
html[data-light] .detail-empty-msg { color: rgba(8,14,36,0.22) !important; }

/* Market grid page */
html[data-light] .mg-toolbar {
  background: rgba(248,250,255,0.88) !important;
  border-bottom-color: rgba(0,0,0,0.07) !important;
}
html[data-light] .mg-page-title { color: rgba(8,14,36,0.45) !important; }
html[data-light] .mg-count { color: rgba(8,14,36,0.3) !important; border-color: rgba(0,0,0,0.1) !important; }
html[data-light] .mg-search {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.82) !important;
}
html[data-light] .mg-search:focus { border-color: rgba(0,0,0,0.22) !important; background: rgba(0,0,0,0.07) !important; }
html[data-light] .mg-search::placeholder { color: rgba(8,14,36,0.28) !important; }
html[data-light] .mg-select {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.6) !important;
}
html[data-light] .mg-select option { background: #f0f4ff !important; color: #08090e !important; }
html[data-light] .mg-trend-toggle { border-color: rgba(0,0,0,0.1) !important; }
html[data-light] .mg-trend-btn { border-right-color: rgba(0,0,0,0.1) !important; color: rgba(8,14,36,0.35) !important; }
html[data-light] .mg-trend-btn.active { background: rgba(0,0,0,0.08) !important; color: rgba(8,14,36,0.82) !important; }
html[data-light] .mg-btn-ghost {
  background: rgba(0,0,0,0.04) !important;
  border-color: rgba(0,0,0,0.1) !important;
  color: rgba(8,14,36,0.4) !important;
}
html[data-light] .mg-btn-ghost:hover {
  background: rgba(0,0,0,0.08) !important;
  border-color: rgba(0,0,0,0.18) !important;
  color: rgba(8,14,36,0.65) !important;
}
html[data-light] .mg-view-toggle { border-color: rgba(0,0,0,0.1) !important; }
html[data-light] .mg-view-btn { border-right-color: rgba(0,0,0,0.1) !important; color: rgba(8,14,36,0.35) !important; }
html[data-light] .mg-view-btn.active { background: rgba(0,0,0,0.08) !important; color: rgba(8,14,36,0.82) !important; }
html[data-light] .mg-scroller::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1) !important; }
html[data-light] .mg-table thead th {
  background: rgba(240,244,255,0.97) !important;
  border-bottom-color: rgba(0,0,0,0.08) !important;
  color: rgba(8,14,36,0.3) !important;
}
html[data-light] .mg-table thead th[data-col]:hover { color: rgba(8,14,36,0.55) !important; background: rgba(0,0,0,0.03) !important; }
html[data-light] .mg-table thead th.sort-active { color: rgba(8,14,36,0.65) !important; }
html[data-light] .mg-row { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .mg-row:hover { background: rgba(0,0,0,0.03) !important; }
html[data-light] .mg-sym { color: rgba(8,14,36,0.88) !important; }
html[data-light] .mg-co  { color: rgba(8,14,36,0.42) !important; }
html[data-light] .mg-num { color: rgba(8,14,36,0.55) !important; }
html[data-light] .mg-vol-cell { color: rgba(8,14,36,0.35) !important; }
html[data-light] .mg-cap-large { border-color: rgba(0,0,0,0.15) !important; color: rgba(8,14,36,0.55) !important; }
html[data-light] .mg-cap-mid   { border-color: rgba(0,0,0,0.1) !important;  color: rgba(8,14,36,0.42) !important; }
html[data-light] .mg-cap-small { border-color: rgba(0,0,0,0.07) !important; color: rgba(8,14,36,0.3) !important; }
html[data-light] .mg-empty td  { color: rgba(8,14,36,0.22) !important; }
html[data-light] .hm-tooltip {
  background: rgba(250,252,255,0.97) !important;
  border-color: rgba(0,0,0,0.1) !important;
  box-shadow: 0 10px 32px rgba(0,0,0,0.15) !important;
}
html[data-light] .hm-tt-sym   { color: rgba(8,14,36,0.9) !important; }
html[data-light] .hm-tt-name  { color: rgba(8,14,36,0.35) !important; }
html[data-light] .hm-tt-label { color: rgba(8,14,36,0.28) !important; }
html[data-light] .hm-tt-val   { color: rgba(8,14,36,0.75) !important; }

/* Board widgets */
html[data-light] .board-widget {
  background: rgba(255,255,255,0.78) !important;
  border-color: rgba(0,0,0,0.08) !important;
  box-shadow: 0 6px 28px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.6) !important;
}
html[data-light] .bw-header {
  background: rgba(0,0,0,0.025) !important;
  border-bottom-color: rgba(0,0,0,0.06) !important;
}
html[data-light] .bw-icon  { color: rgba(8,14,36,0.22) !important; }
html[data-light] .bw-title { color: rgba(8,14,36,0.38) !important; }
html[data-light] .bw-close { color: rgba(8,14,36,0.25) !important; }
html[data-light] .bw-placeholder-name { color: rgba(8,14,36,0.2) !important; }
html[data-light] .bw-placeholder-sub  { color: rgba(8,14,36,0.13) !important; }
html[data-light] .bw-resize-se::after { border-color: rgba(0,0,0,0.18) !important; }

/* Widget picker menu */
html[data-light] .widget-menu {
  background: rgba(250,252,255,0.97) !important;
  border-color: rgba(0,0,0,0.1) !important;
  box-shadow: 0 12px 40px rgba(0,0,0,0.15) !important;
}
html[data-light] .widget-menu-label { color: rgba(8,14,36,0.28) !important; }
html[data-light] .widget-menu-item:hover { background: rgba(0,0,0,0.04) !important; }
html[data-light] .widget-menu-icon {
  background: rgba(0,0,0,0.04) !important;
  border-color: rgba(0,0,0,0.08) !important;
  color: rgba(8,14,36,0.45) !important;
}
html[data-light] .widget-menu-name { color: rgba(8,14,36,0.82) !important; }
html[data-light] .widget-menu-desc { color: rgba(8,14,36,0.35) !important; }

/* ── Dashboard ── */
html[data-light] .topbar-clock { color: rgba(8,14,36,0.38) !important; }
html[data-light] .wc-item { border-right-color: rgba(0,0,0,0.09) !important; }
html[data-light] .wc-label { color: rgba(8,14,36,0.3) !important; }
html[data-light] .wc-time  { color: rgba(8,14,36,0.55) !important; }

html[data-light] .section-head-title { color: rgba(8,14,36,0.35) !important; }
html[data-light] .section-head-rule  { background: rgba(0,0,0,0.07) !important; }

html[data-light] .panel-head  { border-bottom-color: rgba(0,0,0,0.06) !important; }
html[data-light] .panel-title { color: rgba(8,14,36,0.48) !important; }

html[data-light] .main-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1) !important; }

/* Indices strip */
html[data-light] .indices-strip { border-color: rgba(0,0,0,0.07) !important; box-shadow: 0 4px 20px rgba(0,0,0,0.08) !important; }
html[data-light] .idx-tile { background: rgba(255,255,255,0.62) !important; border-right-color: rgba(0,0,0,0.06) !important; }
html[data-light] .idx-sym   { color: rgba(8,14,36,0.82) !important; }
html[data-light] .idx-name  { color: rgba(8,14,36,0.32) !important; }
html[data-light] .idx-price { color: rgba(8,14,36,0.88) !important; }
html[data-light] .neu       { color: rgba(8,14,36,0.38) !important; }

/* Stock lists */
html[data-light] .stock-row { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .stock-row:hover { background: rgba(0,0,0,0.025) !important; }
html[data-light] .stock-rank  { color: rgba(8,14,36,0.28) !important; }
html[data-light] .stock-sym   { color: rgba(8,14,36,0.88) !important; }
html[data-light] .stock-name  { color: rgba(8,14,36,0.38) !important; }
html[data-light] .stock-price { color: rgba(8,14,36,0.48) !important; }

/* Active / unusual volume */
html[data-light] .active-row { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .active-row:hover { background: rgba(0,0,0,0.025) !important; }
html[data-light] .active-vol { color: rgba(8,14,36,0.42) !important; }

/* Sector */
html[data-light] .sector-row  { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .sector-name { color: rgba(8,14,36,0.52) !important; }
html[data-light] .sector-bar-track { background: rgba(0,0,0,0.07) !important; }

/* Market breadth */
html[data-light] .breadth-label    { color: rgba(8,14,36,0.3) !important; }
html[data-light] .breadth-mini     { background: rgba(0,0,0,0.04) !important; }
html[data-light] .breadth-mini-lbl { color: rgba(8,14,36,0.28) !important; }
html[data-light] .breadth-ma-label { color: rgba(8,14,36,0.35) !important; }
html[data-light] .breadth-ma-track { background: rgba(0,0,0,0.07) !important; }
html[data-light] .breadth-sentiment-neu { background: rgba(0,0,0,0.04) !important; border-color: rgba(0,0,0,0.08) !important; }

/* Intel panel header */
html[data-light] .intel-panel-head  { border-bottom-color: rgba(0,0,0,0.06) !important; }
html[data-light] .intel-panel-title { color: rgba(8,14,36,0.5) !important; }
html[data-light] .intel-panel-badge { color: rgba(8,14,36,0.32) !important; border-color: rgba(0,0,0,0.1) !important; }

/* Market cells (iframe grid) */
html[data-light] .market-cell { border-right-color: rgba(0,0,0,0.06) !important; border-bottom-color: rgba(0,0,0,0.06) !important; }
html[data-light] .eq-grid .eq-cell { border-right-color: rgba(0,0,0,0.06) !important; border-bottom-color: rgba(0,0,0,0.06) !important; }

/* Right-rail news feed */
html[data-light] .rail-news-body::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.08) !important; }
html[data-light] .rail-news-item { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .rail-news-item:hover { background: rgba(0,0,0,0.03) !important; }
html[data-light] .rail-news-headline { color: rgba(8,14,36,0.62) !important; }
html[data-light] .rail-news-headline:hover { color: rgba(8,14,36,0.88) !important; }
html[data-light] .rail-news-source { color: rgba(8,14,36,0.32) !important; }
html[data-light] .rail-news-time   { color: rgba(8,14,36,0.32) !important; }
html[data-light] .rail-feed-status { color: rgba(8,14,36,0.28) !important; }

/* Major Events */
html[data-light] .evt-row { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .evt-date { color: rgba(8,14,36,0.35) !important; }
html[data-light] .evt-name { color: rgba(8,14,36,0.62) !important; }
html[data-light] .evt-footer { color: rgba(8,14,36,0.28) !important; border-top-color: rgba(0,0,0,0.05) !important; }

/* Market Sentiment */
html[data-light] .fg-bar-needle { background: rgba(8,14,36,0.6) !important; box-shadow: none !important; }
html[data-light] .fg-bar-lbl { color: rgba(8,14,36,0.28) !important; }
html[data-light] .fg-source   { color: rgba(8,14,36,0.28) !important; }

/* Intelligence feed scrollbar */
html[data-light] .fi-expanded-body::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.08) !important; }

/* Newsletter */
html[data-light] .news-post       { border-bottom-color: rgba(0,0,0,0.05) !important; }
html[data-light] .news-post-title { color: rgba(8,14,36,0.85) !important; }
html[data-light] .news-post-body  { color: rgba(8,14,36,0.55) !important; }
html[data-light] .news-post-meta  { color: rgba(8,14,36,0.28) !important; }
html[data-light] .news-empty      { color: rgba(8,14,36,0.28) !important; }

/* Portfolio value tracker */
html[data-light] #currentValue { color: rgba(8,14,36,0.9) !important; }
html[data-light] .value-input-row input {
  background: rgba(0,0,0,0.04) !important;
  border-color: rgba(0,0,0,0.12) !important;
  color: rgba(8,14,36,0.88) !important;
}
html[data-light] .value-input-row input::placeholder { color: rgba(8,14,36,0.25) !important; }
html[data-light] .value-input-row input:focus { border-color: rgba(0,0,0,0.28) !important; box-shadow: 0 0 0 3px rgba(0,0,0,0.05) !important; }
html[data-light] .btn-update {
  background: rgba(0,0,0,0.06) !important;
  border-color: rgba(0,0,0,0.14) !important;
  color: rgba(8,14,36,0.75) !important;
}
html[data-light] .btn-update:hover { background: rgba(0,0,0,0.1) !important; }

/* Reports */
html[data-light] .report-row  { border-bottom-color: rgba(0,0,0,0.05) !important; }
html[data-light] .report-icon { background: rgba(0,0,0,0.04) !important; border-color: rgba(0,0,0,0.09) !important; }
html[data-light] .report-icon svg { stroke: rgba(8,14,36,0.4) !important; }
html[data-light] .report-title { color: rgba(8,14,36,0.68) !important; }
html[data-light] .report-meta  { color: rgba(8,14,36,0.32) !important; }

/* Generic panel borders / scrollbars */
html[data-light] .panel-body { border-top-color: rgba(0,0,0,0.05) !important; }

/* ── Broad catch-all for any remaining rgba(255,255,255,X) text patterns ── */
/* These target the most common muted-text class names used site-wide */
html[data-light] .badge-live { color: #dc2626 !important; background: rgba(220,38,38,0.08) !important; border-color: rgba(220,38,38,0.2) !important; }

/* ── Options Scanner page ── */
html[data-light] .sc-toolbar { background: rgba(248,250,255,0.88) !important; border-bottom-color: rgba(0,0,0,0.07) !important; }
html[data-light] .sc-label { color: rgba(8,14,36,0.35) !important; }
html[data-light] .sc-input { background: rgba(0,0,0,0.05) !important; border-color: rgba(0,0,0,0.1) !important; color: rgba(8,14,36,0.88) !important; }
html[data-light] .sc-input:focus { border-color: rgba(0,0,0,0.22) !important; background: rgba(0,0,0,0.07) !important; }
html[data-light] .sc-input::placeholder { color: rgba(8,14,36,0.25) !important; }
html[data-light] .sc-select { background: rgba(0,0,0,0.05) !important; border-color: rgba(0,0,0,0.1) !important; color: rgba(8,14,36,0.72) !important; }
html[data-light] .sc-select option { background: #f0f4ff !important; color: #08090e !important; }
html[data-light] .sc-type-group { border-color: rgba(0,0,0,0.1) !important; }
html[data-light] .sc-type-btn { color: rgba(8,14,36,0.38) !important; border-right-color: rgba(0,0,0,0.08) !important; }
html[data-light] .sc-type-btn:hover { background: rgba(0,0,0,0.05) !important; color: rgba(8,14,36,0.65) !important; }
html[data-light] .sc-type-btn.active { background: rgba(0,0,0,0.08) !important; color: rgba(8,14,36,0.88) !important; }
html[data-light] .sc-scan-btn { background: rgba(0,0,0,0.06) !important; border-color: rgba(0,0,0,0.15) !important; color: rgba(8,14,36,0.82) !important; }
html[data-light] .sc-scan-btn:hover:not(:disabled) { background: rgba(0,0,0,0.1) !important; border-color: rgba(0,0,0,0.24) !important; }
html[data-light] .sc-source-badge { color: rgba(8,14,36,0.28) !important; border-color: rgba(0,0,0,0.08) !important; }
html[data-light] .sc-toolbar-divider { background: rgba(0,0,0,0.08) !important; }
html[data-light] .sc-state-title { color: rgba(8,14,36,0.38) !important; }
html[data-light] .sc-state-sub { color: rgba(8,14,36,0.28) !important; }
html[data-light] .sc-state-icon svg { stroke: rgba(8,14,36,0.4) !important; }
html[data-light] .sc-meta-bar { color: rgba(8,14,36,0.32) !important; }
html[data-light] .sc-meta-bar strong { color: rgba(8,14,36,0.55) !important; }
html[data-light] .sc-count { color: rgba(8,14,36,0.28) !important; }
html[data-light] .sc-filter-label { color: rgba(8,14,36,0.28) !important; }
html[data-light] .sc-rec-filter-btn { background: rgba(0,0,0,0.03) !important; border-color: rgba(0,0,0,0.08) !important; color: rgba(8,14,36,0.42) !important; }
html[data-light] .sc-rec-filter-btn:hover { background: rgba(0,0,0,0.06) !important; color: rgba(8,14,36,0.65) !important; }
html[data-light] .sc-rec-filter-btn.active { background: rgba(0,0,0,0.08) !important; color: rgba(8,14,36,0.82) !important; border-color: rgba(0,0,0,0.2) !important; }
html[data-light] .sc-table-wrap { border-color: rgba(0,0,0,0.08) !important; }
html[data-light] .sc-table thead th { background: rgba(240,244,255,0.97) !important; border-bottom-color: rgba(0,0,0,0.07) !important; color: rgba(8,14,36,0.32) !important; }
html[data-light] .sc-table thead th:hover { color: rgba(8,14,36,0.55) !important; }
html[data-light] .sc-table thead th.sort-active { color: rgba(8,14,36,0.65) !important; }
html[data-light] .sc-table tbody tr { border-bottom-color: rgba(0,0,0,0.04) !important; }
html[data-light] .sc-table tbody tr:hover { background: rgba(0,0,0,0.025) !important; }
html[data-light] .sc-table td { color: rgba(8,14,36,0.5) !important; }
html[data-light] .sc-td-sym { color: rgba(8,14,36,0.35) !important; }
html[data-light] .sc-td-exp { color: rgba(8,14,36,0.38) !important; }
html[data-light] .sc-td-strike { color: rgba(8,14,36,0.82) !important; }
html[data-light] .sc-td-iv { color: rgba(8,14,36,0.72) !important; }
html[data-light] .sc-td-fit { color: rgba(8,14,36,0.38) !important; }
html[data-light] .sc-td-vol { color: rgba(8,14,36,0.42) !important; }
html[data-light] .sc-td-greek { color: rgba(8,14,36,0.48) !important; }
html[data-light] .sc-attribution { color: rgba(8,14,36,0.2) !important; border-top-color: rgba(0,0,0,0.06) !important; }
html[data-light] .sc-attribution a { color: rgba(8,14,36,0.35) !important; }
html[data-light] .sc-td-edge-neu { color: rgba(8,14,36,0.28) !important; }
html[data-light] .sc-rec-neutral { color: rgba(8,14,36,0.42) !important; background: rgba(0,0,0,0.04) !important; border-color: rgba(0,0,0,0.1) !important; }
html[data-light] .sc-surface-badge { border-color: rgba(0,0,0,0.08) !important; }
html[data-light] .sc-surface-ok   { color: rgba(22,163,74,0.85) !important; background: rgba(22,163,74,0.06) !important; }
html[data-light] .sc-surface-none { color: rgba(180,130,0,0.85) !important; background: rgba(180,130,0,0.06) !important; }

/* Light mode toggle button in settings */
.lm-toggle-wrap { display: flex; align-items: center; gap: 12px; }
.lm-toggle-label {
  font-size: 0.62rem; letter-spacing: 0.14em; text-transform: uppercase;
  color: rgba(255,255,255,0.38); font-weight: 500;
  flex: 1; user-select: none; cursor: pointer;
}
html[data-light] .lm-toggle-label { color: rgba(8,14,36,0.5) !important; }
.lm-switch { position: relative; width: 40px; height: 22px; flex-shrink: 0; cursor: pointer; }
.lm-switch input { opacity: 0; width: 0; height: 0; }
.lm-track {
  position: absolute; inset: 0; border-radius: 11px;
  background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15);
  transition: background 0.25s, border-color 0.25s;
}
html[data-light] .lm-track { background: rgba(0,0,0,0.1) !important; border-color: rgba(0,0,0,0.14) !important; }
.lm-switch input:checked + .lm-track { background: rgba(255,255,255,0.28); border-color: rgba(255,255,255,0.4); }
html[data-light] .lm-switch input:checked + .lm-track { background: rgba(8,14,36,0.18) !important; border-color: rgba(8,14,36,0.3) !important; }
.lm-knob {
  position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%;
  background: rgba(255,255,255,0.5);
  transition: transform 0.22s cubic-bezier(.4,0,.2,1), background 0.2s;
}
html[data-light] .lm-knob { background: rgba(8,14,36,0.45) !important; }
.lm-switch input:checked + .lm-track + .lm-knob { transform: translateX(18px); background: rgba(255,255,255,0.92); }
html[data-light] .lm-switch input:checked + .lm-track + .lm-knob { background: rgba(8,14,36,0.82) !important; }
`

// ── Color mode ───────────────────────────────────────────────────────────────

export function getColorMode() {
  try { return localStorage.getItem(COLOR_MODE_KEY) || 'dark' } catch { return 'dark' }
}

export function setColorMode(mode) {
  try { localStorage.setItem(COLOR_MODE_KEY, mode) } catch {}
  _applyColorModeNow()
}

function _applyColorModeNow() {
  const mode = getColorMode()
  const html  = document.documentElement
  if (mode === 'light') {
    html.setAttribute('data-light', '')
  } else {
    html.removeAttribute('data-light')
  }
  _injectColorModeCSS()
}

function _injectColorModeCSS() {
  let el = document.getElementById('color-mode-css')
  if (!el) {
    el = document.createElement('style')
    el.id = 'color-mode-css'
    document.head.insertBefore(el, document.head.firstChild)
  }
  el.textContent = _LIGHT_CSS
}

// ── Apply on module load ──────────────────────────────────────────────────────
// _LIGHT_CSS is already declared above — safe to call here.
// body is still visibility:hidden at this point so there is no FOUC.
_applyColorModeNow()

// ── Theme data ────────────────────────────────────────────────────────────────

/**
 * Apply raw theme values directly to the DOM.
 * Safe to call repeatedly — updates the same <style> element in-place.
 */
export function applyThemeData({ theme_bg_url, theme_accent, theme_panel_alpha } = {}) {
  // ── Background image
  const bgEl = document.getElementById('db-bg')
  if (bgEl) {
    if (theme_bg_url && _isSafeUrl(theme_bg_url)) {
      bgEl.style.backgroundImage = `url("${theme_bg_url.replace(/"/g, '%22')}")`
    } else {
      bgEl.style.backgroundImage = ''
    }
  }

  // ── Dynamic CSS overrides
  let css = ''

  if (typeof theme_panel_alpha === 'number') {
    const a = +Math.min(Math.max(theme_panel_alpha, 0), 0.95).toFixed(2)
    const s = +Math.min(a + 0.10, 0.95).toFixed(2)
    const t = +Math.min(a + 0.27, 0.95).toFixed(2)
    css += `.panel{background:rgba(0,0,0,${a})!important;backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px)}`
    css += `.sidebar{background:rgba(0,0,0,${s})!important}`
    css += `.topbar{background:rgba(0,0,0,${t})!important}`
  }

  const accent = _validHex(theme_accent)
  if (accent) {
    css += `.nav-item.active{border-left-color:${accent}!important}`
    css += `.status-dot{background:${accent}!important;box-shadow:0 0 7px ${accent}80!important}`
  }

  let el = document.getElementById('theme-overrides')
  if (!el) {
    el = document.createElement('style')
    el.id = 'theme-overrides'
    document.head.appendChild(el)
  }
  el.textContent = css
}

function _isSafeUrl(str) {
  try {
    const u = new URL(str)
    return u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'blob:'
  } catch { return false }
}

function _validHex(str) {
  if (!str) return null
  const s = str.trim()
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : null
}
