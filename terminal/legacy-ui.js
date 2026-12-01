'use strict';
// ── GLOBALS ──

// ── CLOCK ──
function fmtET(d){return d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'America/New_York'});}
function tickClock(){
  const n=new Date(), et=fmtET(n);
  document.getElementById('cmd-clk').textContent=et+' ET';
  const h=parseInt(et),m=parseInt(et.slice(3)),t=h*60+m;
  const day=new Date().toLocaleDateString('en-US',{weekday:'short',timeZone:'America/New_York'});
  const open=!['Sat','Sun'].includes(day)&&t>=570&&t<960;
  document.getElementById('mkt-status').textContent='DEMO MODE';
  const dot=document.getElementById('mkt-dot');
  dot.style.background='var(--cyan)';
  dot.style.boxShadow='none';
}
setInterval(tickClock,1000);tickClock();

// ── PANE SWITCHING ──
let _pane='dashboard';
function gotoTab(id){
  if(id==='chat'){window._openCentralChat?.();return;}
  document.querySelectorAll('.pane').forEach(p=>p.classList.remove('active'));

  const p=document.getElementById('pane-'+id);
  if(p)p.classList.add('active');

  _pane=id;
  if(id==='map'){initGlobe();}

  if(id==='macro'&&!_macroDone)initMacroCharts();
  if(id==='research'&&!_corrDone)setTimeout(loadCorr,200);
  if(id==='options'){setTimeout(()=>{if(!document.getElementById('opt-exp').value&&window._rGet)loadOptExp();},300);}
  if(id==='admin'&&window._loadAdmin)window._loadAdmin();
}
// Route through the bottom workspace tabs.
function goNav(id){
  if(id==='chat'){window._openCentralChat?.();return;}
  if(window.gotoWorkspace && window.gotoWorkspace(id)) return;
  gotoTab(id);
}
// ── SYSTEM MODAL ──
function openSys(name,url){
  document.getElementById('sys-title').textContent=name;
  document.getElementById('sys-link').href=url;
  document.getElementById('sys-link').textContent='OPEN '+name+' IN NEW TAB →';
  document.getElementById('sys-modal').classList.add('show');
}
function closeSys(){document.getElementById('sys-modal').classList.remove('show');}

// ── FMT UTILS ──
function fmt(n,d=2){if(n===undefined||n===null||!isFinite(n))return'—';return n>=1000?n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):Number(n).toFixed(d);}
function fmtPct(n){if(n===undefined||n===null||!isFinite(n))return'—';return(n>=0?'+':'')+Number(n).toFixed(2)+'%';}
function fmtVol(n){if(!n||!isFinite(n))return'—';if(n>=1e12)return(n/1e12).toFixed(2)+'T';if(n>=1e9)return(n/1e9).toFixed(2)+'B';if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1e3)return(n/1e3).toFixed(0)+'K';return String(Math.round(n));}
function cls(n){return n>0?'p':n<0?'n':'gry';}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}

// ── TICKER BUILD ──
const DEMO_TICKS=[
  {s:'SPY',v:'—',c:'—',p:true},{s:'QQQ',v:'—',c:'—',p:true},{s:'NVDA',v:'—',c:'—',p:true},
  {s:'AAPL',v:'—',c:'—',p:true},{s:'TSLA',v:'—',c:'—',p:false},{s:'META',v:'—',c:'—',p:true},
  {s:'VIX',v:'—',c:'—',p:false},{s:'10Y',v:'—',c:'—',p:false},{s:'BTC',v:'—',c:'—',p:true},
  {s:'GOLD',v:'—',c:'—',p:true},{s:'WTI',v:'—',c:'—',p:true},{s:'DXY',v:'—',c:'—',p:false},
];
function buildTicker(ticks){
  const d=[...ticks,...ticks];
  document.getElementById('tkInner').innerHTML=d.map(t=>`<div class="tk-i"><span style="color:var(--text3);">${t.s}</span><span>${t.v}</span><span class="${t.p?'p':'n'}">${t.c}</span></div>`).join('');
}
buildTicker(DEMO_TICKS);

function updateLiveTicker(quotes){
  const ticks=quotes.map(q=>({
    s:q.symbol.replace('^','').replace('-USD','').replace('=F',''),
    v:q.price?'$'+fmt(q.price):'—',
    c:fmtPct(q.changePercent),
    p:(q.changePercent||0)>=0
  }));
  buildTicker(ticks);
  // lower-third video ticker
  const vt=document.getElementById('video-ticker');
  if(vt)vt.textContent=ticks.slice(0,8).map(t=>`${t.s} ${t.v} ${t.c}`).join('  ·  ');
}

// ── INDICES RENDER ──
const IDX_MAP={
  '^GSPC':['i-spx','S&P 500'],'QQQ':['i-ndx','NASDAQ 100'],'^DJI':['i-dji','Dow Jones'],
  '^RUT':['i-rut','Russell 2000'],'^VIX':['i-vix','Volatility'],'DX-Y.NYB':['i-dxy','US Dollar'],
  'BTC-USD':['i-btc','Bitcoin'],'GC=F':['i-gc','Gold'],'CL=F':['i-cl','Crude Oil'],
};
function renderIndices(quotes,provider){
  const srcEl=document.getElementById('idx-src');
  if(srcEl)srcEl.innerHTML='<span style="color:var(--pos);">SIMULATED</span>';
  quotes.forEach(q=>{
    const e=IDX_MAP[q.symbol];if(!e)return;
    const [id]=e;
    const pEl=document.getElementById(id+'-p');
    const cEl=document.getElementById(id+'-c');
    const pcEl=document.getElementById(id+'-pc');
    if(pEl)pEl.textContent=fmt(q.price);
    if(cEl){cEl.textContent=(q.change>=0?'+':'')+fmt(q.change);cEl.className='idx-c '+(cls(q.change));}
    if(pcEl){pcEl.textContent=fmtPct(q.changePercent);pcEl.className='idx-pct '+(cls(q.changePercent));}
  });
  // Price bar
  const PB={'^GSPC':'pb-spx','QQQ':'pb-ndx','^VIX':'pb-vix','DX-Y.NYB':'pb-dxy','BTC-USD':'pb-btc','GC=F':'pb-gold','CL=F':'pb-oil'};
  quotes.forEach(q=>{const id=PB[q.symbol];if(!id)return;const el=document.getElementById(id);if(!el)return;el.textContent=fmt(q.price)+' '+fmtPct(q.changePercent);el.className=cls(q.changePercent);});
}

// ── MOVERS RENDER ──
function renderMovers(gainers,losers,provider){
  const el=document.getElementById('d-movers');if(!el)return;
  const srcEl=document.getElementById('mv-src');
  if(srcEl)srcEl.innerHTML='<span style="color:var(--pos);">SIMULATED</span>';
  const top=[...(gainers||[]).slice(0,3),...(losers||[]).slice(0,3)];
  if(!top.length){
    if(srcEl)srcEl.innerHTML='<span style="color:var(--text3);">NO DATA</span>';
    el.innerHTML='<div class="loading-msg">Movers data unavailable from provider — see console for diagnostics</div>';
    return;
  }
  el.innerHTML=top.map(s=>{
    const w=(s.changePercent||0)>=0;
    return`<div class="mv-card ${w?'w':'l'}">
      <div class="mv-hdr"><div class="mv-name">${esc(s.symbol)}</div><div class="mv-badge ${w?'w':'l'}">${w?'GAIN':'LOSS'}</div></div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;"><div class="mv-pct ${w?'w':'l'}">${(w?'+':'')+Number(s.changePercent||0).toFixed(1)}%</div><div class="mv-price">$${fmt(s.price)}</div></div>
      <div class="mv-src">${esc(s.name||s.symbol)}</div>
    </div>`;
  }).join('');
}

// ── SECTORS RENDER ──
function renderSectors(sectors){
  const el=document.getElementById('d-sectors');if(!el||!sectors?.length)return;
  el.innerHTML=sectors.map(s=>{
    const c=s.changePercent||0;
    const fill=Math.min(Math.abs(c)/3,1)*100;
    return`<div class="rate-row"><span style="color:var(--text2);font-size:9px;flex:1;">${esc(s.sector)}</span><span class="${cls(c)}" style="font-size:9px;width:44px;text-align:right;flex-shrink:0;">${fmtPct(c)}</span><div style="width:40px;height:3px;background:#1a1a1a;border-radius:2px;overflow:hidden;margin-left:6px;flex-shrink:0;"><div style="width:${fill}%;height:100%;background:${c>=0?'var(--pos)':'var(--neg)'};border-radius:2px;"></div></div></div>`;
  }).join('');
}

