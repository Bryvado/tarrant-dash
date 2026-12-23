/* World: road network, driving windows, routing. Metres, x east, y north, z up. */
(()=>{'use strict';
const LW=3.66,NP=406,NK=66,NEAR=450,AUXD=250,AUXM=350,MI=1609.34;
let W=null,BASE='',R={},L={},from={},to={},idx=null,juncs=null;const TC=new Map,TMAX=140,issues=[];
const World={LW,RB:350,issues,get:async f=>{const r=await fetch(f);if(!r.ok)throw Error(f);return r.json()}};
const und=(a,k)=>{const o=new Float64Array(a.length);for(let i=0;i<a.length;i++)o[i]=i<k?a[i]:o[i-k]+a[i];for(let i=0;i<o.length;i++)o[i]/=10;return o};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,hash=(a,b)=>{let t=Math.imul(a*73856093^b*19349663,2654435761);t^=t>>>15;t=Math.imul(t,2246822519);return((t^t>>>13)>>>0)/4294967296};
/* ---- roads ---- */
const C=r=>r._c||(r._c=und(r.c,3));
const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
/* point on a polyline sampled every st metres (Catmull-Rom); last sample may be short: tail = its distance */
const ptOn=(c,s,L,o)=>{const n=c.length/3,last=(n-1)*10;let i=clamp(s/10|0,0,n-2),f=(s-i*10)/10;if(s<0||s>L){i=s<0?0:n-2;const a=i*3,b=a+3,l=s<0?10:Math.max(.5,L-(n-2)*10)||10;f=s<0?s/l:1+(s-L)/l;for(let q=0;q<2;q++)o[q]=c[a+q]+(c[b+q]-c[a+q])*f;o[2]=s<0?c[2]:c[b+2];return o}
 if(i===n-2&&Math.abs(L-last)>.01)f=clamp((s-i*10)/(L-i*10),0,1);const a=i*3,p=i?a-3:a,b=a+3,d=i<n-2?b+3:b;for(let q=0;q<3;q++){const P=i?c[p+q]:2*c[a+q]-c[b+q],D=i<n-2?c[d+q]:2*c[b+q]-c[a+q];o[q]=cr(P,c[a+q],c[b+q],D,f)}return o};
const T0=[0,0,0],T1=[0,0,0];
const rpt=(r,s,o=[0,0,0])=>ptOn(C(r),s,r.len,o);
const rdir=(r,s)=>{const a=clamp(s-5,0,Math.max(0,r.len-10));rpt(r,a,T0);rpt(r,Math.min(r.len,a+10),T1);const x=T1[0]-T0[0],y=T1[1]-T0[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
/* locally smoothed lane count keeps every stretch centred on its surveyed line */
const nb=(r,s)=>{let m=r._nb;if(!m){const a=r.lanes,n=a.length,p=[0];for(let i=0;i<n;i++)p.push(p[i]+a[i]);m=r._nb=new Float32Array(n);for(let i=0;i<n;i++){const u=Math.max(0,i-6),v=Math.min(n,i+7);m[i]=(p[v]-p[u])/(v-u)}}const k=clamp(s/50-.5,0,m.length-1),i=Math.min(m.length-2,k|0);return i<0?m[0]:m[i]+(m[i+1]-m[i])*(k-i)};
const eR=(r,s)=>-(nb(r,s)-1)/2*LW;
/* raised span (bridge deck) at road s */
const isUp=(r,s)=>r.br&&r.br.some(b=>s>=b[0]&&s<=b[1])?1:0;
const cell=(r,s)=>clamp(s/50|0,0,r.lanes.length-1);
/* join: a road that ends by merging into the middle of another. It narrows to one lane, which becomes the acceleration lane */
const isJ=l=>l.kind==='cont'&&l.sb>60,jl=l=>(l.c.length/3-1)*10,capJ=d=>1+Math.floor(Math.max(0,d-150)/250);
/* one extra lane at a time: [from, to, starts sharp, ends at a gore]. An acceleration lane is cut short by the next merge or gore */
const auxOf=r=>{if(r._ax)return r._ax;const ok=l=>l.kind==='ramp'&&l.side!=='L',g=(from[r.id]||[]).filter(ok).map(l=>l.sa),m=(to[r.id]||[]).filter(l=>ok(l)||isJ(l)).map(l=>l.sb),o=[];g.sort((a,b)=>a-b);m.sort((a,b)=>a-b);
 for(const a of g){const pm=m.filter(x=>x<a).pop()??-1e9,pg=g.filter(x=>x<a).pop()??-1e9,x=Math.max(pm,pg,a-AUXD);o.push([x,a,x>a-AUXD,1])}
 for(const b of m){const ng=g.find(x=>x>=b)??1e9,nm=m.find(x=>x>b)??1e9,y=Math.min(b+AUXM,ng,nm-30);if(y>b)o.push([b,y,1,y===ng])}return r._ax=o};
/* through lanes: survey count, narrowed ahead of a join, ahead of a merge where the survey drops a lane; a lane that starts just before a gore starts after it */
const base=(r,s)=>{let n=r.lanes[cell(r,s)];if(!r._cp){r._cp=[];for(const l of to[r.id]||[])if(l.kind==='ramp'&&l.side!=='L'||isJ(l)){const a=r.lanes[cell(r,l.sb+1)];if(r.lanes[cell(r,l.sb-1)]>a)r._cp.push([l.sb-200,l.sb,a])}for(const l of from[r.id]||[])if(l.kind==='ramp'&&l.side!=='L'&&l.sa>100){const a=r.lanes[cell(r,l.sa-100)];if(r.lanes[cell(r,l.sa-1)]>a)r._cp.push([l.sa-100,l.sa,a])}r._j=(from[r.id]||[]).find(isJ)||null}for(const c of r._cp)if(s>=c[0]&&s<c[1])n=Math.min(n,c[2]);const J=r._j;if(J&&s>J.sa-900)n=Math.min(n,capJ(J.sa-s+jl(J)));return n};
/* lanes on [a,b) of a road including acceleration and deceleration lanes; exact = point query */
const nl=(r,a,b)=>{const x=b===undefined,m=x?a:(a+b)/2;let k=0;for(const[p,q,u,v]of auxOf(r))if(x?a>=p&&a<q:(b>p+(u?1:25)&&a<q-(v?1:25))){k=1;break}return base(r,m)+k};
/* ---- links ---- */
const isL=l=>l.kind==='ramp'||l.kind==='turn';
/* ramp ends leave and join the lane exactly along it; heights averaged over 60 m */
const ease=(P,p,u,q,v)=>{const n=P.length-1,m=Math.min(40,Math.floor(n*.3));if(m<4)return;const h=(A,U,B,V,i0,i1)=>{const d=Math.hypot(B[0]-A[0],B[1]-A[1]);for(let i=i0;i<=i1;i++){const t=(i-i0)/(i1-i0),h2=t*t*(3-2*t),h1=t**3-2*t*t+t,h3=t**3-t*t;for(let j=0;j<2;j++)P[i][j]=(1-h2)*A[j]+h1*U[j]*d+h2*B[j]+h3*V[j]*d}},T=i=>{const a=P[i-2],b=P[i+2],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]},ta=T(m),tb=T(n-m);h(p,u,P[m].slice(),ta,0,m);h(P[n-m].slice(),tb,q,v,n-m,n);
 for(let k=0;k<2;k++){const c=[0];for(let i=0;i<=n;i++)c.push(c[i]+P[i][2]);for(let i=1;i<n;i++){const w=Math.min(15,i,n-i);P[i][2]=(c[i+w+1]-c[i-w])/(2*w+1)}}};
const geo=l=>{if(l._g)return l._g;const A=R[l.from],B=R[l.to],one=isL(l),jn=isJ(l),na=base(A,l.sa-1),m=base(B,l.sb+1),ra=l.kind==='ramp',lf=l.side==='L';
 const ia=!one||lf?0:ra?na:nl(A,l.sa-1)-1,ib=!one&&!jn||lf&&!jn&&!l.back?0:ra||jn?m:nl(B,l.sb+1)-1,ea=eR(A,l.sa),eb=eR(B,l.sb),D0=one?ia*LW+ea:0,D1=one||jn?ib*LW+eb:0,p=rpt(A,l.sa),q=rpt(B,l.sb),u=rdir(A,l.sa),v=rdir(B,l.sb);
 p[0]+=u[1]*D0;p[1]-=u[0]*D0;q[0]+=v[1]*D1;q[1]-=v[0]*D1;
 let c=und(l.c,3),n=c.length/3,cum=[0];for(let i=1;i<n;i++)cum.push(cum[i-1]+Math.hypot(c[i*3]-c[i*3-3],c[i*3+1]-c[i*3-2]));let len=cum[n-1];
 const a=[p[0]-c[0],p[1]-c[1],p[2]-c[2]],b=[q[0]-c[n*3-3],q[1]-c[n*3-2],q[2]-c[n*3-1]],m0=Math.hypot(a[0],a[1]),m1=Math.hypot(b[0],b[1]);l._fix=[m0,m1];
 const P=[];/* end corrected and resampled every 2 m */
 const hermite=()=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]),k=d*(l.back?2:1.15);if(l.kind==='uturn'){/* bulb */const o=Math.max(13,d/2),mx=(p[0]+q[0])/2+u[0]*24,my=(p[1]+q[1])/2+u[1]*24,z=(p[2]+q[2])/2,H=(A,U,B,V)=>{const e=Math.hypot(B[0]-A[0],B[1]-A[1]);for(let i=0;i<20;i++){const t=i/20,h2=t*t*(3-2*t),h1=t**3-2*t*t+t,h3=t**3-t*t;P.push([0,1].map(j=>(1-h2)*A[j]+h1*U[j]*e+h2*B[j]+h3*V[j]*e).concat(z))}},b=[-u[0],-u[1]];H(p,u,[mx+u[1]*o,my-u[0]*o],u);for(let i=0;i<30;i++){const f=Math.PI*i/30,c=Math.cos(f)*o,n=Math.sin(f)*o;P.push([mx+u[1]*c+u[0]*n,my-u[0]*c+u[1]*n,z])}H([mx-u[1]*o,my+u[0]*o],b,q,v);P.push(q.slice());return}for(let i=0;i<=80;i++){const t=i/80,h0=2*t**3-3*t*t+1,h1=t**3-2*t*t+t,h2=1-h0,h3=t**3-t*t;P.push([h0*p[0]+h1*u[0]*k+h2*q[0]+h3*v[0]*k,h0*p[1]+h1*u[1]*k+h2*q[1]+h3*v[1]*k,h0*p[2]+h2*q[2]])}};
 if(n<3||len<12||(l.kind==='turn'&&Math.max(m0,m1)>4)||(l.kind==='uturn'&&Math.max(m0,m1)>6))hermite();
 else{const w=Math.min(len*.6,Math.max(120,(m0+m1)*8)),sm=t=>{t=clamp(1-t,0,1);return t*t*(3-2*t)},g=(i,j)=>c[clamp(i,0,n-1)*3+j];for(let i=0;i<n-1;i++){const d=cum[i+1]-cum[i],k=Math.max(1,Math.round(d/2));for(let j=0;j<k+(i===n-2);j++){const f=j/k,s=cum[i]+d*f,x=sm(s/w),y=sm((len-s)/w);P.push([0,1,2].map(t=>cr(i?g(i-1,t):2*g(0,t)-g(1,t),g(i,t),g(i+1,t),i<n-2?g(i+2,t):2*g(n-1,t)-g(n-2,t),f)+a[t]*x+b[t]*y))}}}
 if(l.kind==='ramp'||jn)ease(P,p,u,q,v);
 const Q=[0];for(let i=1;i<P.length;i++)Q.push(Q[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));len=Q[Q.length-1]||1;const N=Math.max(4,Math.ceil(len/2)),d=new Float64Array((N+1)*3);let j=0;for(let i=0;i<=N;i++){const s=len*i/N;while(j<P.length-2&&Q[j+1]<s)j++;const f=clamp((s-Q[j])/(Q[j+1]-Q[j]||1),0,1);for(let t=0;t<3;t++)d[i*3+t]=P[j][t]+(P[j+1][t]-P[j][t])*f}
 return l._g={d,N,len,ia,ib,D0,D1,one,jn,ea,eb,u,v}};
