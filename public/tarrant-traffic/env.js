/* Env: weather presets and live observation, events and their traffic surge, road closures. Data only. */
(function(G){'use strict';
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const W0={kind:'clear',wet:0,rain:0,fog:0,ice:0,cloud:.1,wind:.15,grip:1};
const PRE={clear:{},cloudy:{cloud:.85},rain:{wet:.8,rain:.5,cloud:.9,wind:.3,grip:.7},storm:{wet:1,rain:1,fog:.15,cloud:1,wind:.8,grip:.55},
 fog:{wet:.2,fog:.8,cloud:.6,wind:.05,grip:.92},ice:{wet:.4,ice:.8,cloud:.9,wind:.3,grip:.25}};
const preset=n=>({...W0,...PRE[n],kind:PRE[n]?n:'clear'});
/* ---- api.weather.gov observation -> W ---- */
const STN=[['KFTW','Meacham'],['KAFW','Alliance'],['KDFW','DFW Airport']];
const val=q=>q&&typeof q.value==='number'?q.value:null;
const CLOUD={CLR:0,SKC:0,FEW:.2,SCT:.45,BKN:.75,OVC:1,VV:1};
/* properties of one observation -> W, or null when it says nothing about the sky */
function map(p){
 const text=(p.textDescription||'').trim(),t=text.toLowerCase(),wx=p.presentWeather||[];
 const tc=val(p.temperature),vis=val(p.visibility),wk=val(p.windSpeed),gu=val(p.windGust),layers=p.cloudLayers||[];
 if(!text&&!wx.length&&!layers.length&&vis===null)return null;
 const has=re=>re.test(t)||wx.some(w=>re.test([w.modifier,w.weather,w.rawString].join(' ').toLowerCase()));
 const thunder=has(/thunder|squall|tornado|\bts/),freezing=has(/freezing|ice pellet|ice_pellet|sleet|\bfz/),snow=has(/snow|ice crystal/),
  drizzle=has(/drizzle/),rainy=drizzle||has(/\brain|shower|unknown precip|unknown|hail/);
 const heavy=/heavy/.test(t)||wx.some(w=>w.intensity==='heavy'),light=/light/.test(t)||wx.some(w=>w.intensity==='light');
 let cloud=Math.max(0,...layers.map(c=>CLOUD[c.amount]??0));
 if(!layers.length)cloud=/mostly cloudy/.test(t)?.75:/partly cloudy/.test(t)?.45:/overcast|cloudy|obscured/.test(t)?.95:/mostly clear/.test(t)?.2:0;
 const wind=clamp(Math.max(wk||0,(gu||0)*.8)/60); // km/h
 let rain=rainy||thunder?(heavy?.85:light?.3:drizzle?.2:.55):0;if(thunder&&/rain/.test(t))rain=Math.max(rain,heavy?1:.7);
 const last=val(p.precipitationLastHour);if(last>4&&rain)rain=Math.max(rain,clamp(last/10,.5,1));
 let wet=rain?clamp(.45+rain*.6):last>0?.35:0;
 const fog=vis!==null&&vis<10000?clamp(Math.log(10000/Math.max(vis,120))/Math.log(10000/120)):0;
 const precip=rain>0||snow||freezing;
 const ice=freezing?.9:tc!==null&&tc<=1&&precip?(snow&&!rain?.6:.8):tc!==null&&tc<=-1&&wet?.6:0;
 if(snow||freezing)wet=Math.max(wet,.4);
 const storm=thunder&&rain>0||rain>=.85;
 const kind=ice?'ice':storm?'storm':rain?'rain':fog>=.35?'fog':cloud>=.6?'cloudy':'clear';
 let grip=1-.3*clamp(wet/.75)-(storm?.15:0);grip=Math.min(grip,1-.08*fog);if(ice)grip=Math.min(grip,1-.75*clamp(ice/.8));
 const r=v=>Math.round(v*100)/100;
 return{kind,wet:r(wet),rain:r(rain),fog:r(fog),ice:r(ice),cloud:r(cloud),wind:r(wind),grip:r(Math.max(.25,grip))};
}
const label=(p,name)=>{const tc=val(p.temperature),d=(p.textDescription||'Weather').trim();
 return d.charAt(0)+d.slice(1).toLowerCase()+(tc===null?'':', '+Math.round(tc*9/5+32)+'°F')+' at '+name};
const KEY='tt.env.v1',TIMEOUT=6000,FRESH=3e5,STALE=108e5,KEEP=216e5;
let mem=null,busy=null;
const store={get(){try{const c=JSON.parse(G.localStorage.getItem(KEY));return c&&c.W&&c.obs?c:null}catch(e){return null}},
 set(c){try{G.localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}}};
const out=(c,source)=>({W:{...c.W},label:c.label,ageMin:Math.max(0,Math.round((Date.now()-c.obs)/6e4)),source});
/* one plain GET without custom headers, so no preflight; never rejects */
async function get(url,ms){const a=typeof AbortController!=='undefined'?new AbortController():null;let tm;
 try{const f=(async()=>{const r=await A.fetch(url,a?{signal:a.signal}:{});return r.ok?await r.json():null})();
  return await Promise.race([f,new Promise(res=>{tm=setTimeout(()=>{a&&a.abort();res(null)},ms)})])}
 catch(e){return null}finally{clearTimeout(tm)}}
async function observe(){const end=Date.now()+A.timeout;
 for(let i=0;i<STN.length;i++){const left=end-Date.now();if(left<50)break;
  const j=await get(`https://api.weather.gov/stations/${STN[i][0]}/observations/latest`,Math.min(left,Math.max(left/(STN.length-i),3000)));
  try{const p=j&&j.properties;if(!p)continue;const obs=Date.parse(p.timestamp);if(!(Date.now()-obs<STALE))continue;
   const W=map(p);if(W)return{W,label:label(p,STN[i][1]),obs,got:Date.now(),station:STN[i][0]}}catch(e){}}
 return null}
function live(){if(mem&&Date.now()-mem.got<FRESH)return Promise.resolve(out(mem,'live'));
 return busy||(busy=(async()=>{let c=null;try{c=await observe()}catch(e){}
  if(c){mem=c;store.set(c);return out(c,'live')}
  const o=mem||store.get();if(o&&Date.now()-o.obs<KEEP)return out(o,'cached');
  return{W:preset('clear'),label:'Clear (no live weather)',ageMin:0,source:'default'}})().finally(()=>{busy=null}))}
/* ---- events ---- */
let EV=[],CL=[];
const project=(lon,lat)=>G.World&&G.World.project?G.World.project(lon,lat):[(lon+97.28)*Math.cos(32.75*Math.PI/180)*111320,(lat-32.87)*110900];
function set(events,closures){if(events)EV=(events.events||events).map(e=>{const[x,y]=project(e.lon,e.lat);return{...e,x:Math.round(x),y:Math.round(y)}});upcoming.clear();if(closures)CL=closures.closures||closures}
const load=(base='')=>Promise.all(['events','closures'].map(n=>get(base+'w/'+n+'.json',TIMEOUT))).then(([e,c])=>{set(e,c);return A});
/* event with start/end of its session on `date`, or of its next listed one; for surge and the menu */
const upcoming=new Map();
function event(id,date){const k=id+'|'+(date?ymd(date):'');let v=upcoming.get(k);if(v!==undefined)return v;const e=EV.find(q=>q.id===id);
 if(e){const d=ymd(date||new Date()),n=(e.dates||[]).find(q=>(q.to||q.date)>=d),q=session(e,d)||n&&session(e,n.date);v={...e,session:q||null,...(q&&{start:q.start,end:q.end})}}
 v=v||null;upcoming.set(k,v);return v}
const ymd=d=>typeof d==='string'?d.slice(0,10):`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/* the session on a date: listed date, or for type 'typical' a weekly rule; {date,start,end} or null */
function session(e,date){const d=ymd(date),hit=(e.dates||[]).find(q=>q.date===d||q.date<d&&q.to>=d);
 if(hit)return{date:d,start:hit.start||e.start,end:hit.end||(hit.start?addMin(hit.start,e.durMin):e.end)};
 const t=e.typical;if(t){const x=new Date(d+'T12:00:00');if(t.dow.includes(x.getDay())&&t.months.includes(x.getMonth()+1))return{date:d,start:e.start,end:e.end}}
 return null}
const mins=s=>{const[h,m]=s.split(':');return+h*60+ +m};
const addMin=(s,m)=>{const t=(mins(s)+m)%1440;return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const today=(date=new Date())=>EV.flatMap(e=>{const s=session(e,date);return s?[{...e,session:s,start:s.start,end:s.end}]:[]});
/* ---- surge ---- */
const roadPts=new Map();
/* [x,y,dirx,diry] at s metres of a World road (samples 10 m apart, dm deltas) or of a supplied [[x,y],...] / {pts} */
function at(road,s){
 const given=typeof road==='string'?null:road&&(road.pts||road);
 if(given&&Array.isArray(given)&&given.length>1){let d=0;for(let i=1;i<given.length;i++){const a=given[i-1],b=given[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
   if(d+l>=s||i===given.length-1){const f=clamp((s-d)/l);return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(b[0]-a[0])/l,(b[1]-a[1])/l]}d+=l}}
 const id=typeof road==='string'?road:road&&road.id,r=G.World&&G.World.roads&&G.World.roads[id]||(road&&road.c?road:null);if(!r)return null;
 let p=roadPts.get(r.c);if(!p){const c=r.c,n=c.length/3;p=new Float64Array(n*2);let x=0,y=0;for(let i=0;i<n;i++){p[i*2]=(x+=c[i*3])/10;p[i*2+1]=(y+=c[i*3+1])/10}roadPts.set(r.c,p)}
 const n=p.length/2,k=clamp(s/10,0,n-1.001),i=k|0,f=k-i,dx=p[i*2+2]-p[i*2],dy=p[i*2+3]-p[i*2+1],l=Math.hypot(dx,dy)||1;
 return[p[i*2]+dx*f,p[i*2+1]+dy*f,dx/l,dy/l]}
const tri=(t,a,b,c)=>t<=a||t>=c?0:t<b?(t-a)/(b-a):(c-t)/(c-b);
/* multiplier 1..2.6 on traffic flow. clock: seconds after midnight. The event is taken to run today. */
/* eventId: an id (next session from today) or an object from event()/today() */
function surge(road,s,clock,eventId){const e=eventId&&(typeof eventId==='object'?eventId:event(eventId));if(!e)return 1;const q=at(road,s);if(!q)return 1;
 const dx=e.x-q[0],dy=e.y-q[1],d=Math.hypot(dx,dy);if(d>25000)return 1;
 const R=e.reach||7000,near=d<900?1:Math.exp(-(d-900)/R),amp=clamp(.45*Math.log10(Math.max(1,e.crowd.n)/1000)+.15*(e.crowd.n>0),0,1)*1.6;
 let m=(clock/60)%1440;const t0=mins(e.start),t1=t0+((mins(e.end)-t0+1440)%1440);if(m<t0-720)m+=1440;else if(m>t0+720)m-=1440;
 const p=e.profile,into=tri(m,t0-p.inFrom,t0-p.inPeak,t0+p.inTo),away=tri(m,t1-p.outFrom,t1+p.outPeak,t1+p.outTo);
 const c=d<1?0:(dx*q[2]+dy*q[3])/d,close=clamp(1-d/900); // close to the gate both directions clog
 const dir=v=>Math.max(close,.15+.85*Math.max(0,v));
 return clamp(1+amp*near*Math.max(into*dir(c),away*dir(-c)),1,2.6)}
const closures=()=>CL;
const A={preset,live,now:()=>live().then(r=>r.W),load,set,events:()=>EV,event,today,session,surge,closures,
 fetch:(u,o)=>fetch(u,o),timeout:TIMEOUT,_:{map,label,at,reset(){mem=null;busy=null}}};
G.Env=A;if(typeof module!=='undefined'&&module.exports)module.exports=A;
})(typeof window!=='undefined'?window:globalThis);