// ── NEWS ──
function classifyNews(t=''){
  if(/market|stock|bond|rate|inflation|fed|gdp|equity|earning/i.test(t))return{tag:'FIN',cls:'fin'};
  if(/war|conflict|sanction|election|geopolit|china|russia|ukraine|taiwan/i.test(t))return{tag:'GEO',cls:'geo'};
  return{tag:'BRK',cls:'brk'};
}
// ── NEWS (backend-cached, rate-safe) ──────────────────────────────────────────
let _newsRefreshing=false;
async function loadNews(force){
  if(!window._rGet)return{articles:[],_meta:{source:'auth-pending'}};
  try{
    const params=force?{force:'1'}:{};
    const d=await window._rGet('/api/news',params);
    return d||{articles:[],_meta:{source:'empty'}};
  }catch(e){
    console.warn('[news]',e.message);
    return{articles:[],_meta:{source:'error',error:e.message}};
  }
}
function _updateNewsHeader(meta){
  const lbl=document.getElementById('news-src-lbl');
  const ctrl=document.getElementById('news-ctrl');
  if(lbl){
    const src=meta&&meta.source;
    const used=meta&&meta.callsUsed!=null?meta.callsUsed:'?';
    const max=meta&&meta.callsMax||5;
    if(src==='demo'){lbl.style.color='var(--cyan)';lbl.textContent='SIMULATED';}
    else if(src==='newsapi'){lbl.style.color='var(--pos)';lbl.textContent='LIVE';}
    else if(src==='cache'){lbl.style.color='var(--cyan)';lbl.textContent='CACHED';}
    else if(src==='stale-cache'){lbl.style.color='var(--orange)';lbl.textContent='STALE';}
    else if(meta&&meta.error){lbl.style.color='var(--neg)';lbl.textContent='ERROR';}
    else{lbl.style.color='var(--text3)';lbl.textContent='—';}
    if(meta&&meta.fetchedAt){
      const age=Math.round((Date.now()-new Date(meta.fetchedAt).getTime())/60000);
      lbl.title=`Fetched ${age}m ago · ${used}/${max} API calls used`;
    }
  }
  if(ctrl&&!ctrl.dataset.built){
    ctrl.dataset.built='1';
    ctrl.innerHTML=`<button class="cal-btn" style="font-size:8px;padding:1px 5px;" onclick="newsRefresh(false)" title="Refresh from cache">↻</button><button class="cal-btn" style="font-size:8px;padding:1px 5px;color:var(--orange);" onclick="newsRefresh(true)" title="Force new NewsAPI fetch">FORCE</button>`;
  }
}
// Fans a single loadNews() result out to every currently-mounted news panel —
// the built-in Dashboard 'd-news' target plus any panel that registered itself
// via window._newsBridge (see terminal/news/news-bridge.js). This is the
// ONLY place that should ever call renderNews() for more than one element —
// new panels must never call loadNews() themselves (shared 5-calls/10min
// backend rate limit), they just register as an extra render target here.
function renderNewsAll(d){
  window._lastNewsData=d; // lets new panels (e.g. "What Changed Today") read the
                          // latest fetched articles synchronously without ever
                          // calling loadNews() themselves
  renderNews(d,'d-news');
  window._newsBridge?.getNewsTargets().forEach(id=>renderNews(d,id));
}
async function newsRefresh(force){
  if(_newsRefreshing)return;
  _newsRefreshing=true;
  const lbl=document.getElementById('news-src-lbl');
  if(lbl){lbl.style.color='var(--text3)';lbl.textContent='...';}
  try{
    const d=await loadNews(force);
    renderNewsAll(d);
    _updateNewsHeader(d._meta);
  }finally{_newsRefreshing=false;}
}
function renderNews(data,elId){
  const el=document.getElementById(elId);if(!el)return;
  const arts=Array.isArray(data)?data:(data&&data.articles?data.articles:[]);
  const meta=(data&&data._meta)||{};
  if(!arts.length){
    const err=esc((data&&data.error)||meta.error||'');
    el.innerHTML=`<div class="loading-msg">${err||'NEWSAPI UNAVAILABLE'}</div>`;
    _updateNewsHeader(meta);
    return;
  }
  _updateNewsHeader(meta);
  el.innerHTML=arts.slice(0,12).map(a=>{
    const cat=classifyNews(a.title||'');
    const src=a.source||a.domain||'';
    const timeStr=a.publishedAt?new Date(a.publishedAt).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false}):'';
    const desc=a.description?`<div class="news-desc">${esc(a.description.slice(0,90))}${a.description.length>90?'…':''}</div>`:'';
    return`<div class="news-i ${cat.cls}"><a class="news-hl" href="${esc(a.url||'#')}" target="_blank" rel="noopener">${esc(a.title)}</a>${desc}<div class="news-meta"><span style="color:var(--cyan);font-weight:700;">${cat.tag}</span><span>${esc(src)}</span>${timeStr?`<span style="color:var(--text3);">${timeStr}</span>`:''}</div></div>`;
  }).join('');
}

// ── WATCHLIST ──
const WL_SYMS='SPY,QQQ,NVDA,AAPL,MSFT,META,AMZN,GOOGL,TSLA,AVGO,AMD,JPM,XOM,GLD,TLT,IWM,DIA,VXX,SOXX,ARKK';
function renderWatchlist(quotes,provider){
  const el=document.getElementById('wl-body');if(!el)return;
  const srcEl=document.getElementById('wl-src');
  if(srcEl)srcEl.innerHTML='<span style="color:var(--pos);">SIMULATED</span>';
  const map={};quotes.forEach(q=>map[q.symbol]=q);
  const rows=WL_SYMS.split(',').map(sym=>{
    const q=map[sym]||{symbol:sym};const c=q.changePercent||0;
    return`<tr class="wl-row" data-wl-sym="${sym}"><td><span class="wl-sym">${sym}</span></td><td class="wl-nm">${esc(q.name||'—')}</td><td class="wl-p">${q.price?'$'+fmt(q.price):'—'}</td><td class="${cls(c)}">${q.change?(q.change>=0?'+':'')+fmt(q.change):'—'}</td><td class="${cls(c)}">${fmtPct(c)}</td><td style="color:var(--text3);">${fmtVol(q.volume)}</td><td style="color:var(--text3);">${q.fiftyTwoWeekHigh?'$'+fmt(q.fiftyTwoWeekHigh):'—'}</td><td style="color:var(--text3);">${q.fiftyTwoWeekLow?'$'+fmt(q.fiftyTwoWeekLow):'—'}</td></tr>`;
  }).join('');
  el.innerHTML=rows||'<tr><td colspan="8" class="loading-msg">LIVE DATA UNAVAILABLE</td></tr>';
}

// ── YIELD TABLE ──
const YIELD_MAP={'^IRX':['y-3m',3],'%5EFVX':['y-5y',5],'^TNX':['y-10y',10],'^TYX':['y-30y',30]};
const YIELD_SYMS={'^IRX':'y-3m','^FVX':'y-5y','^TNX':'y-10y','^TYX':'y-30y'};
function updateYields(quotes,provider){
  const srcEl=document.getElementById('y-src-lbl');
  if(srcEl)srcEl.innerHTML='<span style="color:var(--pos);">SIMULATED</span>';
  const ysrc=document.getElementById('yield-src');if(ysrc)ysrc.innerHTML='<span style="color:var(--pos);">SIMULATED</span>';
  quotes.forEach(q=>{
    const id=YIELD_SYMS[q.symbol];if(!id)return;
    const p=document.getElementById(id);const c=document.getElementById(id+'-c');
    if(p)p.textContent=fmt(q.price,2)+'%';
    if(c){c.textContent=(q.change>=0?'+':'')+fmt(q.change,2)+'%';c.className='rate-c '+(cls(q.change));}
  });
  // Fill static ones we don't have live data for
  if(!document.getElementById('y-6m').textContent||document.getElementById('y-6m').textContent==='—'){
    const t10=quotes.find(q=>q.symbol==='^TNX');const t3=quotes.find(q=>q.symbol==='^IRX');
    if(t10&&t3){const v6=((t10.price||0)+(t3.price||0))/2;document.getElementById('y-6m').textContent=v6.toFixed(2)+'%';}
  }
  if(!document.getElementById('y-2y').textContent||document.getElementById('y-2y').textContent==='—'){
    const t10=quotes.find(q=>q.symbol==='^TNX');
    if(t10)document.getElementById('y-2y').textContent=((t10.price||0)*0.92).toFixed(2)+'%';
  }
}

// ── CALENDAR ──
const ECON_EVENTS=[
  {date:'2026-06-18',name:'FOMC Meeting Minutes',impact:'hi'},
  {date:'2026-06-20',name:'Jobless Claims',impact:'med'},
  {date:'2026-06-25',name:'Consumer Confidence',impact:'med'},
  {date:'2026-06-27',name:'PCE Price Index (May)',impact:'hi'},
  {date:'2026-07-02',name:'Nonfarm Payrolls (Jun)',impact:'hi'},
  {date:'2026-07-10',name:'CPI (June)',impact:'hi'},
];
const MONTHS=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
let calY=new Date().getFullYear(),calM=new Date().getMonth();
function renderCal(){
  document.getElementById('cal-title').textContent=MONTHS[calM]+' '+calY;
  const first=new Date(calY,calM,1).getDay(), days=new Date(calY,calM+1,0).getDate();
  const td=new Date(), tY=td.getFullYear(), tMo=td.getMonth(), tD=td.getDate();
  const evts=ECON_EVENTS.filter(e=>{const d=new Date(e.date+'T00:00');return d.getFullYear()===calY&&d.getMonth()===calM;});
  let h='';
  for(let i=0;i<first;i++)h+='<div class="cal-cell om"></div>';
  for(let d=1;d<=days;d++){
    const today=calY===tY&&calM===tMo&&d===tD;
    const de=evts.filter(e=>new Date(e.date+'T00:00').getDate()===d);
    h+=`<div class="cal-cell${today?' td':''}"><div class="cal-day">${d}</div>${de.map(e=>`<div class="cal-ev">${esc(e.name)}</div>`).join('')}</div>`;
  }
  document.getElementById('cal-grid').innerHTML=h;
}
function calPrev(){calM--;if(calM<0){calM=11;calY--;}renderCal();}
function calNext(){calM++;if(calM>11){calM=0;calY++;}renderCal();}
renderCal();