const lpt=(g,t,o)=>{const k=clamp(t/g.len*g.N,0,g.N-1e-6),i=k|0,f=k-i,a=i*3;for(let q=0;q<3;q++)o[q]=g.d[a+q]+(g.d[a+3+q]-g.d[a+q])*f;return o};
const ldir=(g,t)=>{if(t<=1)return g.u;if(t>=g.len-1)return g.v;const a=lpt(g,t-2,T0),x=a[0],y=a[1],b=lpt(g,t+2,T1),l=Math.hypot(b[0]-x,b[1]-y)||1;return[(b[0]-x)/l,(b[1]-y)/l]};
/* along a link, t metres on it. lO: how far the link line lies right of the window's c. l0: lane 0 from the link line. lE: lane 0 from c */
const sw3=(g,t)=>{const f=clamp(t/g.len,0,1);return f*f*(3-2*f)},lO=(g,t)=>g.one||g.jn?g.D0+(g.D1-g.D0)*sw3(g,t):0,l0=(g,t)=>g.one?0:g.ea+((g.jn?0:g.eb)-g.ea)*sw3(g,t),lE=(g,t)=>lO(g,t)+l0(g,t);
const lnl=(l,t)=>isL(l)?1:isJ(l)?Math.min(base(R[l.from],l.sa-1),capJ(jl(l)*(1-(t??geo(l).len/2)/geo(l).len))):Math.max(1,Math.min(R[l.from].lanes[cell(R[l.from],l.sa-1)],R[l.to].lanes[cell(R[l.to],l.sb+1)]));
/* ---- load ---- */
const gk=(i,j)=>(i+500)*2000+j+500,G2=200;
World.load=async(base='')=>{BASE=base;W=await World.get(base+'world.json');World.init(W);return World};
World.init=w=>{W=w;R={};L={};from={};to={};TC.clear();issues.length=0;for(const r of W.roads){R[r.id]=r;from[r.id]=[];to[r.id]=[]}
 const add=l=>{L[l.id]=l;from[l.from].push(l);to[l.to].push(l)};for(const l of W.links){if(!R[l.from]||!R[l.to]){issues.push(`link ${l.id}: unknown road`);continue}if(l.sa>R[l.from].len+1||l.sb>R[l.to].len+1||l.sa<0||l.sb<0){issues.push(`link ${l.id}: s outside road`);continue}add(l)}
 for(const r of W.roads){const end=from[r.id].filter(l=>!isL(l)).some(l=>l.sa>r.len-700);if(end)continue;const o=R[r.opp];if(!o){issues.push(`road ${r.id}: dead end, no opp`);continue}const p=rpt(r,r.len-1),sb=Math.max(0,snap(o,p[0],p[1]).s);if(sb>o.len-60){issues.push(`road ${r.id}: dead end, opp ends there too`);continue}add({id:'u:'+r.id,kind:'uturn',from:r.id,sa:r.len-1,to:o.id,sb,side:'L',mph:12,label:o.nm+' '+(o.dir[cell(o,sb)]||''),c:[0,0,0,1,0,0],syn:1})}
 /* U-turns at lights that have no left turn onto a mapped road */
 for(const r of W.roads){const o=R[r.opp];if(!r.road||!o)continue;let q=-1e9;for(const t of r.sig||[]){if(t-q<700||t<150||t>r.len-250||from[r.id].some(l=>isL(l)&&Math.abs(l.sa-t)<110)||to[r.id].some(l=>Math.abs(l.sb-t)<60))continue;const p=rpt(r,t),e=snap(o,p[0],p[1]);if(e.d<5||e.d>32||Math.abs(e.z-p[2])>1.5||e.s<120||e.s>o.len-250||[...from[o.id],...to[o.id]].some(l=>l.kind==='ramp'&&(Math.abs(l.sa-e.s)<110&&l.from===o.id||Math.abs(l.sb-e.s)<110&&l.to===o.id)))continue;q=t;add({id:`w:${r.id}:${Math.round(t)}`,kind:'turn',from:r.id,sa:t-3,to:o.id,sb:e.s+3,side:'L',mph:12,label:o.nm+' '+(o.dir[cell(o,e.s)]||''),c:[0,0,0,1,0,0],syn:1,back:1})}}
 for(const id in L){const l=L[id];if(!isL(l))continue;const B=R[l.to],e=from[l.to].filter(x=>!isL(x)&&x.sa>l.sb);if(B.len-l.sb<150&&(!e.length||e.every(x=>x.kind==='uturn'))){issues.push(`link ${id}: lands ${Math.round(B.len-l.sb)} m before the end of ${B.id}, not offered`);delete L[id];from[l.from]=from[l.from].filter(x=>x!==l);to[l.to]=to[l.to].filter(x=>x!==l)}}
 for(const k in from){from[k].sort((a,b)=>a.sa-b.sa);to[k].sort((a,b)=>a.sb-b.sb)}
 idx=new Map;const put=(x,y,v)=>{const k=gk(Math.floor(x/G2),Math.floor(y/G2));let a=idx.get(k);if(!a)idx.set(k,a=[]);if(a[a.length-1]!==v)a.push(v)};
 W.roads.forEach((r,i)=>{r._i=i;const c=C(r);for(let k=0;k<c.length/3;k+=5)put(c[k*3],c[k*3+1],i*4096+k/5)});
 World.links=L;World.roads=R;World.places=W.places||[];juncs=null;return World};
