/* Props: buses, stops, trains, track, level crossings, signs, decals, markers. Global THREE r160.
   Metres, things face -Z, +X is right, y=0 is the ground (rail things: y=0 is the top of the rail). */
(function(root){'use strict';
const T=root.THREE,col=new T.Color,PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
let NIGHT=false;const C=new Map,own=new Set;                       // shared cache; live objects that follow night()
const memo=(k,f)=>{let v=C.get(k);if(!v)C.set(k,v=f());return v};
/* ---------- materials: one lit material for everything. attribute mat = [roughness, metalness, glow]
   glow: .5 interior surface, 1..1.5 window (bottom..top, people inside), 2 lamp that is always on ---------- */
const PAINT=[.32,.25,0],GLASS=[.06,.6,0],DARK=[.75,.1,0],INT=[.85,0,.5],LAMP=[.5,0,2],STEEL=[.42,.65,0],STONE=[.95,0,0],WIN='win';
const lit=(nt=NIGHT)=>memo('lit'+nt,()=>{const m=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:nt?1.6:1});if(nt)m.defines={STANDARD:'',NITE:1};
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 mat;varying vec3 vMat;varying vec3 vLP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=mat;vLP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vMat;varying vec3 vLP;float hh(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 inside(float t,float h){float c=floor(h/.78),f=(fract(h/.78)-.5)*.78,r=hh(c+3.),y=t*1.25;vec3 k=mix(vec3(.30,.245,.18),vec3(.82,.70,.50),smoothstep(0.,1.,t));k*=.86+.14*hh(floor(h/1.56));
 float seat=step(y,.34)*step(abs(f),.27),hd=step(length(vec2(f+(r-.5)*.12,(y-.56)*.8)),.098),sh=step(length(vec2((f+(r-.5)*.12)*.72,y-.2)),.225);
 k=mix(k,vec3(.055,.085,.16),seat);if(r>.52)k=mix(k,vec3(.07,.06,.06),max(hd,sh));return k+vec3(.5,.48,.4)*smoothstep(.88,.93,t)*step(abs(fract(h/2.6)-.5),.36);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMat.y;')
  .replace('#include <emissivemap_fragment>',`float gz=vMat.z;
#ifdef NITE
 if(gz>1.75)totalEmissiveRadiance+=vColor*1.6;else if(gz>.99)totalEmissiveRadiance+=inside((gz-1.)*2.,vLP.z+vLP.x)*.78;else if(gz>.25)totalEmissiveRadiance+=vColor*vec3(1.,.9,.72)*1.5;else totalEmissiveRadiance+=vColor*.05;
#else
 if(gz>1.75)totalEmissiveRadiance+=vColor;else if(gz>.99)totalEmissiveRadiance+=inside((gz-1.)*2.,vLP.z+vLP.x)*vec3(.035,.045,.055);else if(gz>.25)totalEmissiveRadiance+=vColor*.16;
#endif`)};
 return m});
const canvas=(w,h,f,wrap)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const glowTex=()=>memo('glowTex',()=>canvas(128,64,g=>{[[[0,1],[.09,.8],[.35,.24],[1,0]],[[0,.8],[.3,.62],[.65,.22],[1,0]]].forEach((S,i)=>{const x=32+i*64,k=g.createRadialGradient(x,32,0,x,32,31);for(const[a,v]of S)k.addColorStop(a,`rgba(255,255,255,${v})`);g.fillStyle=k;g.fillRect(i*64,0,64,64)})}));
/* additive glow: billboards in one draw call; sz=0 keeps a quad flat (pools of light on the road) */
const glowMat=()=>memo('glow',()=>{const m=new T.MeshBasicMaterial({map:glowTex(),vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float sz;').replace('#include <project_vertex>','#include <project_vertex>\nif(sz>0.){float on=step(.004,max(color.r,max(color.g,color.b)));mvPosition.xy+=(uv*vec2(2.,1.)-.5)*sz*on*(1.+clamp((-mvPosition.z-50.)/160.,0.,1.8));mvPosition.z+=.22;gl_Position=projectionMatrix*mvPosition;}')};return m});
const shadeMat=()=>memo('shade',()=>new T.MeshBasicMaterial({map:canvas(64,64,g=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(0,0,0,.9)');k.addColorStop(.45,'rgba(0,0,0,.62)');k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false,opacity:.75}));
/* ---------- geometry builder ---------- */
const B=()=>({P:[],N:[],C:[],M:[],D:null,open:null,tf:null});
const v0=new T.Vector3,v1=new T.Vector3,v2=new T.Vector3;
const vert=(b,p,n,c,m)=>{let x=p[0],y=p[1],z=p[2],q=n;if(b.tf){v0.set(x,y,z).applyMatrix4(b.tf);x=v0.x;y=v0.y;z=v0.z;v1.set(n[0],n[1],n[2]).transformDirection(b.tf);q=[v1.x,v1.y,v1.z]}b.P.push(x,y,z);b.N.push(q[0],q[1],q[2]);b.C.push(c.r,c.g,c.b);b.M.push(m[0],m[1],m[2]);if(b.D){if(b.open){const o=b.open(p);b.D.push(o[0]-x,o[1]-y,o[2]-z)}else b.D.push(0,0,0)}};
const cc={},hex=c=>cc[c]??=new T.Color(c);
const winMat=(t)=>[GLASS[0],GLASS[1],1+cl(t)*.5];
/* flat polygon (convex), wound to face `out`; ts = window height per point */
const poly=(b,ps,out,c,m,ts)=>{const[a,d,e]=ps,ux=d[0]-a[0],uy=d[1]-a[1],uz=d[2]-a[2],wx=e[0]-a[0],wy=e[1]-a[1],wz=e[2]-a[2];let n=[uy*wz-uz*wy,uz*wx-ux*wz,ux*wy-uy*wx];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);const f=n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0;if(f)n=n.map(q=>-q);const k=hex(c),mm=i=>m===WIN?winMat(ts[i]):m;
 for(let i=1;i<ps.length-1;i++)for(const j of f?[0,i+1,i]:[0,i,i+1])vert(b,ps[j],n,k,mm(j))};
const side=(b,q,x,z0,z1,y0,y1,c,m,ts)=>poly(b,[[q*x,y0,z0],[q*x,y0,z1],[q*x,y1,z1],[q*x,y1,z0]],[q,0,0],c,m,ts||[0,0,1,1]);
const face=(b,q,z,x0,x1,y0,y1,c,m,ts)=>poly(b,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,q],c,m,ts||[0,0,1,1]);
const flat=(b,y,x0,x1,z0,z1,c,m)=>poly(b,[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,1,0],c,m);
const put=(b,g,c,m)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position.array,n=g.attributes.normal.array,k=hex(c);for(let i=0;i<p.length;i+=3)vert(b,[p[i],p[i+1],p[i+2]],[n[i],n[i+1],n[i+2]],k,m)};
const box=(b,w,h,l,x,y,z,c,m=DARK)=>put(b,new T.BoxGeometry(w,h,l).translate(x,y,z),c,m);
const cyl=(b,r0,r1,h,n,x,y,z,ax,c,m=DARK,open)=>{const g=new T.CylinderGeometry(r1,r0,h,n,1,!!open);if(ax==='x')g.rotateZ(PI/2);if(ax==='z')g.rotateX(PI/2);put(b,g.translate(x,y,z),c,m)};
const disc=(b,r,n,x,y,z,q,c,m=DARK)=>{const g=new T.CircleGeometry(r,n).rotateY(q);put(b,g.translate(x,y,z),c,m)};
const geo=b=>{const g=new T.BufferGeometry,f=(k,a)=>g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),3));f('position',b.P);f('normal',b.N);f('color',b.C);f('mat',b.M);if(b.D){g.morphAttributes.position=[new T.BufferAttribute(new Float32Array(b.D),3)];g.morphTargetsRelative=true}g.computeBoundingSphere();return g};
/* closed rounded body: plan outline [x,z,tag] clockwise from above, levels [y,inset], face(tag,band)->[colour,mat]|null */
const shell=(b,plan,lev,face,o={})=>{const n=plan.length,nk=lev.length,V=[],N=[],on=[];
 for(let j=0;j<n;j++){const a=plan[(j+n-1)%n],c=plan[(j+1)%n];const dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1;on.push([dz/l,-dx/l])}
 for(let k=0;k<nk;k++)for(let j=0;j<n;j++){const y=lev[k][0],i=lev[k][1],p=[plan[j][0]-on[j][0]*i,y,plan[j][1]-on[j][1]*i];V.push(o.bend?o.bend(p):p);N.push([0,0,0])}
 const top=(nk-1)*n,F=[];for(let k=0;k<nk-1;k++)for(let j=0;j<n;j++){const j1=(j+1)%n,q=[k*n+j,(k+1)*n+j,(k+1)*n+j1,k*n+j1];F.push([q,j,k])}
 const cen=[0,0,0];for(let j=0;j<n;j++)for(let a=0;a<3;a++)cen[a]+=V[top+j][a]/n;V.push(cen);N.push([0,1,0]);
 const acc=(a,q,r)=>{const A=V[a],Q=V[q],R=V[r],x=(Q[1]-A[1])*(R[2]-A[2])-(Q[2]-A[2])*(R[1]-A[1]),y=(Q[2]-A[2])*(R[0]-A[0])-(Q[0]-A[0])*(R[2]-A[2]),z=(Q[0]-A[0])*(R[1]-A[1])-(Q[1]-A[1])*(R[0]-A[0]);for(const i of[a,q,r]){N[i][0]+=x;N[i][1]+=y;N[i][2]+=z}};
 for(const[q]of F){acc(q[0],q[1],q[2]);acc(q[0],q[2],q[3])}for(let j=0;j<n;j++)acc(V.length-1,top+(j+1)%n,top+j);for(const v of N){const l=Math.hypot(...v)||1;v[0]/=l;v[1]/=l;v[2]/=l}
 const wy=o.win||[0,1],T3=(i,c,m)=>vert(b,V[i],N[i],c,m===WIN?winMat((V[i][1]-wy[0])/(wy[1]-wy[0])):m);
 for(const[q,j,k]of F){const r=face(plan[j][2],k,plan[j],plan[(j+1)%n]);if(!r)continue;const c=hex(r[0]);for(const i of[0,1,2,0,2,3])T3(q[i],c,r[1])}
 if(o.cap){const c=hex(o.cap[0]);for(let j=0;j<n;j++){T3(V.length-1,c,o.cap[1]);T3(top+(j+1)%n,c,o.cap[1]);T3(top+j,c,o.cap[1])}}};
/* small parts whose colours change per object: lamps, lit signs, glows */
const parts=(L,sz)=>{const P=[],U=[],Z=[],I=[],R=[];for(const q of L){const s=P.length/3;for(let i=0;i<q.p.length;i++){P.push(...q.p[i]);U.push(...q.u[i]);Z.push(q.z||0)}for(let i=1;i<q.p.length-1;i++)I.push(s,s+i,s+i+1);R.push([s,q.p.length])}
 return{P,U,Z,I,R,make(){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));if(sz)g.setAttribute('sz',new T.Float32BufferAttribute(Z,1));const c=new T.Float32BufferAttribute(new Float32Array(P.length),3);g.setAttribute('color',c);g.setIndex(I);g.computeBoundingSphere();g.boundingSphere.radius+=1;
  g.paint=(i,h,k=1)=>{col.set(h);const[s,n]=R[i];for(let v=s;v<s+n;v++)c.setXYZ(v,col.r*k,col.g*k,col.b*k);c.needsUpdate=true};return g}}};
const UQ=[[0,0],[1,0],[1,1],[0,1]],bill=(x,y,z,s)=>({p:[0,1,2,3].map(()=>[x,y,z]),u:UQ.map(u=>[u[0]/2,u[1]]),z:s}),pool=(x,z,w,l,y=.07)=>({p:[[x-w/2,y,z+l/2],[x+w/2,y,z+l/2],[x+w/2,y,z-l/2],[x-w/2,y,z-l/2]],u:UQ.map(u=>[.5+u[0]/2,u[1]])});
const mesh=(g,m,o)=>Object.assign(new T.Mesh(g,m),o||{});
const glowMesh=g=>mesh(g,glowMat(),{renderOrder:3});
const follow=(g,f)=>{own.add(new WeakRef(g));g.userData.night=f;f(NIGHT);return g};
const solid=(k,f,sh=true)=>{const m=mesh(memo('g:'+k,()=>{const b=B();f(b);return geo(b)}),lit());m.castShadow=sh;m.receiveShadow=true;m.userData.lit=1;return m};
const plain=g=>follow(g,on=>g.traverse(o=>{if(o.userData.lit)o.material=lit(on);if(o.userData.sign)o.material=signMat(o.userData.sign,on);if(o.userData.dark)o.visible=on}));
/* ---------- canvas signs ---------- */
const FONT='Overpass,"Helvetica Neue",Arial,sans-serif',fit=(g,s,w,px,wt=800)=>{do g.font=`${wt} ${px}px ${FONT}`;while(g.measureText(s).width>w&&--px>8);return px};
const signs=new Map;
const signTex=(k,w,h,f)=>{let e=signs.get(k);if(!e){if(signs.size>140){const[o,q]=signs.entries().next().value;q.t.dispose();q.d?.dispose();q.n?.dispose();signs.delete(o)}signs.set(k,e={t:canvas(w,h,f)})}return e};
const signMat=(k,nt=NIGHT)=>{const e=signs.get(k);if(!e)return null;return e[nt?'n':'d']??=new T.MeshBasicMaterial({map:e.t,transparent:true,toneMapped:false,alphaTest:.02,color:nt?(e.lit?'#fff':'#c9cec9'):'#fff'})};
const plate=(k,w,h,W,H,f,two)=>{const m=memo('plate'+w.toFixed(2)+'x'+h.toFixed(2)+!!two,()=>{const g=new T.PlaneGeometry(w,h);if(!two)return g;const q=new T.PlaneGeometry(w,h).rotateY(PI),o=new T.BufferGeometry;for(const[a,n]of[['position',3],['normal',3],['uv',2]]){const A=g.attributes[a].array,Q=q.attributes[a].array,r=new Float32Array(A.length*2);r.set(A);r.set(Q,A.length);if(a==='position')for(let i=2;i<r.length;i+=3)r[i]+=i<A.length?.012:-.012;o.setAttribute(a,new T.BufferAttribute(r,n))}o.setIndex([0,2,1,2,3,1,4,6,5,6,7,5]);return o});
 signTex(k,W,H,f);const o=mesh(m,signMat(k));o.userData.sign=k;return o};
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
/* ---------- bus ---------- */
const WHITE='#eef1f3',BLUE='#1c4c8c',GL='#1b2831',BLK='#15171a',ROUTE=['#e2622b','#2f9e62','#c8317a','#e0a51e','#7a4bb5','#1f9bb0','#c23b2e','#5a8f2a'];
const routeColor=r=>{let h=7;for(const c of String(r))h=(h*31+c.charCodeAt(0))>>>0;return ROUTE[h%ROUTE.length]};
const DOORS=[[-5.52,-4.5],[-.4,.95]],AX=[-3.62,3.42],HW=1.275,FL=.38,DT=2.44;
const arc=(cx,cz,r,a0,a1,n,tag,skip0)=>{const o=[];for(let i=skip0?1:0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r,tag])}return o};
const wheel=(b,x,z,r,q,tw=.3)=>{cyl(b,r,r,tw,16,q*x,r,z,'x','#17181b',DARK);disc(b,r*.62,12,q*(x+tw/2+.012),r,z,q*PI/2,'#a3a8ad',STEEL);disc(b,r*.3,8,q*(x+tw/2+.024),r,z,q*PI/2,'#5d6268',STEEL)};
const arch=(b,q,x,z,r,y0,cy)=>{const ps=[[q*x,y0,z-r]];for(let i=0;i<=10;i++){const a=PI-i/10*PI;ps.push([q*x,cy+Math.sin(a)*r,z+Math.cos(a)*r])}ps.push([q*x,y0,z+r]);poly(b,ps,[q,0,0],'#0c0d0f',DARK)};
const busBend=p=>{const w=1-cl((p[2]+6.1)/.55);return w>0?[p[0],p[1],p[2]+w*(.17*cl((p[1]-1.05)/1.6)**1.2)]:p};
const busGeo=c=>memo('bus'+c,()=>{const b=B();b.D=[];const R=.3,r=.17,L=6.1,x=HW;
 const plan=[...arc(x-R,-L+R,R,-PI/2,0,4,'corner'),[x,DOORS[0][0],'d'],[x,DOORS[0][1],'side'],[x,DOORS[1][0],'d'],[x,DOORS[1][1],'side'],[x,5.0,'tail'],...arc(x-r,L-r,r,0,PI/2,3,'tail'),...arc(-x+r,L-r,r,PI/2,PI,3,'tail'),[-x,5.0,'side'],...arc(-x+R,-L+R,R,PI,PI*1.5,4,'corner'),[-.5,-L-.035,'front'],[.5,-L-.035,'front']];
 plan[4][2]='side';
 // after the left front corner the outline continues into the front face
 for(let i=0;i<plan.length;i++){const a=plan[i],q=plan[(i+1)%plan.length];if(a[1]<-L+.02&&q[1]<-L+.02)a[2]='front';if(a[1]>L-.02&&q[1]>L-.02)a[2]='rear'}
 const lev=[[.3,.03],[.44,0],[.72,0],[1.14,0],[DT,0],[2.7,.012],[2.86,.07],[2.96,.19],[3.0,.4]];
 shell(b,plan,lev,(t,k)=>{const f=t==='front'||t==='corner';if(t==='d'&&k<4)return null;if(k===0)return['#24272b',DARK];if(k===1)return f?['#2b2f34',DARK]:[BLUE,PAINT];if(k===2)return t==='tail'||t==='rear'?[BLUE,PAINT]:[WHITE,PAINT];
  if(k===3)return t==='tail'||t==='rear'?[BLUE,PAINT]:f?[GL,GLASS]:[GL,WIN];if(k===4)return f?[BLK,GLASS]:t==='tail'||t==='rear'?[BLUE,PAINT]:[WHITE,PAINT];return[k>5?'#e3e7ea':WHITE,PAINT]},{bend:busBend,win:[1.14,DT],cap:['#dde1e4',PAINT]});
 for(const q of[-1,1]){const X=x+.012;
  // livery: a slanted blue sweep at the tail with a stripe in the route colour
  poly(b,[[q*X,.44,2.35+1.95],[q*X,.44,5.0],[q*X,2.7,5.0],[q*X,2.7,4.98],[q*X,1.14,4.18-.0]],[q,0,0],BLUE,PAINT);
  poly(b,[[q*X,1.14,3.95],[q*X,1.14,4.18],[q*X,2.7,4.98],[q*X,2.7,4.75]],[q,0,0],c,PAINT);
  for(const[z0,z1]of q>0?[[-5.76,-5.52],[-4.5,-.4],[.95,3.9]]:[[-5.76,3.9]])poly(b,[[q*(X+.002),1.02,z0],[q*(X+.002),1.02,z1],[q*(X+.002),1.13,z1>3?3.945:z1],[q*(X+.002),1.13,z0]],[q,0,0],c,PAINT);
  // pillars and sash
  const ps=q>0?[-5.56,-4.46,-2.95,-1.65,-.44,.99,2.3,3.55]:[-5.6,-4.75,-3.35,-1.95,-.55,.85,2.25,3.55];for(const z of ps)side(b,q,X,z-.035,z+.035,1.14,DT,'#0e1013',DARK);
  for(let i=0;i<ps.length-1;i++){const a=ps[i],d=ps[i+1];if(q>0&&(i===0||i===4)||q<0&&i===0)continue;side(b,q,X-.002,a,d,2.0,2.035,'#0e1013',DARK)}
  side(b,q,X+.004,-5.8,4.1,DT-.012,DT+.012,'#0e1013',DARK);
  for(const z of AX){arch(b,q,X+.003,z,.6,.3,.52);wheel(b,1.165,z,.48,q)}
  // mirrors, headlamp housings, side markers
  box(b,.05,.05,.5,q*1.24,2.42,-6.12,BLK);box(b,.2,.42,.1,q*1.33,2.16,-6.36,BLK);face(b,1,-6.305,q*1.33-.08,q*1.33+.08,1.99,2.33,'#8fa0ab',GLASS);
  face(b,-1,-6.142,q>0?.55:-1.0,q>0?1.0:-.55,.72,.98,'#101215',GLASS);
  for(const z of[-2.3,1.6,4.6])side(b,q,X+.004,z-.07,z+.07,.8,.85,'#e08a1a',LAMP);
  box(b,.12,.05,.05,q*.9,2.99,-5.72,'#e08a1a',LAMP);box(b,.12,.05,.05,q*.9,2.97,5.97,'#b3160e',LAMP)}
 box(b,.12,.05,.05,0,2.995,-5.70,'#e08a1a',LAMP);
 // front: wiper cowl, lower stripe, windshield divider, bike rack
 face(b,-1,-6.147,-.52,.52,.8,.92,c,PAINT);box(b,.03,1.24,.02,0,1.78,-6.085,BLK);
 for(const q of[-1,1]){box(b,.03,.62,.02,q*.42+.05,1.43,-6.13,BLK);box(b,.045,.045,.5,q*.62,.56,-6.38,'#2a2d31');box(b,.04,.36,.04,q*.62,.72,-6.62,'#2a2d31')}
 for(const z of[-6.3,-6.62])box(b,1.7,.045,.045,0,.56,z,'#2a2d31');for(const x0 of[-.7,-.35,0,.35,.7])box(b,.035,.035,.34,x0,.6,-6.46,'#4a4e54');box(b,1.3,.04,.04,0,.9,-6.62,'#2a2d31');box(b,2.3,.16,.1,0,.4,-6.13,'#1b1d20');
 // rear: window, engine grille, bumper, plate
 const Z=6.112;face(b,1,Z,-.85,.85,1.78,2.36,GL,GLASS);face(b,1,Z,-.78,.78,.8,1.5,'#14161a',DARK);for(let i=0;i<5;i++)face(b,1,Z+.012,-.74,.74,.86+i*.13,.91+i*.13,'#30343a',DARK);box(b,2.4,.2,.12,0,.42,6.13,'#1b1d20');face(b,1,6.2,-.17,.17,.34,.49,'#e9e7dc',DARK);face(b,1,Z,-.85,.85,1.56,1.7,c,PAINT);
 for(const q of[-1,1])face(b,1,Z,q*1.03-.1,q*1.03+.1,.78,1.62,'#101215',GLASS);
 // roof: air conditioner and hatch
 const hump=(z0,z1,w,h)=>shell(b,[[w-.2,z0,0],[w,z0+.25,0],[w,z1-.25,0],[w-.2,z1,0],[-w+.2,z1,0],[-w,z1-.25,0],[-w,z0+.25,0],[-w+.2,z0,0]],[[2.9,0],[2.98+h*.7,.03],[2.98+h,.16]],()=>['#d3d8dc',PAINT],{cap:['#c6ccd1',PAINT]});
 hump(2.1,5.2,.95,.3);hump(-4.4,-2.7,.85,.16);for(let i=0;i<4;i++)flat(b,3.292,-.6,.6,2.55+i*.6,2.85+i*.6,'#5d6469',DARK);
 box(b,2.1,.2,11.4,0,.3,0,'#0f1012');
 // door wells and moving leaves
 DOORS.forEach(([z0,z1],d)=>{const X=x-.02,xi=.25,i='#8d959c';poly(b,[[X,FL,z0],[X,FL,z1],[xi,FL,z1],[xi,FL,z0]],[0,1,0],'#4b5057',INT);poly(b,[[X,FL+.006,z0],[X,FL+.006,z1],[X-.07,FL+.006,z1],[X-.07,FL+.006,z0]],[0,1,0],'#ffc629',INT);poly(b,[[X,DT,z0],[X,DT,z1],[xi,DT,z1],[xi,DT,z0]],[0,-1,0],'#f4efe0',INT);
  side(b,1,xi,z0,z1,FL,DT,i,INT);poly(b,[[X,FL,z0],[xi,FL,z0],[xi,DT,z0],[X,DT,z0]],[0,0,1],'#7b838a',INT);poly(b,[[X,FL,z1],[xi,FL,z1],[xi,DT,z1],[X,DT,z1]],[0,0,-1],'#7b838a',INT);side(b,1,xi+.01,z0,z1,FL,.32+FL,'#383d44',INT);
  if(d){side(b,1,xi+.012,z0+.2,z1-.2,.75,1.35,'#2b4f86',INT);side(b,1,xi+.014,z0+.2,z1-.2,1.35,1.95,'#c8b98e',INT)}else{box(b,.24,.75,.24,xi+.2,FL+.5,z0+.34,'#33373d',INT);side(b,1,xi+.012,z0+.1,z1-.1,1.4,2.3,'#4c565e',INT)}
  cyl(b,.02,.02,DT-FL,5,xi+.3,(DT+FL)/2,(z0+z1)/2+.25,'y','#ffc629',INT,1);
  const m=(z0+z1)/2;for(const[h,e]of[[z0+.02,m-.008],[z1-.02,m+.008]]){const s=Math.sign(e-h),w=Math.abs(e-h);b.open=p=>{const u=(p[2]-h)*s,t=x+.005-p[0];return[x+.05-u,p[1],h+s*(.03+t)]};
   const a=Math.min(h,e),q=Math.max(h,e);box(b,.03,DT-FL-.03,w,x-.012,(DT+FL)/2,(h+e)/2,'#15181c',DARK);side(b,1,x+.008,a+.06,q-.06,.62,2.32,GL,WIN,[-.4,-.4,.92,.92]);side(b,-1,-(x-.03),a+.06,q-.06,.62,2.32,'#39464f',GLASS);box(b,.02,.7,.02,x+.018,1.3,e-s*.1,'#ffc629',PAINT);b.open=null}});
 return geo(b)});
