/* Score: adaptive original score for Tarrant Traffic. One global, no dependencies.
   Pre-rendered phrases (8 or 4 bars at 72 bpm, with their natural tails) are chosen, layered and
   joined on the AudioContext clock; melodies are played live from sampled notes. */
var Score=(function(){
'use strict';
const BEAT=60/72,BAR=4*BEAT,U=BEAT/8,PRE=.05,PH=8*BAR;
const LAYERS=['pad','bass','pul','lp','hp','mel','tex','cx'],OFF=-90;
const dB=x=>x<=-60?0:Math.pow(10,x/20),cl=(x,a,b)=>x<a?a:x>b?b:x;
const HAVE=new Set(('pad_w1 pad_w2 pad_t1 pad_t2 pad_d1 pad_r1 pad_c1 bas_w1 bas_w2 bas_r1 bas_t1 bas_t2 bas_d1 drv_t1 drv_t2 drv_d1 '+
 'pul_t1 pul_t2 seq_t1 seq_t2 seq_d1 seq_w1 seq_r1 lp_tick lp_shk lp_foot lp_brush lp_mot hp_a hp_b hp_foot hp_cat hp_fill tx_day tx_night tx_dread tx_conf '+
 'cx_t2 cx_d1 sp_gtr sp_pno sp_str sp_plk sp_road sp_rail st_reveal st_relief st_threat st_arrest st_death st_escape').split(' '));
const TRIM={lp_tick:4,lp_foot:3.4,pul_t1:1.5,pul_t2:1.2}; // peak-limited files, dB
// ---------- harmony: four two-bar chords per phrase (bass, then the voices of the pad) ----------
const DOR=[2,4,5,7,9,11,0],AEO=[2,4,5,7,9,10,0],PHR=[2,3,5,7,9,10,0];
const H={
 w1:[[38,50,57,64,69],[31,55,59,62,69],[29,53,57,60,67],[36,52,55,62,67]],
 w2:[[34,50,57,62,65],[33,53,57,60,67],[36,52,55,62,67],[38,50,57,64,67]],
 t1:[[38,50,57,64,65],[34,50,57,64,65],[31,50,58,62,69],[33,52,57,62,64]],
 t2:[[38,50,57,64,65],[39,51,58,62,67],[38,50,57,62,65],[36,53,55,60,67]],
 d1:[[38,50,57,63,74],[38,50,56,63,74],[38,50,57,58,70],[38,50,51,57,69]],
 r1:[[34,50,53,60,65],[36,52,55,62,67],[38,50,57,62,67],[38,50,57,64,66]]};
function scale(pr,c){return pr==='w1'?DOR:pr==='t2'&&c===1?PHR:pr==='d1'?(c===1?[2,3,5,8,0]:PHR):pr==='r1'&&c===3?[2,4,6,7,9,11]:AEO;}
function snap(m,pr,c,strong){const s=scale(pr,c),ch=H[pr][c].map(x=>x%12);let b=m,bd=9;
 for(let d=0;d<4;d++)for(const g of [-1,1]){const p=((m+g*d)%12+12)%12;if(s.includes(p)&&d<bd){bd=d;b=m+g*d;}}
 if(strong){const p=b%12;if(!ch.includes(p)){for(const g of [-1,1])if(ch.includes(((b+g)%12+12)%12))return b+g;}}return b;}
// ---------- one cell (fifth up, on to the seventh, a sigh back to the fifth) and its eight motifs ----------
// [position in 32nds over two bars, semitones above D3]
const MOT=[
 [[0,0],[16,7],[32,10],[44,9],[48,7]],
 [[0,7],[16,0],[32,-3],[44,-2],[48,0]],
 [[0,7],[8,9],[16,10],[32,7],[48,0]],
 [[6,0],[12,7],[22,10],[28,9],[38,7],[54,3]],
 [[0,0],[8,7],[16,10],[32,0],[40,7],[48,10]],
 [[0,7],[16,14],[32,17],[44,15],[48,14]],
 [[0,0],[16,7],[32,13],[48,12]],
 [[0,12],[12,10],[24,7],[36,5],[44,3],[48,0]]];
// the long tune, eight bars; a new player hears two notes of it, and it grows by a note or two a drive
const LT=[[0,0],[16,7],[32,10],[44,9],[48,7],[64,5],[80,7],[96,3],[112,2],[128,0],[144,7],[160,12],[176,10],[184,9],[192,7],[208,5],[224,3],[232,2],[240,0]];
// ---------- regions: a point in (suspense, action, danger, emotion) and an arrangement ----------
// lv: pad bass pul lp hp mel tex cx in dB; u: urgency; lpf: tone; hint: only when the story names it
const R={
 explore:{p:[0,1,0,.3],lv:[-7,-15,OFF,OFF,OFF,-6,-12,OFF],pr:['w1','w2'],bs:'bas',mel:'gtr',u:0,lpf:16e3},
 odd:{p:[3,1,.1,-.1],lv:[-15,-25,-25,-20,OFF,-17,-8,OFF],pr:['t1','t2'],bs:'bas',pu:'pul',lp:['tick'],mel:'hint',tx:'dread',u:1,lpf:7e3},
 watched:{p:[5,2,.2,-.3],lv:[-11,-10,-9,-15,OFF,-4.5,-13,OFF],pr:['t1','t2'],bs:'bas',pu:'pul',lp:['tick'],mel:'mute',tx:'night',u:2,lpf:9e3},
 stop:{p:[6,1,.2,-.2],lv:[-10,-11,OFF,-26,OFF,-19,-15,OFF],pr:['t2','t1'],bs:'bas',lp:['tick'],mel:'hint',tx:'night',u:2,lpf:5e3,hint:1},
 imminent:{p:[8,3,.6,-.6],lv:[-9,-6,-8,-8,-17,-4,-7,-19],pr:['t2','d1'],bs:'bas',pu:'pul',lp:['foot','tick'],hp:['foot'],mel:'mute',tx:'dread',u:4,lpf:12e3},
 chase:{p:[7,9,.6,-.3],lv:[-15,-3.5,-6,-10,-2.5,-6,-24,-12],pr:['t1','t2'],bs:'drv',pu:'seq',lp:['shk'],hp:['a','b'],mel:'ost',tx:'night',u:5,lpf:18e3,fill:1},
 foot:{p:[8,8,.7,-.5],lv:[-17,-9,-15,-9,-4,-8,-14,-18],pr:['t2','d1'],bs:'bas',pu:'seq',lp:['foot'],hp:['foot'],mel:'frag',tx:'conf',u:5,lpf:18e3,hint:1},
 hide:{p:[10,1,.5,-.6],lv:[OFF,-15,OFF,OFF,OFF,-22,-15,OFF],pr:['d1'],bs:'bas',mel:'hide',tx:'conf',u:3,lpf:1100},
 captive:{p:[9,1,.5,-.8],lv:[-12,-19,OFF,OFF,OFF,-10,-10,OFF],pr:['d1'],pad:'pad_c1',bs:'bas',mel:'pfrag',tx:'conf',u:3,lpf:2600,hint:1},
 escape:{p:[9,6,.5,.2],lv:[-11,-9,-9,-13,-16,-5,-18,-13],pr:['t2','t1'],bs:'drv',pu:'seq',lp:['shk'],hp:['b'],mel:'rise',tx:'night',u:4,lpf:14e3,hint:1},
 trial:{p:[7,1,.1,-.3],lv:[-15,-21,OFF,-30,OFF,-6,-25,OFF],pr:['t1','t2'],bs:'bas',lp:['tick'],mel:'pno',tx:'conf',u:2,lpf:8e3,hint:1},
 catastrophe:{p:[10,10,1,-.8],lv:[-14,-3,-6,-10,-1.5,-10,-12,-3],pr:['d1','t2'],bs:'drv',pu:'seq',lp:['shk'],hp:['cat'],mel:'ost',tx:'dread',u:6,lpf:20e3,fill:1,holes:1},
 resolved:{p:[2,3,0,.8],lv:[-6,-9,-13,-13,OFF,-3.5,-22,OFF],pr:['r1','w1'],bs:'bas',pu:'seq',lp:['brush'],mel:'warm',tx:'day',u:1,lpf:16e3,hint:1},
 arrest:{p:[4,0,.1,-.7],lv:[-10,-17,OFF,OFF,OFF,-8,-20,OFF],pr:['t1'],bs:'bas',mel:'desc',tx:'conf',u:3,lpf:1700,hint:1},
 death:{p:[0,0,0,-1],lv:[OFF,OFF,OFF,OFF,OFF,OFF,OFF,OFF],pr:['d1'],u:9,lpf:9e3,hint:1}};
const RN=Object.keys(R);
// ---------- radio: instrumental tracks from the same material, each with a hook that scenes can quote ----------
const TR=[
 {n:'Caliche Road',h:[[0,7],[8,5],[16,3],[24,0],[40,7],[48,10]],s:[['w1','pad mel','','gtr'],['w1','pad bass lp mel','brush','gtr'],['w2','pad bass lp mel','brush','warm'],['w1','bass pul lp','brush'],['w2','pad bass lp mel','brush','gtr'],['r1','pad bass pul lp mel','brush','warm'],['w1','pad mel','','gtr']]},
 {n:'Mixmaster, 2 a.m.',h:[[0,0],[6,7],[12,10],[16,12],[28,10],[38,7],[48,5]],s:[['w1','pul',''],['w1','pul lp','mot'],['w1','pad bass pul lp','mot'],['t1','pad drv pul lp mel','mot','mute'],['t2','pad drv pul lp mel','mot','mute'],['r1','pad bass pul lp mel','mot','warm'],['w1','bass pul lp mel','mot','rise'],['r1','pad pul','']]},
 {n:'Stock Pond',h:[[0,12],[16,10],[24,7],[32,3],[48,2]],s:[['w2','mel','','pno'],['w2','pad mel','','pno'],['w1','pad bass mel','','pwarm'],['w2','pad bass lp mel','brush','pwarm'],['r1','pad bass lp mel','brush','warm'],['w1','pad mel','','pno']]},
 {n:'The Long Way Home',h:LT.slice(0,5),lock:1,s:[['w1','mel','','lt'],['w2','pad bass mel','','lt'],['r1','pad bass lp mel','brush','lt'],['w1','pad bass pul lp mel','brush','lt'],['r1','pad bass pul lp mel','brush','lt'],['r1','pad mel','','lt']]}];
const RLV={pad:-8,bass:-8,drv:-10,pul:-11,lp:-9,mel:-5};

let ctx,out,base='s/score/',ready=false,timer=0,rng=1,vol=.8,inten=.7,rvol=.7,evol=.7,paused=false,held=0,g0=0;
let bus,tone,rh,duck,eq,lim,dly,rbus,rgain,ebus,lay={},live=[],notes=[],S=null,W={},cur='explore',curT=-99,cand=null,candT=0,lastT=-1,off=true;
let ph={t0:0,pr:'w1',bar:-1,n:0,vr:0,rec:[]},next=0,pres={on:false,until:0},since=0,rad={want:false,on:false,tr:0,i:-1,gap:0,calm:0,yield:false,now:null},duckT=0,duckA=0,duckH=0,lastV=0,stale=0,hush=false,conn=false,deadT=-1,tick=0;
let swapT=0,mem={known:2,heard:-1,done:0},drove=0,grew=false;
const F={},off0={32:0,44:0};
function rand(){rng=rng+0x6D2B79F5|0;let t=Math.imul(rng^rng>>>15,1|rng);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const pick=a=>a[Math.floor(rand()*a.length)];
function remember(){try{localStorage.setItem('tt.score.v1',JSON.stringify(mem));}catch(e){}}
function grow(n){if(mem.known<LT.length){mem.known=Math.min(LT.length,mem.known+n);remember();}}
const grid=(t,d)=>g0+Math.ceil((t-g0)/d-1e-6)*d;
// ---------- files: fetched when wanted, compressed copy kept, decoded copy dropped when stale ----------
const r44=n=>/^(lp|hp)_/.test(n),rate=n=>/^lp/.test(n)?44100:/^(pad|bas|pul|seq|tx_[cd]|sp_[gsp][tn])/.test(n)?22050:32000; // dark material is decoded at a low rate to save memory
function dec(ab,rate){return new Promise((ok,no)=>{const go=(c,bad)=>{try{const p=c.decodeAudioData(ab.slice(0),ok,bad);if(p&&p.then)p.then(ok,bad);}catch(e){bad(e);}};
 const O=self.OfflineAudioContext||self.webkitOfflineAudioContext;let c=null;try{c=new O(2,1,rate);}catch(e){}if(c)go(c,()=>go(ctx,no));else go(ctx,no);});}
async function raw(url){let c=null;try{if(self.caches&&/^https?:$/.test(location.protocol)){c=await caches.open('tt-score-1');const m=await c.match(url);if(m)return m.arrayBuffer();}}catch(e){c=null;}
 const r=await fetch(url);if(!r.ok)throw Error(r.status);if(c)try{c.put(url,r.clone()).catch(()=>{});}catch(e){}return r.arrayBuffer();}
function want(n,soft){if(!HAVE.has(n))return null;const f=F[n]||(F[n]={st:0,use:-99,tries:0,retry:0});if(!soft)f.use=ctx.currentTime;else if(f.ab)return null; // soft: fetch only, decode later
 if(f.st===2)return f.buf;
 if(f.st===0||(f.st===3&&f.tries<5&&performance.now()>f.retry)){f.st=1;(async()=>{try{if(!f.ab)f.ab=await raw(base+n+'.mp3');await probe;if(soft&&ctx.currentTime-f.use>1){f.st=0;return;}f.buf=await dec(f.ab,rate(n));f.st=2;f.tries=0;f.bytes=f.buf.length*f.buf.numberOfChannels*4;trim();}catch(e){f.st=3;f.tries++;f.retry=performance.now()+4000*f.tries;}})();}
 return null;}
const failed=n=>!!F[n]&&F[n].tries>0&&F[n].st!==2;
function trim(){const a=Object.keys(F).filter(k=>F[k].buf);let t=a.reduce((s,k)=>s+F[k].bytes,0);if(t<54e6)return;const now=ctx.currentTime;a.sort((x,y)=>F[x].use-F[y].use);
 for(const k of a){if(t<44e6)break;if(now-F[k].use<6||live.some(p=>p.key===k))continue;t-=F[k].bytes;F[k].buf=null;F[k].st=0;}}
// MP3 decoders differ in how much encoder delay they remove: measure it once with a click at a known place
let probe=Promise.resolve();
function calibrate(){probe=Promise.all([[32,32000],[44,44100]].map(async([k,r])=>{try{const b=await dec(await raw(base+'p'+k+'.mp3'),r),d=b.getChannelData(0);let m=0,i=0;for(let j=0;j<d.length;j++){const a=Math.abs(d[j]);if(a>m){m=a;i=j;}}off0[k]=cl(i/b.sampleRate-PRE,-.045,.12);}catch(e){off0[k]=0;}}));}
const o0=n=>PRE+off0[r44(n)?44:32];
// ---------- graph ----------
function G(v,dst){const g=ctx.createGain();g.gain.value=v;if(dst)g.connect(dst);return g;}
function BQ(t,f,q,g,dst){const b=ctx.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;if(g!=null)b.gain.value=g;if(dst)b.connect(dst);return b;}
function build(){lim=ctx.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.22;
 lim.mk=G(.60);lim.connect(lim.mk);bus=G(0,lim);duck=G(1,bus);eq=BQ('peaking',2100,.7,0,duck);tone=BQ('lowpass',16e3,.5,null,eq);rh=G(1,tone);
 for(const l of LAYERS)lay[l]={g:G(0,l==='hp'||l==='mel'||l==='pad'||l==='tex'?tone:rh),t:0};
 const d=ctx.createDelay(1),d2=ctx.createDelay(1),f=G(.32),l=BQ('lowpass',2200,.5);d.delayTime.value=BEAT*.75;d2.delayTime.value=BEAT*.5;dly=G(.30,d);d.connect(l);l.connect(f);f.connect(d2);d2.connect(d);
 if(ctx.createStereoPanner){const a=ctx.createStereoPanner(),b=ctx.createStereoPanner();a.pan.value=-.6;b.pan.value=.6;l.connect(a);d2.connect(b);a.connect(lay.mel.g);b.connect(lay.mel.g);}else l.connect(lay.mel.g);
 // AM radio: narrow band, a boxy speaker peak, a little saturation
 rgain=G(rvol,out);const ws=ctx.createWaveShaper(),cv=new Float32Array(513);for(let i=0;i<513;i++){const x=i/256-1;cv[i]=Math.tanh(1.8*x+.12)-Math.tanh(.12);}ws.curve=cv;const lp=BQ('lowpass',3300,.9,null,rgain),pk=BQ('peaking',1500,.8,4,lp);ws.connect(pk);rbus=G(1,BQ('highpass',260,.8,null,ws));
 ebus=G(evol,out);}
function link(b){if(b===conn)return;conn=b;try{b?lim.mk.connect(out):lim.mk.disconnect();}catch(e){}}
function to(p,v,t,tc){p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tc);}
// ---------- placing a phrase or a note ----------
function place(l,key,t,at,len,fade,gdb){const b=want(key);if(!b)return false;const now=ctx.currentTime;let o=at;if(t<now+.01){o+=now+.01-t;t=now+.01;fade=Math.max(fade,.03);}
 const oo=o+o0(key);if(oo>=b.duration-.05)return true;const v=dB((TRIM[key]||0)+(gdb||0)),s=ctx.createBufferSource();s.buffer=b;const g=G(v,typeof l==='string'?lay[l].g:l);if(fade>0){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+fade);}
 s.connect(g);s.start(t,oo);const p={l,key,s,g,t,till:t-o+len};if(l==='tex')g.gain.setTargetAtTime(0,Math.max(p.till,t+3),.8);live.push(p);s.onended=()=>{try{g.disconnect();}catch(e){}const i=live.indexOf(p);if(i>=0)live.splice(i,1);};return true;}
function drop(p,t,f){if(p.gone&&p.gone<=t)return;p.gone=t;p.till=Math.min(p.till,t);const g=p.g.gain;try{if(p.t>=t-.005){g.cancelScheduledValues(0);g.value=0;p.s.stop();return;}g.setTargetAtTime(0,Math.max(t,ctx.currentTime),f/3);p.s.stop(t+f*2.2);}catch(e){}}
const SP={gtr:[[38,43,48,52,56,60,64,68,72],5],pno:[[45,50,55,60,64,68,72,76,81],4.5],str:[[50,55,59,63,67,71,75],4.5],plk:[[38,44,50,56,62,68,74],1]};
function keep(n){notes.push(n);n.s.onended=()=>{try{n.g.disconnect();if(n.h)n.h.disconnect();}catch(e){}const k=notes.indexOf(n);if(k>=0)notes.splice(k,1);};}
function pan1(h,pan){if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=cl(pan,-1,1);h.connect(p);return p;}return h;}
function note(ins,m,t,v,pan,dur,o){o=o||{};if(t<ctx.currentTime)return;const br=ins==='plkb',nm=br?'plk':ins,B=SP[nm][0],sl=SP[nm][1];let i=0;for(let k=1;k<B.length;k++)if(Math.abs(B[k]-m)<Math.abs(B[i]-m))i=k;const b=want('sp_'+nm),dst=o.to||lay.mel.g;
 if(!b){if(failed('sp_'+nm))osc('triangle',m,t,Math.min(dur||1,1.2),v*.10,dst,1400);return;}
 const s=ctx.createBufferSource(),rt=Math.pow(2,(m-B[i])/12);s.buffer=b;s.playbackRate.value=rt;const g=G(v);let h=g;if(o.lp){h=BQ('lowpass',o.lp,.6);g.connect(h);}h=pan1(h,pan);
 h.connect(dst);if(!o.dry)h.connect(dly);const L=sl-.02;s.connect(g);s.start(t,o0('sp_'+nm)+(i+(br?B.length:0))*sl,L);if(dur&&dur<L/rt){g.gain.setValueAtTime(v,t+dur);g.gain.setTargetAtTime(0,t+dur,o.rel||.12);s.stop(t+dur+(o.rel||.12)*6);}
 keep({s,g,h,t});}