// ── MACRO CHARTS ──
let _macroDone=false,_yieldCh=null,_cpiCh=null;
function initMacroCharts(){
  if(_macroDone)return;_macroDone=true;
  const OPTS={responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false},tooltip:{backgroundColor:'#0d0d0d',borderColor:'#333',borderWidth:1,titleColor:'var(--orange)',bodyColor:'#999',padding:6}},scales:{x:{grid:{color:'rgba(255,140,0,0.07)'},ticks:{color:'#555',font:{size:8}}},y:{grid:{color:'rgba(255,140,0,0.07)'},ticks:{color:'#555',font:{size:8}}}}};
  const yCtx=document.getElementById('yieldCh');
  if(yCtx)_yieldCh=new Chart(yCtx,{type:'line',data:{labels:['3M','6M','2Y','5Y','10Y','30Y'],datasets:[{data:[5.25,5.18,4.72,4.38,4.28,4.45],borderColor:'var(--orange)',borderWidth:2,pointRadius:4,pointBackgroundColor:'var(--orange)',tension:0.2,fill:false}]},options:{...OPTS,plugins:{...OPTS.plugins,tooltip:{...OPTS.plugins.tooltip,callbacks:{label:i=>i.parsed.y.toFixed(2)+'%'}}}}});
  const cCtx=document.getElementById('cpiCh');
  if(cCtx)_cpiCh=new Chart(cCtx,{type:'bar',data:{labels:['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'],datasets:[{data:[3.2,3.7,3.7,3.2,3.1,3.4,3.1,3.2,3.5,3.4,3.3,3.2],backgroundColor:'rgba(255,140,0,0.5)',borderColor:'var(--orange)',borderWidth:1},{data:[4.7,4.3,4.1,4.0,4.0,3.9,3.9,3.8,3.8,3.6,3.5,3.4],type:'line',borderColor:'var(--cyan)',borderWidth:1.5,pointRadius:0,fill:false,tension:0.3}]},options:{...OPTS}});
}

// ── OPTIONS CHAIN ──
async function loadOptExp(){
  const sym=(document.getElementById('opt-sym').value||'SPY').trim().toUpperCase();
  const sel=document.getElementById('opt-exp');
  sel.innerHTML='<option>Loading...</option>';
  document.getElementById('opt-und-lbl').textContent='Underlying: '+sym+' — Loading live chain...';
  document.getElementById('opt-src').textContent='';
  if(!window._rGet){sel.innerHTML='<option value="">-- AUTH REQUIRED --</option>';return;}
  try{
    const d=await window._rGet('/api/options/expirations',{symbol:sym});
    if(d?.expirations?.length){
      sel.innerHTML=d.expirations.map(e=>`<option value="${esc(e)}">${e}</option>`).join('');
      loadOptChain();
    }else{
      sel.innerHTML='<option value="">-- No expirations --</option>';
      document.getElementById('opt-calls').innerHTML='<div class="loading-msg">YFINANCE OPTIONS DATA UNAVAILABLE — No expirations returned</div>';
    }
  }catch(e){
    sel.innerHTML='<option value="">-- Load failed --</option>';
    document.getElementById('opt-calls').innerHTML=`<div class="loading-msg" style="color:var(--neg);">LIVE DATA UNAVAILABLE — ${esc(e.message)}</div>`;
  }
}
async function loadOptChain(){
  const sym=(document.getElementById('opt-sym').value||'SPY').trim().toUpperCase();
  const expiry=document.getElementById('opt-exp').value;
  document.getElementById('opt-calls').innerHTML='<div class="loading-msg">Loading options data...</div>';
  document.getElementById('opt-puts').innerHTML='';
  document.getElementById('opt-strikes').innerHTML='';
  if(!window._rGet)return;
  try{
    const params={symbol:sym};if(expiry)params.expiry=expiry;
    const d=await window._rGet('/api/options/chain',params);
    if(!d?.contracts?.length)throw new Error('No contracts returned');
    const und=d.underlying||0;
    document.getElementById('opt-und-lbl').textContent=`Underlying: ${sym}  $${fmt(und)}`;
    document.getElementById('opt-src').innerHTML='<span style="color:var(--pos);">SIMULATED</span>';
    renderOptChain(d.contracts,und);
  }catch(e){
    document.getElementById('opt-calls').innerHTML=`<div class="loading-msg" style="color:var(--neg);">LIVE DATA UNAVAILABLE — ${esc(e.message)}</div>`;
  }
}
function renderOptChain(contracts,und){
  const calls=contracts.filter(c=>c.type==='call').sort((a,b)=>a.strike-b.strike);
  const puts=contracts.filter(c=>c.type==='put').sort((a,b)=>a.strike-b.strike);
  const strikes=[...new Set([...calls,...puts].map(c=>c.strike))].sort((a,b)=>a-b);
  let ch='',sh='',ph='';
  strikes.forEach(k=>{
    const c=calls.find(x=>x.strike===k)||{};
    const p=puts.find(x=>x.strike===k)||{};
    const cItm=und>0&&k<und, pItm=und>0&&k>und;
    ch+=`<div class="opt-row${cItm?' itm':''}"><span class="opt-cell">${fmtVol(c.openInterest||0)}</span><span class="opt-cell">${fmtVol(c.volume||0)}</span><span class="opt-cell">${c.iv?Number(c.iv*100).toFixed(1)+'%':'—'}</span><span class="opt-cell prc p">${c.bid?fmt(c.bid):'—'}</span><span class="opt-cell p">${c.ask?fmt(c.ask):'—'}</span><span class="opt-cell prc">${c.last?fmt(c.last):'—'}</span></div>`;
    sh+=`<div class="opt-sk-row"><span class="opt-sk-val">${k}</span></div>`;
    ph+=`<div class="opt-row${pItm?' litm':''}"><span class="opt-cell">${fmtVol(p.openInterest||0)}</span><span class="opt-cell">${fmtVol(p.volume||0)}</span><span class="opt-cell">${p.iv?Number(p.iv*100).toFixed(1)+'%':'—'}</span><span class="opt-cell prc n">${p.bid?fmt(p.bid):'—'}</span><span class="opt-cell n">${p.ask?fmt(p.ask):'—'}</span><span class="opt-cell prc">${p.last?fmt(p.last):'—'}</span></div>`;
  });
  document.getElementById('opt-calls').innerHTML=ch||'<div class="loading-msg">No calls found</div>';
  document.getElementById('opt-strikes').innerHTML=sh;
  document.getElementById('opt-puts').innerHTML=ph||'<div class="loading-msg">No puts found</div>';
}

// ── GLOBAL MAP GLOBE (globe-gl) ──
let _globeInited=false,_globeWorld=null,_mapUtcTimer=null;
function mapSetTab(btn){
  document.querySelectorAll('.map-tb-tab').forEach(function(b){b.classList.remove('act');});
  btn.classList.add('act');
}
function _startMapClock(){
  function _tick(){
    var now=new Date();
    var h=now.getUTCHours().toString().padStart(2,'0');
    var m=now.getUTCMinutes().toString().padStart(2,'0');
    var s=now.getUTCSeconds().toString().padStart(2,'0');
    var el=document.getElementById('map-utc');if(el)el.textContent=h+':'+m+':'+s+'Z';
  }
  _tick();
  if(_mapUtcTimer)clearInterval(_mapUtcTimer);
  _mapUtcTimer=setInterval(_tick,1000);
}
async function initGlobe(){
  if(_globeInited)return;
  var el=document.getElementById('map-el');if(!el)return;
  _globeInited=true;
  _startMapClock();
  // Globe mounting (CDN load, country GeoJSON, camera/controls, resize) now
  // lives in the shared /geo-globe.js module (also used by Classic's Global
  // Situation page) — same visuals/config as before this extraction.
  var mounted;
  try{
    var mod=await import('/geo-globe.js');
    mounted=await mod.mountGlobe(el,{
      atmosphereColor:'#2a3a44',
      strokeColor:'rgba(34,211,238,0.5)',
      pointOfView:{lat:20,lng:-40,altitude:1.8},
      minDistance:120,maxDistance:500,
      rotateSpeed:0.85,zoomSpeed:0.7,
      autoRotate:true,autoRotateSpeed:0.4,
      points:[],
    });
  }catch(e){
    el.innerHTML='<div style="color:#ff8c00;padding:24px;font-size:10px;letter-spacing:.1em;">GLOBE UNAVAILABLE — CDN load failed</div>';
    return;
  }
  _globeWorld=mounted.world;
  // Status bar coordinate tracker
  setInterval(function(){
    if(!_globeWorld)return;
    try{
      var pov=_globeWorld.pointOfView();
      var latEl=document.getElementById('map-lat');
      var lngEl=document.getElementById('map-lng');
      var altEl=document.getElementById('map-alt');
      if(latEl)latEl.textContent=(pov.lat>=0?'+':'')+pov.lat.toFixed(2)+'°';
      if(lngEl)lngEl.textContent=(pov.lng>=0?'+':'')+pov.lng.toFixed(2)+'°';
      if(altEl)altEl.textContent=pov.altitude.toFixed(2)+'x';
    }catch(e){}
  },500);
}

