// Tiny pub-sub connecting the Research workspace's widgets — same spirit as
// link-store.js's setSymbol/onSymbol, but for "which document is open/
// active" rather than a linked ticker. Two independent channels:
//
//   requestOpenDocument(ref) -> onOpenDocumentRequest(fn)
//     Library/Search asking a Research Reader panel to open (or focus, if
//     already open) a tab for `ref`. If multiple Reader panels exist
//     (duplicated), all of them respond — simplest predictable behavior.
//
//   setActiveDocument(ref) -> onActiveDocumentChange(fn)
//     A Reader panel broadcasting "this is now the focused tab" — on open
//     AND on switching between already-open tabs. Research Context / AI
//     Analysis subscribe to this to know what to render.
//
// `ref` shape: { kind: 'instrument', ticker, docId } | { kind: 'theme', itemId }

const openRequestSubs = new Set();
const activeSubs = new Set();
let activeRef = null;

// Stable string key for a ref — shared by the Reader (tab identity) and
// research-bookmarks.js (bookmark identity) so both agree on what counts
// as "the same document."
export function refKey(ref) {
  return ref.kind === 'instrument' ? 'instrument:' + ref.ticker + ':' + ref.docId : 'theme:' + ref.itemId;
}

export function requestOpenDocument(ref) {
  openRequestSubs.forEach((fn) => fn(ref));
}

export function onOpenDocumentRequest(fn) {
  openRequestSubs.add(fn);
  return () => openRequestSubs.delete(fn);
}

export function setActiveDocument(ref) {
  activeRef = ref;
  activeSubs.forEach((fn) => fn(ref));
}

export function onActiveDocumentChange(fn) {
  activeSubs.add(fn);
  return () => activeSubs.delete(fn);
}

export function getActiveDocument() {
  return activeRef;
}
