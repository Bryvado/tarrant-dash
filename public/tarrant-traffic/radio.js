/* The Porch, AM 1745: a tiny fictional Tarrant County station. Stitched pre-rendered clips, captions, no external requests. */
(function(G){'use strict';
const KEY='tt.radio.v1',STAGE=[0,4,12,24,40,60],
 HEAT={hit:2,wreck:3,totaled:3,speed:1,red:1,near:1,horn:.3,arrive:1,late:0,jam:0},
 TYPE={hit:'wreck',wreck:'wreck',totaled:'wreck',speeding:'speed',speed:'speed',ranred:'red',red:'red',nearmiss:'near',near:'near',horn:'horn',rage:'horn',arrive:'arrive',enter:'arrive',late:'late',bus:'late',late_bus:'late',jam:'jam'},
 SERIAL={norm:1,bettina:1,farm:1,c1:1,c2:1,c3:1,c4:1,c5:1};
let M=null,ctx=null,outN=null,base='s/radio/',want=null,enabled=true,now=0,next=25,last=-999,cur=null,started=false,night=false,rnd=Math.random;
let S={heat:0,at:{},heard:{}},queue=[],cool={},honks=[],goatUntil=-1,seenWx=null,seenEv=null,road=null,token=0;
const packs={},bufs=new Map(),timers=new Set();
try{S=Object.assign(S,JSON.parse(G.localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{G.localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const stage=()=>STAGE.filter(h=>S.heat>=h).length-1;
const pick=a=>a[rnd()*a.length|0];
const roadSlug=r=>r&&M.roads[M.ids[r]||r];
const near5=(v,list)=>list.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
/* a script entry + slot values -> [{who,text,clips:[[key,gapBefore]]}] or null if a slot has no clip */
function build(entry,v={}){
 const out=[];let prev=null;
 for(const parts of entry){
  const owner=(parts.find(p=>p[0]!=='{')||'rusty').split('/')[0];let t=null;
  const add=(who,key,gap)=>{if(!M.clips[key])return false;if(!t||t.who!==who){t={who,text:'',clips:[]};out.push(t);gap=prev?Math.max(gap,.35):0}
   t.clips.push([key,gap]);t.text+=(t.text?' ':'')+M.clips[key].t;prev=key;return true};
  for(const p of parts){
   if(p[0]!=='{'){if(!add(owner,p,.12))return null}
   else if(p==='{road}'){const s=roadSlug(v.road),who=owner==='opal'?'opal':'rusty';if(!s||!add(who,who+'/road/'+s,.05))return null}
   else if(p==='{place}'){const s=M.places[v.place];if(!s||!add('dot','dot/place/'+s,.05))return null}
   else if(p==='{mph}'){if(!(v.mph>0)||!add('rusty','rusty/mph/'+Math.min(120,Math.max(20,Math.round(v.mph/5)*5)),.05))return null}
   else if(p==='{mins}'){if(!(v.mins>0)||!add('rusty','rusty/mins/'+near5(v.mins,[5,10,15,20,30,45]),.05))return null}
   else if(p==='{digits}'){const d=String(v.digits||Array.from({length:4},()=>rnd()*10|0).join('')).replace(/\D/g,'');v.digits=d;
    for(let i=0;i<d.length;i++)if(!add('opal','opal/digit/'+d[i],i?.32:.6))return null}
   else return null}
 }
 return out.length?out:null}
/* next entry of a group that can be filled: serial groups in order (running stories), others least recently heard */
function compose(g,v){
 const L=M&&M.groups[g];if(!L)return null;const n=L.length;let order;
 if(SERIAL[g]){const i=S.at[g]||0;order=L.map((_,k)=>(i+k)%n)}
 else{const h=S.heard[g]||[];order=L.map((_,k)=>k).sort((a,b)=>h.indexOf(a)-h.indexOf(b)||rnd()-.5)}
 for(const i of order){const turns=build(L[i],Object.assign({},v));if(turns)return{group:g,i,turns}}
 return null}
function used(it){const g=it.group;S.at[g]=it.i+1;const h=(S.heard[g]||[]).filter(k=>k!==it.i);h.push(it.i);S.heard[g]=h;if(g==='farm'||g==='c4')goatUntil=now+90;save()}
/* ---- audio ---- */
const dest=()=>typeof outN==='function'?outN():outN;
function loadPack(n){return packs[n]||(packs[n]=G.fetch(base+n+'.json').then(r=>r.json()).catch(()=>{delete packs[n];return null}))}
async function buffer(k){let b=bufs.get(k);if(b)return b;const p=await loadPack(M.clips[k].p);if(!p||!p[k])return null;
 const u=Uint8Array.from(G.atob(p[k]),c=>c.charCodeAt(0));b=await new Promise(res=>ctx.decodeAudioData(u.buffer,res,()=>res(null)));
 if(b){bufs.set(k,b);if(bufs.size>60)bufs.delete(bufs.keys().next().value)}return b}
let noise=null;
function noiseSrc(){if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;return s}
function chain(){const inp=ctx.createGain(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=260;lp.type='lowpass';lp.frequency.value=3600;inp.connect(hp);hp.connect(lp);lp.connect(dest());return inp}
function tone(c,f,t,len,vol){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(c.bus);o.start(t);o.stop(t+len+.02);c.src.push(o)}
function hiss(c,t0,t1){const s=noiseSrc(),g=ctx.createGain();g.gain.value=.006;s.connect(g);g.connect(c.bus);s.start(t0);s.stop(t1);c.src.push(s)}
/* Rusty's "helicopter": filtered noise chopped 11 times a second. It sometimes cuts out mid sentence with a click. */
function rotor(c,t0,t1,cut){const s=noiseSrc(),f=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),d=ctx.createGain(),end=cut?t0+(t1-t0)*.55:t1;
 f.type='lowpass';f.frequency.value=420;g.gain.value=.09;lfo.type='sawtooth';lfo.frequency.value=11;d.gain.value=.08;lfo.connect(d);d.connect(g.gain);s.connect(f);f.connect(g);g.connect(c.bus);
 s.start(t0);lfo.start(t0);s.stop(end);lfo.stop(end);c.src.push(s,lfo);if(cut)tone(c,1400,end,.03,.08)}
const later=(fn,s)=>{const id=setTimeout(()=>{timers.delete(id);fn()},Math.max(0,s*1000));timers.add(id)};
function halt(){token++;for(const t of timers)clearTimeout(t);timers.clear();if(cur){for(const s of cur.src)try{s.stop()}catch(e){}try{cur.bus&&cur.bus.disconnect()}catch(e){}const c=cur;cur=null;c.started&&A.onend&&A.onend()}}
const caption=t=>{if(typeof A.online==='function')A.online(t.text,M.names[t.who])};
async function speak(it){
 halt();const me=token,c=cur={src:[],bus:null,group:it.group,started:false};used(it);last=now;next=now+120+rnd()*120;
 const audio=ctx&&outN&&ctx.state!=='closed'&&ctx.state!=='suspended';
 let got=null;if(audio){try{got=await Promise.all(it.turns.map(t=>Promise.all(t.clips.map(([k])=>buffer(k)))))}catch(e){got=null}}
 if(me!==token)return;c.started=true;
 if(!got||got.some(a=>a.some(b=>!b))){let at=0;for(const t of it.turns){later(()=>caption(t),at);at+=t.clips.reduce((a,[k,g])=>a+g+(M.clips[k].d||M.clips[k].t.length*.065),0)+.2}later(()=>{halt()},at+1);return}
 c.bus=chain();const t0=ctx.currentTime+.05;let t=t0;
 if(it.group==='id'||rnd()<.12){[523,659,587].forEach((f,i)=>tone(c,f,t+i*.16,.3,.06));t+=.75}
 if(it.group.startsWith('num')){tone(c,880,t,.25,.05);tone(c,660,t+.35,.4,.05);t+=1.1}
 it.turns.forEach((turn,i)=>{later(()=>caption(turn),t-ctx.currentTime);const a=t;
  turn.clips.forEach(([,gap],j)=>{const s=ctx.createBufferSource();s.buffer=got[i][j];s.connect(c.bus);t+=gap;s.start(t);t+=s.buffer.duration;c.src.push(s)});
  if(turn.who==='rusty'&&it.group!=='c5')rotor(c,a,t,it.group==='dj'||rnd()<.15)});
 hiss(c,t0,t+.25);later(()=>{halt()},t-ctx.currentTime+.4)}
function say(g,v){if(!enabled||!M)return false;const it=compose(g,v);if(!it)return false;speak(it);return true}
/* ---- game facts ---- */
function fact(f){
 const type=f&&TYPE[f.type];if(!type)return;
 if(f.road)road=f.road;
 if(type==='horn'){honks=honks.filter(t=>now-t<5);honks.push(now);
  if(honks.length>=2&&now<goatUntil){goatUntil=-1;honks=[];queue.unshift({type:'honk2',f,t:now,soon:now+3});return}}
 if(now<(cool[type]||0))return;cool[type]=now+(type==='horn'?600:240);
 S.heat+=HEAT[type]||0;save();
 if(type==="horn"&&rnd()<.7)return;
 if((cool.n||(cool.n={}))[type]&&rnd()<.5)return;cool.n[type]=1;
 queue.push({type,f:Object.assign({},f,{road:f.road||road}),t:now,soon:now+8+rnd()*20});if(queue.length>3)queue.shift()}
const WX={clear:'wx_clear',cloudy:'wx_cloudy',rain:'wx_rain',storm:'wx_storm',fog:'wx_fog',ice:'wx_ice'};
const evGroup=e=>{const id=e&&(typeof e==='string'?e:e.id);return id?'ev_'+(/_fb$/.test(id)?'football':id):null};
function choose(st){
 const wx=st.weather&&(st.weather.kind||st.weather),eg=evGroup(st.event),v={road,digits:null};
 if(!started){started=true;return say('id',v)}
 if(eg&&eg!==seenEv&&say(eg,v)){seenEv=eg;return true}
 if(WX[wx]&&wx!==seenWx&&say(WX[wx],v)){seenWx=wx;return true}
 const s=stage();if(s>0&&rnd()<.12+.07*s){if(say('c'+(1+(rnd()<.7?s-1:rnd()*s|0)),v))return true}
 if(night&&rnd()<.35){if(rnd()<.15&&say('sil',v))return true;if(rnd()<.1&&say('late_night',v))return true;return say(road&&rnd()<.3?'numroad':'num',v)||say('num',v)}
 const bag=[['traffic',road?3:0],['dj',3],['psa',1.5],['news',1.5],['ad',2],['farm',1.5],['norm',1.5],['bettina',1],['id',.7],['num',night?0:.15],[eg,eg?.7:0],[WX[wx],WX[wx]?.6:0]];
 let r=rnd()*bag.reduce((a,b)=>a+b[1],0);for(const[g,w]of bag){r-=w;if(r<0&&w)return say(g,v)||say('dj',v)}return say('dj',v)}
function tick(dt,st={}){
 now+=dt;if(!enabled||!M)return;if(st.road)road=st.road;night=st.when===2;
 if(cur||st.speech)return;
 queue=queue.filter(q=>now-q.t<150);
 const q=queue[0];
 if(q&&now>=q.soon&&(now-last>60||q.type==='honk2')){queue.shift();
  const v=q.f,g=q.type;let ok=false;
  if(g==='speed'&&rnd()<(night?.6:.15))ok=say('numspeed',{road:v.road,digits:Math.round(v.mph||0)||null});
  if(!ok)say(g,v);return}
 if(now>=next){if(!choose(st))next=now+60}}
/* Story.radio() item */
function play(item){
 if(!enabled||!M||!item)return false;const f=typeof item.fact==='object'&&item.fact||{},v={road:item.road||f.road||road,place:item.place||f.place,mph:item.mph||f.mph,mins:item.mins||f.mins,digits:item.digits};
 if(item.road)road=item.road;
 if(item.type==='silence'){next=Math.max(next,now+150);return true}
 const ft=TYPE[f.type||item.fact];
 const opts=[item.key,ft,...({traffic:['traffic'],news:['news'],caller:stage()>0&&rnd()<.5?['c'+stage(),'norm','bettina']:[pick(['norm','bettina','farm'])],psa:['psa'],dj:[pick(['dj','dj','id','ad','farm'])],number:v.road&&rnd()<.5?['numroad','num']:['num']}[item.type]||[])];
 for(const g of opts)if(g&&say(g,v))return true;return false}
function setOn(a,d){if(a==='fact')return fact(d);enabled=!!a;if(!enabled){halt();queue=[]}else next=Math.max(next,now+15)}
function setManifest(m){M=m}
const A={init(o={}){ctx=o.ctx||null;outN=o.out||null;if(o.base!=null)base=o.base;
  return want||(want=G.fetch(base+'manifest.json').then(r=>r.json()).then(m=>{M=m;return true}).catch(()=>{want=null;return false}))},
 play,fact,tick,on:setOn,online:null,onend:null,
 get playing(){return!!cur},get stage(){return M?stage():0},
 reset(){S={heat:0,at:{},heard:{}};save()},
 _:{build,compose,set:setManifest,state:()=>S,seed(f){rnd=f},queue:()=>queue}};
G.Radio=A;if(typeof module!=='undefined'&&module.exports)module.exports=A;
})(typeof window!=='undefined'?window:globalThis);