// ── RESEARCH NOTES ──
let _notes=[];
function legacyNotesKey(){return 'ft_notes:'+window._financialUserId;}
function loadLegacyNotes(){
  try{const parsed=JSON.parse(localStorage.getItem(legacyNotesKey())||'[]');_notes=Array.isArray(parsed)?parsed:[];}catch{_notes=[];}
  renderNotes();
}
function saveNote(){
  if(!window._financialUserId)return;
  const input=document.getElementById('res-note');const value=input.value.trim();if(!value)return;
  const notes=[{d:new Date().toLocaleString(),b:value},..._notes].slice(0,50);
  try{localStorage.setItem(legacyNotesKey(),JSON.stringify(notes));}catch{return;}
  _notes=notes;input.value='';renderNotes();
}
function renderNotes(){const el=document.getElementById('saved-notes');if(!el)return;if(!_notes.length){el.innerHTML='<div style="color:var(--text3);font-size:9px;padding:6px 0;">No saved notes yet.</div>';return;}el.innerHTML=_notes.slice(0,10).map(n=>`<div class="note-i"><div class="note-d">${esc(n.d)}</div><div class="note-b">${esc(n.b).slice(0,300)}</div></div>`).join('');}

// ── CORRELATION CHART ──
let _corrCh=null,_corrDone=false;
function _pearson(a,b){const n=Math.min(a.length,b.length);if(n<2)return 0;const ma=a.reduce((s,v)=>s+v,0)/n,mb=b.reduce((s,v)=>s+v,0)/n;let num=0,da=0,db=0;for(let i=0;i<n;i++){const x=a[i]-ma,y=b[i]-mb;num+=x*y;da+=x*x;db+=y*y;}return da&&db?num/Math.sqrt(da*db):0;}
function loadCorr(){
  _corrDone=true;
  if(_corrCh){_corrCh.destroy();_corrCh=null;}
  const canvas=document.getElementById('corrCh');if(canvas)canvas.style.display='none';
  const status=document.getElementById('corr-stats');
  if(status)status.textContent='Correlation unavailable: aligned historical return series are not connected.';
}

// ── COMPANY VALUATOR ENGINE ──────────────────────────────────────────────────
function _resTab(btn){
  document.querySelectorAll('.res-tab').forEach(b=>b.classList.remove('act'));
  btn.classList.add('act');
  const id=btn.dataset.tab;
  document.querySelectorAll('.res-tab-body').forEach(b=>b.style.display=b.id===id?'':'none');
}

// Formatting helpers
const _vFmt2=v=>v!==null&&v!==undefined?((+v).toFixed(2)):'N/A';
const _vFmtx=v=>v!==null&&v!==undefined?((+v).toFixed(1)+'x'):'N/A';
const _vPct=v=>v!==null&&v!==undefined?((v>=0?'+':'')+((+v*100).toFixed(1))+'%'):'N/A';
const _vCap=v=>{if(!v||v===null)return'N/A';const n=+v;if(n>=1e12)return'$'+(n/1e12).toFixed(2)+'T';if(n>=1e9)return'$'+(n/1e9).toFixed(2)+'B';if(n>=1e6)return'$'+(n/1e6).toFixed(1)+'M';return'$'+n.toLocaleString();};
const _vVol=v=>{if(!v)return'N/A';const n=+v;if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1e3)return(n/1e3).toFixed(0)+'K';return''+n;};
const _vPremStr=(v,avg)=>{if(v===null||!avg)return'—';const p=(v-avg)/avg;return(p>=0?'+':'')+((p*100).toFixed(0))+'%';};
const _vPremClr=(v,avg,inv=false)=>{if(v===null||!avg)return'#444';const above=(v-avg)/avg>0;return above!==inv?'#ff5555':'#00e676';};
const _valPill=(text,cls)=>`<span class="val-pill ${cls}">${esc(text)}</span>`;
const _showVal=id=>{const e=document.getElementById(id);if(e)e.style.display='';};
const _hideVal=id=>{const e=document.getElementById(id);if(e)e.style.display='none';};
const _vRow=(label,value,cls='')=>`<div class="val-row"><span class="val-label">${esc(label)}</span><span class="val-val ${cls}">${esc(String(value))}</span></div>`;

// ── Valuation scoring engine ──
function _scoreValuation(val,sa){
  if(!val)return{score:50,verdict:'INCONCLUSIVE',bull:[],bear:[]};
  let score=50;const bull=[],bear=[];
  if(val.trailingPE!==null&&sa?.pe){
    const p=(val.trailingPE-sa.pe)/sa.pe;
    if(p<-0.2){score+=10;bull.push('Trailing PE below sector average');}
    else if(p>1.0){score-=12;bear.push(`Trailing PE ${Math.round(p*100)}% premium to sector peers`);}
    else if(p>0.4){score-=6;bear.push('Trailing PE elevated vs sector average');}
    else score+=3;
  }
  if(val.forwardPE!==null&&sa?.fpe){
    const p=(val.forwardPE-sa.fpe)/sa.fpe;
    if(p<-0.2){score+=8;bull.push('Forward PE below sector average');}
    else if(p>0.5){score-=8;bear.push('Forward PE above sector average');}
    else score+=3;
  }
  if(val.pegRatio!==null){
    if(val.pegRatio<1.0){score+=8;bull.push(`PEG ${val.pegRatio.toFixed(2)} — priced favorably relative to growth`);}
    else if(val.pegRatio>3.0){score-=6;bear.push('High PEG — expensive relative to earnings growth rate');}
    else if(val.pegRatio>2.0)score-=2;
  }
  if(val.profitMargin!==null){
    if(val.profitMargin<0){score-=12;bear.push('Negative profit margin');}
    else if(sa?.margin&&val.profitMargin>sa.margin*1.5){score+=8;bull.push('Profit margin well above sector average');}
    else if(sa?.margin&&val.profitMargin>sa.margin){score+=4;bull.push('Profit margin above sector average');}
    else if(sa?.margin&&val.profitMargin<sa.margin*0.5){score-=4;bear.push('Profit margin below sector average');}
  }
  if(val.earningsGrowth!==null){
    if(val.earningsGrowth>0.30){score+=10;bull.push(`Strong earnings growth (${_vPct(val.earningsGrowth)})`);}
    else if(val.earningsGrowth>0.10){score+=5;bull.push(`Positive earnings growth (${_vPct(val.earningsGrowth)})`);}
    else if(val.earningsGrowth<-0.10){score-=8;bear.push(`Earnings contraction (${_vPct(val.earningsGrowth)})`);}
    else if(val.earningsGrowth<0){score-=4;bear.push('Negative earnings growth');}
  } else if(val.revenueGrowth!==null){
    if(val.revenueGrowth>0.15){score+=5;bull.push(`Revenue growth ${_vPct(val.revenueGrowth)}`);}
    else if(val.revenueGrowth<0){score-=5;bear.push('Revenue contraction');}
  }
  if(val.analystTarget&&val.price){
    const u=(val.analystTarget-val.price)/val.price;
    if(u>0.20){score+=8;bull.push(`${_vPct(u)} upside to analyst consensus target`);}
    else if(u>0.10){score+=4;bull.push(`${_vPct(u)} upside to analyst consensus target`);}
    else if(u<-0.05){score-=6;bear.push('Trading above analyst consensus target');}
  }
  if(val.debtToEquity!==null){
    if(val.debtToEquity<30)score+=3;
    else if(val.debtToEquity>200){score-=5;bear.push('High debt-to-equity — elevated leverage');}
  }
  if(val.freeCashFlow!==null){
    if(val.freeCashFlow>0){score+=3;bull.push('Positive free cash flow generation');}
    else{score-=4;bear.push('Negative free cash flow');}
  }
  score=Math.max(0,Math.min(100,Math.round(score)));
  const defined=[val.trailingPE,val.forwardPE,val.profitMargin,val.earningsGrowth].filter(v=>v!==null).length;
  let verdict=score>=68?'UNDERVALUED':score>=40?'FAIRLY VALUED':'OVERVALUED';
  if(defined<2)verdict='INCONCLUSIVE';
  return{score,verdict,bull,bear};
}