// light synthesis, used only for families whose files could not be loaded
function osc(ty,m,t,d,v,dst,lp,bend){if(t<ctx.currentTime)return;const o=ctx.createOscillator(),g=G(0,dst),f=BQ('lowpass',lp||900,.7,null,g);o.type=ty;const hz=440*Math.pow(2,(m-69)/12);o.frequency.setValueAtTime(hz*(bend||1),t);if(bend)o.frequency.exponentialRampToValueAtTime(hz,t+.06);o.connect(f);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(d>2?.9:.008));g.gain.setTargetAtTime(0,t+d*.7,d*.15);o.start(t);o.stop(t+d*1.7);keep({s:o,g,t});}
let nb=null;function hiss(t,d,v,f,dst){if(t<ctx.currentTime)return;if(!nb){nb=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}const s=ctx.createBufferSource(),g=G(v,dst);s.buffer=nb;s.connect(BQ('bandpass',f,.8,null,g));g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.start(t,0,d);keep({s,g,t});}
function fallback(l,key,bar,t){const c=H[ph.pr][bar>>1],d=lay[l].g;if(l==='pad'&&bar%2===0)for(const m of c.slice(1,4))osc('sawtooth',m,t,2*BAR,.045,d,520);
 if(l==='bass'){const r=c[0]<31?c[0]+12:c[0];if(key.startsWith('drv'))for(let k=0;k<2;k++)[[0,0],[3,0],[6,7],[8,0],[11,10],[14,7]].forEach(q=>osc('sawtooth',r+q[1],t+(k*16+q[0])*U,.15,.16,d,420));else[0,12].forEach(q=>osc('triangle',r,t+q*U,.4,.24,d,300));}
 if(l==='pul')for(let i=0;i<16;i++)if(i%7!==5)osc('triangle',c[1]+[0,7,10,7,2][i%5],t+i*2*U,.1,.08,d,800);
 if(l==='lp')for(let i=0;i<8;i++)hiss(t+i*4*U,.04,i%2?.12:.05,6500,d);
 if(l==='hp')for(let k=0;k<2;k++){osc('sine',33,t+k*16*U,.3,.5,d,900,4);osc('sine',33,t+(k*16+6)*U,.25,.35,d,900,4);hiss(t+(k*16+8)*U,.18,.35,1900,d);}}
