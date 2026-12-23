/* Trinity Metro weekday service and TRE, live and mesoscopic. See transit.md. */
(function(G){'use strict';
const PAR={
 acc:1,brk:1.15,racc:.8,rbrk:.7,            // m/s2 bus, rail
 slack:.02,rslack:.07,                      // share of the timetable that is padding at midday traffic
 rec:.10,shortDwell:.2,late0:45,lateF:240,  // recovery: max +10 % speed, -20 % dwell, starts at 45 s late, full at 285 s
 minBreak:120,early:20,pullout:.03,pullT:300,                     // shortest layover (or the timetabled one if shorter); s before time a timepoint may be left; share of vehicles leaving the depot late, mean s
 ridersH:9.5,board:3.5,ramp:.01,rampT:80,          // ramp deployments per boarding, seconds each
 alight:1.8,door:6,floor:5,cap:55,
 cycle:100,red:.42,                         // signals
 capF:2000,capS:750,cF:.5,cS:.9,                      // vehicles/h/lane
 noise:.2,noiseV:.48,cell:1600,span:1200,  // regional traffic variation
 inc:26,incR:700,                           // incidents a day over the bus area, radius m
 tau:600,                                   // s, decay of live reports
 railL:81,railDwell:35,xDown:25};
const HR=[.8,.6,.5,.6,1.1,2.6,4.9,6.8,6.6,5.3,5,5.3,5.6,5.7,6.1,6.9,7.6,7.8,6.1,4.5,3.5,2.8,2,1.3].map(v=>v/100); // hourly share of daily traffic
const RH=[.15,.1,.05,.1,.4,.9,1.4,1.6,1.4,1.1,1,1.05,1.1,1.1,1.25,1.5,1.5,1.4,1.1,.8,.6,.5,.4,.25];            // riders relative to the day's mean
const hour=(T,t)=>{const h=((t/3600-.5)%24+24)%24,i=h|0,f=h-i;return T[i]*(1-f)+T[(i+1)%24]*f};
const hash=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483629);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,1103515245);return((h^h>>>15)>>>0)/4294967296};
const undel=a=>{let z=0;return a.map(v=>z+=v)},MPH=.44704,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const DT=[-4900,-12750]; // downtown Fort Worth, for the direction of the peak