/* lamps: 0-3 signs, 4,5 headlamps, 6,7 front blinkers L R, 8,9 rear blinkers, 10,11 brake, 12 high brake, 13,14 side blinkers, 15,16 reverse */
const wt=[.985,.03],qd=(x0,x1,y0,y1,z,q,u,sl=0)=>({p:q>0?[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]:[[x1,y0,z],[x0,y0,z],[x0,y1,z+sl],[x1,y1,z+sl]],u:u?[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]]:[wt,wt,wt,wt]});
const busLamps=()=>memo('busL',()=>{const S=(z0,z1,y0,y1,q,u)=>{const x=q*1.3;return{p:q>0?[[x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1]]:[[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]],u:u?[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]]:[wt,wt,wt,wt]}},z=6.13,f=-6.155;
 const L=[qd(-1.0,1.0,2.47,2.72,-5.988,-1,[0,.5,1,1],.035),qd(-.36,.36,2.46,2.7,z,1,[0,0,.28,.5]),S(-4.36,-3.05,2.1,2.4,1,[.29,0,.94,.5]),S(-5.5,-4.85,2.1,2.4,-1,[0,0,.28,.5])];
 for(const q of[-1,1])L.push(qd(q*.8-.18,q*.8+.18,.83,.95,f,-1));for(const q of[-1,1])L.push(qd(q*.8-.18,q*.8+.18,.75,.79,f,-1));
 for(const q of[-1,1])L.push(qd(q*1.03-.075,q*1.03+.075,1.38,1.56,z,1));for(const q of[-1,1])L.push(qd(q*1.03-.075,q*1.03+.075,1.1,1.33,z,1));L.push(qd(-.3,.3,2.8,2.85,6.13,1));for(const q of[-1,1])L.push(S(-4.36,-4.2,.92,.99,q));for(const q of[-1,1])L.push(qd(q*1.03-.075,q*1.03+.075,.9,1.04,z,1));return parts(L)});