/* nearest point of a road to x,y; hint range optional */
const snap=(r,x,y,a=0,b=1e9)=>{const c=C(r),n=c.length/3;let m=1e18,k=0;for(let i=Math.max(0,a/10|0);i<n&&i*10<=b;i+=4){const d=(c[i*3]-x)**2+(c[i*3+1]-y)**2;if(d<m){m=d;k=i}}for(let i=Math.max(0,k-4),e=Math.min(n-1,k+4);i<=e;i++){const d=(c[i*3]-x)**2+(c[i*3+1]-y)**2;if(d<=m){m=d;k=i}}let s=k*10;const u=rdir(r,s),p=rpt(r,s);s=clamp(s+(x-p[0])*u[0]+(y-p[1])*u[1],0,r.len);const q=rpt(r,s);return{s,d:Math.hypot(q[0]-x,q[1]-y),off:(x-q[0])*u[1]-(y-q[1])*u[0],z:q[2]}};
World.snap=(id,x,y)=>snap(R[id],x,y);
/* nearest road to a world point */
World.nearest=(x,y,f)=>{let b=null;for(const r of W.roads){if(f&&!f(r))continue;const q=snap(r,x,y);if(!b||q.d<b.d)b={road:r.id,...q}}return b};
/* signal phase: one junction, one phase; the crossing axis runs half a cycle later */
const CYC=36;const phase=(r,s)=>{if(!juncs){juncs=[];const g=new Map;for(const q of W.roads)for(const t of q.sig||[]){const p=rpt(q,t),u=rdir(q,t),i=Math.floor(p[0]/60),j=Math.floor(p[1]/60);let b=null,m=55;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const o of g.get(gk(i+a,j+c))||[]){const d=Math.hypot(o.x-p[0],o.y-p[1]);if(d<m){m=d;b=o}}if(!b){b={x:p[0],y:p[1],u,ph:hash(Math.round(p[0]/7),Math.round(p[1]/7))*CYC};const k=gk(i,j);g.has(k)?g.get(k).push(b):g.set(k,[b])}(q._ph||(q._ph={}))[t]=(b.ph+(Math.abs(b.u[0]*u[0]+b.u[1]*u[1])<.7?CYC/2:0))%CYC}juncs=1}return r._ph[s]};
/* the data puts a signal at the middle of the junction; the stop line lies before the first turn or crossing road */
const stopOff=(r,t)=>{const m=r._so||(r._so={});if(m[t]!==undefined)return m[t];let d=9;for(const l of from[r.id])if(l.kind==='turn'&&l.sa<t&&t-l.sa<62)d=Math.max(d,t-l.sa+1);const n=(r.sig||[]).filter(q=>q<t).pop();return m[t]=n===undefined?d:Math.min(d,Math.max(9,t-n-6))};
/* ---- path: chained road stretches and links; P = metres driven ---- */
const nextOf=(r,a)=>{const v=from[r.id].filter(l=>!isL(l)&&l.sa>a+5);return v.find(l=>l.kind==='cont')||v[v.length-1]||null};
const segL=g=>({link:g.id,P:0,k:1,L:geo(g).len});
const grow=(S,end)=>{for(let q=0;q<40;q++){const e=S[S.length-1];if(e.P+e.L>=end)return S;const P=e.P+e.L;if(e.road){const r=R[e.road],l=nextOf(r,e.a);if(!l){e.dead=1;return S}const cut=l.sa-e.a;e.L=cut;const g=segL(l);g.P=e.P+cut;S.push(g)}else push(S,L[e.link],P)}return S};
const push=(S,l,P)=>{const r=R[l.to],n=nextOf(r,l.sb);S.push({road:r.id,a:l.sb,P,L:(n?n.sa:r.len)-l.sb});return S};
const segAt=(S,P)=>{let i=S.length-1;while(i&&S[i].P>P+1e-6)i--;return S[i]};
const laneZero=(g,P)=>g.road?eR(R[g.road],g.a+P-g.P):lE(geo(L[g.link]),(P-g.P)*g.k);
const at=(S,P,o)=>{const g=segAt(S,P);if(g.road)return rpt(R[g.road],g.a+P-g.P,o);const l=L[g.link],q=geo(l),t=(P-g.P)*g.k;lpt(q,t,o);const d=lO(q,t);if(d){const u=ldir(q,t);o[0]-=u[1]*d;o[1]+=u[0]*d}return o};
/* ---- tiles ---- */
const has=new Set;const tile=k=>{let t=TC.get(k);if(t){TC.delete(k);TC.set(k,t);return t}t=World.get(BASE+'t/'+k+'.json').then(f=>prep(f,k)).catch(()=>{TC.delete(k);return null});TC.set(k,t);if(TC.size>TMAX)for(const q of TC.keys()){TC.delete(q);if(TC.size<=TMAX)break}return t};
const prep=(f,k)=>{const[ix,iy]=k.split('_').map(Number),b=(f.b||[]).map(([h,e,o,y,q])=>[h/10,e,o,y/10,Array.from(und(q,2))]),ter=f.ter&&{n:f.ter.n,z:und(f.ter.z,1)};
 const H=new Map,hk=(x,y)=>Math.floor(x/24)*1e5+Math.floor(y/24),sz=W.tile||1000;for(let i=Math.floor((ix*sz-60)/G2);i<=Math.floor((ix*sz+sz+60)/G2);i++)for(let j=Math.floor((iy*sz-60)/G2);j<=Math.floor((iy*sz+sz+60)/G2);j++)for(const v of idx.get(gk(i,j))||[]){const r=W.roads[v/4096|0],c=C(r),a=(v&4095)*5;for(let q=a;q<=a+5&&q<c.length/3;q++){const s=q*10,u=rdir(r,s),K=hk(c[q*3],c[q*3+1]);let A=H.get(K);if(!A)H.set(K,A=[]);A.push([c[q*3],c[q*3+1],c[q*3+2],u[0],u[1],nl(r,s)*LW/2+1])}}
 const hit=(x,y,z,u,v)=>{const i=Math.floor(x/24),j=Math.floor(y/24);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const p of H.get((i+a)*1e5+j+c)||[]){if(Math.abs(p[2]-z)>4||Math.abs(p[3]*u+p[4]*v)<.92)continue;const X=x-p[0],Y=y-p[1];if(Math.abs(X*p[3]+Y*p[4])<8&&Math.abs(X*p[4]-Y*p[3])<p[5])return 1}return 0};
 const r=[];for(const[t,n,q]of f.r||[]){const c=und(q,3),o=[];let run=[];const fl=()=>{if(run.length>3)r.push([t?'XG':'KG',n,run]);run=[]};for(let i=0;i<c.length-3;i+=3){const x=c[i],y=c[i+1],z=c[i+2],X=c[i+3]-x,Y=c[i+4]-y,Z=c[i+5]-z,l=Math.hypot(X,Y);if(l<.05)continue;const m=Math.max(1,Math.ceil(l/12));if(!run.length)run=[x,y,z];for(let j=0;j<m;j++){const f=(j+.5)/m;if(hit(x+X*f,y+Y*f,z+Z*f,X/l,Y/l)){const g=j/m;if(j)run.push(x+X*g,y+Y*g,z+Z*g);fl();const h=(j+1)/m;run=[x+X*h,y+Y*h,z+Z*h]}}if(run.length&&run[run.length-3]===c[i+3]&&run[run.length-2]===c[i+4])continue;run.push(c[i+3],c[i+4],c[i+5])}fl()}
 return{b,r,ter,k}};