// ---------- the live melodic part ----------
const T0=50;
function motif(){if(rad.on)return TR[rad.tr].h;return MOT[((S&&S.motif)|0)&7];}
function melody(mode,bar,t,x){const c=bar>>1,pr=ph.pr,q=ph.vr,two=bar%2===0,sc=(s,st)=>snap(T0+s,pr,c,st);
 let M=motif();if(!rad.on&&mem.heard>=0&&(mode==='pfrag'||mode==='pno')&&q===1)M=TR[mem.heard].h; // a tune from the radio comes back
 const at=(u,j)=>t+u*U+(j?(rand()-.5)*.014:0);
 const say=(ins,oc,v,o)=>{o=o||{};M.forEach((n,i)=>{if(o.max&&i>=o.max)return;if(o.p&&i&&rand()>o.p)return;const last=i===M.length-1,m=sc(n[1],i===0||last||n[0]%16===0)+oc;note(ins,m,at(n[0],1)+(o.d||0),v*(i===0||last?1:.82),(i%2)*.36-.18,o.dur,o);});};
 const long=(ins,oc,v,k)=>LT.forEach((n,i)=>{if(i<k&&n[0]>=bar*32&&n[0]<(bar+1)*32)note(ins,sc(n[1],n[0]%32===0)+oc,at(n[0]-bar*32,1),v*(n[0]%32?.84:1),(i%2)*.36-.18,0);});
 switch(mode){
 case'gtr':if(rad.on){if(bar===0||bar===4)say('gtr',bar?12:0,.9);if(bar===3)note('gtr',sc(10,1),at(16,1),.5,.25);}
  else{long('gtr',0,.92,mem.known);if(bar===0&&q%2)note('gtr',H[pr][0][0],at(0),.5,0);if(mem.known<10&&bar===4&&q!==1){note('gtr',sc(7,1)+(q>1?12:0),at(0,1),.5,.2);if(q%2)note('gtr',sc(5,0),at(24,1),.42,-.2);}}
  if(bar===6&&q%2&&(rad.on||mem.known<15))[1,2,4].forEach((k,i)=>note('gtr',H[pr][3][k],at(i*4,1),.5-.06*i,.2*i-.2));break;
 case'lt':long('gtr',0,1,99);if(ph.n%2)long('str',12,.42,99);if(two)note('gtr',H[pr][c][0]<34?H[pr][c][0]+12:H[pr][c][0],at(0),.5,0);break;
 case'hint':if((bar===2&&q%2)||bar===6){const n=M[q%2],k=M[2]||M[1];note('gtr',sc(n[1],1),at(q*3,1),.6,-.4,0,{lp:900});note('gtr',snap(T0+k[1],'d1',0,0),at(q*3+14,1),.5,.4,0,{lp:900});}break;
 case'mute':for(let i=0;i<16;i++){const k=(bar*16+i+ph.n*3)%(M.length*3);if(k%3===2||(bar%4===3&&i>9))continue;note('plk',sc(M[Math.floor(k/3)][1],0),at(i*2),.55*(k%3?.6:1)*(.75+.25*Math.sin(bar+i*.4)),.5*Math.sin(i*.8+bar),.09);}
  if(bar===4)note('gtr',sc(M[1][1],1),at(0),.7,.3,0,{lp:1500});break;
 case'ost':for(let i=0;i<32;i++){const a=i%16,hit=a===0||a===3||a===6||a===8||a===11||a===14;if(!hit&&!((bar&1)&&a%2))continue;if(x.hole&&i>=16)continue;const n=M[(Math.floor(i/3)+bar)%M.length];note('plkb',sc(n[1],hit)+(bar>=4&&hit?12:0),at(i),hit?.75:.3,hit?-.25:.35,.10,{dry:!hit});}
  if(bar%4===0)M.slice(0,3).forEach((n,i)=>note('gtr',sc(n[1],1)+(bar?0:-12),at([0,12,22][i]),.95,.1,1.2));
  if(bar===6)note('str',sc(M[2]?M[2][1]:10,1)+12,at(0),.55,.2);break;
 case'frag':{const z=[[0,3,5],[0,2,5,8],[4,7,9,12],[0,3]][(bar+q)%4];z.forEach((u,i)=>note('plkb',sc(M[(i+bar)%M.length][1],0)+(i%2?12:0),at(u),.85,.5*(bar%2?1:-1),.09));if(bar%3===0)note('gtr',sc(M[0][1],1)-12,at(16),.9,0,.5);if(bar%4===2)z.forEach((u,i)=>note('plkb',sc(M[(i+1)%M.length][1],0),at(u+18),.6,.3,.09));}break;
 case'pfrag':if(two&&rand()<.78){const k=rand()<.5?2:3,s=Math.floor(rand()*2);for(let i=0;i<k;i++){let m=sc(M[(s+i)%M.length][1],i===0)+(i===0?0:12*(q%2));if(i===k-1&&rand()<.45)m=snap(m,'d1',0,0);note('pno',m,at(6+i*[14,18,26][q%3],1),.62-.12*i,.18*(i%2?1:-1),2.2,{lp:1500,rel:.4});}}break;
 case'hide':if((bar===1&&q%2)||bar===5)note(q%2?'pno':'plk',sc(M[bar===1?0:1][1],1)-12*(q%2),at(8+q*4),.8,.3*(q%2?1:-1),1.6);break;
 case'pno':if(two){const h=H[pr][c];note('pno',h[1],at(0),.42,-.12);note('pno',h[2],at(2),.34,-.05);if(bar===0||bar===4)say('pno',12,.55,{max:bar?3:9,d:8*U,dur:3});else if(q%2)note('pno',h[4]+(h[4]<67?12:0),at(20,1),.42,.15);}break;
 case'pwarm':if(two){const h=H[pr][c];[h[1],h[2],h[4]].forEach((m,i)=>note('pno',m,at(i*4),.42-.05*i,.1*i-.1));if(bar%4===0)say('pno',12,.62);else[[8,7],[20,5],[32,3]].forEach(n=>note('pno',sc(n[1],1)+12,at(n[0],1),.45,.15));if(bar===4)note('str',h[3],at(0),.5,-.2);}break;
 case'rise':{const up=[0,2,3,5,7,9,10,12][bar];for(let i=0;i<8;i++)note('plkb',sc(M[i%M.length][1]+up,i===0),at(i*4),.5+.03*bar+(i===0?.2:0),.4*(i%2?1:-1),.12);note('str',sc(up+7,1),at(0),.42+.05*bar,.15,2.6);if(bar%4===3)note('gtr',sc(up,1),at(16),.9,-.2,2);}break;
 case'warm':{const h=H[pr][c];if(!rad.on&&stale>1)long('gtr',0,.95,Math.max(5,mem.known));else if(bar===0)say('gtr',0,1);else if(bar===4)say('gtr',12,.8,{d:4*U});else if(bar===3)[[0,14],[12,12],[24,10]].forEach((n,i)=>note('gtr',sc(n[1],i===0),at(n[0],1),.6,.2));else if(bar===6)[h[1],h[2],h[4],h[1]+12].forEach((m,i)=>note('gtr',m,at(i*6,1),.75-.06*i,.12*i-.2));
  if(two){note('gtr',h[0]<34?h[0]+12:h[0],at(0),.6,0);note('str',h[3],at(0),.5,-.3);note('str',h[4],at(2),.45,.3);}}break;
 case'desc':if(two){const a=M.map(n=>n[1]).sort((a,b)=>b-a);a.slice(0,4).forEach((s,i)=>note('gtr',sc(s,i===0||i===3)-(bar>=4?12:0),at(i*14,1),.8-.1*i,.15*(i%2?1:-1),.9,{lp:1100,rel:.3}));}break;}}