const busGlow=()=>memo('busG',()=>parts([...[-1,1].map(q=>bill(q*.8,.89,-6.2,1.45)),...[-1,1].map(q=>bill(q*.8,.77,-6.2,1.3)),...[-1,1].map(q=>bill(q*1.03,1.47,6.17,1.4)),...[-1,1].map(q=>bill(q*1.03,1.21,6.17,1.7)),bill(0,2.82,6.17,1.0),...[-1,1].map(q=>bill(q*1.33,.95,-4.28,.7)),pool(0,-14.5,8.5,17),pool(0,8.6,4.6,5)],1));
const led=(g,s,x,y,w,h,al='center',px=h*.82)=>{px=fit(g,s,w*1.22,px);const m=g.measureText(s).width,k=Math.min(1,w/m);g.save();g.translate(al==='left'?x:x+w/2,y+h/2+px*.04);g.scale(k,1);g.textAlign=al;g.textBaseline='middle';g.fillText(s,0,0);g.restore()};
const busSign=(route,head)=>{const k='bus|'+route+'|'+head,e=signTex(k,1024,256,(g,w,h)=>{g.fillStyle='#0b0907';g.fillRect(0,0,w,h);const R=String(route),H=String(head||'').toUpperCase();g.fillStyle='#ffb53a';g.font=`800 104px ${FONT}`;const nw=Math.min(220,g.measureText(R).width+8);if(H){led(g,R,22,8,nw,112);led(g,H,nw+58,8,w-nw-84,112)}else led(g,R,20,8,w-40,112);
  led(g,R,12,136,262,112);led(g,H||R,306,136,640,112);g.fillStyle='rgba(8,6,4,.34)';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);for(let x=0;x<w;x+=4)g.fillRect(x,0,1,h);g.fillStyle='#fff';g.fillRect(976,192,48,64)});
 return e.d??=e.n=new T.MeshBasicMaterial({map:e.t,vertexColors:true,toneMapped:false})};
const bus=(route='',head='',o={})=>{const g=new T.Group,k=new T.Group,c=o.color||routeColor(route),bg=busGeo(c),body=mesh(bg,lit(),{castShadow:true,receiveShadow:true}),LG=busLamps().make(),GG=busGlow().make(),L=mesh(LG,busSign(route,head)),G=glowMesh(GG);
 const sh=mesh(memo('shadeP',()=>new T.PlaneGeometry(1,1).rotateX(-PI/2)),shadeMat(),{renderOrder:1});sh.scale.set(4.1,1,14.4);sh.position.y=.05;k.add(body,L,G);g.add(sh,k);
 const u=g.userData,s={br:false,sig:0,nt:NIGHT,force:null,key:''};
 const upd=()=>{const bl=s.force??(Math.floor(performance.now()/300)%2===0),key=[s.br,s.sig,s.nt,s.sig&&bl]+'';if(key===s.key)return;s.key=key;const n=s.nt,P=LG.paint,Q=GG.paint;
  for(let i=0;i<4;i++)P(i,'#fff',n?1:.95);for(const i of[0,1]){P(4+i,n?'#fff6dd':'#dfe3e4',1);Q(i,'#ffeecb',n?.8:0);
   const a=bl&&(s.sig===(i?1:-1)||s.sig===2);P(6+i,a?'#ffae1a':'#7a4a10');P(8+i,a?'#ffae1a':'#6d3d0c');P(13+i,a?'#ffae1a':'#7a4a10');Q(2+i,'#ff9a10',a?.75:0);Q(4+i,'#ff9a10',a?.9:0);Q(9+i,'#ff9a10',a?.6:0);
   P(10+i,s.br?'#ff2a18':n?'#b81208':'#74110b');Q(6+i,'#ff2410',s.br?.95:n?.36:0);P(15+i,'#b9bdbf')}
  P(12,s.br?'#ff2a18':'#5c0e09');Q(8,'#ff2410',s.br?.6:0);Q(11,'#ffe2ae',n?.24:0);Q(12,'#ff2a10',n?(s.br?.13:.04):0);G.visible=n||s.br||(!!s.sig&&bl)};
 L.onBeforeRender=()=>{if(s.sig)upd()};
 body.morphTargetInfluences=[0];
 Object.assign(u,{brake(on){s.br=!!on;upd()},sig(d,on){s.sig=d|0;s.force=on??null;upd()},doors(x){body.morphTargetInfluences[0]=cl(x)},kneel(x){k.rotation.z=-.03*cl(x);k.position.y=-.03*cl(x)},
  sign(r,h){L.material=busSign(r,h)},shadow(on){sh.visible=on},length:12.2,dispose(){LG.dispose();GG.dispose()}});
 return follow(g,n=>{s.nt=!!n;s.key='';body.material=lit(s.nt);upd()})};
/* ---------- bus stops ---------- */
const busIcon=(g,x,y,s,ink,bg)=>{g.fillStyle=ink;rr(g,x,y,s,s*.86,s*.14);g.fill();g.fillStyle=bg;rr(g,x+s*.1,y+s*.2,s*.8,s*.32,s*.05);g.fill();rr(g,x+s*.26,y+s*.07,s*.48,s*.07,s*.03);g.fill();for(const q of[.21,.79]){g.beginPath();g.arc(x+s*q,y+s*.67,s*.065,0,7);g.fill()}g.fillStyle=ink;for(const q of[.12,.7])g.fillRect(x+s*q,y+s*.8,s*.18,s*.18)};
const wrapText=(g,s,w,px,max)=>{for(;;px-=2){g.font=`800 ${px}px ${FONT}`;const L=[];let l='';for(const t of String(s).split(/\s+/)){const n=l?l+' '+t:t;if(l&&g.measureText(n).width>w){L.push(l);l=t}else l=n}L.push(l);if((L.length<=max&&L.every(q=>g.measureText(q).width<=w))||px<14)return[L.slice(0,max),px]}};
const stopSign=name=>plate('stop|'+name,.56,.84,256,384,(g,w,h)=>{g.fillStyle=BLUE;rr(g,0,0,w,h,24);g.fill();g.strokeStyle='#fff';g.lineWidth=6;rr(g,9,9,w-18,h-18,17);g.stroke();busIcon(g,64,34,128,'#fff',BLUE);g.fillStyle='#fff';rr(g,20,176,w-40,h-198,10);g.fill();g.fillStyle='#14304f';g.textAlign='center';g.textBaseline='middle';const[L,px]=wrapText(g,name||'Bus stop',w-60,46,4);L.forEach((t,i)=>g.fillText(t,w/2,176+(h-198)/2+(i-(L.length-1)/2)*px*1.08+2))},1);
const bench=(b,x,z,l)=>{for(const i of[0,1,2])box(b,.13,.04,l,x-.16+i*.16,.47,z,'#8a5b36',STONE);for(const i of[0,1])box(b,.04,.12,l,x+.24+i*.02,.66+i*.17,z,'#8a5b36',STONE);for(const q of[-1,1]){box(b,.44,.05,.06,x,.42,z+q*l*.38,'#33383e');box(b,.05,.44,.06,x-.16,.22,z+q*l*.38,'#33383e');box(b,.05,.84,.06,x+.21,.42,z+q*l*.38,'#33383e')}};
const busStop=name=>{const g=new T.Group;g.add(solid('stop',b=>{cyl(b,.035,.035,3.05,8,0,1.52,0,'y','#9ba1a6',STEEL);cyl(b,.13,.1,.06,10,0,.03,0,'y','#8b9094',STONE);box(b,1.7,.05,3.4,1.0,.0,1.9,'#b9b5aa',STONE);bench(b,1.25,1.9,1.7)}));const s=stopSign(name);s.position.set(0,2.55,0);s.position.x=.33;g.add(s);return plain(g)};
const shelter=(name='',o={})=>{const g=new T.Group,l=o.len||4.4;g.add(solid('shelter'+l,b=>{const h=2.55,c='#3a4148';box(b,2.3,.06,l+1.2,1.15,0,0,'#bdb9ae',STONE);for(const z of[-l/2,0,l/2])box(b,.08,h,.08,1.75,h/2,z,c,STEEL);for(const z of[-l/2,l/2])box(b,.08,h,.08,.55,h/2,z,c,STEEL);
  shell(b,[[1.98,-l/2-.25,0],[1.98,l/2+.25,0],[.18,l/2+.25,0],[.18,-l/2-.25,0]],[[h-.02,0],[h+.13,0],[h+.17,.05]],(t,k)=>[k?'#dfe4e7':BLUE,PAINT],{cap:['#dfe4e7',PAINT]});poly(b,[[.2,h-.02,-l/2-.2],[1.96,h-.02,-l/2-.2],[1.96,h-.02,l/2+.2],[.2,h-.02,l/2+.2]],[0,-1,0],'#e9ebea',INT);
  box(b,.1,.03,l*.7,1.1,h-.04,0,'#fff4d6',INT);for(const y of[.3,1.15])box(b,.05,.05,l,1.75,y,0,c,STEEL);bench(b,1.35,.35,l*.55);box(b,.3,.85,.3,1.45,.45,-l/2+.45,'#2f5a46');side(b,-1,-1.71,-l/2+.9,-l/2+1.75,.95,2.1,'#f3efe2',INT);cyl(b,.035,.035,3.05,8,.3,1.52,-l/2-.75,'y','#9ba1a6',STEEL)}));
 const gl=mesh(memo('shGl'+l,()=>{const b=B();for(const q of[1,-1])side(b,q,q*1.75,-l/2,l/2,.32,2.4,'#b9d3dc',GLASS);for(const z of[-l/2,l/2])for(const q of[1,-1])face(b,q,z,.6,1.7,.32,2.4,'#b9d3dc',GLASS);return geo(b)}),memo('clear',()=>new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.26,roughness:.08,metalness:.3,depthWrite:false})),{renderOrder:2});g.add(gl);
 const s=stopSign(name);s.position.set(.63,2.55,-l/2-.75);g.add(s);if(name){const n=plate('shn|'+name,l*.8,.3,1024,96,(c,w,h)=>{c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,name,w-30,74);c.fillText(name,w/2,h/2+4)});n.scale.set(1,.42,1);n.position.set(.172,2.61,0);n.rotation.y=-PI/2;g.add(n)}
 const p=memo('shG'+l,()=>parts([pool(.8,0,5.5,l+3.5,.09)],1)).make();p.paint(0,'#ffe2ae',.3);const q=glowMesh(p);q.userData.dark=1;g.add(q);return plain(g)};
