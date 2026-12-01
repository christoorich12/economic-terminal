// Research Reader — the tabbed document workspace at the center of the
// Research workspace. An internal tab strip (same visual pattern as
// options-volatility-tools.js's .wsp-movers-tab sub-tabs) holds multiple
// open documents simultaneously; this is WIDGET-INTERNAL state, not new
// window-manager-level logic — the panel itself is a single ordinary
// canvas panel.
//
// Subscribes to research-store.js's onOpenDocumentRequest() (Research
// Library / search asking it to open a doc) and broadcasts
// setActiveDocument() whenever the focused tab changes (open OR switching
// between already-open tabs), so Research Context / AI Analysis can react.
// If multiple Reader panels are open (duplicated), each has its own
// independent tab state but all respond to open-requests.

import { registerTool } from '/terminal/workspace/tool-registry.js';
import { getInstrument, getDocument, getThemeStub } from './research-data.js';
import { renderMarkdown } from './research-markdown.js';
import { devCornerBadgeHtml } from './research-badges.js';
import { onOpenDocumentRequest, setActiveDocument, refKey } from './research-store.js';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function resolveDoc(ref) {
  if (ref.kind === 'instrument') {
    const doc = getDocument(ref.ticker, ref.docId);
    return doc ? { doc, subtitle: getInstrument(ref.ticker)?.ticker || ref.ticker } : null;
  }
  const stub = getThemeStub(ref.itemId);
  return stub ? { doc: stub.doc, subtitle: stub.section.label } : null;
}

registerTool('res-reader', {
  label: 'Research Reader',
  category: 'Research',
  duplicable: true,
  create(container) {
    let tabs = []; // { key, ref, doc }
    let activeKey = null;

    function render() {
      if (!tabs.length) {
        container.innerHTML =
          '<div class="wsp-res-reader">' +
            '<div class="wsp-placeholder">' +
              '<div class="wsp-placeholder-icon">▤</div>' +
              '<div>No documents open</div>' +
              '<div class="wsp-placeholder-tag">SELECT FROM RESEARCH LIBRARY</div>' +
            '</div>' +
          '</div>';
        return;
      }

      const tabsHtml = tabs.map((t) =>
        '<button class="wsp-res-reader-tab' + (t.key === activeKey ? ' act' : '') + '" data-key="' + esc(t.key) + '">' +
          '<span>' + esc(t.doc.title) + '</span>' +
          '<span class="wsp-res-reader-tab-close" data-close="' + esc(t.key) + '" title="Close">✕</span>' +
        '</button>'
      ).join('');

      const active = tabs.find((t) => t.key === activeKey);
      const bodyHtml = active ? (
        devCornerBadgeHtml() +
        '<div class="wsp-res-doc-header">' +
          '<span class="wsp-res-doc-type">' + esc(active.doc.type) + '</span>' +
          '<strong style="color:var(--text,#e8e8e8);font-size:12px;">' + esc(active.doc.title) + '</strong>' +
          '<span class="wsp-res-doc-updated">Updated ' + esc(active.doc.updated) + '</span>' +
        '</div>' +
        '<div class="wsp-res-md">' + renderMarkdown(active.doc.body) + '</div>'
      ) : '';

      container.innerHTML =
        '<div class="wsp-res-reader">' +
          '<div class="wsp-res-reader-tabs">' + tabsHtml + '</div>' +
          '<div class="wsp-res-reader-body">' + bodyHtml + '</div>' +
        '</div>';

      container.querySelectorAll('.wsp-res-reader-tab').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          if (e.target.closest('[data-close]')) return;
          activeKey = btn.dataset.key;
          const t = tabs.find((x) => x.key === activeKey);
          if (t) setActiveDocument(t.ref);
          render();
        });
      });
      container.querySelectorAll('[data-close]').forEach((x) => {
        x.addEventListener('click', (e) => {
          e.stopPropagation();
          const key = x.dataset.close;
          tabs = tabs.filter((t) => t.key !== key);
          if (activeKey === key) {
            const next = tabs[tabs.length - 1] || null;
            activeKey = next ? next.key : null;
            if (next) setActiveDocument(next.ref);
          }
          render();
        });
      });
    }

    function openRef(ref) {
      const key = refKey(ref);
      if (!tabs.find((t) => t.key === key)) {
        const resolved = resolveDoc(ref);
        if (!resolved) return;
        tabs.push({ key, ref, doc: resolved.doc });
      }
      activeKey = key;
      setActiveDocument(ref);
      render();
    }

    const unsub = onOpenDocumentRequest(openRef);
    render();

    return { destroy() { unsub(); } };
  },
});