// ---------- the road plays along: indicator, slab joints, wipers, crossing bell and horn on the same grid ----------
const rd={blink:0,wipe:0,bell:null,nb:0,nw:0,nj:0,nr:0,k:0,kw:0,kr:0,div:0};
function hit(file,slot,sl,t,v,pan,rate,dur){const b=want(file);if(!b||t<ctx.currentTime)return;const s=ctx.createBufferSource(),g=G(v),h=pan1(g,pan);s.buffer=b;s.playbackRate.value=rate||1;s.connect(g);h.connect(ebus);s.start(t,o0(file)+slot*sl,sl-.02);if(dur){g.gain.setTargetAtTime(0,t+dur,.05);s.stop(t+dur+.4);}s.onended=()=>{try{g.disconnect();h.disconnect();}catch(e){}};}
function root(){const c=cl(Math.floor((ctx.currentTime-ph.t0)/(2*BAR)),0,3);return next<1e8&&!quiet()?{pr:ph.pr,c}:{pr:'w1',c:0};}
function roadside(now){if(paused||evol<=.001)return;const T=now+.32;
 if(rd.blink){while(rd.nb<T){hit('sp_road',rd.k&1,.8,rd.nb,.16,-.3*(rd.blink<0?1:-1));const n=grid(rd.nb+3.2*U,4*U);rd.nb=n;rd.k++;}}
 if(rd.wipe){if(rd.nw<now)rd.nw=grid(now+.05,BEAT);while(rd.nw<T){hit('sp_road',4+(rd.kw&1),.8,rd.nw,.15,rd.kw&1?.25:-.25);rd.nw+=rd.wipe>1?BEAT:2*BEAT;rd.kw++;}}
 // slabs: of the divisions of the beat, the one closest to a 15 m slab at this speed; hysteresis keeps it steady
 const v=S&&S.v||0,fw=S&&(S.road?S.road==='fw':v>20);if(fw&&v>14){const D=[4,6,8,12,16,24],e=d=>Math.abs(Math.log(v*d*U/15));let b=D[0];for(const d of D)if(e(d)<e(b))b=d;if(!rd.div||e(b)<e(rd.div)-.12)rd.div=b;
  if(rd.nj<now)rd.nj=grid(now+.05,rd.div*U);while(rd.nj<T){const a=.10*cl((v-12)/20,.2,1),ax=2.9/v,j=.9+.2*Math.random();hit('sp_road',2,.8,rd.nj,a*j,-.1);hit('sp_road',3,.8,rd.nj+ax,a*.8*j,.1);rd.nj=grid(rd.nj+rd.div*U*.6,rd.div*U);}}else rd.div=0;
 if(rd.bell){if(rd.nr<now)rd.nr=grid(now+.03,4*U);while(rd.nr<T){const h=root(),m=snap(81,h.pr,h.c,1),a=rd.bell;hit('sp_rail',0,3.6,rd.nr,.5*a.v*(rd.kr&1?.8:1),a.pan,Math.pow(2,(m-81)/12));rd.nr+=4*U;rd.kr++;}}}