/* ---------- train: articulated diesel set, cab + car + power module + car + cab ---------- */
const TW=1.41,CAB=20.9,MID=17,PWR=4.6,NB=4.1,TL=2*CAB+2*MID+PWR,NAVY='#17365f',SKY='#4d97c9',GREY='#aab2b8';
const TLV=[[.34,.06],[.8,0],[1.22,0],[1.75,0],[2.62,0],[3.02,.02],[3.34,.1],[3.6,.32],[3.7,.62]];
const bogie=(b,z)=>{box(b,2.0,.34,2.9,0,.5,z,'#23262a');for(const d of[-1.05,1.05])for(const q of[-1,1]){cyl(b,.42,.42,.13,14,q*.76,.42,z+d,'x','#4a4d51',STEEL);disc(b,.2,8,q*.84,.42,z+d,q*PI/2,'#7b8085',STEEL);box(b,.16,.2,.44,q*1.02,.44,z+d,'#2d3035')}};
const trainSkin=(b,plan,bend,nose)=>shell(b,plan,TLV,(t,k)=>{const n=t==='nose';if(t==='end')return['#1a1c1f',DARK];if(k===0)return['#33383d',DARK];if(k===1)return[nose&&n?NAVY:GREY,PAINT];if(n){if(k===3||k===4)return['#0f151b',GLASS];return[k>=5?WHITE:k===2?NAVY:WHITE,PAINT]}if(t==='shoulder'&&k<=5)return k===3||k===4?['#0f151b',GLASS]:[NAVY,PAINT];if(k===2||k===3)return[GL,WIN];return[k===4?NAVY:k>6?'#c9ced2':WHITE,PAINT]},{bend,win:[1.22,2.62],cap:['#b9bfc4',PAINT]});
const trainSides=(b,z0,z1,doors,wins)=>{for(const q of[-1,1]){const X=TW+.012;side(b,q,X,z0,z1,.82,.93,SKY,PAINT);for(const z of wins)side(b,q,X,z-.05,z+.05,1.22,2.62,'#0c0f12',DARK);
  for(const z of doors){side(b,q,X+.004,z-.78,z+.78,.42,2.78,SKY,PAINT);for(const s of[-1,1]){const a=z+s*.38;side(b,q,X+.012,a-.29,a+.29,.98,2.6,GL,WIN,[-.15,-.15,.98,.98])}side(b,q,X+.014,z-.012,z+.012,.42,2.78,'#0c0f12',DARK);side(b,q,X+.014,z-.7,z+.7,2.84,2.9,'#ffd98a',LAMP)}}};
const roofBox=(b,z0,z1,w=.85,h=.42)=>shell(b,[[w,z0+.3,0],[w,z1-.3,0],[w-.1,z1,0],[-w+.1,z1,0],[-w,z1-.3,0],[-w,z0+.3,0],[-w+.1,z0,0],[w-.1,z0,0]],[[3.5,0],[3.66+h*.75,.02],[3.66+h,.16]],()=>['#8f979d',DARK],{cap:['#a2a9ae',DARK]});
const bellows=(b,z)=>{for(let i=0;i<2;i++)box(b,2.5-.1*i,2.95,.17,0,2.0,z-.09+i*.18,i?'#202327':'#2b2f34')};
/* each geometry has its front pivot at the origin; back = distance to the rear pivot */
const cabGeo=()=>memo('cab',()=>{const b=B(),n0=-NB,e=CAB-NB-.3,NL=3.0,N=16,plan=[];for(let i=0;i<=N;i++){const a=PI*i/N-PI/2,s=Math.sign(a);// superellipse nose, left to right
   const x=TW*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.72,z=n0+NL*(1-Math.abs(Math.cos(a))**.8);plan.push([x,z,Math.abs(i+.5-N/2)>N/2-1.6?'shoulder':'nose'])}
 plan[N][2]='side';plan.push([TW,e,'end'],[-TW,e,'side']);const rot=[...plan.slice(N),...plan.slice(0,N)];
 const bend=p=>{const w=1-cl((p[2]-n0)/5.2);if(w<=0)return p;const y=p[1],g=y>1.3?2.35*cl((y-1.3)/2.45)**1.25:.35*cl((1.3-y)/1)**1.5;return[p[0]*(1-.05*w*cl((y-2)/1.7)),y-.32*w*w*cl((y-3)/.7),p[2]+g*w]};
 trainSkin(b,rot,bend,1);trainSides(b,n0+3.2,e,[3.6,11.6],[0.9,2.6,4.6,6.3,8.0,9.6,10.6,12.6,14.6]);
 for(const q of[-1,1])poly(b,[[q*(TW+.02),1.22,n0+3.05],[q*(TW+.02),1.22,n0+4.0],[q*(TW+.02),2.62,n0+5.0],[q*(TW+.02),2.62,n0+3.05]],[q,0,0],NAVY,PAINT);
 // headlamp clusters and coupler cover follow the nose
 for(const q of[-1,1]){const h=[[.5,-3.86],[.96,-3.42]].map(([x,z])=>[q*x,z]);poly(b,[[h[0][0],1.28,h[0][1]-.16],[h[1][0],1.34,h[1][1]-.2],[h[1][0],1.55,h[1][1]-.1],[h[0][0],1.47,h[0][1]-.1]],[q*.5,0,-1],'#dfe6ea',[.15,.2,0])}
 box(b,.5,.3,.3,0,.75,n0-.02,'#1b1d20');bogie(b,0);bogie(b,CAB-NB);bellows(b,e+.12);roofBox(b,3.2,7.8);roofBox(b,9.2,13.2);return geo(b)});
const midGeo=()=>memo('mid',()=>{const b=B(),a=.3,e=MID-.3;trainSkin(b,[[TW,a,'side'],[TW,e,'end'],[-TW,e,'side'],[-TW,a,'end']]);trainSides(b,a,e,[4.6,12.4],[.5,2,3.6,5.6,7.2,8.5,9.8,11.4,13.4,15,16.5]);bogie(b,MID);bellows(b,e+.12);roofBox(b,1.6,6.4);roofBox(b,10.4,15.2);return geo(b)});
const pwrGeo=()=>memo('pwr',()=>{const b=B(),a=.3,e=PWR-.3;shell(b,[[TW,a,'side'],[TW,e,'end'],[-TW,e,'side'],[-TW,a,'end']],TLV,(t,k)=>t==='end'?['#1a1c1f',DARK]:k===0?['#33383d',DARK]:k===1?[GREY,PAINT]:k===4?[NAVY,PAINT]:[WHITE,PAINT],{cap:['#6d747a',DARK]});
 for(const q of[-1,1]){side(b,q,TW+.012,a,e,.82,.93,SKY,PAINT);side(b,q,TW+.012,a+.35,e-.35,1.2,2.5,'#2c3136',DARK);for(let i=0;i<7;i++)side(b,q,TW+.024,a+.42,e-.42,1.27+i*.17,1.36+i*.17,'#565d63',STEEL)}bellows(b,e+.12);bellows(b,.18-.0);roofBox(b,.7,3.9,1.0,.5);for(const z of[1.6,3.0])cyl(b,.16,.16,.3,8,.4,4.3,z,'y','#3a3e43');return geo(b)});
const cabGlow=()=>memo('cabG',()=>parts([bill(-.72,1.42,-NB+.35,2.4),bill(.72,1.42,-NB+.35,2.4),bill(0,3.02,-NB+1.5,1.7),pool(0,-NB-17,9,30,-.1)],1));
const trainCar=kind=>{const m=mesh((kind==='cab'?cabGeo:kind==='power'?pwrGeo:midGeo)(),lit(),{castShadow:true,receiveShadow:true}),g=new T.Group;g.add(m);if(kind==='cab'){const G=glowMesh(cabGlow().make());g.add(G);g.userData.lamps=(mode,nt)=>{const P=G.geometry.paint,w=mode==='head',c=w?'#fff1d2':'#ff2412',k=mode==='off'?0:w?(nt?1:.7):nt?.7:.4;P(0,c,k);P(1,c,k);P(2,c,w?k*.9:0);P(3,'#ffe6b8',w&&nt?.3:0);G.visible=k>0}}
 g.userData.dispose=()=>g.children[1]?.geometry.dispose();return follow(g,n=>{m.material=lit(!!n);g.userData.lamps?.('head',!!n)})};
const train=()=>{const g=new T.Group,S=[['cab',NB,CAB],['mid',CAB,CAB+MID],['power',CAB+MID,CAB+MID+PWR],['mid',CAB+2*MID+PWR,CAB+MID+PWR],['cab',TL-NB,CAB+2*MID+PWR]].map(([k,a,z])=>({g:trainCar(k),a,z}));let nt=NIGHT,dir=1;for(const s of S){s.g.rotation.order='YXZ';g.add(s.g)}
 const lamps=()=>{S[0].g.userData.lamps(dir>0?'head':'tail',nt);S[4].g.userData.lamps(dir>0?'tail':'head',nt)};
 const place=(f,s)=>{for(const o of S){const A=f(s-o.a),Z=f(s-o.z),dx=A[0]-Z[0],dy=A[1]-Z[1],dz=A[2]-Z[2],l=Math.hypot(dx,dz)||1;o.g.position.set(A[0],A[1],A[2]);o.g.rotation.set(Math.atan2(dy,l),Math.atan2(-dx,-dz),0)}};
 const t={group:g,place,length:TL,dir(d){dir=d<0?-1:1;lamps()},night(n){nt=!!n;for(const s of S)s.g.userData.night(nt);lamps()},dispose(){for(const s of S)s.g.userData.dispose()}};follow(g,t.night);g.userData.train=t;place(s=>[0,0,-s,0],TL/2);return t};
