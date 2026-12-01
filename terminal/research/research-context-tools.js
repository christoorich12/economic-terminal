// Research Context — right-sidebar widget for the Research workspace.
// Consolidates Key Metrics / Investment Thesis / Risks / Catalysts /
// Valuation / Comparable Companies / Related Symbols / Related News /
// Bookmarks / References / Tags into ONE widget (see the phase plan's
// "consolidated widgets" decision), reactive to whichever document is
// currently focused in a Research Reader panel (research-store.js's
// onActiveDocumentChange).

import { registerTool } from '/terminal/workspace/tool-registry.js';
import { getInstrument, getThemeStub } from './research-data.js';
import { onActiveDocumentChange, requestOpenDocument } from './research-store.js';
import { isBookmarked, toggleBookmark } from './research-bookmarks.js';
import { devCornerBadgeHtml } from './research-badges.js';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const METRIC_LABELS = [
  ['marketCap', 'Market Cap'], ['price', 'Price'], ['peRatio', 'P/E (TTM)'], ['forwardPE', 'Forward P/E'],
  ['revenueGrowthYoY', 'Revenue Growth YoY'], ['grossMargin', 'Gross Margin'], ['operatingMargin', 'Operating Margin'],
  ['fcfMargin', 'FCF Margin'], ['epsTTM', 'EPS (TTM)'], ['dividendYield', 'Dividend Yield'],
];

const REFERENCES = [
  'Company SEC filings (SEC EDGAR — not yet connected)',
  'Company Investor Relations (not yet connected)',
  'Sample Wire — placeholder news source',
];