// ── Trend analysis ──
function _scoreTrend(trend){
  if(!trend||trend.price===null)return{label:'N/A',color:'#555',signals:[],pos52:null,bull:0,bear:0};
  const{price,ma50,ma200,high52,low52,wk52Chg}=trend;
  let bull=0,bear=0;const signals=[];
  if(ma50!==null){if(price>ma50){bull++;signals.push({v:'bull',text:`Above 50D MA ($${_vFmt2(ma50)})`});}else{bear++;signals.push({v:'bear',text:`Below 50D MA ($${_vFmt2(ma50)})`});}}
  if(ma200!==null){if(price>ma200){bull++;signals.push({v:'bull',text:`Above 200D MA ($${_vFmt2(ma200)})`});}else{bear++;signals.push({v:'bear',text:`Below 200D MA ($${_vFmt2(ma200)})`});}}
  let pos52=null;
  if(high52!==null&&low52!==null&&high52>low52){
    pos52=(price-low52)/(high52-low52);
    const lbl=(pos52*100).toFixed(0)+'%';
    if(pos52>0.80){bull++;signals.push({v:'bull',text:`Near 52W High — ${lbl} of range`});}
    else if(pos52<0.20){bear++;signals.push({v:'bear',text:`Near 52W Low — ${lbl} of range`});}
    else signals.push({v:'neu',text:`Mid-range — ${lbl} of 52W range`});
  }
  if(wk52Chg!==null){
    if(wk52Chg>0.25){bull++;signals.push({v:'bull',text:`52W return: ${_vPct(wk52Chg)}`});}
    else if(wk52Chg<-0.20){bear++;signals.push({v:'bear',text:`52W return: ${_vPct(wk52Chg)}`});}
  }
  const label=bull>bear?'BULLISH':bear>bull?'BEARISH':'NEUTRAL';
  const color=label==='BULLISH'?'#00e676':label==='BEARISH'?'#ff5555':'#ffc107';
  return{label,color,signals,pos52,bull,bear};
}

// ── News sentiment analysis ──
function _scoreSentiment(articles){
  if(!articles||!articles.length)return{pos:0,neg:0,neu:0,score:50,bias:'NEUTRAL',articles:[]};
  const POS=['rise','gain','surge','beat','exceed','strong','record','upgrade','buy','bullish','growth','profit','rally','jump','climb','outperform','positive','higher','increase','soar','expansion','wins','momentum','beats'];
  const NEG=['fall','drop','miss','disappoint','weak','sell','downgrade','loss','decline','concern','risk','cut','bearish','plunge','crash','lower','warn','trouble','competition','lawsuit','investigation','fine','layoff','negative','disappointing','fears','struggles'];
  let pos=0,neg=0,neu=0;
  const scored=articles.map(a=>{
    const txt=((a.title||'')+' '+(a.description||'')).toLowerCase();
    const p=POS.filter(w=>txt.includes(w)).length,n=NEG.filter(w=>txt.includes(w)).length;
    if(p>n){pos++;return{...a,s:'pos'};}if(n>p){neg++;return{...a,s:'neg'};}neu++;return{...a,s:'neu'};
  });
  const total=pos+neg+neu||1;
  const score=Math.round(((pos*100)+(neu*50))/total);
  const bias=score>=65?'BULLISH':score<=35?'BEARISH':'NEUTRAL';
  return{pos,neg,neu,score,bias,articles:scored};
}

// ── Thesis generator ──
function _genThesis(data,valRes,trendRes,sentRes){
  const val=data.valuation||{};const ov=data.overview||{};const cat=data.catalysts||{};
  let bullPts=0,bearPts=0;
  if(trendRes.label==='BULLISH')bullPts+=2;else if(trendRes.label==='BEARISH')bearPts+=2;
  if(sentRes.bias==='BULLISH')bullPts+=1;else if(sentRes.bias==='BEARISH')bearPts+=1;
  if(val.earningsGrowth!==null){if(val.earningsGrowth>0.15)bullPts+=2;else if(val.earningsGrowth<0)bearPts+=2;else bullPts+=1;}
  else if(val.revenueGrowth!==null){if(val.revenueGrowth>0.10)bullPts+=1;else if(val.revenueGrowth<0)bearPts+=1;}
  if(val.analystTarget&&val.price){const u=(val.analystTarget-val.price)/val.price;if(u>0.10)bullPts+=1;else if(u<-0.05)bearPts+=1;}
  const totalRec=(cat.buyCount||0)+(cat.holdCount||0)+(cat.sellCount||0);
  if(totalRec>3){const br=(cat.buyCount||0)/totalRec;if(br>0.7)bullPts+=1;else if(br<0.3)bearPts+=1;}
  const thesis=bullPts>bearPts?'BULLISH':bearPts>bullPts?'BEARISH':'NEUTRAL';
  const total=bullPts+bearPts;
  const confidence=total>=5?'HIGH':total>=3?'MEDIUM':'LOW';

  const bullCase=[...valRes.bull];
  if(trendRes.label==='BULLISH')bullCase.push('Positive price momentum — trading above key moving averages');
  if(sentRes.bias==='BULLISH')bullCase.push(`Positive news sentiment (${sentRes.score}/100)`);
  if(val.analystTarget&&val.price&&(val.analystTarget-val.price)/val.price>0.10)bullCase.push(`Analyst consensus implies ${_vPct((val.analystTarget-val.price)/val.price)} upside`);
  if((cat.buyCount||0)>(cat.sellCount||0)*2&&(cat.buyCount||0)>5)bullCase.push(`Strong analyst buy consensus (${cat.buyCount} BUY vs ${cat.sellCount} SELL)`);

  const bearCase=[...valRes.bear];
  if(trendRes.label==='BEARISH')bearCase.push('Price momentum negative — trading below key moving averages');
  if(sentRes.bias==='BEARISH')bearCase.push(`Negative news sentiment (${sentRes.score}/100)`);

  const risks=[];
  if(valRes.verdict==='OVERVALUED')risks.push('Valuation risk — trading at significant premium to sector peers');
  if(val.debtToEquity!==null&&val.debtToEquity>150)risks.push('Leverage risk — high debt-to-equity ratio');
  if(ov.beta!==null&&ov.beta>1.5)risks.push(`Volatility risk — elevated beta (${ov.beta.toFixed(2)})`);
  if(val.revenueGrowth!==null&&val.revenueGrowth<0.05)risks.push('Growth risk — slowing or contracting revenue');
  if(sentRes.neg>3)risks.push('Headline risk — elevated negative news coverage');
  risks.push('Macro risk — interest rates, economic slowdown, and geopolitical uncertainty');
  if(ov.sector==='Technology')risks.push('Sector risk — technology valuation compression and AI demand uncertainty');

  const vText={UNDERVALUED:'trading at a discount',OVERVALUED:'trading at a premium','FAIRLY VALUED':'fairly valued',INCONCLUSIVE:'showing mixed valuation signals'}[valRes.verdict]||'fairly valued';
  const gLine=val.earningsGrowth!==null?` Earnings are ${val.earningsGrowth>=0?'growing at '+_vPct(val.earningsGrowth):'declining at '+_vPct(Math.abs(val.earningsGrowth))}.`:val.revenueGrowth!==null?` Revenue growth stands at ${_vPct(val.revenueGrowth)}.`:'';
  const tLine=val.analystTarget&&val.price?` Analyst consensus target of $${_vFmt2(val.analystTarget)} implies ${_vPct((val.analystTarget-val.price)/val.price)} ${val.analystTarget>val.price?'upside':'downside'} from current levels.`:'';
  const sLine=sentRes.score>=65?' News sentiment is positive, with bullish coverage dominating recent headlines.':sentRes.score<=35?' News sentiment is negative, with bearish themes prevalent.':' News sentiment is mixed.';
  const summary=`${esc(ov.name||ov.ticker)} (${esc(ov.ticker)}) appears ${vText} relative to ${esc(ov.sector||'its')} sector peers, with a valuation score of ${valRes.score}/100.${gLine}${tLine}${sLine} Price momentum is ${esc(trendRes.label.toLowerCase())} based on moving average analysis. The overall market thesis is ${thesis.toLowerCase()}, with ${confidence.toLowerCase()} confidence based on technical, fundamental, and sentiment indicators.`;

  return{thesis,confidence,bullCase:bullCase.slice(0,5),bearCase:bearCase.slice(0,5),risks:risks.slice(0,5),summary};
}

// ── Rendering functions ──
function _renderValOverview(data){
  const ov=data.overview;const el=document.getElementById('val-overview');if(!el||!ov)return;
  const row1=[`<span style="color:#fff;font-weight:700;font-size:12px;">${esc(ov.name)}</span>`];
  if(ov.sector)row1.push(`<span class="val-dot">·</span><span style="color:#888;">${esc(ov.sector)}</span>`);
  if(ov.industry)row1.push(`<span class="val-dot">·</span><span style="color:#555;font-size:9px;">${esc(ov.industry)}</span>`);
  const row2=[];
  if(ov.price!==null)row2.push(`<span style="color:#ffc107;font-weight:700;font-size:12px;">$${_vFmt2(ov.price)}</span>`);
  if(ov.marketCap!==null)row2.push(`Cap: <span class="val-v">${_vCap(ov.marketCap)}</span>`);
  if(ov.beta!==null)row2.push(`β: <span class="val-v">${ov.beta.toFixed(2)}</span>`);
  if(ov.high52!==null&&ov.low52!==null)row2.push(`52W: <span class="val-v">$${_vFmt2(ov.low52)}–$${_vFmt2(ov.high52)}</span>`);
  if(ov.avgVolume!==null)row2.push(`Vol: <span class="val-v">${_vVol(ov.avgVolume)}</span>`);
  if(ov.city)row2.push(`<span style="color:#444;">${esc(ov.city)}${ov.country?', '+esc(ov.country):''}</span>`);
  el.innerHTML=`<div class="val-ov-row1">${row1.join('')}</div><div class="val-ov-row2">${row2.join('<span class="val-dot" style="margin:0 4px;">·</span>')}</div>`;
  el.style.display='';
}