/* ---------- track ---------- */
const railTex=()=>memo('railTex',()=>canvas(256,256,(g,w,h)=>{g.fillStyle='#8b857b';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=95+Math.random()*95|0;g.fillStyle=`rgb(${v+6},${v+1},${v-7})`;const s=1+Math.random()*2.6;g.fillRect(Math.random()*w,Math.random()*h,s,s)}
 const m=w/6;for(let i=0;i<7;i++){const y=(i+.5)*h/7;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(w/2-1.33*m,y-6,2.66*m,15);g.fillStyle=['#5b4a3b','#64533f','#524436'][i%3];g.fillRect(w/2-1.3*m,y-6.5,2.6*m,12.5);for(let k=0;k<26;k++){g.fillStyle=`rgba(${k%2?'20,12,6':'190,170,140'},.13)`;g.fillRect(w/2-1.3*m+Math.random()*2.2*m,y-6+Math.random()*11,14,1)}for(const q of[-1,1]){g.fillStyle='#6b4a36';g.fillRect(w/2+q*.755*m-6,y-5,12,9)}}
 for(const q of[-1,1]){g.fillStyle='rgba(70,45,30,.25)';g.fillRect(w/2+q*.755*m-9,0,18,h)}},1));
const pts3=p=>typeof p[0]==='number'?Array.from({length:p.length/3|0},(_,i)=>[p[i*3],p[i*3+1],p[i*3+2]]):p;
const track=(points,ground)=>{const RW=[],BR=[],P=pts3(points),n=P.length,g=new T.Group,b=B(),V=[],U=[],N=[],I=[];let d=0;const pr=[],X=[[-1.75,-.17],[1.75,-.17]];
 for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],c=P[Math.min(n-1,i+1)],l=Math.hypot(c[0]-a[0],c[2]-a[2])||1,rx=-(c[2]-a[2])/l,rz=(c[0]-a[0])/l,p=P[i];if(i)d+=Math.hypot(p[0]-P[i-1][0],p[2]-P[i-1][2]);
  const at=(o,y)=>[p[0]+rx*o,p[1]+y,p[2]+rz*o],toe=q=>{const w=at(q*2.95,-.85),h=ground?ground(w[0],w[2]):null;if(h==null)return w;const t=Math.min(p[1]-.45,h-.12),e=cl(1.75+(p[1]-.17-t)*1.6,2.6,9);const r=at(q*e,0);r[1]=Math.min(p[1]-.45,ground(r[0],r[2])-.12);return r};
  const br=p[3];if(br)BR.push(i);const row=br?[at(-1.95,-.3),at(-1.75,-.17),at(1.75,-.17),at(1.95,-.3)]:[toe(-1),at(-1.75,-.17),at(1.75,-.17),toe(1)],us=[-2.95,-1.75,1.75,2.95];row.forEach((v,k)=>{V.push(...v);U.push(.5+us[k]/6,d/4);const s=k===0?-.5:k===3?.5:0;N.push(rx*s,.87,rz*s)});
  if(i)for(let k=1;k<2;k++){const q=(i-1)*4+k,r=i*4+k;I.push(q,q+1,r,q+1,r+1,r)}pr.push([at,rx,rz]);RW.push(row)}
 const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(V,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeBoundingSphere();
 const bed=mesh(G,memo('bed',()=>new T.MeshLambertMaterial({map:railTex()})),{receiveShadow:true});
 const top=hex('#b9bfc4'),web=hex('#6a4c39');for(let i=1;i<n;i++){const[A,ax,az]=pr[i-1],[Z,zx,zz]=pr[i];for(const q of[-1,1]){const o=q*.755,h=.037;const qd=(u,y0,w,y1,c,m,na,nz)=>{const a=A(u,y0),e=A(w,y1),f=Z(w,y1),j=Z(u,y0);for(const[p,k]of[[a,na],[e,na],[f,nz],[a,na],[f,nz],[j,nz]])vert(b,p,k,c,m)};
   qd(o-h,0,o+h,0,top,STEEL,[0,1,0],[0,1,0]);qd(o-h-.03,-.17,o-h,0,web,STONE,[-ax,.2,-az],[-zx,.2,-zz]);qd(o+h,0,o+h+.03,-.17,web,STONE,[ax,.2,az],[zx,.2,zz])}}

 /* ballast shoulder, then a grass bank down to the ground */
 {const bal=hex('#8d877c'),gr=hex('#87845c'),gr2=hex('#7c7954');for(let i=1;i<n;i++)if(!(P[i][3]&&P[i-1][3]))for(const[t,k,q]of[[0,1,-1],[3,2,1]]){const a=RW[i-1][k],e=RW[i-1][t],f=RW[i][t],j=RW[i][k],mx=(u,v)=>{const L=Math.hypot(v[0]-u[0],v[1]-u[1],v[2]-u[2])||1,w=Math.min(1,.8/L);return[u[0]+(v[0]-u[0])*w,u[1]+(v[1]-u[1])*w,u[2]+(v[2]-u[2])*w]},a2=mx(a,e),j2=mx(j,f),nn=[pr[i][1]*q*.45,.88,pr[i][2]*q*.45],Q=(A,E,F,J,c)=>{const T3=q<0?[A,F,E,A,J,F]:[A,E,F,A,F,J];for(const p of T3)vert(b,p,nn,c,STONE)};Q(a,a2,j2,j,bal);Q(a2,e,f,j2,(i>>2)%2?gr:gr2)}}
 /* steel girders where it crosses a road, with piers clear of the lanes at both ends */
 const gird=hex('#54616a'),und=hex('#30373c'),con=hex('#9b978e');for(let i=1;i<n;i++)if(P[i][3]&&P[i-1][3]){const[A]=pr[i-1],[Z]=pr[i],q4=(a,e,f,j,c,nn)=>{for(const p of[a,e,f,a,f,j])vert(b,p,nn,c,STONE)};for(const q of[-1,1]){const nx=pr[i][1]*q,nz=pr[i][2]*q;q4(A(q*2.05,.75),A(q*2.05,-1.45),Z(q*2.05,-1.45),Z(q*2.05,.75),gird,[nx,.1,nz]);q4(A(q*1.85,.75),A(q*1.85,-.3),Z(q*1.85,-.3),Z(q*1.85,.75),gird,[-nx,.1,-nz]);q4(A(q*2.05,.75),A(q*1.85,.75),Z(q*1.85,.75),Z(q*2.05,.75),gird,[0,1,0])}q4(A(-2.05,-1.45),A(2.05,-1.45),Z(2.05,-1.45),Z(-2.05,-1.45),und,[0,-1,0])}
 for(let i=0;i<n;i++)if(P[i][3]&&(i&&!P[i-1][3]||i<n-1&&!P[i+1][3])){const[A,rx,rz]=pr[i],fx=-rz,fz=rx;for(const q of[-1,1]){const a=A(q*1.2,-1.4),h=(ground?ground(a[0],a[2]):a[1]-6)-.4;for(let k=0;k<4;k++){const c=[[-1,-1],[1,-1],[1,1],[-1,1]],u=c[k],v=c[(k+1)%4],w=(t,y)=>[a[0]+(rx*t[0]+fx*t[1])*.6,y,a[2]+(rz*t[0]+fz*t[1])*.6],m=[(u[0]+v[0])/2,(u[1]+v[1])/2],nn=[rx*m[0]+fx*m[1],0,rz*m[0]+fz*m[1]],p0=w(u,a[1]),p1=w(v,a[1]),p2=w(v,h),p3=w(u,h);for(const p of[p0,p1,p2,p0,p2,p3,p0,p2,p1,p0,p3,p2])vert(b,p,nn,con,STONE)}}}
 const R=mesh(geo(b),lit(),{receiveShadow:true});R.userData.lit=1;g.add(bed,R);g.userData.length=d;g.userData.dispose=()=>{G.dispose();R.geometry.dispose()};return plain(g)};
/* ---------- station: origin on the track centre line, platform on +X, along Z ---------- */
const station=(name='Station',o={})=>{const g=new T.Group,l=o.len||84,w=o.w||5.2,x0=1.62,h=.56;g.add(solid('stn'+l+'x'+w,b=>{const x1=x0+w,m=(x0+x1)/2;box(b,w,1.7,l,m,h-.85,0,'#b8b3a7',STONE);box(b,.12,.14,l,x0+.03,h-.07,0,'#8c887e',STONE);flat(b,h+.008,x0+.12,x0+.72,-l/2,l/2,'#e8b923',STONE);flat(b,h+.006,x0+.72,x1,-l/2,l/2,'#c4c0b5',STONE);
  for(let z=-l/2+4;z<l/2;z+=4)flat(b,h+.012,x0+.72,x1,z-.02,z+.02,'#96928a',STONE);for(const q of[-1,1])poly(b,[[x0,h,q*l/2],[x1,h,q*l/2],[x1,-.35,q*(l/2+7)],[x0,-.35,q*(l/2+7)]],[0,1,0],'#b2ada2',STONE);
  for(const cz of[-l*.24,l*.24]){const L=16;for(const z of[-6,0,6]){box(b,.22,3.3,.22,m+.6,h+1.65,cz+z,'#3a4148',STEEL);box(b,3.4,.16,.14,m,h+3.25,cz+z,'#3a4148',STEEL)}
   poly(b,[[m-2.2,h+3.75,cz-L/2],[m+.6,h+3.38,cz-L/2],[m+.6,h+3.38,cz+L/2],[m-2.2,h+3.75,cz+L/2]],[0,1,0],'#dde2e5',PAINT);poly(b,[[m+2.4,h+3.6,cz-L/2],[m+.6,h+3.38,cz-L/2],[m+.6,h+3.38,cz+L/2],[m+2.4,h+3.6,cz+L/2]],[0,1,0],'#dde2e5',PAINT);
   poly(b,[[m-2.2,h+3.66,cz-L/2],[m+.6,h+3.29,cz-L/2],[m+.6,h+3.29,cz+L/2],[m-2.2,h+3.66,cz+L/2]],[0,-1,0],'#cfd2d0',INT);poly(b,[[m+2.4,h+3.51,cz-L/2],[m+.6,h+3.29,cz-L/2],[m+.6,h+3.29,cz+L/2],[m+2.4,h+3.51,cz+L/2]],[0,-1,0],'#cfd2d0',INT);
   box(b,.08,.14,L,m-2.2,h+3.7,cz,BLUE,PAINT);box(b,.08,.14,L,m+2.4,h+3.55,cz,BLUE,PAINT);for(const q of[-1,1]){poly(b,[[m-2.2,h+3.76,cz+q*L/2],[m+.6,h+3.39,cz+q*L/2],[m+2.4,h+3.62,cz+q*L/2],[m+2.4,h+3.5,cz+q*L/2],[m+.6,h+3.27,cz+q*L/2],[m-2.2,h+3.64,cz+q*L/2]].slice(0,2).concat([[m+.6,h+3.27,cz+q*L/2],[m-2.2,h+3.64,cz+q*L/2]]),[0,0,q],BLUE,PAINT);poly(b,[[m+.6,h+3.39,cz+q*L/2],[m+2.4,h+3.62,cz+q*L/2],[m+2.4,h+3.5,cz+q*L/2],[m+.6,h+3.27,cz+q*L/2]],[0,0,q],BLUE,PAINT)}
   for(const z of[-4,4])box(b,.12,.05,2.4,m-.9,h+3.4,cz+z,'#fff2cf',INT);b.tf=new T.Matrix4().makeTranslation(m+.95,h,cz-3);bench(b,0,0,2);b.tf.makeTranslation(m+.95,h,cz+3);bench(b,0,0,2);b.tf=null}
  box(b,.7,1.75,.6,m+1.3,h+.88,2.2,'#2a4d7c',PAINT);side(b,-1,-(m+.94),1.98,2.42,h+1.05,h+1.45,'#9ed0e6',LAMP);box(b,.55,.95,.55,m+1.4,h+.48,-2.4,'#3b4a42');
  for(let z=-l/2+3;z<=l/2-3;z+=(l-6)/4){box(b,.12,4.6,.12,x1-.35,h+2.3,z,'#3a4148',STEEL);box(b,1.3,.08,.16,x1-.95,h+4.6,z,'#3a4148',STEEL);box(b,.6,.04,.2,x1-1.3,h+4.55,z,'#fff2cf',INT)}
  for(let z=-l/2;z<l/2;z+=3.5)box(b,.05,1.05,.05,x1-.08,h+.52,z,'#4a5158',STEEL);for(const y of[.55,1.05])box(b,.05,.05,l,x1-.08,h+y,0,'#4a5158',STEEL);
  for(const z of[-l*.42,0,l*.42])for(const q of[-1.35,1.35])box(b,.09,2.75,.09,x1-.55,h+1.37,z+q,'#3a4148',STEEL)}));
 for(const z of[-l*.42,0,l*.42]){const s=plate('stn|'+name,3.0,.72,768,184,(c,W,H)=>{c.fillStyle=NAVY;rr(c,0,0,W,H,14);c.fill();c.fillStyle=SKY;c.fillRect(0,H-26,W,12);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,name,W-60,100);c.fillText(name,W/2,H/2-6)},1);s.rotation.y=-PI/2;s.position.set(x0+w-.55,h+2.35,z);g.add(s)}
 const L=[];for(let z=-l/2+3;z<=l/2-3;z+=(l-6)/4)L.push(pool(x0+w/2,z,8,12,h+.03),bill(x0+w-1.3,h+4.5,z,1.4));for(const cz of[-l*.24,l*.24])L.push(pool(x0+w/2,cz,6.5,18,h+.035));const G=parts(L,1).make();L.forEach((q,i)=>G.paint(i,'#ffe0a8',q.z?.5:.34));const q=glowMesh(G);q.userData.dark=1;g.add(q);return plain(g)};