// ---------- choosing a region ----------
const st={sus:0,act:1,dan:0,emo:.3};
function follow(k,v,dt,up,dn){st[k]+=(v-st[k])*(1-Math.exp(-dt/(v>st[k]?up:dn)));}
function weigh(){const h=S&&S.region;let t=0;for(const n of RN){const r=R[n],p=r.p,d=Math.pow((st.sus-p[0])/1.7,2)+Math.pow((st.act-p[1])/1.9,2)+.5*Math.pow((st.dan-p[2])/.5,2)+.4*Math.pow((st.emo-p[3])/.7,2);
  let w=Math.exp(-d/2)+1e-9;if(h===n)w=w*6+1.5;else if(r.hint)w*=.002;W[n]=w;t+=w;}for(const n of RN)W[n]/=t;}
const top=()=>{let b=cur;for(const n of RN)if(W[n]>W[b])b=n;return b;};
function choose(now){const b=top();if(b===cur){cand=null;return;}if(W[b]<W[cur]*1.3)return;
 if(cand!==b){cand=b;candT=now;}const up=R[b].u>R[cur].u&&R[b].u>=2,hold=b==='death'?0:up?.3:S&&S.region===b?1.2:2.5,min=b==='death'?0:up?1.6:R[cur].u>=4?6:7;if(now-candT<hold||now-curT<min)return;move(b,now,up);}
