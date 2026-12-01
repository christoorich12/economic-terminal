// Research Library — left-sidebar navigator for the Research workspace.
// Covers every section from the Phase 5 spec (Companies/Industries/Macro/
// Economy/Fixed Income/Commodities/Crypto/AI/Personal Notes/Bookmarks/
// Watchlists/Saved Reports) as ONE consolidated widget rather than one
// widget per section (see the phase plan's "consolidated widgets"
// decision) — folds the spec's "Search" requirement into its own filter
// input rather than a separate always-present Search Results widget.
//
// Reads exclusively from research-data.js. Clicking a company expands its
// document list (Research Note / 10-Q / Transcript / etc.); clicking a
// document or a theme item asks any open Research Reader panel(s) to open
// it via research-store.js's requestOpenDocument().

import { registerTool } from '/terminal/workspace/tool-registry.js';
import { RESEARCH_INSTRUMENTS, RESEARCH_THEME_SECTIONS, searchResearch } from './research-data.js';
import { requestOpenDocument } from './research-store.js';
import { getBookmarks, onBookmarksChange } from './research-bookmarks.js';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

registerTool('res-library', {
  label: 'Research Library',
  category: 'Research',
  duplicable: true,
  create(container) {
    let query = '';
    const expandedTickers = new Set();
    const collapsedSections = new Set();

    function sectionHtml(id, label, count) {
      const collapsed = collapsedSections.has(id);
      return '<div class="wsp-res-tree-sec" data-sec="' + esc(id) + '">' +
        '<span class="wsp-res-tree-sec-arrow">' + (collapsed ? '▸' : '▾') + '</span>' +
        '<span>' + esc(label) + (count != null ? ' (' + count + ')' : '') + '</span>' +
      '</div>';
    }

    function utilitySectionHtml(id, label, emptyNote) {
      return sectionHtml(id, label, 0) +
        (collapsedSections.has(id) ? '' : '<div class="wsp-res-tree-empty">' + esc(emptyNote) + '</div>');
    }

    function renderTree() {
      const q = query.trim().toLowerCase();
      let html = '';

      const companies = q ? searchResearch(q).instruments : Object.values(RESEARCH_INSTRUMENTS);
      html += sectionHtml('companies', 'Companies', companies.length);
      if (!collapsedSections.has('companies')) {
        if (!companies.length) {
          html += '<div class="wsp-res-tree-empty">No matches</div>';
        } else {
          companies.forEach((c) => {
            const isExpanded = expandedTickers.has(c.ticker) || !!q;
            html += '<div class="wsp-res-tree-item" data-ticker="' + esc(c.ticker) + '">' +
              '<span class="wsp-res-tree-arrow">' + (isExpanded ? '▾' : '▸') + '</span>' +
              '<span>' + esc(c.ticker) + ' — ' + esc(c.name) + '</span>' +
            '</div>';
            if (isExpanded) {
              c.documents.forEach((d) => {
                html += '<div class="wsp-res-tree-doc" data-ticker="' + esc(c.ticker) + '" data-doc="' + esc(d.id) + '">' +
                  esc(d.type) + ': ' + esc(d.title) + '</div>';
              });
            }
          });
        }
      }

      RESEARCH_THEME_SECTIONS.forEach((sec) => {
        const items = q ? sec.items.filter((i) => i.label.toLowerCase().includes(q)) : sec.items;
        if (q && !items.length) return;
        html += sectionHtml(sec.id, sec.label, items.length);
        if (!collapsedSections.has(sec.id)) {
          if (!items.length) {
            html += '<div class="wsp-res-tree-empty">No matches</div>';
          } else {
            items.forEach((it) => {
              html += '<div class="wsp-res-tree-item" data-theme="' + esc(it.id) + '">' +
                '<span class="wsp-res-tree-arrow"> </span><span>' + esc(it.label) + '</span></div>';
            });
          }
        }
      });

      if (!q) {
        html += utilitySectionHtml('personal-notes', 'Personal Notes', 'No notes yet — create one from the Notebook widget.');

        const bookmarks = getBookmarks();
        html += sectionHtml('bookmarks', 'Bookmarks', bookmarks.length);
        if (!collapsedSections.has('bookmarks')) {
          if (!bookmarks.length) {
            html += '<div class="wsp-res-tree-empty">No bookmarks yet.</div>';
          } else {
            bookmarks.forEach((b) => {
              html += '<div class="wsp-res-tree-item" data-bookmark="' + esc(b.key) + '"><span class="wsp-res-tree-arrow"> </span><span>' + esc(b.label) + '</span></div>';
            });
          }
        }

        html += utilitySectionHtml('watchlists', 'Watchlists', 'Not yet built for this workspace.');
        html += utilitySectionHtml('saved-reports', 'Saved Reports', 'Not yet built for this workspace.');
      }

      return html;
    }

    function render({ keepSearchFocus = false } = {}) {
      container.innerHTML =
        '<div class="wsp-res-library">' +
          '<div class="wsp-res-search-row">' +
            '<input class="wsp-launcher-search" type="text" placeholder="Search companies, tickers, themes…" value="' + esc(query) + '">' +
          '</div>' +
          '<div class="wsp-res-tree">' + renderTree() + '</div>' +
        '</div>';

      const input = container.querySelector('.wsp-launcher-search');
      input.addEventListener('input', () => { query = input.value; render({ keepSearchFocus: true }); });
      if (keepSearchFocus) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }

      container.querySelectorAll('.wsp-res-tree-sec').forEach((el) => {
        el.addEventListener('click', () => {
          const id = el.dataset.sec;
          if (collapsedSections.has(id)) collapsedSections.delete(id); else collapsedSections.add(id);
          render();
        });
      });
      container.querySelectorAll('.wsp-res-tree-item[data-ticker]').forEach((el) => {
        el.addEventListener('click', () => {
          const ticker = el.dataset.ticker;
          if (expandedTickers.has(ticker)) expandedTickers.delete(ticker); else expandedTickers.add(ticker);
          render();
        });
      });
      container.querySelectorAll('.wsp-res-tree-doc').forEach((el) => {
        el.addEventListener('click', () => {
          requestOpenDocument({ kind: 'instrument', ticker: el.dataset.ticker, docId: el.dataset.doc });
        });
      });
      container.querySelectorAll('.wsp-res-tree-item[data-theme]').forEach((el) => {
        el.addEventListener('click', () => {
          requestOpenDocument({ kind: 'theme', itemId: el.dataset.theme });
        });
      });
      container.querySelectorAll('.wsp-res-tree-item[data-bookmark]').forEach((el) => {
        el.addEventListener('click', () => {
          const entry = getBookmarks().find((b) => b.key === el.dataset.bookmark);
          if (entry) requestOpenDocument(entry.ref);
        });
      });
    }

    render();
    const unsub = onBookmarksChange(() => render());
    return { destroy() { unsub(); } };
  },
});