/* ---------- level crossing: origin at road centre on the track, road along Z ---------- */
const SET=5.2,crossing=(o={})=>{const R=o.right??6,L=o.left??R,sb=o.setback??SET,arm=o.arm??(o.oneWay?(R+L)/2+.6:R+.9),g=new T.Group,M=[new T.Matrix4().makeTranslation(R+1.4,0,sb),o.oneWay?new T.Matrix4().makeRotationY(PI).setPosition(-L-1.4,0,sb):new T.Matrix4().makeRotationY(PI).setPosition(-L-1.4,0,-sb)];
 const st=B();for(const m of M){st.tf=m;box(st,.8,.24,.8,0,.05,0,'#a9a59b',STONE);cyl(st,.07,.06,4.1,8,0,2.1,0,'y','#b4babf',STEEL);box(st,.42,.62,.36,0,1.15,-.02,'#a5abb0',STEEL);box(st,1.25,.07,.07,0,2.62,0,'#8f959a',STEEL);
  for(const z of[-1,1]){for(const q of[-1,1]){disc(st,.27,14,q*.42,2.62,z*.1,z>0?0:PI,'#0d0e10');cyl(st,.17,.17,.2,10,q*.42,2.62,z*.2,'z','#0d0e10',DARK,1)}}cyl(st,.13,.13,.1,8,0,4.2,0,'y','#6f757a',STEEL)}st.tf=null;
 const S=mesh(geo(st),lit(),{castShadow:true,receiveShadow:true});S.userData.lit=1;g.add(S);
 // crossbucks: two crossed boards per mast, both sides, one texture
 const xb=signTex('xbuck',512,192,(c,w,h)=>{['RAIL ROAD','CROSSING'].forEach((t,i)=>{c.fillStyle='#fff';c.fillRect(0,i*96+2,w,92);c.strokeStyle='#111';c.lineWidth=5;c.strokeRect(5,i*96+7,w-10,82);c.fillStyle='#111';c.textAlign='center';c.textBaseline='middle';if(i){fit(c,t,w-60,70);c.fillText(t,w/2,i*96+51)}else for(const[s,x]of[['RAIL',118],['ROAD',394]]){fit(c,s,190,70);c.fillText(s,x,51)}})});
 {const P=[],U=[],I=[],v=new T.Vector3;for(const m of M)for(const f of[1,-1])for(const i of[0,1]){const a=(i?1:-1)*PI/4,ca=Math.cos(a),sa=Math.sin(a),s=P.length/3;for(const[x,y,u,t]of[[-.62,-.115,0,0],[.62,-.115,1,0],[.62,.115,1,1],[-.62,.115,0,1]]){v.set((x*ca-y*sa)*f,3.55+x*sa+y*ca,f*(.09+i*.015)).applyMatrix4(m);P.push(v.x,v.y,v.z);U.push(u,i?t*.5:.5+t*.5)}I.push(s,s+1,s+2,s,s+2,s+3)}const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeBoundingSphere();const m=mesh(G,signMat('xbuck'));m.userData.sign='xbuck';g.add(m)}
 // flashers: 0..7 lenses, matching glows
 const len=[],gl=[],v=new T.Vector3;for(const m of M)for(const z of[1,-1])for(const q of[-1,1]){const p=[];for(let i=0;i<12;i++){const a=i/12*2*PI*z;v.set(q*.42+Math.cos(a)*.155,2.62+Math.sin(a)*.155,z*.125).applyMatrix4(m);p.push([v.x,v.y,v.z])}len.push({p,u:p.map(()=>[.5,.5])});v.set(q*.42,2.62,z*.28).applyMatrix4(m);gl.push(bill(v.x,v.y,v.z,1.7))}
 const LG=parts(len).make(),GG=parts(gl,1).make(),LM=mesh(LG,memo('lens',()=>new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}))),GM=glowMesh(GG);g.add(LM,GM);
 const n=Math.max(3,Math.round(arm/.42)),AG=memo('arm'+n,()=>{const b=B(),w=.42;for(let i=0;i<n;i++)box(b,w,.11-.045*i/n,.045,-.35-w*(i+.5),0,0,i%2?'#f4f4f1':'#c8201a',[.5,.05,0]);box(b,.42,.13,.08,-.18,0,0,'#8f959a',STEEL);box(b,.7,.1,.1,.42,0,0,'#8f959a',STEEL);box(b,.34,.36,.2,.86,-.02,0,'#54595e');for(const t of[.36,.68,.985])box(b,.09,.12,.07,-.35-w*n*t,.1,0,'#7a130d',[.3,0,0]);return geo(b)});
 const AP=memo('armG'+n,()=>parts([.36,.68,.985].map(t=>bill(-.35-.42*n*t,.1,0,.95)),1)),arms=M.map(m=>{const a=new T.Group,e=mesh(AG,lit(),{castShadow:true}),q=glowMesh(AP.make());e.userData.lit=1;a.add(e,q);a.applyMatrix4(m);v.set(0,1.18,-.32).applyMatrix4(m);a.position.copy(v);a.ry=a.position.x>0?0:PI;a.g=q;g.add(a);return a});
 let down=0,ph=null;const set=x=>{down=cl(x);for(const a of arms){a.rotation.set(0,a.ry,0);a.rotateZ(-(1-down)*1.48)}};
 const blink=t=>{const s=t==null||t===false?-1:Math.floor(t/.65)&1;if(s===ph)return;ph=s;for(let i=0;i<8;i++){const on=s>=0&&(i&1)===s;LG.paint(i,on?'#ff2314':'#4a0a07');GG.paint(i,'#ff2010',on?1:0)}GM.visible=s>=0;for(const a of arms){a.g.visible=s>=0;a.g.geometry.paint(0,'#ff2010',s===0?.8:.1);a.g.geometry.paint(1,'#ff2010',s===1?.8:.1);a.g.geometry.paint(2,'#ff2010',.9)}};
 set(0);blink(null);if(o.panel!==false){const p=panel(R+L+(o.shoulder??1.6),{angle:o.angle||0,x:(R-L)/2});g.add(p)}
 const r={group:g,set,blink,down:()=>down,dispose(){for(const m of[S,LM,GM,...arms.map(a=>a.g)])m.geometry.dispose()}};g.userData.crossing=r;plain(g);return r};
/* flush panels with steel rails; angle = turn of the track away from square */
const panel=(w=13,o={})=>{const a=Math.tan(o.angle||0),k=Math.cos(o.angle||0),x0=(o.x||0)-w/2,g=new T.Group;g.add(solid(`panel${w}|${a}|${x0}`,b=>{const strip=(v0,v1,xa,xb,y,c,m)=>poly(b,[[xa,y,xa*a+v0/k],[xb,y,xb*a+v0/k],[xb,y,xb*a+v1/k],[xa,y,xa*a+v1/k]],[0,1,0],c,m);
  strip(-2.1,2.1,x0,x0+w,.022,'#4b4c4e',STONE);const n=Math.max(1,Math.round(w/2.44)),W=w/n;for(let i=0;i<n;i++)for(const[p,q]of[[-1.62,-.86],[-.65,.65],[.86,1.62]])strip(p,q,x0+i*W+.02,x0+(i+1)*W-.02,.03,i%2?'#8b8983':'#93918a',STONE);
  for(const q of[-1,1]){strip(q*.755-.1,q*.755+.1,x0,x0+w,.032,'#1d1e20',DARK);strip(q*.755-.037,q*.755+.037,x0,x0+w,.038,'#c3c9cd',STEEL)}},false));g.children[0].material=lit();return plain(g)};
/* ---------- road signs ---------- */
const ARR={up:0,straight:0,'up-right':PI/4,exit:PI/4,right:PI/2,down:PI,'down-right':PI*.75,'up-left':-PI/4,left:-PI/2,'down-left':-PI*.75};
const arrow=(g,x,y,s,a,ink)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.fillStyle=ink;g.beginPath();[[0,-.5],[.36,-.08],[.2,-.02],[.105,-.14],[.105,.5],[-.105,.5],[-.105,-.14],[-.2,-.02],[-.36,-.08]].forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath();g.fill();g.restore()};
const RX=/^(I|IH|US|SH|TX|FM|SPUR|SP|LOOP|SL)[\s-]*0*(\d+\s?[EW]?)\b\s*(.*)$/i;
/* generic shield shapes by road class; returns width used */
const shield=(g,kind,num,x,y,h)=>{const w=h*(num.length>2?1.22:1);g.save();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';if(kind==='I'){const p=()=>{g.beginPath();g.moveTo(w*.5,0);g.bezierCurveTo(w*.62,h*.09,w*.8,h*.08,w*.9,h*.02);g.bezierCurveTo(w*1.08,h*.42,w*.96,h*.8,w*.5,h);g.bezierCurveTo(w*.04,h*.8,-w*.08,h*.42,w*.1,h*.02);g.bezierCurveTo(w*.2,h*.08,w*.38,h*.09,w*.5,0);g.closePath()};p();g.fillStyle='#1f4f9e';g.fill();g.save();g.clip();g.fillStyle='#b8252b';g.fillRect(-w,0,w*3,h*.27);g.fillStyle='#fff';g.fillRect(-w,h*.25,w*3,h*.035);g.restore();g.strokeStyle='#fff';g.lineWidth=h*.045;p();g.stroke();g.fillStyle='#fff';fit(g,num,w*.74,h*.5);g.fillText(num,w/2,h*.59)}
 else{g.fillStyle='#fff';if(kind==='US'){g.beginPath();g.moveTo(w*.5,h*.04);g.bezierCurveTo(w*.7,h*.12,w*.8,h*.06,w*.88,0);g.bezierCurveTo(w*.9,h*.2,w*1.02,h*.3,w*.98,h*.5);g.bezierCurveTo(w*.95,h*.85,w*.65,h*.85,w*.5,h);g.bezierCurveTo(w*.35,h*.85,w*.05,h*.85,w*.02,h*.5);g.bezierCurveTo(-w*.02,h*.3,w*.1,h*.2,w*.12,0);g.bezierCurveTo(w*.2,h*.06,w*.3,h*.12,w*.5,h*.04);g.closePath();g.fill()}else{rr(g,0,0,w,h,h*.08);g.fill()}
  g.fillStyle='#111';const t={SH:'TEXAS',FM:'F.M.',L:'LOOP',SP:'SPUR'}[kind];fit(g,num,w*.8,h*(t?.52:.56));g.fillText(num,w/2,h*(t?.44:.5));if(t){g.font=`800 ${h*.2}px ${FONT}`;g.fillText(t,w/2,h*.83)}}g.restore();return w};