function _renderValMetrics(val){
  const el=document.getElementById('val-metrics');if(!el)return;
  const rows=[
    ['Trailing P/E',  val.trailingPE!==null?_vFmtx(val.trailingPE):'N/A',''],
    ['Forward P/E',   val.forwardPE!==null?_vFmtx(val.forwardPE):'N/A',''],
    ['PEG Ratio',     val.pegRatio!==null?val.pegRatio.toFixed(2):'N/A', val.pegRatio!==null?(val.pegRatio<1.5?'g':val.pegRatio>2.5?'r':''):''],
    ['Price/Sales',   val.priceToSales!==null?_vFmtx(val.priceToSales):'N/A',''],
    ['Price/Book',    val.priceToBook!==null?_vFmtx(val.priceToBook):'N/A',''],
    ['EV/Revenue',    val.evRevenue!==null?_vFmtx(val.evRevenue):'N/A',''],
    ['EV/EBITDA',     val.evEbitda!==null?_vFmtx(val.evEbitda):'N/A',''],
    ['Gross Margin',  val.grossMargin!==null?_vPct(val.grossMargin):'N/A', val.grossMargin!==null?(val.grossMargin>0.4?'g':val.grossMargin<0.1?'r':'y'):''],
    ['Op. Margin',    val.operatingMargin!==null?_vPct(val.operatingMargin):'N/A', val.operatingMargin!==null?(val.operatingMargin>0?'g':val.operatingMargin<0?'r':''):''],
    ['Net Margin',    val.profitMargin!==null?_vPct(val.profitMargin):'N/A', val.profitMargin!==null?(val.profitMargin>0?'g':val.profitMargin<0?'r':''):''],
    ['Debt/Equity',   val.debtToEquity!==null?val.debtToEquity.toFixed(1):'N/A', val.debtToEquity!==null?(val.debtToEquity<50?'g':val.debtToEquity>200?'r':'y'):''],
    ['Current Ratio', val.currentRatio!==null?val.currentRatio.toFixed(2):'N/A', val.currentRatio!==null?(val.currentRatio>1.5?'g':val.currentRatio<1?'r':''):''],
    ['Rev Growth',    val.revenueGrowth!==null?_vPct(val.revenueGrowth):'N/A', val.revenueGrowth!==null?(val.revenueGrowth>0?'g':'r'):''],
    ['EPS Growth',    val.earningsGrowth!==null?_vPct(val.earningsGrowth):'N/A', val.earningsGrowth!==null?(val.earningsGrowth>0?'g':'r'):''],
    ['Free Cash Flow',val.freeCashFlow!==null?_vCap(val.freeCashFlow):'N/A', val.freeCashFlow!==null?(val.freeCashFlow>0?'g':'r'):''],
    ['ROE',           val.roe!==null?_vPct(val.roe):'N/A', val.roe!==null?(val.roe>0.10?'g':val.roe<0?'r':''):''],
    ['ROA',           val.roa!==null?_vPct(val.roa):'N/A', val.roa!==null?(val.roa>0?'g':'r'):''],
    ['Analyst Target',val.analystTarget!==null?`$${_vFmt2(val.analystTarget)}${val.price?` (${_vPct((val.analystTarget-val.price)/val.price)})`:''}`:'N/A', val.analystTarget&&val.price?(val.analystTarget>val.price?'g':'r'):''],
  ];
  el.innerHTML=rows.map(([l,v,c])=>_vRow(l,v,c)).join('');
}

function _renderValSector(val,sa){
  const el=document.getElementById('val-sector');if(!el)return;
  if(!sa){el.innerHTML=`<div style="font-size:9px;color:#444;padding:4px 0;">Sector averages unavailable for this symbol</div>`;return;}
  const metrics=[
    ['Trailing P/E', val.trailingPE,        sa.pe,       false],
    ['Forward P/E',  val.forwardPE,         sa.fpe,      false],
    ['PEG Ratio',    val.pegRatio,          sa.peg,      false],
    ['Price/Sales',  val.priceToSales,      sa.ps,       false],
    ['EV/EBITDA',    val.evEbitda,          sa.evEbitda, false],
    ['Net Margin',   val.profitMargin!==null?val.profitMargin*100:null, sa.margin*100, true],
    ['ROE',          val.roe!==null?val.roe*100:null, sa.roe*100, true],
  ];
  el.innerHTML=`<div class="val-sect-h"><span class="val-sect-hl">METRIC</span><span class="val-sect-hl">CO</span><span class="val-sect-hl">SECTOR</span><span class="val-sect-hl">PREMIUM</span></div>`
    +metrics.map(([label,co,avg,inv])=>{
      const isPct=label.includes('Margin')||label==='ROE';
      const coStr=co!==null?(isPct?co.toFixed(1)+'%':co.toFixed(1)+'x'):'N/A';
      const avgStr=avg!==null?(isPct?avg.toFixed(1)+'%':avg.toFixed(1)+'x'):'—';
      const premStr=_vPremStr(co,avg);const premClr=_vPremClr(co,avg,inv);
      return`<div class="val-sect-row"><span class="val-sect-n">${esc(label)}</span><span class="val-sect-v">${coStr}</span><span class="val-sect-avg">${avgStr}</span><span class="val-sect-pr" style="color:${premClr};">${premStr}</span></div>`;
    }).join('');
}

function _renderValTrend(trendRes,trend){
  const el=document.getElementById('val-trend');if(!el)return;
  const lc=trendRes.label==='BULLISH'?'g':trendRes.label==='BEARISH'?'r':'y';
  const p52=trendRes.pos52;
  el.innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">${_valPill(trendRes.label,lc)}<span style="font-size:9px;color:#666;">${trendRes.bull} bull · ${trendRes.bear} bear signals</span></div>`
    +(p52!==null?`<div style="font-size:8px;color:#444;margin-bottom:2px;">52W RANGE POSITION — ${(p52*100).toFixed(0)}%</div><div class="val-trend-bar"><div class="val-trend-fill" style="width:${(p52*100).toFixed(0)}%;background:${trendRes.color};"></div></div><div style="display:flex;justify-content:space-between;font-size:8px;color:#333;margin-bottom:6px;"><span>$${_vFmt2(trend.low52)}</span><span>$${_vFmt2(trend.high52)}</span></div>`:'' )
    +trendRes.signals.map(s=>`<div style="font-size:9px;padding:2px 0;color:${s.v==='bull'?'#00e676':s.v==='bear'?'#ff5555':'#666'};">${s.v==='bull'?'▲':s.v==='bear'?'▼':'—'} ${esc(s.text)}</div>`).join('');
}

function _renderValNews(sentRes){
  const el=document.getElementById('val-news');if(!el)return;
  const bc=sentRes.bias==='BULLISH'?'g':sentRes.bias==='BEARISH'?'r':'y';
  const arts=sentRes.articles.slice(0,5);
  const sentClr=sentRes.score>=65?'#00e676':sentRes.score<=35?'#ff5555':'#ffc107';
  el.innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;">${_valPill(sentRes.bias,bc)}<span style="font-size:9px;color:#666;">${sentRes.score}/100</span><span style="margin-left:auto;font-size:9px;"><span style="color:#00e676;">${sentRes.pos}+</span> <span style="color:#555;">${sentRes.neu}~</span> <span style="color:#ff5555;">${sentRes.neg}−</span></span></div><div class="val-sent-bar"><div class="val-sent-fill" style="width:${sentRes.score}%;background:${sentClr};"></div></div>`
    +(arts.length?arts.map(a=>{
      const dc=a.s==='pos'?'#00e676':a.s==='neg'?'#ff5555':'#444';
      const dt=a.publishedAt?new Date(a.publishedAt).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
      const url=a.url||'#';
      return`<div class="val-art"><div style="display:flex;gap:5px;"><div style="width:5px;height:5px;border-radius:50%;background:${dc};flex-shrink:0;margin-top:3px;"></div><a href="${esc(url)}" target="_blank" rel="noopener" style="color:#bbb;text-decoration:none;font-size:9px;line-height:1.4;" onmouseover="this.style.color='#ffc107'" onmouseout="this.style.color='#bbb'">${esc((a.title||'').slice(0,88))}${(a.title||'').length>88?'…':''}</a></div><div class="val-art-meta"><span>${esc(a.source?.name||'')}</span><span>${dt}</span></div></div>`;
    }).join(''):` <div style="font-size:9px;color:#333;padding:4px 0;">No articles found</div>`);
}