function move(b,now,up){const a=cur;cur=b;curT=now;cand=null;stale=0;
 if(b==='death'){for(const p of live.slice())drop(p,now+.01,.10);hushNotes(now+.01,.05);rh.gain.setTargetAtTime(0,now,.02);next=1e9;deadT=now+2.6;hush=true;want('st_death');return;}
 if(a==='death'){rh.gain.cancelScheduledValues(now);rh.gain.setValueAtTime(1,now+.05);hush=false;deadT=-1;}
 if(b==='explore'){pres.on=R[a].u>=2&&a!=='death';pres.until=now+(pres.on?PH:40+60*rand());}
 if(b==='resolved'){grow(1);mem.done++;remember();}
 if(!live.length){start(grid(now+.1,BEAT),b);return;}
 if(!up&&R[a].u<=2&&R[b].u<=2)return; // near neighbours blend and change material at the next phrase
 // leave on a beat, half bar or bar, whichever suits the turn; the pulse itself is never broken
 const g=up?(R[b].u>=6?BEAT:2*BEAT):R[b].u===3?2*BEAT:BAR;let q=ph.t0+Math.ceil((now+.08-ph.t0)/g)*g;if(R[b].fill&&up&&q-now<8*U+.05)q+=BEAT;
 if(R[b].fill&&up)place('hp','hp_fill',q-8*U,0,3,0,-1);if(!up)swapT=q;start(q);}
function hushNotes(t,f){for(const n of notes.slice())try{if(n.t>=t-.005){n.g.gain.cancelScheduledValues(0);n.g.gain.value=0;n.s.stop();}else if(f){n.g.gain.cancelScheduledValues(ctx.currentTime);n.g.gain.setTargetAtTime(0,t,f);}}catch(e){}}
function start(t){for(const p of live.slice())if(p.key!=='hp_fill'&&!p.sting)drop(p,t,p.l==='pad'||p.l==='tex'?2.4:p.l==='bass'||p.l==='hp'?.22:.5);hushNotes(t);phrase(t);next=t;}
function phrase(t){ph.t0=t;ph.n++;ph.bar=-1;const r=R[cur];let L=r.pr,v;do v=Math.floor(rand()*4);while(v===ph.vr);ph.vr=v;ph.sec=null;ph.thin=false;
 if(rad.on){rad.i++;const T=TR[rad.tr];if(rad.i>=1&&mem.heard!==rad.tr){mem.heard=rad.tr;remember();}if(rad.i>=T.s.length){rad.i=-1;rad.gap=t+6+7*rand();do rad.tr=(rad.tr+1)%TR.length;while(TR[rad.tr].lock&&mem.known<LT.length);ph.pr='w1';tell(null);return;}ph.sec=T.s[rad.i];ph.pr=ph.sec[0];tell(T.n);return;}
 tell(null);if(L.length>1){const M=L.filter(x=>x!==ph.rec[0]);if(M.length&&rand()<.85)L=M;if(stale===0){const D=r.pr.filter(p=>F[r.bs+'_'+p]&&F[r.bs+'_'+p].buf);if(D.length)L=D;}}
 ph.pr=cur==='resolved'&&stale===0?'r1':ph.nx&&ph.nr===cur&&stale?ph.nx:pick(L);ph.nr=cur;ph.nx=null;if(r.pr.length>1)ph.nx=rand()<.85?pick(r.pr.filter(x=>x!==ph.pr)):ph.pr;ph.rec.unshift(ph.pr);ph.rec.length=Math.min(ph.rec.length,6);ph.lp=r.lp&&pick(r.lp);ph.hp=r.hp&&[pick(r.hp),pick(r.hp)];stale++;
 ph.thin=stale%3===0&&r.u<=2&&cur!=='explore'&&cur!=='resolved';} // long unease breathes: every third phrase thins out
function tell(n){if(n!==rad.now){rad.now=n;if(api.ontrack)try{api.ontrack(n);}catch(e){}}}
function keyOf(l,bar){const r=R[cur],p=ph.pr;let k;
 if(ph.sec){const s=ph.sec[1].split(' ');if(l==='bass'&&s.includes('drv'))return'drv_'+p;k=s.includes(l)&&{pad:'pad_'+p,bass:'bas_'+p,pul:'seq_'+p,lp:'lp_'+ph.sec[2]}[l];return HAVE.has(k)?k:null;}
 switch(l){case'pad':k=r.pad||'pad_'+p;break;case'bass':k=r.bs+'_'+p;if(!HAVE.has(k))k='bas_'+p;break;case'pul':if(!r.pu||(/^[wr]/.test(p)&&cur!=='resolved'))return null;k=r.pu+'_'+p;if(!HAVE.has(k))k='seq_'+p;break;
  case'lp':k='lp_'+ph.lp;break;case'hp':k=ph.hp&&'hp_'+ph.hp[bar>>2];break;case'tex':k=cur==='explore'?(S&&S.night?'tx_night':'tx_day'):'tx_'+r.tx;break;case'cx':k='cx_'+p;}
 return HAVE.has(k)?k:null;}
function quiet(){return hush||(rad.on?!ph.sec:vol<=.001||(cur==='explore'&&!pres.on)||(cur==='resolved'&&stale>3));}
function target(l){if(quiet())return 0;const i=LAYERS.indexOf(l);if(rad.on){const s=ph.sec[1].split(' ');return l==='bass'&&s.includes('drv')?dB(RLV.drv):s.includes(l)?dB(RLV[l]):0;}
 let g=0;for(const n of RN)if(W[n]>.01)g+=W[n]*dB(R[n].lv[i]);const own=dB(R[cur].lv[i]);g=.35*own+.65*g;if(own===0)g*=.25;
 if(i>=2&&i<=4||i===7)g*=inten<.05?0:dB((inten-.7)*(i===7?20:14));if((cur==='escape'||cur==='imminent')&&(i>=2&&i<=4||i===7))g*=cl(.3+(ctx.currentTime-curT)/28,.3,1); // rhythm emerges rather than arrives
 if(ph.thin&&l!=='tex'&&l!=='bass')g*=.18;return g;}
// ---------- one scheduler pass ----------
function bars(now){const look=(typeof document!=='undefined'&&document.hidden)?1.4:.38;let guard=0;
 while(next<now+look&&guard++<12){let b=ph.bar+1,t=next;if(t+BAR<now){const k=Math.floor((now-t)/BAR);b+=k;t+=k*BAR;}
  if(b>=8){if(!rad.on&&cur==='explore'&&t>=pres.until-1){pres.on=!pres.on;pres.until=t+(pres.on?(rand()<.4?2:1)*PH:75+85*rand());}
   if(rad.on&&t<rad.gap){next=t+BAR;ph.t0=next-PH;ph.bar=7;continue;}b%=8;phrase(t-b*BAR);if(rad.on&&!ph.sec){next=t+BAR;ph.t0=next-PH;ph.bar=7;continue;}}
  ph.bar=b;const x={hole:R[cur].holes&&(b===3||b===7)&&!rad.on};
  if(!quiet())for(const l of LAYERS){const g=target(l);if(l==='mel'){const m=ph.sec?ph.sec[3]:R[cur].mel;if(g>.015&&m)melody(m,b,t,x);continue;}
   const key=keyOf(l,b),onn=live.find(p=>p.l===l&&!p.gone&&p.till>t+.02&&p.key!=='hp_fill');
   if(!key||g<.012){if(onn)drop(onn,t,1.6);continue;}
   if(onn)continue;const four=l==='lp'||l==='hp',ib=four?b%4:b;
   if(!place(l,key,t,ib*BAR,(four?4:8)*BAR,l==='tex'?2.4:ib?(l==='pad'?1.6:.02):0)&&failed(key))fallback(l,key,b,t);}
  else for(const p of live.slice())if(!p.sting&&p.till>t+.02)drop(p,t,2.5);
  if(x.hole){const h=t+16*U+.35*BEAT;rh.gain.setValueAtTime(1,h);rh.gain.linearRampToValueAtTime(0,h+.03);rh.gain.setValueAtTime(0,t+BAR-.012);rh.gain.linearRampToValueAtTime(1,t+BAR);}
  next=t+BAR;}}