const parseRow=r=>{if(r&&typeof r==='object')return r;const s=String(r),m=RX.exec(s);if(m){let k=m[1].toUpperCase(),n=m[2].replace(/\s/g,'').toUpperCase();if((k==='LOOP'||k==='SL')&&n==='820')k='I';return{sh:[[{IH:'I',TX:'SH',SPUR:'SP',LOOP:'L',SL:'L'}[k]||k,n]],t:/^(north|south|east|west)$/i.test(m[3])?m[3].toUpperCase():m[3]}}return{t:s,small:/^[\d\s/½¼¾.]+(mi|mile|miles|ft|feet)$/i.test(s)}};
const layout=(rows,o)=>{const m=document.createElement('canvas').getContext('2d'),R=rows.map(parseRow),H=.5;let w=0,h=.3;for(const r of R){r.h=r.sh?.92:r.small?.42:H;m.font=`800 100px ${FONT}`;r.fs=r.sh?.46:r.small?.34:.46;r.tw=r.t?m.measureText(r.t).width/100*r.fs:0;r.w=r.tw+(r.sh?r.sh.reduce((a,[,n])=>a+.92*(n.length>2?1.22:1)+.14,0):0);w=Math.max(w,r.w);h+=r.h+.13}
 const ar=o.arrow&&!o.exitOnly;w+=.7+(ar?1.0:0);if(ar)h=Math.max(h,1.35);if(o.exitOnly)w=Math.max(w,3.4);w=cl(w,2.2,8.5);const strip=o.exitOnly?.78:0;h+=.12;return{R,w,h:h+strip,strip,ar,sum:R.reduce((a,r)=>a+r.h,0)}};
const exitFace=(rows,o={},z=1)=>{const q=layout(rows,o),px=Math.min(150,1100/q.w),W=Math.round(q.w*px),H=Math.round(q.h*px),bg=o.bg||'#00664a',ink=o.ink||'#fff',k='exit|'+JSON.stringify([rows,o.arrow,o.exitOnly,o.bg,o.ink]);
 const f=plate(k,q.w*z,q.h*z,W,H,g=>{g.scale(px,px);g.fillStyle=bg;rr(g,0,0,q.w,q.h,.2);g.fill();const hh=q.h-q.strip;if(q.strip){g.save();rr(g,0,0,q.w,q.h,.2);g.clip();g.fillStyle='#ffc629';g.fillRect(0,hh,q.w,q.strip);g.restore();g.fillStyle='#111';g.textBaseline='middle';g.textAlign='center';g.save();g.translate(q.w/2,hh+q.strip/2+.02);g.scale(.01,.01);g.font=`800 46px ${FONT}`;g.fillText('EXIT',-q.w*50*.55,0);g.fillText('ONLY',q.w*50*.55,0);g.restore();arrow(g,q.w/2,hh+q.strip/2,.6,ARR[o.arrow==='down'||!o.arrow||o.arrow===true?'down':o.arrow]??PI,'#111')}
  g.strokeStyle=ink;g.lineWidth=.045;rr(g,.06,.06,q.w-.12,q.h-.12,.15);g.stroke();const gap=(hh-q.sum-.2)/(q.R.length+1);let y=.1+gap;const cx=(q.w-(q.ar?1.0:0))/2;for(const r of q.R){const k=Math.min(1,(q.w-.4-(q.ar?1:0))/r.w);let x=cx-r.w*k/2;g.save();g.translate(x,y);g.scale(k,1);x=0;if(r.sh)for(const[a,n]of r.sh){g.save();g.scale(.01,.01);const w=shield(g,a,n,x*100,0,r.h*100);g.restore();x+=w/100+.14}
   if(r.t){g.save();g.scale(.01,.01);g.fillStyle=ink;g.textAlign='left';g.textBaseline='middle';g.font=`800 ${r.fs*100}px ${FONT}`;g.fillText(r.t,x*100,r.h*50+3);g.restore()}g.restore();y+=r.h+gap}
  if(q.ar)arrow(g,q.w-.72,hh/2,Math.min(1.05,hh*.62),ARR[o.arrow===true?'up-right':o.arrow]??PI/4,ink)});return{f,w:q.w*z,h:q.h*z}};
const exitSign=(rows,o={})=>{const g=new T.Group,mt=o.mount||(o.span?'overhead':o.overhead?'cantilever':'post'),{f,w,h}=exitFace([].concat(rows),o,o.size||{overhead:1.4,cantilever:1.25,face:1.4}[mt]||1),r2=x=>+x.toFixed(2);let sx=0,sy=2.2+h/2;const back=(b,x,y)=>face(b,-1,-.03,x-w/2+.05,x+w/2-.05,y-h/2+.05,y+h/2-.05,'#7d8488',STEEL);
 if(mt==='face')g.add(solid(`xf${r2(w)}x${r2(h)}`,b=>back(b,0,h/2)));if(mt==='face')sy=h/2;
 if(mt==='post')g.add(solid(`xp${r2(w)}x${r2(h)}`,b=>{for(const q of[-1,1])box(b,.12,2.2+h-.2,.14,q*w*.3,(2.0+h)/2,-.12,'#8d9398',STEEL);back(b,0,2.2+h/2)}));
 if(mt==='cantilever'){const Y=7.6,W=w+1.2;sx=-w/2-.9;sy=Y;g.add(solid(`xc${r2(w)}x${r2(h)}`,b=>{cyl(b,.27,.2,Y+1,12,0,(Y+1)/2,-.3,'y','#9aa1a6',STEEL);cyl(b,.42,.42,.3,12,0,.1,-.3,'y','#a9a59b',STONE);for(const y of[Y-.55,Y+.55])box(b,W,.14,.14,-W/2,y,-.3,'#9aa1a6',STEEL);for(let i=0;i<=W/1.4;i++)box(b,.07,1.1,.07,-i*1.4-.4,Y,-.3,'#9aa1a6',STEEL);back(b,sx,Y)}))}
 if(mt==='overhead'){const s=o.span||18,Y=7.65;sx=o.x??s/2-w/2-.9;sy=Y;g.add(solid(`xo${r2(w)}x${r2(h)}|${r2(s)}|${r2(sx)}`,b=>{for(const q of[-1,1])cyl(b,.24,.2,8.3,10,q*s/2,4.15,-.5,'y','#9aa1a6',STEEL);for(const y of[7.2,8.1])for(const z of[-.85,-.15])box(b,s,.1,.1,0,y,z,'#9aa1a6',STEEL);const n=Math.round(s/1.6);for(let i=0;i<n;i++){const x=-s/2+(i+.5)*s/n,t=s/n/2,u=i%2?1:-1;poly(b,[[x-t,7.65-.45*u,-.12],[x-t+.07,7.65-.45*u,-.12],[x+t,7.65+.45*u,-.12],[x+t-.07,7.65+.45*u,-.12]],[0,0,1],'#9aa1a6',STEEL);poly(b,[[x-t,7.65-.45*u,-.88],[x-t+.07,7.65-.45*u,-.88],[x+t,7.65+.45*u,-.88],[x+t-.07,7.65+.45*u,-.88]],[0,0,-1],'#9aa1a6',STEEL)}back(b,sx,Y)}))}
 f.position.set(sx,sy,0);g.add(f);if(o.exit){const t=String(o.exit).toUpperCase(),tw=cl(.55+t.length*.17,1.3,2.8),e=plate('tab|'+t+(o.bg||''),tw,.5,Math.round(tw*150),75,(c,W,H)=>{c.fillStyle=o.bg||'#00664a';rr(c,0,0,W,H,16);c.fill();c.strokeStyle='#fff';c.lineWidth=6;rr(c,6,6,W-12,H-12,12);c.stroke();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,t,W-36,46);c.fillText(t,W/2,H/2+3)},1);e.position.set(sx+w/2-tw/2,sy+h/2+.25,0);g.add(e)}
 g.userData.size=[w,h];return plain(g)};
/* street name blade; hangs from y=0 (the mast arm), readable from both sides */
const streetSign=(name,o={})=>{const g=new T.Group,m=document.createElement('canvas').getContext('2d');m.font=`800 100px ${FONT}`;const h=o.h||.46,w=cl(m.measureText(name).width/100*h*.62+.36,1.1,3.6);const f=plate('st|'+name+'|'+h,w,h,Math.round(w*220),Math.round(h*220),(c,W,H)=>{c.fillStyle=o.bg||'#00664a';rr(c,0,0,W,H,14);c.fill();c.strokeStyle='#fff';c.lineWidth=5;rr(c,6,6,W-12,H-12,10);c.stroke();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,name,W-44,H*.62);c.fillText(name,W/2,H/2+H*.03)},1);
 f.position.y=-h/2-.08;g.add(solid('stb'+w.toFixed(1),b=>{for(const q of[-1,1])box(b,.04,.16,.05,q*w*.32,-.05,0,'#8d9398',STEEL)},false),f);g.userData.size=[w,h];return plain(g)};