/* tiles within d of a list of [x,y] */
const tilesOf=(pts,d=NEAR)=>{const o=new Set,z=W.tile||1000;for(const p of pts)for(let i=Math.floor((p[0]-d)/z);i<=Math.floor((p[0]+d)/z);i++)for(let j=Math.floor((p[1]-d)/z);j<=Math.floor((p[1]+d)/z);j++)o.add(i+'_'+j);if(!W._ts)W._ts=new Set(W.tiles||[]);return[...o].filter(k=>W._ts.has(k))};
/* ---- window ---- */
const stepAt=(cut,s)=>{let k=0;for(const c of cut)if(c.s<=s+1e-6)k+=c.n;return k};
const ei=(e,s)=>{const k=clamp((s+400)/10,0,e.length-1.001),i=k|0;return e[i]+(e[i+1]-e[i])*(k-i)};
World.lat=(q,l,s)=>(l+(q.cut?stepAt(q.cut,s):0))*LW+ei(q.e,s);
World.laneOf=(q,off,s)=>(off-ei(q.e,s))/LW-(q.cut?stepAt(q.cut,s):0);
/* smooth position on a strip: [x,y,z,dirx,diry], off metres right */
World.on=(q,s,off=0)=>{const c=q.c||q,n=c.length/3,k=clamp((s+400)/10,0,n-1.001),i=k|0,f=k-i,o=[0,0,0,0,0],I=j=>clamp(j,0,n-1)*3,a=I(i-1),b=I(i),d=I(i+1),e=I(i+2);for(let t=0;t<3;t++){const B=c[b+t],D=c[d+t],A=i?c[a+t]:2*B-D,E=i<n-2?c[e+t]:2*D-B;o[t]=cr(A,B,D,E,f);if(t<2)o[3+t]=.5*(D-A+f*(2*(2*A-5*B+4*D-E)+3*f*(3*(B-D)+E-A)))}const l=Math.hypot(o[3],o[4])||1;o[3]/=l;o[4]/=l;o[0]+=o[4]*off;o[1]-=o[3]*off;return o};
/* exact pose of a lane (may be fractional) on the player's path: [x,y,z,heading] heading as in game.js; no 10 m sampling error in turns */
const dirAt=(S,P)=>{const g=segAt(S,P);return g.road?rdir(R[g.road],g.a+P-g.P):ldir(geo(L[g.link]),(P-g.P)*g.k)};
const lanePt=(w,s,l,o)=>{const S=w._S,P=w.P0+s,g=segAt(S,P);let x;if(g.road){rpt(R[g.road],g.a+P-g.P,o);x=l*LW+laneZero(g,P)}else{const q=geo(L[g.link]),t=(P-g.P)*g.k;lpt(q,t,o);x=l*LW+l0(q,t)}const u=dirAt(S,P);o[0]+=u[1]*x;o[1]-=u[0]*x;o[3]=u[0];o[4]=u[1];return o};
World.pose=(w,s,l)=>{const o=lanePt(w,s,l,[0,0,0,0,0]);return[o[0],o[1],o[2],Math.atan2(-o[3],o[4])]};
const segNow=(w,s)=>{const S=w.segs;let i=S.length-1;while(i&&S[i].s0>s+1e-6)i--;return S[i]};
World.seg=segNow;
World.lanesAt=(w,s)=>{const g=segNow(w,s);return g.road?nl(R[g.road],clamp(g.rs0+s-g.s0,0,R[g.road].len-.01)):lnl(L[g.link],(s-g.s0)*g.k)};
World.loc=(w,s)=>{const g=segNow(w,s);if(g.road)return{road:g.road,s:clamp(g.rs0+s-g.s0,0,R[g.road].len),link:null};const l=L[g.link];return{road:l.to,s:l.sb,link:l.id,t:(s-g.s0)*g.k,left:(g.s1-s)}};
/* inverse: where a road position is in the window: br 0 path, 1|2 side corridor, or null */
World.find=(w,road,rs)=>{for(const g of w.segs)if(g.road===road){const s=g.s0+rs-g.rs0;if(s>=g.s0-.01&&s<g.s1)return{s,br:0}}for(let i=0;i<w.side.length;i++){const d=w.side[i];if(d.id===road){const s=d.s0+rs-d.rs0;if(s>=d.s0&&s<d.s1)return{s,br:i+1}}}return null};
const strip=(r,rs)=>{const c=new Array(NP*3),e=new Array(NP),up=new Array(NP),o=[0,0,0];for(let i=0;i<NP;i++){const t=rs(-400+i*10);rpt(r,t,o);c[i*3]=o[0];c[i*3+1]=o[1];c[i*3+2]=o[2];e[i]=eR(r,t);up[i]=isUp(r,t)}return{c,e,up}};
const compose=(S,P0,foc)=>{const t0=performance.now(),c=new Array(NP*3),e=new Array(NP),up=new Array(NP),o=[0,0,0],A=P0-400,Z=P0+3650;grow(S,Z+100);
 const segs=[],cut=[],joints=[];for(let i=0;i<S.length;i++){const g=S[i];if(g.P+g.L<=A&&i<S.length-1)continue;if(g.P>=Z)break;const s0=segs.length?g.P-P0:Math.min(g.P-P0,-400),s1=i===S.length-1?Math.max(3650,g.P+g.L-P0):g.P+g.L-P0;segs.push(g.road?{s0,s1,road:g.road,rs0:g.a+s0-(g.P-P0),link:null,kind:R[g.road].road?'street':'fw'}:{s0,s1,road:null,rs0:0,link:g.link,kind:L[g.link].kind,k:g.k});if(g.link){const l=L[g.link],q=geo(l);if(q.one||q.jn){const a=g.P-P0,b=a+g.L;if(a>-400&&q.ia)cut.push({s:a,n:q.ia});if(b>-400&&b<3650&&q.ib)cut.push({s:b,n:-q.ib});joints.push({l,a,b})}}}
 for(let i=0;i<NP;i++){const s=-400+i*10,P=P0+s;at(S,P,o);c[i*3]=o[0];c[i*3+1]=o[1];c[i*3+2]=o[2];const g=segAt(S,P);e[i]=laneZero(g,P);up[i]=g.road?isUp(R[g.road],g.a+P-g.P):0}
 for(let i=0;i<NP;i++)e[i]-=stepAt(cut,-400+i*10)*LW;
 const lanes=[],mph=[],h0=[],h1=[];for(let k=0;k<NK;k++){const a=k*50,b=a+50;let n=1,v=0,bl=-1,q0=1,q1=1,mt=1e9;for(const g of segs){const x=Math.max(a,g.s0),y=Math.min(b,g.s1);if(y-x<=.5&&!(k===NK-1&&g===segs[segs.length-1]))continue;const w=y-x;if(g.road){const r=R[g.road],u=clamp(g.rs0+x-g.s0,0,r.len),t=clamp(g.rs0+y-g.s0,0,r.len),m=cell(r,(u+t)/2);n=Math.max(n,nl(r,u,Math.max(t,u+.1)));if(w>bl){bl=w;v=r.mph[m];q0=r.hot?.[0]?.[m]??1;q1=r.hot?.[1]?.[m]??1}}else{const l=L[g.link],p=l.mph||(l.kind==='ramp'?45:15);n=Math.max(n,lnl(l,((x+y)/2-g.s0)*g.k));if(l.kind!=='ramp'&&l.kind!=='cont'&&w>7)mt=Math.min(mt,p);if(w>bl){bl=w;v=p;q0=q1=1}}}lanes.push(n);mph.push(Math.min(v||35,mt));h0.push(q0);h1.push(q1)}
 /* slow down in time for ramps, turns and loops */for(let k=NK-2;k>=0;k--)mph[k]=Math.min(mph[k],Math.round(Math.sqrt(mph[k+1]**2+800)));
 const F=segs.find(g=>g.s1>foc)||segs[segs.length-1],fr=R[F.road||L[F.link].to],fs=F.road?F.rs0+foc-F.s0:L[F.link].sb,m=cell(fr,fs);
 const w={id:fr.id,road:fr.road,nm:fr.nm,dir:fr.dir[m]||'',hw:fr.hw,tab:fr.tab,aadt:fr.aadt[m],trk:fr.trk,c,e,up,n0:nb(fr,fs),lanes,mph,hot:[h0,h1],cut,segs,P0,_S:S,cls:lanes.map((_,k)=>{const g=segNow({segs},k*50+25);return g.road?R[g.road].road:2})};
 /* side corridors: road left behind (split) and road being joined (merge) */
 const cand=[];for(const j of joints){const x=R[j.l.from],y=R[j.l.to],tn=j.l.kind==='turn';if(j.a>-400&&j.a<3600&&x.len-j.l.sa>40)cand.push({kind:'split',s0:j.a,s1:Math.min(3650,j.a+Math.min(1200,x.len-j.l.sa)),r:x,rs0:j.l.sa,j:j.a,tn});if(j.b>-350&&j.b<3650&&j.l.sb>40)cand.push({kind:'merge',s0:Math.max(-400,j.b-Math.min(1200,j.l.sb)),s1:j.b,r:y,rs0:0,j:j.b,sb:j.l.sb,tn})}
 cand.sort((p,q)=>Math.abs(p.j-foc-150)-Math.abs(q.j-foc-150));w.side=cand.slice(0,2).sort((p,q)=>p.j-q.j).map(d=>{const f=d.kind==='split'?s=>d.rs0+s-d.s0:s=>d.sb+s-d.j,q=strip(d.r,f),n=[],v=[];for(let k=0;k<NK;k++){const a=k*50,b=a+50,inn=d.kind==='split'?b>d.s0:a<d.s1,t=clamp(f(a+25),0,d.r.len);if(inn){const u=clamp(d.kind==='split'?Math.max(f(a),d.rs0+.1):f(a),0,d.r.len),z=clamp(d.kind==='merge'?Math.min(f(b),d.sb):f(b),0,d.r.len);n.push(d.kind==='merge'&&b>=d.s1?nl(d.r,d.sb-.5):nl(d.r,u,Math.max(z,u+.1)));v.push(d.r.mph[cell(d.r,t)])}else{n.push(lanes[k]);v.push(mph[k])}}
  if(d.kind==='split'){/* before the gore, and after the merge, the side is the path itself */for(let i=0;i<NP;i++)if(-400+i*10<d.s0){for(let t=0;t<3;t++)q.c[i*3+t]=c[i*3+t];q.e[i]=e[i]+stepAt(cut,-400+i*10)*LW}}else for(let i=0;i<NP;i++)if(-400+i*10>d.s1){for(let t=0;t<3;t++)q.c[i*3+t]=c[i*3+t];q.e[i]=e[i]+stepAt(cut,-400+i*10)*LW}
  return{kind:d.kind,s0:d.s0,s1:d.s1,id:d.r.id,road:d.r.road,rs0:d.kind==='split'?d.rs0:f(d.s0),turn:d.tn,...q,lanes:n,mph:v}});
 /* opposite carriageway of the road under the player */
 w.opp=null;const os=F.road?F:segs.find(g=>g.road===fr.id),op=R[fr.opp];if(F.road&&op){const sm=clamp((Math.max(os.s0,-400)+Math.min(os.s1,3650))/2,foc-600,foc+1800),p=rpt(fr,os.rs0+sm-os.s0),so=snap(op,p[0],p[1]);if(so.d<220){const k=Math.round((so.s-(3250-sm))/50)*50,q=strip(op,u=>u+k),n=[];for(let i=0;i<NK;i++)n.push(nl(op,clamp(i*50+k,0,op.len),clamp(i*50+k+50,.1,op.len)));w.opp={id:op.id,road:op.road,...q,lanes:n,rs0:k,s0:Math.max(-400,-k),s1:Math.min(3650,op.len-k)};/* not where the path itself runs on it, as after a U-turn */for(const g of [...segs,...w.side])if((g.link===undefined?g.id:g.road)===op.id){const x=g.rs0-k,y=x+g.s1-g.s0,z=w.opp;if(!z||y<=z.s0||x>=z.s1)continue;if(x-z.s0>z.s1-y)z.s1=x;else z.s0=y;if(z.s1-z.s0<30)w.opp=null}}}
 /* choices */
 w.opts=[];const taken=new Set(segs.map(g=>g.link));for(const g of segs)if(g.road)for(const l of from[g.road]){if(!isL(l)||taken.has(l.id))continue;const s=g.s0+l.sa-g.rs0;if(s<Math.max(g.s0,-400)||s>=Math.min(g.s1,3650))continue;w.opts.push({s,link:l.id,kind:l.kind,side:l.side||'R',label:l.label,lane:geo(l).ia,to:l.to,sb:l.sb})}w.opts.sort((a,b)=>a.s-b.s);
 w.sig=[];for(const g of segs)if(g.road){const r=R[g.road];for(const t of r.sig||[]){const s=g.s0+t-g.rs0;const b=s-stopOff(r,t);if(b>=Math.max(-400,g.s0)&&b<Math.min(3650,g.s1))w.sig.push({s:b,mid:s,ph:phase(r,t),xing:null})}(W.xings||[]).forEach((x,k)=>{if(x.road!==r.id)return;const s=g.s0+x.s-g.rs0;if(s>=Math.max(-400,g.s0)&&s<Math.min(3650,g.s1))w.sig.push({s,ph:0,xing:x,k})})}w.sig.sort((a,b)=>a.s-b.s);
 w.end=S[S.length-1].dead?S[S.length-1].P+S[S.length-1].L-P0:null;
 w.near=nearOf(w);w.ms=performance.now()-t0;return w};