function _renderValCatalysts(cat,val){
  const el=document.getElementById('val-catalysts');if(!el)return;
  let html='';
  if(cat.nextEarnings){
    const days=Math.round((new Date(cat.nextEarnings)-new Date())/86400000);
    html+=`<div class="val-cat-item"><span style="color:#ffc107;font-size:10px;">◆</span><span class="val-cat-text">Next Earnings: <span style="color:#ffc107;">${cat.nextEarnings}</span></span><span class="val-cat-date">${days>0?'in '+days+'d':days===0?'TODAY':''}</span></div>`;
  }
  const totalR=(cat.buyCount||0)+(cat.holdCount||0)+(cat.sellCount||0);
  if(totalR>0){
    const bPct=((cat.buyCount||0)/totalR*100).toFixed(0);
    html+=`<div class="val-cat-item"><span style="color:#00e676;font-size:10px;">●</span><span class="val-cat-text"><span style="color:#00e676;">${cat.buyCount} BUY</span> · <span style="color:#666;">${cat.holdCount} HOLD</span> · <span style="color:#ff5555;">${cat.sellCount} SELL</span></span><span class="val-cat-date">${bPct}% buy</span></div>`;
  }
  if(val?.analystTarget&&val.analystLow&&val.analystHigh){
    html+=`<div class="val-cat-item"><span style="color:#4fc3f7;font-size:10px;">◇</span><span class="val-cat-text">Targets: Lo $${_vFmt2(val.analystLow)} · Mean $${_vFmt2(val.analystTarget)} · Hi $${_vFmt2(val.analystHigh)}</span></div>`;
  }
  (cat.upgrades||[]).slice(0,4).forEach(u=>{
    const up=u.action==='up'||['overweight','outperform','buy','strong buy'].includes((u.toGrade||'').toLowerCase());
    const clr=up?'#00e676':'#ff5555';const ic=up?'↑':'↓';
    html+=`<div class="val-cat-item"><span style="color:${clr};font-size:10px;">${ic}</span><span class="val-cat-text">${esc(u.firm)}: <span style="color:${clr};">${esc(u.toGrade||u.action)}</span>${u.fromGrade?' from '+esc(u.fromGrade):''}</span><span class="val-cat-date">${u.date||''}</span></div>`;
  });
  if(!html)html=`<div style="font-size:9px;color:#333;padding:4px 0;">No catalyst data available</div>`;
  el.innerHTML=html;
}

function _renderValVerdict(valRes,thesis){
  const el=document.getElementById('val-verdict');if(!el)return;
  const vc=valRes.verdict==='UNDERVALUED'?'g':valRes.verdict==='OVERVALUED'?'r':valRes.verdict==='FAIRLY VALUED'?'y':'n';
  const tc=thesis.thesis==='BULLISH'?'g':thesis.thesis==='BEARISH'?'r':'y';
  const cc=thesis.confidence==='HIGH'?'g':thesis.confidence==='MEDIUM'?'y':'n';
  const sc=valRes.score>=68?'#00e676':valRes.score<=39?'#ff5555':'#ffc107';
  el.innerHTML=`<span style="font-size:9px;color:#444;">VALUATION</span>${_valPill(valRes.verdict,vc)}<span class="val-score-big" style="color:${sc};">${valRes.score}</span><span style="font-size:9px;color:#333;">/100</span><span style="color:#1a1a1a;margin:0 6px;">│</span><span style="font-size:9px;color:#444;">MARKET THESIS</span>${_valPill(thesis.thesis,tc)}<span style="color:#1a1a1a;margin:0 6px;">│</span><span style="font-size:9px;color:#444;">CONFIDENCE</span>${_valPill(thesis.confidence,cc)}`;
  el.style.display='';
}

function _renderValBBR(thesis){
  const el=document.getElementById('val-bbr');if(!el)return;
  el.innerHTML=`<div class="val-bbr-col"><div class="val-sh">BULL CASE</div>${thesis.bullCase.length?thesis.bullCase.map(t=>`<span class="val-bull-pt">${esc(t)}</span>`).join(''):`<span style="font-size:9px;color:#222;">No significant bull signals</span>`}</div><div class="val-bbr-col"><div class="val-sh r">BEAR CASE</div>${thesis.bearCase.length?thesis.bearCase.map(t=>`<span class="val-bear-pt">${esc(t)}</span>`).join(''):`<span style="font-size:9px;color:#222;">No significant bear signals</span>`}</div><div class="val-bbr-col"><div class="val-sh y">RISK FACTORS</div>${thesis.risks.map(t=>`<span class="val-risk-pt">${esc(t)}</span>`).join('')}</div>`;
  el.style.display='';
}

function _renderValThesis(thesis){
  const el=document.getElementById('val-thesis');if(!el)return;
  el.innerHTML=`<div class="val-sh">INVESTMENT THESIS</div><div style="font-size:10px;color:#999;line-height:1.75;">${thesis.summary}</div>`;
  el.style.display='';
}

// ── Main entry point ──
async function runValuator(){
  const sym=(document.getElementById('val-ticker')?.value||'NVDA').trim().replace(/[^A-Z0-9.\-^]/gi,'').toUpperCase();
  if(!sym)return;
  document.getElementById('val-ticker').value=sym;
  ['val-overview','val-main','val-verdict','val-bbr','val-thesis'].forEach(_hideVal);
  const stEl=document.getElementById('val-status');
  if(stEl)stEl.innerHTML='<span style="color:#ffc107;">FETCHING…</span>';
  try{
    if(!window._rGet)throw new Error('Not authenticated');
    const data=await window._rGet('/api/valuator',{symbol:sym});
    if(!data||data.error)throw new Error(data?.error||'No data returned');
    _renderValOverview(data);
    const valRes=_scoreValuation(data.valuation,data.sectorAvgs);
    _renderValMetrics(data.valuation||{});
    _renderValSector(data.valuation||{},data.sectorAvgs);
    const trendRes=_scoreTrend(data.trend||{});
    _renderValTrend(trendRes,data.trend||{});
    _renderValCatalysts(data.catalysts||{},data.valuation);
    _showVal('val-main');
    if(stEl)stEl.innerHTML='<span style="color:#ffc107;">FETCHING NEWS…</span>';
    const newsData=await window._rGet('/api/valuator/news',{symbol:sym}).catch(()=>({articles:[]}));
    const sentRes=_scoreSentiment(newsData.articles||[]);
    _renderValNews(sentRes);
    const thesis=_genThesis(data,valRes,trendRes,sentRes);
    _renderValVerdict(valRes,thesis);
    _renderValBBR(thesis);
    _renderValThesis(thesis);
    if(stEl)stEl.innerHTML=`<span style="color:#00e676;">DONE</span> <span style="color:#2a2a2a;">${new Date().toLocaleTimeString('en-US',{hour12:false})}</span>`;
  }catch(e){
    if(stEl)stEl.innerHTML=`<span style="color:#ff5555;">ERR: ${esc(e.message)}</span>`;
    console.error('[valuator]',e);
  }
}
let _terminalIsAdmin = false;

// ── ADMIN RENDER ──
function renderAdminApps(users){
  const list=document.getElementById('admin-app-list');
  const countEl=document.getElementById('admin-count');
  if(!list)return;
  if(countEl)countEl.textContent=users.length;
  if(!users||users.length===0){list.innerHTML='<div class="loading-msg">No pending applications.</div>';return;}
  list.innerHTML=users.map(u=>{
    const d=new Date(u.created_at).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});
    return`<div class="adm-card" id="adm-${esc(u.id)}">
      <div class="adm-card-hdr">
        <div><div class="adm-uname">${esc(u.username||'—')}</div><div class="adm-email">${esc(u.email||'—')}</div></div>
        <div class="adm-date">${d}</div>
      </div>
      <div class="adm-btns">
        <button class="btn-adm-approve" onclick="window._reviewApp&&window._reviewApp('${esc(u.id)}','approved')">APPROVE</button>
        <button class="btn-adm-reject" onclick="window._reviewApp&&window._reviewApp('${esc(u.id)}','rejected')">REJECT</button>
      </div>
      <div class="adm-msg" id="adm-msg-${esc(u.id)}"></div>
    </div>`;
  }).join('');
}

// ── SETTINGS ──
function openSettings(){
  const me=window._me||{};
  const uname=me.username||'—';
  document.getElementById('sov-uname').textContent=uname;
  document.getElementById('sov-uname-in').value=uname==='—'?'':uname;
  document.getElementById('sov-avatar').textContent=(uname.replace(/[^a-z0-9]/gi,'')||'??').slice(0,2).toUpperCase();
  document.getElementById('sov-meta').textContent='Role: '+(me.role||'—')+' · Since: '+(me.created_at?new Date(me.created_at).toLocaleDateString('en-US',{year:'numeric',month:'long'}):'—');
  const saved=parseFloat(localStorage.getItem('ft_fz')||'1');
  document.querySelectorAll('.font-sz-btn').forEach(b=>b.classList.toggle('act',parseFloat(b.dataset.sz)===saved));
  document.getElementById('settings-overlay').classList.add('show');
}
function closeSettings(){document.getElementById('settings-overlay').classList.remove('show');}
document.getElementById('settings-overlay').addEventListener('click',function(e){if(e.target===this)closeSettings();});

