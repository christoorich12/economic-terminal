import {openCentralChat} from "/desktop/chat-route.mjs?v=phase-three-8";
window._openCentralChat = openCentralChat;
import { requireAuth, logout } from '/auth.js';
import { supabase } from '/supabase.js';
import { applyThemeData } from '/theme.js';
import { railwayGet, railwayPost, railwayDelete } from '/api.js';
import { WorkspaceManager } from '/terminal/workspace/workspace-manager.js';
import { createLauncher } from '/terminal/workspace/launcher.js';
import '/terminal/news/news-bridge.js'; // side-effect: sets window._newsBridge
import '/terminal/widgets/dashboard-tools.js'; // side-effect: registers dash-* Dashboard panel tools
import '/terminal/widgets/markets-tools.js'; // side-effect: registers mkts-* Markets panel tools
import '/terminal/widgets/dashboard-canvas.js'; // side-effect: registers the Dashboard workspace's free-form-canvas config (default layout preset)
import '/terminal/widgets/markets-canvas.js'; // side-effect: registers the Markets workspace's free-form-canvas config (default layout preset)
import '/terminal/options/options-canvas.js'; // side-effect: registers the Options workspace's free-form-canvas config (tool catalog + default layout presets)
import '/terminal/options/options-overview-tools.js'; // side-effect: registers opt-overview
import '/terminal/options/options-chain-tools.js'; // side-effect: registers opt-chain
import '/terminal/options/options-expected-move-tools.js'; // side-effect: registers opt-expected-move
import '/terminal/options/options-greeks-tools.js'; // side-effect: registers opt-greeks
import '/terminal/options/options-volatility-tools.js'; // side-effect: registers opt-vol-hub
import '/terminal/options/options-dealer-tools.js'; // side-effect: registers opt-dealer-positioning
import '/terminal/options/options-scanner-tools.js'; // side-effect: registers opt-scanner
import '/terminal/options/options-strategy-tools.js'; // side-effect: registers opt-strategy-builder
import '/terminal/research/research-library-tools.js'; // side-effect: registers res-library
import '/terminal/research/research-reader-tools.js'; // side-effect: registers res-reader
import '/terminal/research/research-context-tools.js'; // side-effect: registers res-context
import '/terminal/research/research-ai-tools.js'; // side-effect: registers res-ai-summary
import '/terminal/research/research-notebook-tools.js'; // side-effect: registers res-notebook
import '/terminal/research/research-canvas.js'; // side-effect: registers the Research workspace's free-form-canvas config (planned entries + default layout preset)
import '/terminal/shared/legacy-tools.js'; // side-effect: registers legacy-* tools
import '/terminal/shared/legacy-panes-canvas.js'; // side-effect: registers Macro/Chat/Admin's free-form-canvas configs (single reparented-legacy-pane default layouts)

window._logout = logout;
window._rGet = (path,params)=>railwayGet(supabase,path,params||{});
window._demoQuotes = [];

const IDX_SYMS = '^GSPC,QQQ,^DJI,^RUT,^VIX,DX-Y.NYB,BTC-USD,GC=F,CL=F';
const WL_SYMS  = 'SPY,QQQ,NVDA,AAPL,MSFT,META,AMZN,GOOGL,TSLA,AVGO,AMD,JPM,XOM,GLD,TLT,IWM,DIA,VXX,SOXX,ARKK';
const YLD_SYMS = '^IRX,^FVX,^TNX,^TYX';

function _recRestErr(path, err) {
  const match = (err.message||'').match(/HTTP (\d+)/);
  const status = match ? parseInt(match[1]) : null;
  console.warn('[mkt]', path, err.message);

}

async function loadAll() {
  // 1. Indices + price bar + ticker
  railwayGet(supabase,'/api/market/quotes',{symbols:IDX_SYMS})
    .then(d=>{if(d?.quotes?.length){renderIndices(d.quotes,d.provider);}})
    .catch(e=>_recRestErr('/api/market/quotes(indices)',e));

  // 2. Movers (Massive dedicated gainers/losers)
  railwayGet(supabase,'/api/market/movers')
    .then(d=>{
      // Diagnostic: movers has historically come back with empty gainers/losers
      // in production — log the raw shape so root cause (likely a backend
      // Massive-API-key/upstream issue) is diagnosable without guessing.
      console.log('[movers] raw response', {provider:d?.provider, gainers:d?.gainers?.length, losers:d?.losers?.length, actives:d?.actives?.length, unusual:d?.unusual?.length});
      if(d)renderMovers(d.gainers,d.losers,d.provider);
    })
    .catch(e=>_recRestErr('/api/market/movers',e));

  // 3. Sectors
  railwayGet(supabase,'/api/market/sectors')
    .then(d=>{if(d?.sectors)renderSectors(d.sectors);})
    .catch(e=>_recRestErr('/api/market/sectors',e));

  // 4. Watchlist
  railwayGet(supabase,'/api/market/quotes',{symbols:WL_SYMS})
    .then(d=>{if(d?.quotes){renderWatchlist(d.quotes,d.provider);updateLiveTicker(d.quotes);window._demoQuotes=d.quotes;}})
    .catch(e=>_recRestErr('/api/market/quotes(watchlist)',e));

  // 5. Treasury yields (Yahoo Finance ^TNX etc.)
  railwayGet(supabase,'/api/market/quotes',{symbols:YLD_SYMS})
    .then(d=>{if(d?.quotes?.length)updateYields(d.quotes,d.provider);})
    .catch(e=>_recRestErr('/api/market/quotes(yields)',e));
}