const linkIdx=()=>{const m=new Map;for(const id in L){const l=L[id];if(l.kind==='turn')continue;const g=geo(l);for(let t=0;t<=g.len;t+=60){const p=lpt(g,t,[0,0,0]),k=gk(Math.floor(p[0]/G2),Math.floor(p[1]/G2));const a=m.get(k)||[];if(!a.length)m.set(k,a);if(!a.includes(l))a.push(l)}}return m};let LI=null,LIw=null;
const nearOf=w=>{const c=w.c,Q=[];for(let i=0;i<NP;i+=9)Q.push([c[i*3],c[i*3+1],i]);const cells=new Set;for(const[x,y]of Q)for(let i=Math.floor((x-NEAR)/G2);i<=Math.floor((x+NEAR)/G2);i++)for(let j=Math.floor((y-NEAR)/G2);j<=Math.floor((y+NEAR)/G2);j++)cells.add(gk(i,j));
 if(LIw!==W){LI=linkIdx();LIw=W}const nd=(x,y)=>{let m=1e18,k=0;for(const q of Q){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<m){m=d;k=q[2]}}return[m,k]},hit=new Map,ls=new Set;
 for(const k of cells){for(const v of idx.get(k)||[]){const r=v/4096|0,i=v&4095,q=C(W.roads[r]);if(nd(q[i*15],q[i*15+1])[0]<NEAR*NEAR){if(!hit.has(r))hit.set(r,[]);hit.get(r).push(i)}}for(const l of LI.get(k)||[])ls.add(l)}
 const used={};const ex=(id,a,b)=>(used[id]||(used[id]=[])).push([a,b]);for(const g of w.segs)if(g.road)ex(g.road,g.rs0,g.rs0+g.s1-g.s0);for(const d of w.side)ex(d.id,d.rs0,d.rs0+d.s1-d.s0);if(w.opp)ex(w.opp.id,w.opp.rs0+w.opp.s0,w.opp.rs0+w.opp.s1);
 const out=[],fin=o=>{let b=1e18,B=0,K=0;const q=o.c,n=q.length/3;for(let i=0;i<n;i+=4){const[d,k]=nd(q[i*3],q[i*3+1]);if(d<b){b=d;B=i;K=k}}b=1e18;const B0=B,K0=K;for(let i=Math.max(0,B0-4);i<=Math.min(n-1,B0+4);i++)for(let k=Math.max(0,K0-9);k<=Math.min(NP-1,K0+9);k++){const d=(q[i*3]-c[k*3])**2+(q[i*3+1]-c[k*3+1])**2;if(d<b){b=d;B=i;K=k}}o.d=Math.sqrt(b);o.s=-400+K*10;o.dz=q[B*3+2]-c[K*3+2];out.push(o)};
 for(const[ri,a]of hit){const r=W.roads[ri];a.sort((x,y)=>x-y);let runs=[];for(const i of a){const e=runs[runs.length-1];if(e&&i*50<=e[1]+50)e[1]=i*50+50;else runs.push([i*50,i*50+50])}for(const[x,y]of used[r.id]||[]){const o=[];for(const[p,q]of runs){if(y<=p||x>=q){o.push([p,q]);continue}if(x-p>10)o.push([p,x]);if(q-y>10)o.push([y,q])}runs=o}
  const cc=C(r),N=cc.length/3;for(let[p,q]of runs){const i=Math.floor(p/10),j=Math.min(N-1,Math.ceil(q/10));if(j-i<1)continue;const e=[],n=[],up=[];for(let k=i;k<=j;k++){up.push(isUp(r,k*10));e.push(eR(r,k*10));n.push(nl(r,Math.min(k*10,r.len-1)))}fin({id:r.id,road:r.road,fw:!r.road,opp:r.opp,kind:r.road?'street':'fw',link:null,rs0:i*10,c:Array.from(cc.subarray(i*3,j*3+3)),e,up,lanes:n,n0:nb(r,p)})}}
 const my=new Set(w.segs.map(g=>g.link));for(const l of ls){if(my.has(l.id))continue;const g=geo(l),m=Math.max(2,Math.ceil(g.len/10)),q=[],o=[0,0,0],e=[];let ok=0;for(let i=0;i<=m;i++){lpt(g,g.len*i/m,o);q.push(o[0],o[1],o[2]);e.push(l0(g,g.len*i/m));if(!ok&&nd(o[0],o[1])[0]<NEAR*NEAR)ok=1}if(ok)fin({id:l.id,road:2,fw:false,opp:null,link:l.id,kind:l.kind,from:l.from,to:l.to,rs0:0,c:q,e,up:e.map(()=>0),lanes:e.map((_,i)=>lnl(l,g.len*i/m)),n0:1})}
 return out};
