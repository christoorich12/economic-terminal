import { accountStorageKey } from '/terminal/shared/account-storage.js';
// Notebook — create/edit/save/delete/search/tag markdown notes for the
// Research workspace. localStorage-backed (ft_research_notebook_v1, a new
// standalone key, same reasoning as layout-library.js's own separate key —
// notes are user-authored artifacts, not live tab/session state). Markdown
// text only this phase: images, tables, code-block embeds, attachments,
// and cross-references are explicitly deferred (spec's own "eventually"
// framing) — see research-markdown.js for the shared renderer.

import { registerTool } from '/terminal/workspace/tool-registry.js';
import { renderMarkdown } from './research-markdown.js';

const STORAGE_KEY = 'ft_research_notebook_v1';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function uid() {
  return 'note_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function readAll() {
  try {
    const raw = localStorage.getItem(accountStorageKey(STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(list) {
  try { localStorage.setItem(accountStorageKey(STORAGE_KEY), JSON.stringify(list)); } catch { /* best-effort */ }
}

function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' +
    new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

registerTool('res-notebook', {
  label: 'Notebook',
  category: 'Research',
  duplicable: true,
  create(container) {
    let query = '';
    let activeId = null;
    let saveTimer = null;

    function notes() {
      const q = query.trim().toLowerCase();
      const all = readAll().sort((a, b) => b.updatedAt - a.updatedAt);
      if (!q) return all;
      return all.filter((n) =>
        n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    function scheduleSave(note) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const list = readAll();
        const idx = list.findIndex((n) => n.id === note.id);
        note.updatedAt = Date.now();
        if (idx !== -1) list[idx] = note; else list.push(note);
        writeAll(list);
        renderList(); // refresh ordering/timestamps without touching the editor focus
      }, 400);
    }

    function renderList() {
      const listEl = container.querySelector('.wsp-res-notebook-list');
      if (!listEl) return;
      const items = notes();
      listEl.innerHTML =
        '<input class="wsp-launcher-search" type="text" placeholder="Search notes…" value="' + esc(query) + '">' +
        '<button class="wsp-res-notebook-new" type="button">+ NEW NOTE</button>' +
        '<div class="wsp-res-notebook-list-items">' +
        (items.length
          ? items.map((n) =>
              '<div class="wsp-res-notebook-item' + (n.id === activeId ? ' act' : '') + '" data-id="' + esc(n.id) + '">' +
                '<div class="wsp-res-notebook-item-title">' + esc(n.title || 'Untitled Note') + '</div>' +
                '<div class="wsp-res-notebook-item-meta">' + esc(fmtDate(n.updatedAt)) + (n.tags.length ? ' · ' + esc(n.tags.join(', ')) : '') + '</div>' +
              '</div>'
            ).join('')
          : '<div class="wsp-res-tree-empty">No notes yet</div>') +
        '</div>';

      const searchInput = listEl.querySelector('.wsp-launcher-search');
      searchInput.addEventListener('input', () => {
        query = searchInput.value;
        renderList();
        const refocused = container.querySelector('.wsp-launcher-search');
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      });
      searchInput.addEventListener('mousedown', (e) => e.stopPropagation());

      listEl.querySelector('.wsp-res-notebook-new').addEventListener('click', () => {
        const note = { id: uid(), title: 'Untitled Note', body: '', tags: [], createdAt: Date.now(), updatedAt: Date.now() };
        const list = readAll();
        list.push(note);
        writeAll(list);
        activeId = note.id;
        query = '';
        render();
      });
      listEl.querySelectorAll('.wsp-res-notebook-item').forEach((el) => {
        el.addEventListener('click', () => { activeId = el.dataset.id; renderMain(); updateListActiveClass(); });
      });
    }

    function updateListActiveClass() {
      container.querySelectorAll('.wsp-res-notebook-item').forEach((el) => {
        el.classList.toggle('act', el.dataset.id === activeId);
      });
    }

    function renderMain() {
      const mainEl = container.querySelector('.wsp-res-notebook-main');
      if (!mainEl) return;
      const note = readAll().find((n) => n.id === activeId);
      if (!note) {
        mainEl.innerHTML =
          '<div class="wsp-placeholder">' +
            '<div class="wsp-placeholder-icon">✎</div>' +
            '<div>No note selected</div>' +
            '<div class="wsp-placeholder-tag">CREATE OR SELECT A NOTE</div>' +
          '</div>';
        return;
      }
      mainEl.innerHTML =
        '<div class="wsp-res-notebook-toolbar">' +
          '<input class="wsp-res-notebook-title-input" type="text" placeholder="Note title…" value="' + esc(note.title) + '">' +
          '<input class="wsp-res-notebook-tags-input" type="text" placeholder="Tags, comma separated" value="' + esc(note.tags.join(', ')) + '">' +
          '<button class="wsp-pbtn wsp-res-notebook-delete" title="Delete note">✕</button>' +
        '</div>' +
        '<div class="wsp-res-notebook-panes">' +
          '<textarea class="wsp-res-notebook-editor" placeholder="Write in markdown…">' + esc(note.body) + '</textarea>' +
          '<div class="wsp-res-notebook-preview wsp-res-md">' + renderMarkdown(note.body) + '</div>' +
        '</div>';

      const titleInput = mainEl.querySelector('.wsp-res-notebook-title-input');
      const tagsInput = mainEl.querySelector('.wsp-res-notebook-tags-input');
      const editor = mainEl.querySelector('.wsp-res-notebook-editor');
      const preview = mainEl.querySelector('.wsp-res-notebook-preview');

      titleInput.addEventListener('input', () => { note.title = titleInput.value; scheduleSave(note); });
      tagsInput.addEventListener('input', () => {
        note.tags = tagsInput.value.split(',').map((t) => t.trim()).filter(Boolean);
        scheduleSave(note);
      });
      editor.addEventListener('input', () => {
        note.body = editor.value;
        preview.innerHTML = renderMarkdown(note.body);
        scheduleSave(note);
      });
      mainEl.querySelector('.wsp-res-notebook-delete').addEventListener('click', () => {
        if (!window.confirm('Delete this note? This cannot be undone.')) return;
        writeAll(readAll().filter((n) => n.id !== note.id));
        activeId = null;
        render();
      });
    }

    function render() {
      container.innerHTML =
        '<div class="wsp-res-notebook">' +
          '<div class="wsp-res-notebook-list"></div>' +
          '<div class="wsp-res-notebook-main"></div>' +
        '</div>';
      renderList();
      renderMain();
    }

    render();
    return { destroy() { clearTimeout(saveTimer); } };
  },
});

