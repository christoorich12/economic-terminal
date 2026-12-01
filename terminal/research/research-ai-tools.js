// AI Analysis — the dedicated "AI Integration (Placeholder)" widget from
// the Phase 5 spec. Reactive to whichever document is currently focused in
// a Research Reader panel (research-store.js's onActiveDocumentChange),
// same wiring as Research Context, but renders the longer-form narrative
// sections (research-data.js's per-instrument `ai` object) rather than
// Context's structured/tabular quick-reference data.

import { registerTool } from '/terminal/workspace/tool-registry.js';
import { getInstrument, getThemeStub } from './research-data.js';
import { onActiveDocumentChange } from './research-store.js';
import { devCornerBadgeHtml } from './research-badges.js';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const AI_SECTIONS = [
  ['executiveSummary', 'Executive Summary'],
  ['bullThesis', 'Bull Thesis'],
  ['bearThesis', 'Bear Thesis'],
  ['riskFactors', 'Risk Factors'],
  ['catalysts', 'Catalysts'],
  ['valuationSummary', 'Valuation Summary'],
  ['competitivePosition', 'Competitive Position'],
  ['economicSensitivity', 'Economic Sensitivity'],
  ['crossAssetRelationships', 'Cross-Asset Relationships'],
  ['industryAnalysis', 'Industry Analysis'],
];

registerTool('res-ai-summary', {
  label: 'AI Analysis',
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
          '<div style="max-width:220px;text-transform:none;letter-spacing:normal;">AI-generated analysis is only available for company/instrument documents in this phase.</div>' +
          '<div class="wsp-placeholder-tag">DEVELOPMENT PREVIEW</div>' +
        '</div>';
    }

    function renderInstrument(ref) {
      const inst = getInstrument(ref.ticker);
      if (!inst) { renderEmpty(); return; }
      const sectionsHtml = AI_SECTIONS.map(([key, label]) =>
        '<div class="wsp-res-ai-sec">' +
          '<div class="wsp-res-ai-sec-h">' + esc(label) + '</div>' +
          '<div class="wsp-res-ai-sec-body">' + esc(inst.ai[key] || '—') + '</div>' +
        '</div>'
      ).join('');
      container.innerHTML =
        devCornerBadgeHtml() +
        '<div class="wsp-res-doc-header" style="margin:0;padding:10px 10px 8px;">' +
          '<strong style="color:var(--text,#e8e8e8);font-size:12px;">AI Analysis — ' + esc(inst.ticker) + '</strong>' +
        '</div>' +
        sectionsHtml;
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