/* scenery from tiles; async because of the fetches */
const scenery=async w=>{const c=w.c,Q=[];for(let i=0;i<NP;i+=9)Q.push([c[i*3],c[i*3+1],c[i*3+2]]);const ks=tilesOf(Q),T=(await Promise.all(ks.map(tile))).filter(Boolean),t0=performance.now(),R2=World.RB**2,N2=NEAR**2,near=(x,y,m)=>{for(const q of Q){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<m)return 1}return 0};
 w.b=[];w.r=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of Q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}for(const t of T){for(const b of t.b)if(near(b[4][0],b[4][1],R2))w.b.push(b);for(const r of t.r){const q=r[2];for(let i=0;i<q.length;i+=9)if(near(q[i],q[i+1],N2)||near(q[q.length-3],q[q.length-2],N2)){w.r.push(r);break}}}
 const sz=W.tile||1000,n=T.find(t=>t.ter)?.ter.n||26,st=sz/(n-1),X=Math.floor((x0-NEAR)/st),Y=Math.floor((y0-NEAR)/st),nx=Math.ceil((x1+NEAR)/st)-X+1,ny=Math.ceil((y1+NEAR)/st)-Y+1,z=new Float64Array(nx*ny).fill(NaN);
 for(const t of T){if(!t.ter)continue;const[ix,iy]=t.k.split('_').map(Number),a=ix*(n-1)-X,b=iy*(n-1)-Y;for(let j=0;j<n;j++){const q=j+b;if(q<0||q>=ny)continue;for(let i=0;i<n;i++){const p=i+a;if(p>=0&&p<nx)z[q*nx+p]=t.ter.z[j*n+i]}}}
 const sw=(a,d,m)=>{let v=NaN;for(let i=0;i<m;i++){const k=a+i*d;if(z[k]===z[k])v=z[k];else if(v===v)z[k]=v}v=NaN;for(let i=m-1;i>=0;i--){const k=a+i*d;if(z[k]===z[k])v=z[k];else if(v===v)z[k]=v}};for(let j=0;j<ny;j++)sw(j*nx,1,nx);for(let i=0;i<nx;i++)sw(i,nx,ny);const dz=Q[0][2];for(let i=0;i<z.length;i++)if(z[i]!==z[i])z[i]=dz;
 w.ter={x:X*st,y:Y*st,nx,ny,step:st,z:Array.from(z)};w.ms+=performance.now()-t0;w.tiles=ks.length;return w};