registerTool('res-context', {
  label: 'Research Context',
  category: 'Research',
  duplicable: true,
  create(container) {
    let activeRef = null;

    function renderEmpty() {
      container.innerHTML =
        '<div class="wsp-placeholder">' +
          '<div class="wsp-placeholder-icon">◇</div>' +
          '<div>No document selected</div>' +
          '<div class="wsp-placeholder-tag">OPEN A DOCUMENT IN RESEARCH READER</div>' +
        '</div>';
    }

    function renderThemeOnly(ref) {
      const stub = getThemeStub(ref.itemId);
      container.innerHTML =
        '<div class="wsp-placeholder">' +
          '<div class="wsp-placeholder-icon">◈</div>' +
          '<div>' + esc(stub?.item.label || 'Theme') + '</div>' +
          '<div style="max-width:220px;text-transform:none;letter-spacing:normal;">Structured metrics and analysis are only available for company/instrument documents in this phase.</div>' +
          '<div class="wsp-placeholder-tag">DEVELOPMENT PREVIEW</div>' +
        '</div>';
    }

    function renderInstrument(ref) {
      const inst = getInstrument(ref.ticker);
      if (!inst) { renderEmpty(); return; }
      const bookmarkRef = { kind: 'instrument', ticker: ref.ticker, docId: ref.docId };
      const bookmarked = isBookmarked(bookmarkRef);

      const metricsHtml = METRIC_LABELS.map(([key, label]) =>
        '<div class="wsp-res-context-row"><span class="l">' + esc(label) + '</span><span class="v">' + esc(inst.metrics[key] ?? '—') + '</span></div>'
      ).join('');

      const risksHtml = '<ul class="wsp-res-context-list">' + inst.risks.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>';
      const catalystsHtml = '<ul class="wsp-res-context-list">' + inst.catalysts.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>';

      const comparablesHtml = inst.comparables.map((c) =>
        '<div class="wsp-res-context-row"><span class="l">' + esc(c.ticker) + '</span><span class="v">P/E ' + (c.peRatio ?? '—') + ' · Rev ' + esc(c.revenueGrowth ?? '—') + '</span></div>'
      ).join('');

      const relatedSymbolsHtml = '<div class="wsp-res-chip-row">' + inst.relatedSymbols.map((sym) => {
        const resolvable = !!getInstrument(sym);
        return '<span class="wsp-res-chip" data-sym="' + esc(sym) + '"' + (resolvable ? '' : ' style="cursor:default;opacity:.5;" title="No research profile for this symbol yet"') + '>' + esc(sym) + '</span>';
      }).join('') + '</div>';

      const newsHtml = '<ul class="wsp-res-context-list">' + inst.relatedNews.map((n) =>
        '<li>' + esc(n.title) + ' <span style="color:var(--text3,#606060);">— ' + esc(n.source) + ', ' + esc(n.date) + '</span></li>'
      ).join('') + '</ul>';

      const tagsHtml = '<div class="wsp-res-chip-row">' + inst.tags.map((t) => '<span class="wsp-res-chip" style="cursor:default;">' + esc(t) + '</span>').join('') + '</div>';
      const referencesHtml = '<ul class="wsp-res-context-list">' + REFERENCES.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>';

      container.innerHTML =
        devCornerBadgeHtml() +
        '<div class="wsp-res-doc-header" style="margin:0;padding:10px 10px 8px;">' +
          '<strong style="color:var(--text,#e8e8e8);font-size:12px;">' + esc(inst.ticker) + '</strong>' +
          '<span style="color:var(--text3,#606060);font-size:9px;">' + esc(inst.sector) + ' · ' + esc(inst.industry) + '</span>' +
          '<button class="wsp-pbtn wsp-res-bookmark-btn" style="margin-left:auto;width:auto;padding:0 4px;" title="Bookmark this document">' + (bookmarked ? '★' : '☆') + '</button>' +
        '</div>' +
        '<div class="wsp-res-context-sec">Key Metrics</div>' + metricsHtml +
        '<div class="wsp-res-context-sec">Investment Thesis</div>' +
          '<ul class="wsp-res-context-list">' +
            '<li><strong style="color:var(--pos,#00e676);">Bull:</strong> ' + esc(inst.thesis.bullShort) + '</li>' +
            '<li><strong style="color:var(--neg,#ff3333);">Bear:</strong> ' + esc(inst.thesis.bearShort) + '</li>' +
          '</ul>' +
        '<div class="wsp-res-context-sec">Risks</div>' + risksHtml +
        '<div class="wsp-res-context-sec">Catalysts</div>' + catalystsHtml +
        '<div class="wsp-res-context-sec">Valuation</div>' +
          '<div class="wsp-res-context-row"><span class="l">Verdict</span><span class="v">' + esc(inst.valuation.verdict) + '</span></div>' +
          '<div class="wsp-res-context-row"><span class="l">Method</span><span class="v">' + esc(inst.valuation.method) + '</span></div>' +
          '<div class="wsp-res-context-row"><span class="l">Fair Value</span><span class="v">' + esc(inst.valuation.fairValueRange) + '</span></div>' +
        '<div class="wsp-res-context-sec">Comparable Companies</div>' + comparablesHtml +
        '<div class="wsp-res-context-sec">Related Symbols</div>' + relatedSymbolsHtml +
        '<div class="wsp-res-context-sec">Related News</div>' + newsHtml +
        '<div class="wsp-res-context-sec">Tags</div>' + tagsHtml +
        '<div class="wsp-res-context-sec">References</div>' + referencesHtml;

      container.querySelector('.wsp-res-bookmark-btn')?.addEventListener('click', () => {
        toggleBookmark(bookmarkRef, inst.ticker + ' — ' + (inst.documents.find((d) => d.id === ref.docId)?.title || inst.name));
        render();
      });
      container.querySelectorAll('.wsp-res-chip[data-sym]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const sym = chip.dataset.sym;
          const target = getInstrument(sym);
          if (!target) return;
          requestOpenDocument({ kind: 'instrument', ticker: sym, docId: target.documents[0].id });
        });
      });
    }

    function render() {
      if (!activeRef) { renderEmpty(); return; }
      if (activeRef.kind === 'theme') { renderThemeOnly(activeRef); return; }
      renderInstrument(activeRef);
    }

    const unsub = onActiveDocumentChange((ref) => { activeRef = ref; render(); });
    render();

    return { destroy() { unsub(); } };
  },
});