const MEL={gtr:'gtr',lt:'gtr str',hint:'gtr',mute:'plk gtr',ost:'plk gtr str',frag:'plk gtr',pfrag:'pno',hide:'pno plk',pno:'pno',pwarm:'pno str',rise:'plk str gtr',warm:'gtr str',desc:'gtr'};
function mels(m){if(m)MEL[m].split(' ').forEach(k=>want('sp_'+k));}
function prepare(now){ // fetch what the coming minute may need, judged by perceived state only
 if(rad.on){const T=TR[rad.tr].s,p=ph.sec?ph.sec:T[0],n=T[Math.min(T.length-1,rad.i+1)];for(const s of [p,n]){mels(s[3]);for(const l of s[1].split(' '))want({pul:'seq_'+s[0],lp:'lp_'+s[2],bass:'bas_'+s[0]}[l]||l+'_'+s[0]);}if(st.sus<3)return;}
 const r=R[cur],all=(x,p,s)=>{const q=R[x],lv=q.lv,g=(k,s2)=>want(k,s||s2);if(lv[0]>-60)g(q.pad||'pad_'+p);if(lv[1]>-60)g(HAVE.has(q.bs+'_'+p)?q.bs+'_'+p:'bas_'+p);if(q.pu&&lv[2]>-60&&(p[0]!=='w'||x==='resolved'))g(HAVE.has(q.pu+'_'+p)?q.pu+'_'+p:'seq_'+p);if(lv[7]>-60)g('cx_'+p);};
 if(!(cur==='explore'&&!pres.on&&pres.until-now>14)){mels(r.mel);want(cur==='explore'?(S&&S.night?'tx_night':'tx_day'):'tx_'+r.tx);if(r.lp)r.lp.forEach(k=>want('lp_'+k,k!==ph.lp));if(r.hp)r.hp.forEach(k=>want('hp_'+k));if(ph.nr===cur)all(cur,ph.pr);if(!ph.nx||ph.bar>=5)all(cur,ph.nx||r.pr[0]);}
 trim();
 // the way up is kept ready: a pursuit must arrive on its first beat
 if(st.sus>4.5&&R[cur].u<5)['hp_a','drv_t1','seq_t1','lp_shk','hp_fill','sp_plk'].forEach(k=>want(k));
 if(Object.values(F).filter(f=>f.st===1).length>2)return;
 for(const n of RN){if(W[n]<.10||n===cur)continue;for(const p of R[n].pr)all(n,p,1);(MEL[R[n].mel]||'').split(' ').forEach(k=>k&&want('sp_'+k,1));for(const k of R[n].hp||[])want('hp_'+k,1);}
 if(st.sus>4.5)['drv_t2','seq_t2','pad_t1','pad_t2','hp_b','st_threat','st_escape'].forEach(k=>want(k,1));}
function step(){if(!ready)return;const now=ctx.currentTime;if(now===lastT)return;const dt=lastT<0?.1:cl(now-lastT,0,2);lastT=now;roadside(now);
 const s=S||{sus:0,act:1,dan:0,emo:.3};follow('sus',cl(+s.sus||0,0,10),dt,1.2,5);follow('act',cl(+s.act||0,0,10),dt,.7,3.5);follow('dan',cl(+s.dan||0,0,1),dt,.7,4);follow('emo',cl(+s.emo||0,-1,1),dt,3,3);weigh();
 const on=!paused&&(vol>.001||(rad.want&&rvol>.001));
 if(!on){if(!off){off=true;held=((now-ph.t0)%PH+PH)%PH;to(bus.gain,0,now,.06);bus.v=-1;for(const p of live.slice())drop(p,now+.02,.35);hushNotes(now+.02,.1);curT=now;}if(!live.length&&!notes.length)link(false);return;}
 if(off){off=false;link(true);if(next<1e8){const b=Math.ceil(held/BAR);ph.t0=grid(now+.06,BEAT)-b*BAR;ph.bar=b-1;next=ph.t0+b*BAR;}pres.until+=curT>0?now-curT:0;}
 drove+=dt;if(!grew&&drove>150){grew=true;grow(1);}
 // the radio gives way when things get serious and comes back once it has been calm for a while
 const calm=st.sus<4&&st.act<6&&cur!=='death';rad.calm=calm?rad.calm+dt:0;const ro=rad.want&&rvol>.001&&(rad.on?calm||(st.sus<5&&st.act<7):rad.calm>(rad.yield?18:.2));
 if(ro!==rad.on){rad.on=ro;rad.yield=rad.want&&!ro;rad.i=ro?Math.max(-1,rad.i-1):rad.i;rad.gap=0;for(const p of live.slice())if(!p.sting)drop(p,now+.02,1.6);hushNotes(now+.02,.3);if(!ro&&cur==='explore'){pres.on=false;pres.until=now+45+40*rand();}next=grid(now+.3,BEAT);phrase(next);}
 if(!rad.on)choose(now);else{const b=top();if(b!=='death'){if(b==='resolved'&&cur!==b)grow(1);cur=b;}else choose(now);}
 bars(now);
 if(deadT>0&&now>deadT-.3){if(vol>.001)fire('st_death',deadT,-3);deadT=-1;}
 if(!(hush&&deadT>0)&&now>swapT-.06)for(const l of LAYERS){const g=target(l),L=lay[l];if(Math.abs(g-L.t)>.004+.03*L.t||(g===0&&L.t)){const up=g>L.t;L.t=g;to(L.g.gain,g,now,l==='pad'||l==='tex'?1:l==='mel'?.1:up?(R[cur].u>=4?.1:.5):.7);}}
 let f=0;for(const n of RN)f+=W[n]*Math.log(R[n].lpf);f=Math.exp(.5*f+.5*Math.log(R[cur].lpf));if(rad.on)f=5200;if(Math.abs(f-(tone.v||0))>f*.03){tone.v=f;to(tone.frequency,Math.min(f,ctx.sampleRate*.45),now,.5);}
 // ducking: speech, impacts (a sudden loss of speed) and requests from the host
 const sp=s.speech?1:0,dv=lastV-(+s.v||0);if(dv>5&&dt<.5)api.duck(.5,.5);lastV=+s.v||0;
 const dk=(sp?.5:1)*(1-.8*Math.max(duckH,now<duckT?duckA:0)),d0=duck.v==null?1:duck.v;if(Math.abs(dk-d0)>.01){duck.v=dk;to(duck.gain,dk,now,dk<d0?.05:.45);to(eq.gain,sp||duckH>.3?-5:0,now,.15);}
 const bv=(rad.on?rvol:vol)*LEVEL;if(bv!==bus.v){bus.v=bv;to(bus.gain,bv,now,.12);}
 if(++tick%6===1)prepare(now);
 if(live.length||notes.length||!quiet())since=now;link(now-since<6);}