/* ---- moving on ---- */
const FOC=375,clip=(S,P)=>{let i=0;while(i<S.length-1&&S[i].P+S[i].L<P-450)i++;return S.slice(i).map(g=>({...g}))};
World.start=async(road,s)=>{const r=R[road],a=Math.max(0,s-600),n=nextOf(r,s),S=[{road,a,P:a-s,L:(n?n.sa:r.len)-a}];return scenery(compose(S,0,0))};
const shift=s=>Math.max(0,Math.floor((s-350)/50)*50);
World.extend=async(w,s)=>{const ds=shift(s),P0=w.P0+ds;return{win:await scenery(compose(clip(w._S,P0),P0,Math.max(s-ds,0))),ds}};
/* path switched onto a link; everything before the gore stays exactly as it was */
const swap=(w,l,s)=>{const P=w.P0+s;let S=clip(w._S,P-900),b=-1,m=1e18;S.forEach((g,i)=>{if(g.road!==l.from)return;const q=g.P+l.sa-g.a;if(l.sa<g.a-.01||q>g.P+g.L+.01)return;const d=Math.abs(q-P);if(d<m){m=d;b=i}});if(b<0)return null;S=S.slice(0,b+1);const e=S[b];e.L=l.sa-e.a;delete e.dead;const g=segL(l);g.P=e.P+e.L;if(l.kind==='ramp'&&g.L>=200){const q=Math.round((g.P+g.L)/50)*50-g.P;g.k=g.L/q;g.L=q}S.push(g);push(S,l,g.P+g.L);return S};
const PV=new Map;/* prepared takes */
World.take=async(w,link,s)=>{const key=link+'|'+w.P0+'|'+w._S.length,c=PV.get(key);PV.delete(key);if(c){const v=await c;if(v&&s-v.ds>=0&&s-v.ds<1200)return v}const l=L[link],S=l&&swap(w,l,s);if(!S)throw Error('take: '+link+' is not ahead on this road');const ds=shift(s),P0=w.P0+ds;return{win:await scenery(compose(S,P0,s-ds)),ds}};
World.prep=(w,link,s)=>{const key=link+'|'+w.P0+'|'+w._S.length;if(!PV.has(key)){if(PV.size>4)PV.delete(PV.keys().next().value);PV.set(key,(async()=>{try{const l=L[link],S=swap(w,l,s);if(!S)return null;const ds=shift(s),P0=w.P0+ds;return{win:await scenery(compose(S,P0,s-ds)),ds}}catch{return null}})())}return PV.get(key)};
World.due=(w,s,rt)=>{if(s>1500)return true;if(rt&&s>700){const g=World.guide(w,s,rt);if(g.link&&g.dist>400&&s+g.dist>2600)return true}return false};
World.preload=(w,s)=>{const p=[],o=[0,0,0],add=(r,a,b)=>{for(let t=a;t<b&&t<r.len;t+=200){rpt(r,t,o);p.push([o[0],o[1]])}},e=w._S[w._S.length-1];if(e.road)add(R[e.road],Math.max(e.a,e.a+w.P0+s+3000-e.P),e.a+w.P0+s+5200-e.P);for(const q of w.opts)if(q.s>s-20&&q.s<s+1500)add(R[q.to],Math.max(0,q.sb-200),q.sb+1800);const k=tilesOf(p);k.slice(0,60).forEach(tile);return k.length};
World.next=(w,s)=>w.opts.filter(o=>o.s>s-10);
/* is the driver taking this choice? lane = current lane (rounded), sig = blinker -1|0|1, v m/s, s0/s1 = before/after this step */
World.taking=(w,o,s0,s1,lane,sig,v)=>o.kind==='ramp'?s0<o.s&&s1>=o.s&&(o.side==='L'?lane<=0&&sig<0:lane>=o.lane):s1>=o.s-45&&s1<=o.s+4&&v<13&&(o.side==='L'?sig<0&&lane<=0:sig>0&&lane>=World.lanesAt(w,Math.min(s1,o.s-1))-1);
/* ---- routing ---- */
const tt=r=>{if(r._t)return r._t;const n=r.lanes.length,t=new Float32Array(n+1);for(let i=0;i<n;i++)t[i+1]=t[i]+50/(Math.max(10,r.mph[i]||35)*.447*(r.road?.85:.95));for(const s of r.sig||[])for(let i=cell(r,s)+1;i<=n;i++)t[i]+=9;for(const s of (W.xings||[]).filter(x=>x.road===r.id))for(let i=cell(r,s.s)+1;i<=n;i++)t[i]+=4;return r._t=t};
const tm=(r,a,b)=>{const t=tt(r),f=s=>{const k=clamp(s/50,0,t.length-1),i=Math.min(t.length-2,k|0);return t[i]+(t[i+1]-t[i])*(k-i)};return f(b)-f(a)};
const PEN={ramp:3,turn:0,cont:0,uturn:150};
const dij=(A,B)=>{const best=new Map,H=[],up=(c,x)=>{H.push([c,x]);let i=H.length-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const a=H[0],b=H.pop();if(H.length){H[0]=b;let i=0;for(;;){let j=2*i+1;if(j>=H.length)break;if(j+1<H.length&&H[j+1][0]<H[j][0])j++;if(H[i][0]<=H[j][0])break;[H[i],H[j]]=[H[j],H[i]];i=j}}return a};
 const relax=(rid,s,c,prev,m,land)=>{const r=R[rid];const stop=nextOf(r,s);for(const g of B)if(g.road===rid&&g.s>=s-5&&(!stop||g.s<=stop.sa)){up(c+tm(r,s,Math.max(s,g.s))+(g.pen||0),{end:g,prev,m:m+Math.max(0,g.s-s)})}
  for(const l of from[rid]){if(l.sa<s+(land?25:20)||stop&&l.sa>stop.sa)continue;const d=l.sa-s,one=isL(l);let p=PEN[l.kind];if(l.kind==='turn')p+=l.back?30:l.side==='L'?14:6;/* room to change lanes */if(one&&land){const w=r.road?180:700,x=l.side===land?0:1;if(d<w)p+=(1-d/w)*(x?60:12)}up(c+tm(r,s,l.sa)+p+geo(l).len/((l.mph||15)*.447),{l,prev,m:m+d+geo(l).len})}};
 relax(A.road,A.s,0,null,0,A.land||null);while(H.length){const[c,x]=pop();if(x.end){const o=[];let q=x.prev;while(q){o.push(q.l.id);q=q.prev}return{links:o.reverse(),m:x.m,t:c,to:{road:x.end.road,s:x.end.s,nm:x.end.nm},i:0}}if(best.has(x.l.id))continue;best.set(x.l.id,c);relax(x.l.to,x.l.sb,c,x,x.m,x.l.side||'R')}return null};