window._loadAll = loadAll;

;(async function init(){
  console.log('[INIT] Terminal boot sequence started');
  const session = await requireAuth();
  if(!session) return;
  console.log('[INIT] AUTH ✓');

  const me = session.profile;
  loadLegacyNotes();
  window._me = me || {};
  applyThemeData(me||{});
  document.body.style.visibility = 'visible';

  const uname = me?.username || session.user.user_metadata?.username || session.user.email.split('@')[0];
  document.getElementById('nav-user').textContent = uname.toUpperCase();

  // ── Workspace shell (new bottom-tab panel system, Phase 1) ──
  const wsm = new WorkspaceManager({
    tabBarEl:  document.getElementById('wspTabBar'),
    tabsListEl: document.getElementById('wspTabsList'),
    addBtnEl:  document.getElementById('wspAddBtn'),
    viewportEl: document.getElementById('wspViewport'),
    isAdmin: false,
    // gotoTab() no-ops gracefully for ids with no matching #pane-{id} (e.g. new-only
    // workspaces like "news"/"portfolio" or user-created tabs) — safe to call unconditionally
    // for its lazy-init side effects (initGlobe/_macroDone/_corrDone/_loadChat/_loadAdmin
    // guards). But gotoTab() ALSO flips that pane's CSS to display:flex, which — for any
    // pane not yet migrated into the new panel system — would visibly stack the old
    // full-page pane on top of the new #wspViewport (both are siblings in .tc). Since the
    // new shell, not the old .pane classes, now owns visibility, immediately undo that
    // part while keeping the side effects that already ran synchronously above it.
    legacyActivate: (id) => {
      gotoTab(id);
      document.getElementById('pane-' + id)?.classList.remove('active');
    },
  });
  const wsLauncher = createLauncher({
    isAdmin: false,
    onSelect: (item) => {
      if (item.existing) wsm.gotoWorkspace(item.id);
      else wsm.addWorkspace({ name: item.label });
    },
  });
  wsm.onLauncherRequest = (anchorEl) => wsLauncher.toggle(anchorEl);
  wsm.init();
  window._wsm = wsm; // console access for debugging/verification
  // Bridge for classic-script nav (goNav()) and remaining inline onclick="gotoTab(...)"
  // spots — returns false (caller should fall back to legacy gotoTab) if no workspace
  // with this id exists yet (e.g. "charts"/"map"/"admin" have no new-shell tab).
  window.gotoWorkspace = (id) => {
    if (!wsm.containers.has(id)) return false;
    wsm.gotoWorkspace(id);
    return true;
  };


  // Initial simulated quote load
  try { await loadAll(); console.log('[INIT] MARKETS ✓'); }
  catch(e) { console.error('[INIT] MARKETS FAILED', e.message); }

  // Load news feeds (backend serves cache — safe to call on every load)
  loadNews(false)
    .then(d=>{ renderNewsAll(d); _updateNewsHeader(d._meta); console.log('[INIT] NEWS ✓'); })
    .catch(e=>console.error('[INIT] NEWS FAILED', e.message));
  console.log('[INIT] DASHBOARD ✓');
  console.log('[INIT] VALUATOR — available on demand (RUN ANALYSIS button in Research Lab)');

  // Deep-link routing
  {
    const _dl = (window.location.hash || '').replace(/^#/,'').toLowerCase();
    const _dlMap = {
      markets:'markets', options:'options',
      macro:'macro', research:'research', news:'news', portfolio:'portfolio',
      custom:'custom', dashboard:'dashboard', settings:null, profile:null
    };
    if (_dl === 'chat') openCentralChat();
    else if(_dl && Object.prototype.hasOwnProperty.call(_dlMap,_dl)){
      if(_dlMap[_dl]) goNav(_dlMap[_dl]);
      else setTimeout(openSettings,100);
    }
    if(_dl) history.replaceState(null,'',window.location.pathname);
  }

  // ── REST refresh schedule ──
  // Indices (^GSPC, ^VIX etc.) — not available via Massive WS, poll at 5 s
  async function refreshIndices(){
    try{
      const d=await railwayGet(supabase,'/api/market/quotes',{symbols:IDX_SYMS});
      if(d?.quotes?.length){
        renderIndices(d.quotes,d.provider);
        
      }
    }catch{}
  }
  setInterval(refreshIndices, 5000);   // indices: 5 s (was 2 s per-widget)

  // Full refresh every 2 min (movers, sectors, watchlist static fields, yields)
  setInterval(loadAll, 120000);
  // News: poll backend every 60s — backend serves its 10-min cache so no NewsAPI burn
  setInterval(()=>loadNews(false).then(d=>{renderNewsAll(d);_updateNewsHeader(d._meta);}), 60000);

})();