function create(J,o={}){
const P={...PAR,...o.params},seed=(o.seed??1)|0;let rs=seed*2654435761>>>0||1;
const rnd=()=>{rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pois=m=>{if(m<=0)return 0;if(m>25)return Math.max(0,Math.round(m+Math.sqrt(m)*(rnd()+rnd()+rnd()-1.5)*2));let k=0,p=Math.exp(-m),q=rnd();while(q>p&&k<60){k++;q*=rnd()}return k};
const roadIx=new Map(J.roads.map((r,i)=>[r,i])),RT=J.routes,ST=J.stops;
// shapes
const SH=J.shapes.map((s,si)=>{const n=s.p.length/2,X=new Float64Array(n),Y=new Float64Array(n),D=new Float64Array(n),H=new Float64Array(n);let x=0,y=0;
 for(let i=0;i<n;i++){X[i]=(x+=s.p[i*2])/10;Y[i]=(y+=s.p[i*2+1])/10;if(i){const a=X[i]-X[i-1],b=Y[i]-Y[i-1];D[i]=D[i-1]+Math.hypot(a,b);H[i-1]=Math.atan2(-a,b)}}H[n-1]=H[n-2];
 const f=[];for(let i=0;i<s.f.length;i+=4)f.push({d:s.f[i],l:s.f[i+1]*MPH,q:s.f[i+2],fw:s.f[i+3],l0:s.f[i+1]*MPH});
 f.forEach((e,i)=>{const p=at0({X,Y,D,H,n},(e.d+(f[i+1]?.d??D[n-1]))/2),hx=-Math.sin(p[2]),hy=Math.cos(p[2]),a=DT[0]-p[0],b=DT[1]-p[1];e.in=(hx*a+hy*b)/(Math.hypot(a,b)||1)});
 const m=s.m.map(([a,b,r,s0,s1])=>({a,b,r,s0,s1,end:s1}));for(let i=m.length-2;i>=0;i--)if(m[i+1].r===m[i].r&&m[i+1].a-m[i].b<30)m[i].end=m[i+1].end;
 const g=undel(s.g).map(d=>{const p=at0({X,Y,D,H,n},d);return{d,o:Math.floor(hash(Math.round(p[0]/40),Math.round(p[1]/40),7)*P.cycle)+(Math.abs(Math.sin(p[2]))>.7?P.cycle*.5:0)}});
 return{X,Y,D,H,n,f,m,g,len:D[n-1],live:[]}});
function at0(s,d,i=0){if(!i){let a=0,b=s.n-1;while(b-a>1){const c=a+b>>1;s.D[c]<=d?a=c:b=c}i=a}const u=clamp((d-s.D[i])/(s.D[i+1]-s.D[i]||1),0,1);return[s.X[i]+(s.X[i+1]-s.X[i])*u,s.Y[i]+(s.Y[i+1]-s.Y[i])*u,s.H[i]]}
// traffic ------------------------------------------------------------------
const share=(q,inn,t)=>{const h=(t/3600)%24,k=h>=6&&h<9.5?.16:h>=15.5&&h<19?-.16:0;return q*hour(HR,t)*(1+k*inn)};
const base=(f,t)=>{const x=share(f.q,f.in,t)/(f.fw?P.capF:P.capS),x2=x*x;return f.fw?1/(1+P.cF*x2*x2):1/(1+P.cS*x2*x)};
let wxk=1;const weather=W=>{wxk=W?clamp(1-.08*(W.wet||0)-(W.kind==='storm'?.07:0)-.08*(W.fog||0)-.25*(W.ice||0),.65,1):1};weather(o.W);
let clock=0,day=0,inc=[],ia=[],it=-1e9,quick=true;
const mkInc=()=>{inc=[];for(let i=0;i<P.inc;i++){const h=c=>hash(seed*31+day,i,c);let t=0,u=h(1),k=0;for(;k<23&&u>HR[k];k++)u-=HR[k];t=(k+h(2))*3600;const s=SH[J.rail+Math.floor(h(3)*(SH.length-J.rail))],p=at0(s,s.len*h(4));inc.push({x:p[0],y:p[1],t0:t,t1:t+900+2400*h(5),r:.25+.35*h(6)})}inc.sort((a,b)=>a.t0-b.t0)};
const live=J.roads.map(()=>null);
const nz=(x,y,t)=>{const i=Math.round(x/P.cell),j=Math.round(y/P.cell),k=Math.floor(t/P.span),f=t/P.span-k,n=c=>(hash(i*977+j,c+day*200,seed)+hash(j*953+i,c+day*200,seed+1)-1)*2.45;return n(k)*(1-f)+n(k+1)*f};
const cong=(f,x,y,t,on)=>{let r=base(f,t);const w=P.noise+P.noiseV*Math.min(1,1-r+.1);r*=Math.exp(-w*nz(x,y,t)-.5*w*w);
 for(let i=0;i<ia.length;i++){const q=ia[i];if(Math.abs(q.x-x)+Math.abs(q.y-y)<P.incR)r*=q.r}
 if(on>=0){const L=live[on];if(L){const k=L.s/50|0,a=L.t[k];if(a>-1e8){const w=Math.exp(-(t-a)/P.tau);r=r*(1-w)+L.r[k]*w}}}return clamp(r,.06,1.05)};
// patterns -----------------------------------------------------------------
const PT=J.pats.map(([r,sh,dir,hd,st,d,arr,ex,tp],i)=>{const a=undel(arr),dep=a.slice();for(const[k,e]of ex)dep[k]+=e;const D=undel(d);for(let k=1;k<D.length;k++)if(D[k]<D[k-1]+1)D[k]=D[k-1]+1;
 return{i,r,sh,dir,hd,st,d:D,arr:a,dep,tp:new Set([0,...tp,st.length-1]),rail:RT[r][3]===1,key:st.map(s=>r+'|'+dir+'|'+s)}});
const BL=J.blocks.map((b,i)=>{const t=[];for(let k=0;k<b.length;k+=2)t.push({p:PT[b[k]],t0:b[k+1]});return{i,t,t0:t[0].t0,t1:t[t.length-1].t0+t[t.length-1].p.arr.at(-1)}});
// riders per stop visit at the usual headway; the mean over the day matches ridersH
{const n={},span={};for(const b of BL)for(const t of b.t){const k=t.p.r+'|'+t.p.dir;n[k]=(n[k]||0)+1;(span[k]??=[1e9,0]);span[k][0]=Math.min(span[k][0],t.t0);span[k][1]=Math.max(span[k][1],t.t0)}
 for(const p of PT){const k=p.r+'|'+p.dir;p.hw=clamp((span[k]?.[1]-span[k]?.[0])/Math.max(1,(n[k]||1)-1)||1800,300,3600);const N=p.st.length,w=p.st.map((s,i)=>i===N-1?0:(.35+1.6*hash(s,p.r,5)**2)*(p.tp.has(i)?2:1)*(1-.7*i/N)),W=w.reduce((a,b)=>a+b,0)||1,B=p.rail?0:P.ridersH*p.arr[N-1]*1.12/3600;p.rate=w.map(v=>v/W*B/p.hw);p.exp=w.map(v=>v/W*B);
  // expected load, for alighting
  let L=0;p.off=p.st.map((s,i)=>{const q=i===N-1?1:i?Math.min(.5,1.6/(N-i)):0,e=L*q;L+=p.exp[i]-e;return e})}}
// calibrate speed: per timepoint section, factor on the limit so that an ordinary midday run needs timetable minus slack
const vt=(L,v,a,b)=>L>v*v*(1/a+1/b)/2?L/v+v*(1/a+1/b)/2:Math.sqrt(2*L*(1/a+1/b)); // stop-to-stop time
for(const p of PT){const S=SH[p.sh],a=p.rail?P.racc:P.acc,b=p.rail?P.rbrk:P.brk;p.k=[];const tp=[...p.tp].sort((x,y)=>x-y);p.sec=new Int16Array(p.st.length);
 for(let z=0;z+1<tp.length;z++){const i0=tp[z],i1=tp[z+1],goal=(p.dep[i1]-p.dep[i0])*(1-(p.rail?P.rslack:P.slack)),pc=[];
  for(let i=i0;i<=i1;i++)p.sec[i]=z;
  for(let j=0;j<S.f.length;j++){const lo=Math.max(p.d[i0],S.f[j].d),hi=Math.min(p.d[i1],S.f[j+1]?.d??S.len);if(hi>lo)pc.push([hi-lo,S.f[j].l0,p.rail?1:base(S.f[j],45000)])}
  const sg=p.rail?0:S.g.filter(g=>g.d>p.d[i0]&&g.d<p.d[i1]).length;let stops=0,dw=0;
  for(let i=i0+1;i<=i1;i++){const m=p.exp[i]+p.off[i],q=p.rail?1:1-Math.exp(-m);stops+=q;dw+=p.rail?P.railDwell:q*P.door+Math.max(p.exp[i]*P.board,p.off[i]*P.alight)}
  const T=k=>{let t=dw,L=0;for(const[l,v,c]of pc){t+=l/(v*k*c);L+=l}const v=L/Math.max(1,t-dw),ls=v*(1/a+1/b)/2;return t+stops*ls+sg*P.red*(P.cycle*P.red/2+ls)};
  let lo=p.rail?.25:.38,hi=1;for(let i=0;i<18;i++){const m=(lo+hi)/2;T(m)>goal?lo=m:hi=m}p.k.push(hi)}}
// vehicles -----------------------------------------------------------------
const act=new Map(),V=[],TR=[],last=new Map(),slot=new Map();let ptr=0;
const byStart=BL.slice().sort((a,b)=>a.t0-b.t0),LEAD=300;
const mk=b=>{const p=b.t[0].p,s=SH[p.sh];const v={id:b.i+1,line:p.rail?J.lines[p.sh]:null,route:RT[p.r][0],color:'#'+RT[p.r][2],mode:p.rail?'rail':'bus',head:p.hd,x:s.X[0],y:s.Y[0],h:s.H[0],v:0,delay:0,state:'layover',next:{nm:'',sched:0,eta:0,road:null,s:0,dwell:0,plan:false},on:null,own:false,haste:0,load:0,brake:false,shape:p.sh,d:0};
 Object.defineProperty(v,'_',{value:{b,k:0,at:-1e9,i:1,seg:0,fi:0,mi:0,gi:0,plan:-1,until:0,c:1,tc:0,dr:1+(hash(b.i,seed,day)-.5)*.06,rn:0,on:{road:null,s:0,end:0},ot:0,brd:0,alt:0,ph:0,po:!p.rail&&hash(b.i,seed+day,9)<P.pullout?b.t0-P.pullT*Math.log(1-.95*hash(b.i,seed+day,10)):0}});return v};
const add=v=>{act.set(v.id,v);V.push(v);if(v.mode==='rail')TR.push(v);setNext(v,0)};
const drop=v=>{act.delete(v.id);V.splice(V.indexOf(v),1);if(v.mode==='rail')TR.splice(TR.indexOf(v),1)};
function place(v){const u=v._,s=SH[v.shape],d=v.d;let i=u.seg;while(i>0&&s.D[i]>d)i--;while(i<s.n-2&&s.D[i+1]<d)i++;u.seg=i;const f=(d-s.D[i])/(s.D[i+1]-s.D[i]||1);v.x=s.X[i]+(s.X[i+1]-s.X[i])*f;v.y=s.Y[i]+(s.Y[i+1]-s.Y[i])*f;v.h=s.H[i];
 const m=s.m;let k=u.mi;while(k>0&&(k>=m.length||m[k].a>d))k--;while(k<m.length&&m[k].b<d)k++;u.mi=k;
 if(k<m.length&&m[k].a<=d){const q=m[k];u.on.road=J.roads[q.r];u.on.s=q.s0+(d-q.a)/(q.b-q.a)*(q.s1-q.s0);u.on.end=q.end;u.ri=q.r;v.on=u.on}else{v.on=null;u.ri=-1}}
const d2s=(s,d)=>{for(const q of s.m)if(d>=q.a&&d<=q.b)return[J.roads[q.r],q.s0+(d-q.a)/(q.b-q.a)*(q.s1-q.s0)];return null};
const tripOf=v=>v._.b.t[v._.k];
function setNext(v,i){const u=v._,t=tripOf(v),p=t.p,n=v.next;u.i=i;u.plan=-1;u.ph=0;n.nm=ST[p.st[i]][0];n.sched=t.t0+(i?p.arr[i]:0);n.eta=n.sched;n.dwell=0;n.plan=false;const q=d2s(SH[p.sh],p.d[i]);n.road=q?q[0]:null;n.s=q?q[1]:0}
// riders decide the dwell; called shortly before the stop
function plan(v,far){const u=v._,p=tripOf(v).p,i=u.i,n=v.next,N=p.st.length,t=clock+far/Math.max(4,v.v);
 if(p.rail){u.brd=u.alt=0;u.plan=P.railDwell*(.8+.5*rnd())*(1-v.haste*P.shortDwell)+(rnd()<.012?30+90*rnd():rnd()<.004?180+300*rnd():0)}
 else{const gap=Math.min(t-(last.get(p.key[i])??t-p.hw),4500),w=i===N-1?0:pois(p.rate[i]*hour(RH,t)*Math.max(0,gap));u.brd=Math.min(w,P.cap-v.load);let rp=0;for(let k=u.brd;k>0;k--)if(rnd()<P.ramp)rp+=P.rampT*(.6+.8*rnd());u.alt=i===N-1?v.load:0;
  if(i<N-1){const q=Math.min(.5,1.6/(N-i));for(let k=v.load;k>0;k--)if(rnd()<q)u.alt++}
  u.plan=u.brd+u.alt?Math.max(P.floor,(P.door+Math.max(u.brd*P.board,u.alt*P.alight)*(.8+.4*rnd()))*(1-v.haste*P.shortDwell))+rp:0;if(i===N-1)u.plan=Math.max(u.plan,P.floor)}
 n.plan=true;let d=u.plan;if(p.tp.has(i)&&i<N-1){const h=tripOf(v).t0+p.dep[i]-P.early*(p.rail?0:1)-t;if(h>d+5)d=h;if(h>5&&!u.plan)u.plan=P.floor}n.dwell=u.plan?d:0}
const arrive=v=>{const u=v._,p=tripOf(v).p,i=u.i;v.state='stop';v.v=0;u.until=clock+u.plan;v.load=Math.max(0,v.load-u.alt)+u.brd;last.set(p.key[i],clock);if(p.tp.has(i)&&i<p.st.length-1)u.until=Math.max(u.until,tripOf(v).t0+p.dep[i]-(p.rail?0:P.early));o.onStop?.(v,i,p,clock)};
function depart(v){const u=v._,t=tripOf(v),p=t.p;if(u.i>0)o.onDepart?.(v,u.i,p,clock-t.t0-(u.i===p.st.length-1?p.arr:p.dep)[u.i]);last.set(p.key[u.i],clock);
 if(u.i>=p.st.length-1){endTrip(v);return}v.state='run';setNext(v,u.i+1)}
function endTrip(v){const u=v._,s=SH[v.shape],j=s.live.indexOf(v);if(j>=0)s.live.splice(j,1);v.own=false;v.state='layover';v.v=0;v.load=0;v.haste=0;u.at=clock;v.on=null;u.ri=-1;
 if(u.k+1<u.b.t.length){u.k++;const t=tripOf(v);v.head=t.p.hd;v.route=RT[t.p.r][0];v.color='#'+RT[t.p.r][2];u.tx=SH[t.p.sh].X[0];u.ty=SH[t.p.sh].Y[0];setNext(v,0)}else u.done=clock+60}
function startTrip(v,d=0){const u=v._,t=tripOf(v),p=t.p,s=SH[p.sh];v.shape=p.sh;v.d=d;u.seg=u.fi=u.mi=u.gi=0;u.tc=0;s.live.push(v);v.state='run';if(d===0){plan(v,0);v.load=u.brd;last.set(p.key[0],clock);o.onDepart?.(v,0,p,clock-t.t0)}setNext(v,1);place(v)}
const leaveAt=(u,t)=>{const p=u.k?u.b.t[u.k-1]:null;return Math.max(t.t0,p?u.at+Math.min(P.minBreak,Math.max(0,t.t0-p.t0-p.p.arr.at(-1))):u.po)};
function late(v){const u=v._,t=tripOf(v),p=t.p,i=u.i,c=clock-t.t0;if(v.state==='layover')return u.done?v.delay:Math.max(0,leaveAt(u,t)-t.t0,clock-t.t0);
 if(v.state==='stop')return c<p.arr[i]?c-p.arr[i]:c>p.dep[i]?c-p.dep[i]:0;const a=p.d[i-1],f=clamp((v.d-a)/(p.d[i]-a),0,1);return c-(p.dep[i-1]+(p.arr[i]-p.dep[i-1])*f)}
function run(v,dt){const u=v._,p=tripOf(v).p,s=SH[v.shape],rail=p.rail,a=rail?P.racc:P.acc,b=rail?P.rbrk:P.brk,f=s.f;
 while(u.fi<f.length-1&&f[u.fi+1].d<=v.d)u.fi++;const e=f[u.fi],nx=f[u.fi+1];
 if(clock>=u.tc){u.tc=clock+(quick?12:4)+(v.id%5)*.5;if(rail)u.c=1;else{if(u.ri>=0){const L=live[u.ri];if(L)L.s=v.on.s}u.c=cong(e,v.x,v.y,clock,u.ri)}}
 const h=v.haste=clamp((v.delay-P.late0)/P.lateF,0,1),slow=v.delay<-60?.88:1;
 let vm=Math.min(e.l,e.l*p.k[p.sec[u.i-1]===p.sec[u.i]?p.sec[u.i]:p.sec[u.i]-1]*u.c*(1+P.rec*h)*(rail?1:u.dr*wxk)*slow);
 const vh=v.v*dt*.5;if(nx&&nx.l<vm)vm=Math.min(vm,Math.sqrt(nx.l*nx.l+2*b*Math.max(0,nx.d-v.d-vh)));
 // stop
 let D=p.d[u.i]-v.d;const bd=v.v*v.v/(2*b);if(u.plan<0&&D<bd*1.5+45)plan(v,D);
 let tgt=1e9;if(u.plan>0||u.plan<0)tgt=D;
 // signal
 const g=s.g;while(u.gi<g.length&&g[u.gi].d<=v.d+.5)u.gi++;if(u.gi<g.length){const q=g[u.gi],R=q.d-v.d;if(R<bd*1.4+30&&R>bd*.7&&(clock+q.o)%P.cycle<P.cycle*P.red+(1-u.c)*14&&R<tgt)tgt=R-1}
 // the bus ahead on the same line
 if(!rail&&s.live.length>1)for(let j=0;j<s.live.length;j++){const w=s.live[j];if(w!==v&&w.d>v.d&&w.d-v.d<40&&(w.state==='run'||w.own||clock<w._.until-20&&w._.i===u.i&&u.plan>0)){const R=w.d-v.d-15;if(R<tgt)tgt=Math.max(0,R)}}
 if(tgt<1e8)vm=Math.min(vm,Math.sqrt(2*b*Math.max(0,tgt-vh)));
 const v0=v.v;let v1=v0<vm?Math.min(vm,v0+a*dt):Math.max(vm,v0-2.2*dt);if(v1>e.l)v1=e.l;if(nx&&v1>nx.l&&v.d+v1*dt>=nx.d)v1=nx.l;if(tgt<1e8&&tgt>.4&&v1<.6)v1=.6;
 if(tgt<=0)v1=0;v.brake=v1<v0-.05*dt||v1<.1;let nd=v.d+v1*dt;
 if(tgt<1e8&&nd>=v.d+tgt){nd=v.d+Math.max(0,tgt)}
 v.v=v1;v.d=nd;
 if(nd>=p.d[u.i]-.05){if(u.plan>0||u.i===p.st.length-1){if(u.plan<=0)u.plan=P.floor;place(v);arrive(v);return}if(u.plan<0)plan(v,0);if(u.plan>0){arrive(v);return}depart(v)}
 place(v)}
function lay(v,dt){const u=v._;if(u.done)return clock>=u.done;const t=tripOf(v),go=leaveAt(u,t);
 if(u.tx!=null){const a=u.tx-v.x,b=u.ty-v.y,L=Math.hypot(a,b);if(L<.05){u.tx=null;v.v=0}else{const w=Math.min(11,Math.max(1.5,L/Math.max(20,go-clock-20))),q=Math.min(L,w*dt);v.x+=a/L*q;v.y+=b/L*q;v.v=w;if(L>3)v.h=Math.atan2(-a,b)}}
 else v.h=SH[t.p.sh].H[0];
 if(clock>=go&&u.tx==null)startTrip(v)}
function sub(dt){clock+=dt;if(Math.abs(clock-it)>20){it=clock;ia=inc.filter(q=>clock>=q.t0&&clock<q.t1)}
 if(clock>=27*3600&&!V.length){clock-=86400;day++;ptr=0;last.clear();mkInc()}
 while(ptr<byStart.length&&byStart[ptr].t0-LEAD<=clock){const b=byStart[ptr++];if(b.t1>clock)add(mk(b))}
 for(let i=V.length-1;i>=0;i--){const v=V[i],u=v._;
  if(v.own){if(clock-u.ot>20)v.own=false;else if(v.state==='stop'&&u.ph<2&&clock>=u.until)depart(v)}
  else if(v.state==='run')run(v,dt);else if(v.state==='stop'){if(clock>=u.until)depart(v)}else if(lay(v,dt)){drop(v);continue}
  const q=v.delay=late(v),n=v.next;if(!quick)n.eta=v.state==='stop'?clock:Math.max(clock+(v.state==='run'?(tripOf(v).p.d[u.i]-v.d)/14:0),v.state==='layover'&&!u.done?leaveAt(u,tripOf(v)):n.sched+q)}}
// crossings ----------------------------------------------------------------
const XC=J.xings.map(()=>({t:-1,down:false,eta:Infinity,lat:0}));
const travel=(L,v,vc,a)=>{if(L<=0)return 0;const da=(vc*vc-v*v)/(2*a);return v>=vc?L/vc:da>=L?(Math.sqrt(v*v+2*a*L)-v)/a:(vc-v)/a+(L-da)/vc};
function eta(v,x){const u=v._,t=tripOf(v),p=t.p,s=SH[p.sh],a=P.racc,b=P.rbrk;let T=0,sp=v.v,d=v.d,i=u.i;if(v.state==='layover'){if(u.done)return Infinity;T=Math.max(0,leaveAt(u,t)-clock);d=0;i=1;sp=0}else if(v.state==='stop'){T=Math.max(0,u.until-clock);i++;sp=0}
 for(;i<p.st.length;i++){const D=p.d[i],l=f=>{let k=0;while(k<s.f.length-1&&s.f[k+1].d<=f)k++;return s.f[k].l},vc=l(d)*p.k[p.sec[i-1]===p.sec[i]?p.sec[i]:p.sec[i]-1],bd=vc*vc/2/b;
  const seg=q=>D-q>=bd?travel(q-d,sp,vc,a):travel(Math.max(0,D-bd-d),sp,vc,a)+(Math.min(vc,Math.sqrt(2*b*(D-Math.min(d,D))))-Math.sqrt(2*b*Math.max(0,D-q)))/b;
  if(x<=D)return T+Math.max(0,seg(x));T+=Math.max(0,seg(D));const A=clock+T;T=Math.max(A+P.railDwell,t.t0+p.dep[i])-clock;d=D;sp=0;if(T>1200)break}return Infinity}
function xing(k){const c=XC[k],X=J.xings[k];if(!c||clock===c.t)return c;let e=Infinity,hold=false;c.t=clock;
 for(const v of TR){const sh=v.state==='layover'?tripOf(v).p.sh:v.shape,x=X[2+sh];if(!(x>=0))continue;const d=v.state==='layover'?-1:v.d;if(v.state==='layover'&&v._.done)continue;
  if(d>=x){if(d-x<P.railL+8){hold=true;e=0}continue}if(x-d>22000)continue;const q=eta(v,x);if(q<e)e=q}
 c.eta=e;c.down=hold||e<=P.xDown||c.down&&e<P.xDown+12;return c}
// public -------------------------------------------------------------------
const stopsBy=new Map();for(const p of PT)if(!p.rail)p.st.forEach((s,i)=>{const q=d2s(SH[p.sh],p.d[i]);if(!q)return;let m=stopsBy.get(q[0]);m||stopsBy.set(q[0],m=new Map());const e=m.get(s);if(e){if(!e.routes.includes(RT[p.r][0]))e.routes.push(RT[p.r][0])}else m.set(s,{s:q[1],nm:ST[s][0],routes:[RT[p.r][0]]})});
for(const[k,m]of stopsBy)stopsBy.set(k,[...m.values()].sort((a,b)=>a.s-b.s));
const T={get clock(){return clock},vehicles:V,trains:TR,roads:J.roads,routes:RT,params:P,get incidents(){return ia},
 step(dt){dt=Math.min(dt,600);while(dt>1e-6){const h=Math.min(1,dt);sub(h);dt-=h}},
 get:id=>act.get(id),
 near:(road,s0,s1)=>V.filter(v=>v.on&&v.on.road===road&&v.on.s>=s0&&v.on.s<=s1),
 own(id){const v=act.get(id);if(!v||v.state==='layover'||v.mode==='rail')return false;v.own=true;const u=v._;u.ot=clock;u.ph=v.state==='stop'?2:0;if(v.state==='run'&&u.plan<0&&tripOf(v).p.d[u.i]-v.d<500)plan(v,tripOf(v).p.d[u.i]-v.d);return true},
 // s: metres along `road` (default: the road it was on); phase as in busget
 report(id,s,sp,phase,road){const v=act.get(id);if(!v||!v.own)return false;const u=v._,S=SH[v.shape],p=tripOf(v).p;u.ot=clock;road??=u.on.road;const ri=roadIx.get(road);let best=null,bd=1e9;
  for(const q of S.m)if(q.r===ri){const e=Math.min(q.s1,Math.max(q.s0,s)),d=q.a+(e-q.s0)/(q.s1-q.s0)*(q.b-q.a)+(s-e),c=Math.abs(e-s)+Math.abs(d-v.d)*.01;if(c<bd){bd=c;best=d}}
  if(best===null)return false;v.brake=sp<v.v-.05||sp<.1;v.v=sp;v.d=clamp(best,0,S.len);place(v);const D=p.d[u.i]-v.d;if(u.plan<0&&D<500)plan(v,D);
  if(v.state==='run'){if(phase===2&&Math.abs(D)<45){if(u.plan<=0)u.plan=P.floor;arrive(v);v.v=sp;u.ph=2}else if(phase===3&&Math.abs(D)<45&&u.ph<3){if(u.plan<=0)u.plan=P.floor;arrive(v);v.v=sp;depart(v);u.ph=0}else if(D<-20)depart(v)}
  else if(v.state==='stop'){if(phase===2)u.ph=2;else if(phase===3||sp>2||D<-20){depart(v)}}
  return v.own},
 release(id){const v=act.get(id);if(v){v.own=false;v._.ph=0;if(v.state==='run'&&v._.plan===0)v._.plan=0}},
 traffic(road,s0,s1,ratio){const r=roadIx.get(road);if(r==null||!(ratio>=0))return;const need=Math.ceil(Math.max(s1,s0)/50)+1;let L=live[r];if(!L||L.r.length<need){const n=need+40,q={r:new Float32Array(n),t:new Float64Array(n).fill(-1e9),s:0};if(L){q.r.set(L.r);q.t.set(L.t)}L=live[r]=q}
  for(let k=Math.max(0,Math.min(s0,s1)/50|0);k*50<Math.max(s0,s1);k++){const w=Math.exp(-(clock-L.t[k])/30);L.r[k]=L.r[k]*w+Math.min(1,ratio)*(1-w);if(w>.999)L.r[k]=Math.min(1,ratio);L.t[k]=clock}},
 stopsOn:road=>stopsBy.get(road)||[],
 xing,xings:J.xings.map(([road,s],k)=>({k,road,s,line:J.xline[k]})),
 weather,
 at:(shape,d)=>at0(SH[shape],clamp(d,0,SH[shape].len)),
 railAt:(v,back=0)=>at0(SH[v.shape],clamp(v.d-back,0,SH[v.shape].len)),
 path:v=>SH[v.shape],
 // debugging / tests
 _:{SH,PT,BL,tripOf,cong,base,inc:()=>inc}};
/* one entry per line; track cut at the map's east edge (trains run on to West Irving out of sight) */
const rails=J.rails.map(({id,color,shape})=>{const S=SH[shape],p=PT.find(p=>p.sh===shape)||{st:[],d:[]};let a=0,b=S.n;while(a<b&&S.X[a]>23600)a++;while(b>a&&S.X[b-1]>23600)b--;
 return{id,color,shape,len:S.len,x:S.X.subarray(a,b),y:S.Y.subarray(a,b),d0:S.D[a],stations:p.st.map((s,i)=>({nm:ST[s][0],d:p.d[i],x:ST[s][1]})).filter(q=>q.x<=23600).map(({nm,d})=>({nm,d}))}});
T.rails=rails;T.rail=rails[0];
// warm start: buses begin on the timetable `warm` seconds earlier and run up to the start time
const start=o.t0??[27600,45000,83700][o.when??0],warm=o.warm??4500;clock=Math.max(0,start-warm);mkInc();
for(;ptr<byStart.length&&byStart[ptr].t0-LEAD<=clock;ptr++){const b=byStart[ptr];if(b.t1<=clock)continue;const v=mk(b),u=v._;let k=0;while(k+1<b.t.length&&b.t[k+1].t0<=clock)k++;u.k=k;const t=b.t[k],p=t.p,c=clock-t.t0;v.head=p.hd;v.route=RT[p.r][0];v.color='#'+RT[p.r][2];add(v);
 if(c<0){continue}if(c<p.arr.at(-1)){let i=1;while(p.arr[i]<=c)i++;const f=clamp((c-p.dep[i-1])/Math.max(1,p.arr[i]-p.dep[i-1]),0,1);startTrip(v,Math.max(.1,p.d[i-1]+(p.d[i]-p.d[i-1])*f));setNext(v,i);v.load=Math.round(p.exp.reduce((a,e,j)=>j<i?a+e-p.off[j]:a,0));place(v)}
 else{const s=SH[p.sh];v.shape=p.sh;v.d=s.len;place(v);s.live.push(v);u.i=p.st.length-1;endTrip(v);u.at=t.t0+p.arr.at(-1)}}
while(start-clock>480.01)sub(Math.min(4,start-480-clock));quick=false;while(clock<start-1e-6)sub(Math.min(2,start-clock))
return T}
const A={create,PAR,load:(base='',o)=>fetch(base+'w/transit.json').then(r=>r.json()).then(j=>create(j,o))};
G.Transit=A;if(typeof module!=='undefined'&&module.exports)module.exports=A;
})(typeof window!=='undefined'?window:globalThis);