/* destination may be a place on either side of the road */
World.route=(a,b)=>{const B=[{road:b.road,s:b.s,nm:b.nm}],r=R[b.road],o=R[r.opp];if(o&&!b.strict){const p=rpt(r,b.s),q=snap(o,p[0],p[1]);if(q.d<130)B.push({road:o.id,s:q.s,nm:b.nm,pen:r.road?25:0})}return dij(a.link?{road:L[a.link].to,s:L[a.link].sb}:a,B)};
/* same trip, starting on whichever side of the road is quicker */
World.best=(a,b)=>{const x=World.route(a,b),r=R[a.road],o=R[r.opp];let from=a,rt=x;if(o){const p=rpt(r,a.s),q=snap(o,p[0],p[1]);if(q.d<130){const y=World.route({road:o.id,s:q.s},b);if(y&&(!x||y.t<x.t)){rt=y;from={road:o.id,s:q.s}}}}return rt&&{from,rt}};
const far=m=>{const f=m/.3048;if(f<950){return Math.max(50,Math.round(f/(f<300?50:100))*(f<300?50:100))+' ft'}const d=m/MI;return(d<9.95?d.toFixed(1).replace('.0',''):Math.round(d))+' mi'};
World.dist=far;
World.guide=(w,s,rt)=>{const p=World.loc(w,s),k=rt.links;let i=rt.i||0,d=0,rd,rs;if(p.link){const j=k.indexOf(p.link,Math.max(0,i-1));if(j>=0)i=j+1;d=p.left;rd=L[p.link].to;rs=L[p.link].sb}else{rd=p.road;rs=p.s}
 /* skip links already driven */
 let j=i;while(j<k.length&&!(L[k[j]].from===rd&&L[k[j]].sa>=rs-12))j++;const okEnd=rt.to.road===rd&&rt.to.s>=rs-40;if(j>=k.length&&!okEnd){return{text:p.link?'Stay on the ramp':'New route needed',link:null,dist:0,side:null,off:!p.link||j>=k.length}}
 i=j;rt.i=i;while(i<k.length&&!isL(L[k[i]])&&L[k[i]].kind==='cont'){const l=L[k[i]];d+=l.sa-rs+geo(l).len;rd=l.to;rs=l.sb;i++}
 const here=R[rd].nm;if(i>=k.length){d+=rt.to.s-rs;const arr=d<25;return{text:arr?`Arrived: ${rt.to.nm||here}`:d>3*MI?`Stay on ${here} for ${far(d)}`:`Arrive: ${rt.to.nm||here} ${far(d)}`,link:null,dist:Math.max(0,d),side:null,arrive:true,done:arr}}
 const l=L[k[i]],sd=l.side==='L'?'left':'right';d+=l.sa-rs;d=Math.max(0,d);const lit=l.kind==='turn'&&(R[l.from].sig||[]).some(t=>Math.abs(t-l.sa)<60),o={link:l.id,dist:d,side:l.side||'R',kind:l.kind,label:l.label};
 const fw=!R[l.from].road;if(d>(fw?3:1.5)*MI)o.text=`Stay on ${here} for ${far(d)}`;else if(l.kind==='uturn')o.text=`${d<60?'Follow the road round':'Road loops back in '+far(d)}: ${l.label}`;else{const v=l.kind==='ramp'?(fw?'Exit '+sd:'Take the ramp on the '+sd):l.back?'Make a U-turn':'Turn '+sd;o.text=d<(fw?120:80)?`${v}${lit?' at the light':fw?' now':' here'}: ${l.label}`:lit&&d<350?`${v} at the light, ${far(d)}: ${l.label}`:`${v} in ${far(d)}: ${l.label}`}return o};
/* ---- overview ---- */
World.project=(lon,lat)=>[(lon+97.28)*Math.cos(32.75*Math.PI/180)*111320,(lat-32.87)*110900];
World.unproject=(x,y)=>[x/(Math.cos(32.75*Math.PI/180)*111320)-97.28,y/110900+32.87];
World.pos=(road,s,off=0)=>{const r=R[road],p=rpt(r,s),u=rdir(r,s);return[p[0]+u[1]*off,p[1]-u[0]*off,p[2],Math.atan2(-u[0],u[1])]};
World.lane=(road,s,l)=>World.pos(road,s,l*LW+eR(R[road],s));
World.linkLine=id=>{const g=geo(L[id]);return Array.from(g.d)};
World.routeLine=(a,rt)=>{const o=[],p=[0,0,0],add=(r,x,y)=>{for(let s=x;s<y;s+=50){rpt(R[r],s,p);o.push(p[0],p[1])}rpt(R[r],y,p);o.push(p[0],p[1])};let r=a.road,s=a.s;for(const k of rt.links){const l=L[k],g=geo(l);if(l.from!==r){r=l.from;s=0}add(r,Math.min(s,l.sa),l.sa);for(let i=0;i<=g.N;i+=8)o.push(g.d[i*3],g.d[i*3+1]);r=l.to;s=l.sb}if(rt.to.road===r&&rt.to.s>s)add(r,s,rt.to.s);return o};
let MD=null;World.mapData=()=>{if(MD&&MD.w===W)return MD;const dp=(P,a,b,e,K)=>{let m=0,k=-1;const x=P[b][0]-P[a][0],y=P[b][1]-P[a][1],l=Math.hypot(x,y)||1;for(let i=a+1;i<b;i++){const d=Math.abs((P[i][0]-P[a][0])*y-(P[i][1]-P[a][1])*x)/l;if(d>m){m=d;k=i}}if(m>e){dp(P,a,k,e,K);dp(P,k,b,e,K)}else K.push(b)};let B=[1e9,1e9,-1e9,-1e9];const roads=W.roads.map(r=>{const c=C(r),P=[];for(let i=0;i<c.length/3;i+=5)P.push([c[i*3],c[i*3+1]]);const n=c.length/3-1;P.push([c[n*3],c[n*3+1]]);const K=[0];dp(P,0,P.length-1,8,K);const l=[];for(const k of K){const[x,y]=P[k];l.push(Math.round(x),Math.round(y));B=[Math.min(B[0],x),Math.min(B[1],y),Math.max(B[2],x),Math.max(B[3],y)]}return{id:r.id,nm:r.nm,hw:r.hw,road:r.road,opp:r.opp,l}});return MD={w:W,map:W.map||[],roads,places:World.places.map(p=>{const q=rpt(R[p.road],p.s);return{...p,x:q[0],y:q[1]}}),bounds:B}};
World._={geo,rpt,compose,nl,eR,tile,idx:()=>idx,cache:TC};
globalThis.World=World})();
