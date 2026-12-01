// Local synthetic fixtures only. No network requests or real credentials.
import {getMockExpirations,getMockChain} from './terminal/options/options-mock.js';
const hash=s=>[...String(s)].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,17);
const round=x=>Math.round(x*100)/100;
const base={'^GSPC':6000,SPY:600,QQQ:520,'^DJI':43000,'^RUT':2200,'^VIX':18,'DX-Y.NYB':102,'BTC-USD':72000,'GC=F':2600,'CL=F':75,'^IRX':4.1,'^FVX':4.2,'^TNX':4.3,'^TYX':4.5};
export function quote(symbol){const h=hash(symbol),price=base[symbol]??round(30+h%500+(h%100)/100),changePercent=round((h%801-400)/100),change=round(price*changePercent/100),volume=100000+h%15000000;return {symbol,name:symbol,price,last:price,change,changePercent,previousClose:round(price-change),open:round(price-change/2),high:round(price*1.015),low:round(price*.985),volume,avgVolume:Math.floor(volume*.8),volRatio:1.25,source:'SIMULATED',provider:'demo'};}
export function candles(symbol,interval='1m'){const price=quote(symbol).price,step=({'1m':60000,'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'1d':86400000,'1D':86400000}[interval]||60000),end=Math.floor(Date.now()/step)*step;return Array.from({length:240},(_,i)=>{const o=round(price*(.97+.00012*i+.004*Math.sin(i*.32+hash(symbol)%8))),c=round(o*(1+.0015*Math.sin(i*2.1))),h=round(Math.max(o,c)*1.001),l=round(Math.min(o,c)*.999);return {t:end-(239-i)*step,o,h,l,c,v:100+hash(symbol+i)%9000};});}
const news=[{title:'Demo: market dashboard shows mixed sector performance',description:'Synthetic example article for testing the news layout.',source:'Demo news',publishedAt:new Date().toISOString(),url:''},{title:'Demo: volatility and earnings calendar scenarios',description:'Illustrative content only; not a report of actual events.',source:'Demo news',publishedAt:new Date().toISOString(),url:''}];
export class ApiError extends Error{constructor(message,status=0){super(message);this.status=status;}}
export async function railwayGet(_,path,params={}){const u=new URL(path,'https://demo.invalid');for(const [k,v] of Object.entries(params))if(v!=null)u.searchParams.set(k,String(v));const q=u.searchParams,s=q.get('symbol')||'SPY';switch(u.pathname){
case '/api/me':return {username:'Demo',status:'approved',role:'member'};
case '/api/quotes':case '/api/market/quotes':return {quotes:(q.get('symbols')||s).split(',').filter(Boolean).map(quote),provider:'demo',timestamp:Date.now()};
case '/api/chart/candles':return {candles:candles(s,q.get('interval')||q.get('tf')||'1m'),provider:'demo'};
case '/api/market/movers':{const a=['NVDA','AAPL','MSFT','AMD','META','AMZN','GOOGL','TSLA','SPY','QQQ'].map(quote).sort((a,b)=>b.changePercent-a.changePercent);return {gainers:a.filter(x=>x.changePercent>=0),losers:a.filter(x=>x.changePercent<0).reverse(),actives:a,unusual:a,provider:'demo'};}
case '/api/market/sectors':return {sectors:['Technology','Energy','Financials','Health Care','Industrials','Consumer Staples','Utilities'].map((sector,i)=>({...quote(['XLK','XLE','XLF','XLV','XLI','XLP','XLU'][i]),sector,etf:['XLK','XLE','XLF','XLV','XLI','XLP','XLU'][i]})),provider:'demo'};
case '/api/news':case '/api/valuator/news':return {articles:news,_meta:{source:'demo'}};
case '/api/options/expirations':return getMockExpirations(s);
case '/api/options/chain':return getMockChain(s,q.get('expiry')||getMockExpirations(s).expirations[0]);
case '/api/dashboard/newsletter':return [];
default:throw new ApiError('This integration is unavailable in the standalone demo.',403);}}
export async function railwayPost(){throw new ApiError('Remote writes are disabled in this demo.',403);}
export const railwayDelete=railwayPost;