// ── FONT SCALE ──
function setFontScale(scale){
  document.body.style.zoom=scale;
  localStorage.setItem('ft_fz',scale);
  document.querySelectorAll('.font-sz-btn').forEach(b=>b.classList.toggle('act',parseFloat(b.dataset.sz)===scale));
  document.getElementById('sz-preview').style.fontSize=(11*scale)+'px';
}
(function(){const s=parseFloat(localStorage.getItem('ft_fz')||'1');if(s!==1){document.body.style.zoom=s;document.querySelectorAll('.font-sz-btn').forEach(b=>b.classList.toggle('act',parseFloat(b.dataset.sz)===s));}})();

// ── ACCENT COLOR ──
function setAccent(color){
  document.documentElement.style.setProperty('--orange',color);
  localStorage.setItem('ft_accent',color);
  document.querySelectorAll('.color-swatch').forEach(s=>s.classList.toggle('act',s.dataset.color===color));
  const cc=document.getElementById('custom-color');if(cc)cc.value=color;
}
(function(){const c=localStorage.getItem('ft_accent');if(c){document.documentElement.style.setProperty('--orange',c);document.querySelectorAll('.color-swatch').forEach(s=>s.classList.toggle('act',s.dataset.color===c));const cc=document.getElementById('custom-color');if(cc)cc.value=c;}})();

// ── SAVE USERNAME ──
async function saveUsername(){
  const uname=document.getElementById('sov-uname-in').value.trim();
  if(!uname)return;
  try{
    if(window._rPost){await window._rPost('/api/profile/update',{username:uname});}
    document.getElementById('sov-uname').textContent=uname;
    document.getElementById('sov-avatar').textContent=uname.slice(0,2).toUpperCase();
    if(window._me)window._me.username=uname;
    document.getElementById('nav-user').textContent=uname.toUpperCase();

    const msg=document.getElementById('sov-save-msg');msg.style.display='block';setTimeout(()=>msg.style.display='none',2500);
  }catch(e){console.warn('[profile]',e);}
}

// ── ADMIN SUB-TABS ──
function admTab(id){
  ['apps','crm','status','users'].forEach(s=>{
    const el=document.getElementById('adm-sub-'+s);
    if(el)el.style.display=s===id?'flex':'none';
  });
  document.querySelectorAll('.adm-sub').forEach(b=>{
    const isAct=b.dataset.adm===id;
    b.classList.toggle('act',isAct);
    b.style.borderBottom=isAct?'2px solid var(--orange)':'none';
  });
  if(id==='status'&&window._loadSysStatus)window._loadSysStatus();
  if(id==='users'&&window._loadAdminUsers)window._loadAdminUsers();
  if(id==='crm'&&window._loadCrmRequests)window._loadCrmRequests();
}

// ── SIGN OUT ──
function doLogout(){if(window._logout)window._logout();}

// ── KEY SHORTCUTS ──
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;

  if(e.key==='F5'){e.preventDefault();if(window._loadAll)window._loadAll();}

});


// ── OPEX CALENDAR ────────────────────────────────────────────────────────────
function generateOpex(months){
  months=months||3;
  const events=[];
  const now=new Date();now.setHours(0,0,0,0);
  const QUARTERLY=[2,5,8,11]; // Mar, Jun, Sep, Dec (0-indexed)
  for(let m=0;m<months;m++){
    const base=new Date(now.getFullYear(),now.getMonth()+m,1);
    const yr=base.getFullYear();const mo=base.getMonth();
    const fridays=[];
    for(let day=1;day<=31;day++){
      const d=new Date(yr,mo,day);
      if(d.getMonth()!==mo)break;
      if(d.getDay()===5)fridays.push(d);
    }
    if(!fridays.length)continue;
    const monthlyOpex=fridays[2];
    const isQ=QUARTERLY.includes(mo);
    if(monthlyOpex&&monthlyOpex>=now){
      const tags=isQ?['QUARTERLY','MONTHLY','0DTE']:['MONTHLY','0DTE'];
      events.push({date:monthlyOpex.toISOString().slice(0,10),d:monthlyOpex,tags,type:isQ?'q':'m'});
    }
    fridays.forEach(fri=>{
      if(monthlyOpex&&fri.getTime()===monthlyOpex.getTime())return;
      if(fri<now)return;
      events.push({date:fri.toISOString().slice(0,10),d:fri,tags:['WEEKLY','0DTE'],type:'w'});
    });
  }
  events.sort((a,b)=>a.date.localeCompare(b.date));
  return events.slice(0,20);
}
function renderOpex(){
  const el=document.getElementById('opex-body');if(!el)return;
  const events=generateOpex(3);
  const todayStr=new Date().toISOString().slice(0,10);
  if(!events.length){el.innerHTML='<div class="loading-msg">No upcoming OPEX</div>';return;}
  const TAG_CLS={QUARTERLY:'q',MONTHLY:'m',WEEKLY:'w','0DTE':'z'};
  el.innerHTML=events.map(e=>{
    const isToday=e.date===todayStr;
    const label=e.d.toLocaleDateString('en-US',{month:'short',day:'numeric',weekday:'short'});
    const daysAway=Math.round((e.d-new Date())/(86400000));
    const dayLabel=daysAway===0?'TODAY':daysAway===1?'TMW':daysAway+'d';
    const tags=e.tags.map(t=>`<span class="opex-tag ${TAG_CLS[t]||'w'}">${t}</span>`).join('');
    return`<div class="opex-row${isToday?' opex-today':''}"><span class="opex-date">${label}</span><span style="flex:1;"></span><span style="font-size:9px;color:${isToday?'var(--cyan)':'var(--text3)'};margin-right:4px;">${dayLabel}</span>${tags}</div>`;
  }).join('');
}

// ── PANEL SPLITTERS ───────────────────────────────────────────────────────────
const _sp=(function(){
  const LS_KEY='zr-sp';
  let _drag=null;
  let _sizes={};
  function _save(){try{localStorage.setItem(LS_KEY,JSON.stringify(_sizes));}catch{}}
  function _load(){try{_sizes=JSON.parse(localStorage.getItem(LS_KEY)||'{}');}catch{}}
  function _restore(){
    Object.entries(_sizes).forEach(([id,sz])=>{
      const el=document.getElementById(id);
      if(el)el.style.flex='0 0 '+sz+'px';
    });
  }
  function init(){
    _load();_restore();
    document.addEventListener('mousedown',e=>{
      const el=e.target;
      const isV=el.classList.contains('splitter-v');
      const isH=el.classList.contains('splitter-h');
      if(!isV&&!isH)return;
      e.preventDefault();
      const prev=el.previousElementSibling;
      if(!prev)return;
      const rect=prev.getBoundingClientRect();
      _drag={el,isV,prev,id:prev.id,start:isV?e.clientX:e.clientY,startSz:isV?rect.width:rect.height};
      el.classList.add('sp-active');
      document.body.style.cursor=isV?'col-resize':'row-resize';
      document.body.style.userSelect='none';
    });
    document.addEventListener('mousemove',e=>{
      if(!_drag)return;
      const delta=((_drag.isV?e.clientX:e.clientY)-_drag.start);
      const minSz=parseInt(_drag.prev.dataset.spMin||(_drag.isV?'120':'60'),10);
      const newSz=Math.max(minSz,_drag.startSz+delta);
      _drag.prev.style.flex='0 0 '+newSz+'px';
    });
    document.addEventListener('mouseup',e=>{
      if(!_drag)return;
      if(_drag.id){
        const rect=_drag.prev.getBoundingClientRect();
        _sizes[_drag.id]=_drag.isV?rect.width:rect.height;
        _save();
      }
      _drag.el.classList.remove('sp-active');
      document.body.style.cursor='';
      document.body.style.userSelect='';
      _drag=null;
    });
  }
  return{init};
})();

// initialise both immediately
renderOpex();
_sp.init();

// ── ACTION BAR ────────────────────────────────────────────────────

let _actOpen = null;

function _actToggle(id) {
  event.stopPropagation();
  const menu = document.getElementById('act-menu-' + id);
  if (!menu) return;
  const isOpen = menu.classList.contains('open');
  _actClose();
  if (!isOpen) { menu.classList.add('open'); _actOpen = id; }
}
function _actClose() {
  document.querySelectorAll('.act-menu.open').forEach(m => m.classList.remove('open'));
  _actOpen = null;
}
document.addEventListener('click', e => {
  if (!e.target.closest('.act-btn')) _actClose();
});

function _actRefresh() {
  _actClose();
  if (window._loadAll) window._loadAll();
}
function _actLogout()     { _actClose(); if(window._logout) window._logout(); }
function _actPrint()      { _actClose(); window.print(); }
function _actCopyURL()    { _actClose(); navigator.clipboard?.writeText(location.href).catch(()=>{}); }

function downloadDemoFile(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function _actExportCSV(){
 _actClose();
 const rows=[['Symbol','Price','Change','Change%','Source'],...(window._demoQuotes||[]).map(q=>[q.symbol,q.price,q.change,q.changePercent,'SIMULATED'])];
 downloadDemoFile('watchlist.csv',rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'),'text/csv;charset=utf-8');
}
function _actExportJSON(){
 _actClose();
 downloadDemoFile('quotes.json',JSON.stringify(window._demoQuotes||[],null,2),'application/json');
}