/* small standard signs on a post */
const stock=(kind,v='')=>{const D={speed:[.9,1.1],ramp:[.9,1.1],stop:[.95,.95],yield:[1.05,.95],rxr:[1.0,1.0],oneway:[1.1,.42],wrongway:[1.2,.8],merge:[1.0,1.0],object:[.4,1.0]}[kind]||[1,1],s=220,k='stock|'+kind+v;
 return plate(k,D[0],D[1],Math.round(D[0]*s),Math.round(D[1]*s),(g,w,h)=>{const tx=(t,x,y,px,c)=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';fit(g,t,w*.82,px);g.fillText(t,x,y)},pg=(n,a0,r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<n;i++){const a=a0+i/n*2*PI;g.lineTo(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r)}g.closePath();g.fill()};
  if(kind==='speed'||kind==='ramp'){const y=kind==='ramp';g.fillStyle=y?'#ffc629':'#fff';rr(g,0,0,w,h,16);g.fill();g.strokeStyle='#111';g.lineWidth=6;rr(g,8,8,w-16,h-16,11);g.stroke();if(y){tx('EXIT',w/2,h*.2,48,'#111');tx(v,w/2,h*.54,112,'#111');tx('MPH',w/2,h*.85,44,'#111')}else{tx('SPEED',w/2,h*.16,44,'#111');tx('LIMIT',w/2,h*.34,44,'#111');tx(v,w/2,h*.69,118,'#111')}}
  else if(kind==='stop'){pg(8,PI/8,w*.53,'#fff');pg(8,PI/8,w*.5,'#b71c1c');tx('STOP',w/2,h/2+4,76,'#fff')}
  else if(kind==='yield'){const t=(m,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(m*1.7,m);g.lineTo(w-m*1.7,m);g.lineTo(w/2,h-m*2);g.closePath();g.fill()};t(4,'#c62828');t(34,'#fff');tx('YIELD',w/2,h*.33,34,'#c62828')}
  else if(kind==='rxr'){g.fillStyle='#111';g.beginPath();g.arc(w/2,h/2,w/2-1,0,7);g.fill();g.fillStyle='#ffc629';g.beginPath();g.arc(w/2,h/2,w/2-8,0,7);g.fill();g.save();g.beginPath();g.arc(w/2,h/2,w/2-8,0,7);g.clip();g.strokeStyle='#111';g.lineWidth=22;for(const q of[-1,1]){g.beginPath();g.moveTo(0,h/2-q*h/2);g.lineTo(w,h/2+q*h/2);g.stroke()}g.restore();g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';g.font=`800 78px ${FONT}`;g.fillText('R',w*.2,h/2+4);g.fillText('R',w*.8,h/2+4)}
  else if(kind==='oneway'){g.fillStyle='#111';rr(g,0,0,w,h,10);g.fill();arrow(g,w/2,h/2,1,0,'#111');g.fillStyle='#fff';g.beginPath();[[.05,.28],[.72,.28],[.72,.1],[.96,.5],[.72,.9],[.72,.72],[.05,.72]].forEach(p=>g.lineTo(p[0]*w,p[1]*h));g.fill();tx('ONE WAY',w*.42,h*.52,32,'#111')}
  else if(kind==='wrongway'){g.fillStyle='#b71c1c';rr(g,0,0,w,h,14);g.fill();g.strokeStyle='#fff';g.lineWidth=5;rr(g,7,7,w-14,h-14,10);g.stroke();tx('WRONG',w/2,h*.32,62,'#fff');tx('WAY',w/2,h*.71,62,'#fff')}
  else if(kind==='object'){g.fillStyle='#ffc629';g.fillRect(0,0,w,h);g.strokeStyle='#111';g.lineWidth=26;for(let y=-w;y<h+w;y+=62){g.beginPath();g.moveTo(-9,y+w);g.lineTo(w/2,y+w*.5);g.lineTo(w+9,y+w);g.stroke()}}
  else{pg(4,0,w*.5,'#111');pg(4,0,w*.47,'#ffc629');if(kind==='merge'){g.strokeStyle='#111';g.lineWidth=17;g.beginPath();g.moveTo(w*.46,h*.78);g.lineTo(w*.46,h*.3);g.stroke();g.beginPath();g.moveTo(w*.68,h*.72);g.quadraticCurveTo(w*.66,h*.55,w*.47,h*.45);g.stroke();g.fillStyle='#111';g.beginPath();g.moveTo(w*.46,h*.17);g.lineTo(w*.57,h*.35);g.lineTo(w*.35,h*.35);g.fill()}else tx(v||kind,w/2,h/2,46,'#111')}},0)};
const stockSign=(kind,v)=>{const g=new T.Group,f=stock(kind,v),h=f.geometry.parameters.height,w=f.geometry.parameters.width,y=kind==='object'?.75:2.15+h/2;f.position.set(0,y,.02);g.add(solid('sp'+kind,b=>{box(b,.06,y+h/2-.05,.05,0,(y+h/2)/2,-.03,'#8d9398',STEEL);if(kind==='rxr'||kind==='stop')disc(b,w*.47,kind==='stop'?8:16,0,y,0,PI,'#8f959a',STEEL);else if(kind!=='yield'&&kind!=='merge')face(b,-1,0,-w/2+.02,w/2-.02,y-h/2+.02,y+h/2-.02,'#8f959a',STEEL)}),f);return plain(g)};
const advanceSign=()=>stockSign('rxr');
/* ---------- road decals: flat, centred, pointing -Z ---------- */
const decalMat=()=>memo('decal',()=>new T.MeshLambertMaterial({color:'#e9e9e2',emissive:'#1b1b1d',depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
const shape=L=>{const S=L.map(p=>new T.Shape(p.map(q=>new T.Vector2(q[0],q[1]))));return new T.ShapeGeometry(S,1).rotateX(-PI/2)};// drawing plane: x right, y ahead
const ARW={through:[[[-.075,-1.5],[.075,-1.5],[.075,.35],[.36,.35],[0,1.5],[-.36,.35],[-.075,.35]]],
 right:[[[-.35,-1.5],[-.18,-1.5],[-.18,-.05],[-.1,.2],[.08,.3],[.2,.3],[.2,-.2],[.82,.52],[.2,1.24],[.2,.72],[.02,.72],[-.24,.55],[-.35,.22]]],
 exit:[[[-.5,-1.7],[-.33,-1.7],[-.33,-.6],[.32,.55],[.6,.36],[.62,1.7],[-.18,.92],[.13,.7],[-.5,-.5]]]};
ARW['through-right']=[ARW.through[0].map(([x,y])=>[x-.32,y+.35]),[[-.25,-.75],[-.1,-.42],[.2,-.42],[.2,-.75],[.78,-.2],[.2,.35],[.2,-.02],[-.16,-.02],[-.25,-.2]]];
for(const k of['right','through-right'])ARW[k.replace('right','left')]=ARW[k].map(s=>s.map(([x,y])=>[-x,y]).reverse());
const decal=(k,f)=>mesh(memo('dec'+k,f),decalMat(),{renderOrder:-2,receiveShadow:true});
const lift=(m,y=.03)=>{const g=new T.Group;m.position.y=y;g.add(m);return g};
const arrowDecal=(kind='through',o={})=>{if(kind==='only'||kind==='rxr'||kind==='bus'){const k='word|'+kind;signTex(k,256,kind==='rxr'?640:300,(g,w,h)=>{g.fillStyle='#e9e9e2';g.textAlign='center';g.textBaseline='middle';if(kind==='rxr'){g.strokeStyle='#e9e9e2';g.lineWidth=26;for(const q of[-1,1]){g.beginPath();g.moveTo(24,h/2-q*(h/2-60));g.lineTo(w-24,h/2+q*(h/2-60));g.stroke()}g.fillRect(0,0,w,26);g.fillRect(0,h-26,w,26);for(const x of[.18,.82]){g.save();g.translate(w*x,h/2);g.scale(1,2.3);g.font=`800 78px ${FONT}`;g.fillText('R',0,4);g.restore()}}else{g.save();g.translate(w/2,h/2);g.scale(1,2.7);fit(g,kind.toUpperCase(),w-8,110);g.fillText(kind.toUpperCase(),0,5);g.restore()}});
  const e=signs.get(k);const m=mesh(memo('decp'+kind,()=>new T.PlaneGeometry(kind==='rxr'?2.4:1.9,kind==='rxr'?6:2.3).rotateX(-PI/2)),e.d??=e.n=new T.MeshLambertMaterial({map:e.t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{renderOrder:-2});return lift(m)}
 const s=o.scale||1.25,m=decal(kind,()=>shape(ARW[kind]||ARW.through));m.scale.set(s,1,s*1.05);return lift(m)};
/* painted gore: tip at the origin toward traffic, widening to w over len m ahead; `skew` moves the far centre sideways */
const gore=(o={})=>{const l=o.len||45,w=o.w||7,sk=o.skew||0,st=o.step||6,k=`gore${l}|${w}|${sk}|${st}`,g=lift(decal(k,()=>{const L=[],c=y=>sk*y/l,h=y=>w/2*y/l,t=.2;for(const q of[-1,1])L.push([[q*0,0],[c(l)+q*h(l),l],[c(l)+q*(h(l)-t),l],[q*0,t*l/w*1.2]].map(p=>p));
  for(let y=9;y<l;y+=st){const a=h(y)-t*1.4;const f=.75;if(a<.35||y+a*.8+f>l)continue;for(const q of[-1,1])L.push([[c(y),y+(.0)],[c(y)+q*a,Math.min(l,y+a*.8)],[c(y)+q*a,Math.min(l,y+a*.8+f)],[c(y),y+f]])}return shape(L)}));return g};
const cushion=()=>{const g=new T.Group;g.add(solid('cush',b=>{const n=6;cyl(b,.5,.5,.86,12,0,.5,.55,'y','#ffc629',PAINT);for(let i=0;i<n;i++){const z=-.35-i*1.0;box(b,.86+i*.03,.72,.82,0,.5,z,i%2?'#d8a81f':'#ffc629',[.6,.05,0]);for(const q of[-1,1])box(b,.05,.32,1.02,q*(.47+i*.015),.62,z,'#b4babf',STEEL)}box(b,1.1,.95,.7,0,.47,-.35-n-.05,'#aaa69c',STONE);box(b,.2,.06,n+1.4,0,.05,-n/2+.2,'#4a4e53')}));
 const f=stock('object');f.scale.set(1.5,.72,1);f.position.set(0,.52,1.07);g.add(f);return plain(g)};
const goreSign=(t='EXIT')=>{const g=new T.Group,f=plate('gs|'+t,1.35,1.25,300,278,(c,w,h)=>{c.fillStyle='#00664a';rr(c,0,0,w,h,20);c.fill();c.strokeStyle='#fff';c.lineWidth=7;rr(c,9,9,w-18,h-18,14);c.stroke();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,t,w-50,84);c.fillText(t,w/2,h*.28);arrow(c,w/2,h*.67,122,PI/4,'#fff')});f.position.set(0,2.0,.02);g.add(solid('gsp',b=>{for(const q of[-1,1])box(b,.07,2.5,.06,q*.4,1.25,-.05,'#8d9398',STEEL);face(b,-1,0,-.65,.65,1.4,2.6,'#8f959a',STEEL)}),f);return plain(g)};
/* ---------- destination marker: thin beam, ground ring, floating pin ---------- */
const marker=(o={})=>{const c=o.color||'#ffbf1a',g=new T.Group,H=o.h||26,k=c+H;
 const beam=mesh(memo('beam'+k,()=>{const a=new T.CylinderGeometry(.07,.13,H,8,1,true).translate(0,H/2,0),r=new T.RingGeometry(1.25,1.5,40).rotateX(-PI/2).translate(0,.08,0),P=[],U=[],K=[];col.set(c);for(const q of[a.toNonIndexed(),r.toNonIndexed()]){const p=q.attributes.position.array,f=q===r?0:1;for(let i=0;i<p.length;i+=3){P.push(p[i],p[i+1],p[i+2]);const v=1-cl(p[i+1]/H);K.push(col.r,col.g,col.b,p[i+1]<.09&&Math.hypot(p[i],p[i+2])>.5?.85:.42*v)}}const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(K,4));G.computeBoundingSphere();return G}),memo('beamM',()=>new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false})),{renderOrder:4});
 const pin=mesh(memo('pin'+c,()=>{const G=new T.OctahedronGeometry(.62,0).scale(.78,1.15,.78),n=G.attributes.position.count,K=[],N=G.attributes.normal;for(let i=0;i<n;i++){const v=.72+.28*N.getY(i)+.16*N.getX(i);col.set(c);K.push(cl(col.r*v),cl(col.g*v),cl(col.b*v))}G.setAttribute('color',new T.Float32BufferAttribute(K,3));return G}),memo('pinM',()=>new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false})),{});pin.position.y=5.6;g.add(beam,pin);
 g.userData.tick=(t,dist=0)=>{pin.rotation.y=t*1.4;pin.position.y=5.6+Math.sin(t*2)*.18;const s=1+cl((dist-60)/300)*2.2;pin.scale.setScalar(s);pin.position.y+=(s-1)*1.2;g.visible=dist===0||dist>6};return g};
/* ---------- shared state ---------- */
const night=on=>{NIGHT=!!on;for(const r of own){const g=r.deref();if(g)g.userData.night(NIGHT);else own.delete(r)}};
const count=o=>{let tris=0,calls=0;(o.group||o).traverse(m=>{if(!m.isMesh||!m.visible)return;calls++;const g=m.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3});return{tris,calls}};
const dispose=()=>{for(const v of C.values()){if(v?.isMaterial)v.map?.dispose();v?.dispose?.()}C.clear();for(const e of signs.values()){e.t.dispose();e.d?.dispose();e.n?.dispose()}signs.clear();own.clear()};
root.Props={bus,routeColor,busStop,shelter,train,trainCar,track,station,crossing,panel,advanceSign,exitSign,exitFace:(r,o)=>exitSign(r,{...o,mount:'face'}),signFace:(r,o={},z=1.3)=>exitFace([].concat(r),o,z),streetSign,stockSign,arrowDecal,gore,cushion,goreSign,marker,playerMarker:marker,night,count,dispose};
})(typeof window!=='undefined'?window:globalThis);