const LEVEL=1.48;
// ---------- stingers ----------
function fire(key,t,g){if(!want(key))return false;const n=live.length;place(eq,key,t,0,60,0,g);if(live[n])live[n].sting=1;return true;}
function sting(name){if(!ready||paused||off||vol<=.001)return;const now=ctx.currentTime;link(true);since=now;
 if(name==='death'){if(cur!=='death'){S=Object.assign({},S,{region:'death'});move('death',now,true);}return;}
 const g=name==='threat'?BEAT/2:BEAT,t=next<1e8&&live.length?ph.t0+Math.ceil((now+.03-ph.t0)/g)*g:grid(now+.03,U);
 const c=cl(Math.floor((t-ph.t0)/(2*BAR)),0,3),M=motif(),pr=next<1e8?ph.pr:'t1',lv={reveal:-6,relief:-5,threat:-3,arrest:-5,escape:-6}[name];
 if(lv!=null){const k='st_'+name;if(!fire(k,t,lv)){if(failed(k))[0,7,12].forEach((m,i)=>osc('triangle',38+m,t+i*.1,2,.12,eq,700));else{let n=0;const re=()=>{if(++n<10&&!fire(k,Math.max(ctx.currentTime+.03,t),lv))setTimeout(re,150);};setTimeout(re,120);}}
  if(name==='arrest')api.duck(.6,5);return;}
 if(name==='callback'||name==='tune'){const o=G(name==='tune'?.34:.42,name==='tune'?rbus:eq),N=name==='tune'?TR[Math.max(0,mem.heard)].h:M.slice(0,4);N.forEach((n,i)=>{const m=snap(T0+n[1],pr,c,1);note('gtr',m,t+n[0]*U*.5,.8-.06*i,.3*(i%2?1:-1),0,{to:o,dry:name==='tune'});if(i===2)note('pno',m+12,t+n[0]*U*.5,.4,0,0,{to:o,dry:1});});setTimeout(()=>{try{o.disconnect();}catch(e){}},12e3);}
 else if(name==='choice'){const o=G(.30,eq);[0,1].forEach(i=>note('plk',snap(T0+M[i][1],pr,c,1),t+2*U*i,.9-.1*i,.6*i-.3,.2,{to:o}));setTimeout(()=>{try{o.disconnect();}catch(e){}},3e3);}}

const api={
 init(o){if(ready)return;ctx=o.ctx;out=o.out||ctx.destination;if(o.base!=null)base=o.base;try{const m=JSON.parse(localStorage.getItem('tt.score.v1'));if(m&&m.known)mem=Object.assign(mem,m);}catch(e){}
  build();calibrate();ready=true;g0=ph.t0=ctx.currentTime;next=g0+.3;ph.bar=-1;pres={on:false,until:g0+22};['st_threat','st_reveal'].forEach(want);if(!o.manual)timer=setInterval(()=>{if(ctx.state==='running')step();},120);},
 update(dt,s){if(!ready)return;if(s){if(S===null||s.seed!==S.seed){let h=2166136261;for(const c of String(s.seed))h=Math.imul(h^c.charCodeAt(0),16777619);rng=h;if(S===null)pres.until=ctx.currentTime+18+22*rand();}S=s;}step();},
 sting,
 // duck(x) holds an amount 0..1 until it is changed; duck(x,seconds) is momentary
 duck(a,secs){a=cl(+a||0,0,1);if(!ready)return;if(secs){duckA=a;duckT=ctx.currentTime+secs;}else duckH=a;},
 volume(v){if(v.score!=null)vol=cl(+v.score,0,1);if(v.intensity!=null)inten=cl(+v.intensity,0,1);if(v.radio!=null){rvol=cl(+v.radio,0,1);if(ready)to(rgain.gain,rvol,ctx.currentTime,.05);}if(v.env!=null){evol=cl(+v.env,0,1);if(ready)to(ebus.gain,evol,ctx.currentTime,.05);}},
 radio(on){if(typeof on==='number'){let k=((on|0)%TR.length+TR.length)%TR.length;if(TR[k].lock&&mem.known<LT.length)k=0;rad.tr=k;rad.i=-1;rad.on=false;rad.yield=false;rad.want=true;}else rad.want=!!on;if(!rad.want)rad.yield=false;},
 get radioBus(){return rbus||null;},ontrack:null,
 nowPlaying(){return rad.now;},tracks(){return TR.filter(t=>!t.lock||mem.known>=LT.length).map(t=>t.n);},
 // the road in time and in key
 blinker(on){const v=on?(on<0||on==='left'?-1:1):0;if(ready&&v&&!rd.blink){rd.nb=ctx.currentTime+.02;rd.k=0;want('sp_road');}rd.blink=v;},
 wipers(n){rd.wipe=n|0;},
 bell(v,pan){if(ready&&v)want('sp_rail');rd.bell=v?{v:cl(v===true?.6:+v,0,1),pan:pan||0}:null;},
 horn(v,pan){if(!ready)return;const b=want('sp_rail'),go=()=>{const t=grid(ctx.currentTime+.05,4*U);v=cl(v==null?.5:+v,0,1);[[0,2.3],[24,2.3],[48,.5],[56,2.6]].forEach(n=>hit('sp_rail',2,3.6,t+n[0]*U,v*.7,pan||0,1,n[1]));};b?go():setTimeout(()=>{if(want('sp_rail'))go();},900);},
 next(div){return ready?grid(ctx.currentTime+.02,(div||1)*BEAT):0;},
 memory(m){if(m){mem=Object.assign(mem,m);remember();}return Object.assign({total:LT.length},mem);},
 pause(b){paused=!!b;if(ready)step();},
 async cacheAll(){let n=0;for(const k of ['p32','p44',...HAVE])try{await raw(base+k+'.mp3');n++;}catch(e){}return n;},
 debug(){const g={};for(const l of LAYERS)g[l]=+(lay[l]?lay[l].t:0).toFixed(3);let m=0,k=0;for(const n in F)if(F[n].buf){m+=F[n].bytes;k++;}return{region:cur,weights:Object.fromEntries(RN.filter(n=>W[n]>.02).map(n=>[n,+W[n].toFixed(2)])),gains:g,prog:ph.pr,bar:ph.bar,phrase:ph.n,silent:quiet(),radio:rad.now,sources:live.length,keys:live.filter(p=>!p.gone).map(p=>p.key),notes:notes.length,loaded:k,decodedMB:+(m/1e6).toFixed(1),failed:Object.keys(F).filter(n=>F[n].st===3),offset:Object.assign({},off0),joint:rd.div,pending:Object.values(F).filter(f=>f.st===1).length};}
};
return api;})();
if(typeof module!=='undefined')module.exports=Score;
