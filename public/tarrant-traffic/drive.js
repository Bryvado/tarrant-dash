/* Drive: the player's car as a free body. Map metres, yaw 0 = north, positive = left. */
(()=>{'use strict';
const PI=Math.PI,HL=2.4,HW=.93,LF=1.28,LR=1.42,WB=2.7,K2=2.15,G=9.81,DT=.05,SUB=4;
const cl=(x,a,b)=>x<a?a:x>b?b:x,wr=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,f)=>a+(b-a)*f;
/* surface: grip, rolling drag, drag per m/s, roughness */
const SF={road:[1,0,0,0],deck:[1,0,0,0],shoulder:[.97,.05,0,.12],street:[.97,0,0,.05],lot:[.95,.05,0,.08],walk:[.9,.1,.004,.18],plaza:[.9,.05,.002,.1],median:[.66,.5,.022,.45],curb:[.9,.2,0,.4],dirt:[.64,.6,.022,.6],grass:[.6,.7,.028,.5],water:[.3,3,.14,.7]},SX=[.8,.3,.01,.3];
let W,X,solids=()=>[],ground=null,calm=false,assist=.6,win=null,c=null,D=null,bindT=0,cool=0,tick=0,hold={k:'',t:0},wrongT=0,skip=new Map,cd=new Map,stuckT=0,revT=0,stash=0,org0=null,lastKey='';
const hits=[];
const mk=()=>({x:0,y:0,z:0,yaw:0,pitch:0,roll:0,v:0,lat:0,slip:0,surf:'road',rough:0,air:0,s:0,l:0,on:true,wrong:false,hits,bind:null,stuck:false,rel:0,steer:0,landed:0});
const Drive={
 init(o){W=o.World;X=o.X;if(o.solids)solids=o.solids;ground=o.ground||null;calm=!!o.calm;if(o.assist!==undefined)assist=o.assist;D=Drive.D=mk();c=null;win=null;return Drive},
 set(o){if(o.assist!==undefined)assist=o.assist;if(o.calm!==undefined)calm=o.calm;if(o.solids)solids=o.solids;if(o.ground)ground=o.ground},
 place(p){c={x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,u:p.v||0,w:0,r:0,vz:0,st:0,air:0,pt:0,rl:0,vp:0,vr:0,sf:'road',rg:0,bump:0,gz:p.z};win=null;hits.length=0;D.bind=null;bindT=0;cool=1;wrongT=stuckT=revT=0;skip.clear();cd.clear();stash=0;put();return D},
 /* the window was shifted or a link was taken (after upload and split) */
 bound(w){const o=win;win=w;D.bind=null;bindT=0;cool=.8;wrongT=0;if(c){locate(true);if(X.psat&&!w.win)X.psat(D.s,D.l);if(stash){const a=w.org||[0,0],b=org0||a;pset();D.lost=X.unstash(a[0]-b[0],a[1]-b[1]);stash=0}else pset()}return o},
 /* a new window from World.start: call before the upload, then bound() after it */
 rebased(w){if(win&&!win.win&&X.stash){org0=win.org;X.stash(1);stash=1}if(c){win=w;locate(true);if(X.psat)X.psat(D.s,D.l)}},
 /* put him back on the nearest road (button, or when D.stuck stays true) */
 rescue(){if(!c)return null;const q=W.rebase(c.x,c.y,c.yaw,null,1500);if(!q)return null;const p=W.lane(q.road,q.s,Math.max(0,Math.round(q.l)>0?0:0));c.x=p[0];c.y=p[1];c.z=p[2];c.yaw=p[3];c.u=c.w=c.r=c.vz=0;c.air=0;stuckT=0;D.stuck=false;D.bind={rebase:{road:q.road,s:q.s}};put();return D},
 push(vx,vy,w=0){/* outside force, m/s in map axes */const s=Math.sin(c.yaw),k=Math.cos(c.yaw);c.u+=-vx*s+vy*k;c.w+=-vx*k-vy*s;c.r+=w},
 step(w,i,dt=DT){if(!c)return D;if(w!==win){const f=win;win=w;locate(!f||f!==w)}hits.length=0;tick++;const x0=c.x,y0=c.y;drivestep(i,dt);locate(false);binding(dt,i);put();pset(i);
  /* standing against something with the pedal down */const mv=Math.hypot(c.x-x0,c.y-y0),try_=(i.gas||0)>.3||(i.brake||0)>.6;stuckT=try_&&mv<.012?stuckT+dt:Math.max(0,stuckT-dt*3);D.stuck=stuckT>5;return D}};
const locate=all=>{let q=W.locate(win,c.x,c.y,all?null:D.s,c.yaw);if(!all&&Math.abs(q.l)>12&&tick%10===0)q=W.locate(win,c.x,c.y,null,c.yaw);D.s=q.s;D.l=q.l;D.rel=wr(c.yaw-q.yaw);D.pz=q.z;c.py=q.yaw};
const lanesR=()=>Math.max(1,W.lanesAt(win,cl(D.s,-399,3649))),lanesL=()=>win.bays?W.leftAt(win,D.s):0;
const put=()=>{D.x=c.x;D.y=c.y;D.z=c.z;D.yaw=c.yaw;D.pitch=c.pt;D.roll=c.rl;D.v=c.u;D.lat=c.w;D.air=c.air;D.surf=c.sf;D.steer=c.st;D.rough=c.air?0:cl(c.rg*Math.min(1,Math.abs(c.u)/12)+c.bump,0,1);const a=Math.abs(c.w)/Math.max(4,Math.abs(c.u));D.slip=cl((a-.05)*3.2+(c.sl||0),0,1);
 if(!win)return;const n=lanesR(),b=lanesL(),near=Math.abs(c.z-(D.pz??c.z))<3;D.on=near&&D.l>-.7-b&&D.l<n+.25;D.wrong=near&&Math.abs(c.u)>2&&(D.on&&Math.cos(D.rel)*Math.sign(c.u||1)<-.6||!!D.opp&&Math.cos(D.rel)*Math.sign(c.u||1)>.6)};
const pset=()=>{if(!X.pset||!win)return;const o=win.org||[0,0],s=Math.sin(c.yaw),k=Math.cos(c.yaw),near=Math.abs(c.z-(D.pz??c.z))<3;X.pset(D.s,D.l,c.u,c.x-o[0],c.y-o[1],c.z,-s,k,D.rel,-c.u*s-c.w*k,c.u*k-c.w*s,D.on?2:near&&Math.abs(D.l)<14?1:0)};
/* ---- ground ---- */
const PV=new Set(['road','deck','shoulder','street','lot','plaza','walk']);let gc={k:-1,q:null};
const gnd=(x,y,z)=>{let g=ground?ground(x,y,z):null;if(!g||!PV.has(g.surf)){const q=W.pavement(x,y,z,.6);if(q&&(!g||Math.abs(q.z-z)<Math.max(1.2,Math.abs(g.z-z)+.6)))g={z:q.z,surf:q.out<.05?'road':'shoulder'}}return g||{z:D.pz??z,surf:'grass'}};
/* ---- one tick ---- */
let bud=.28;const drivestep=(i,dt)=>{bud=.28;const h=dt/SUB,gr=X.gripv?X.gripv():1,gas=cl(i.gas||0,0,1),brk=cl(i.brake||0,0,1),hand=!!i.hand,stIn=cl(i.steer||0,-1,1),S=SF[c.sf]||SX,mu=S[0]*gr,near=gather();
 let as=0;/* help of the lane keeper: follow the bend always, centre in the lane only with a loose wheel */
 const n=lanesR(),lb=lanesL(),onR=Math.abs(D.l)<30&&D.l>-1.3-lb&&D.l<n+.3&&Math.abs(c.z-D.pz)<3,v=Math.abs(c.u);
 if(onR&&Math.abs(D.rel)<.5&&c.u>2&&!c.air&&assist>0&&!hand){const la=5+v*.5,q=Math.min(3640,D.s+la),free=cl(1-Math.abs(stIn)/.16,0,1),ln=cl(Math.round(D.l),-lb,n-1),l=mix(D.l,ln,free*Math.min(1,assist*1.05)),p0=W.pose(win,D.s,D.l),p1=W.pose(win,q,D.l),p=W.pose(win,q,l);
  /* bend of the road ahead */const kap=wr(p1[3]-p0[3])/la;let d=Math.atan(WB*kap*(1+v*v*.0011))*Math.min(1,assist*1.8);if(free>0){const dx=p[0]-c.x,dy=p[1]-c.y,a=wr(Math.atan2(-dx,dy)-c.yaw);d=mix(d,Math.atan(2*WB*Math.sin(a)/la)*(1+v*v*.0011),free*Math.min(1,assist*1.5))}as=cl(d,-.2,.2)}
 const ay=8.6*Math.max(.35,mu),dm=cl(Math.atan(WB*ay/Math.max(9,v*v))*(1+v*v*.0012),.02,.58)*(hand?1.25:1);
 for(let k=0;k<SUB;k++){const t=-stIn*dm+as,rate=(t*c.st<0||Math.abs(t)<Math.abs(c.st)?4.6:3)*(v>12?mix(1,.42,cl((v-12)/30,0,1)):1);c.st+=cl(t-c.st,-rate*h*.6,rate*h*.6);
  if(c.air){c.vz-=12*h;c.x+=(-c.u*Math.sin(c.yaw)-c.w*Math.cos(c.yaw))*h;c.y+=(c.u*Math.cos(c.yaw)-c.w*Math.sin(c.yaw))*h;c.z+=c.vz*h;c.yaw+=c.r*h;c.air+=h;solve(near,h,k);continue}
  /* pedals. brake held at rest = reverse */
  let fx=0,brake=0;if(c.u<.35&&brk>.5&&gas<.05){revT+=h;if(revT>.22||c.u<-.3){fx=c.u>-7?-Math.max(3.2*Math.min(1,mu+.3),S[1]+1.15)*brk:0}else brake=6}else{if(brk<.4||c.u>1)revT=0;if(c.u<-.05&&(gas>0||brk>0&&brk<=.5))brake=(gas*7+brk*8);else brake=brk*8.8;if(gas>0&&c.u>-1){const e=gas*4.35*(1-Math.pow(cl(c.u,0,61)/61,1.75));fx+=Math.min(e,Math.max(5.4*mu,S[1]+1.15))}}
  brake=Math.min(brake*Math.min(1,mu*1.02),9*mu);if(hand)brake+=1.1*mu;const drag=.25+S[1]+S[2]*v+c.u*c.u*.00045,sg=Math.abs(c.u)<.02?0:Math.sign(c.u);
  const kin=cl((Math.abs(c.u)-2.5)/4,0,1),u=Math.max(1.5,Math.abs(c.u)),dl=c.st;let ax=fx-sg*(brake+drag),rk=c.u*Math.tan(dl)/WB;
  /* tyres */const g2=mu*G*.5,af=Math.atan2(c.w+LF*c.r,u)*Math.sign(1)-dl*(c.u<0?-1:1),ar=Math.atan2(c.w-LR*c.r,u),pull=Math.max(0,fx),uf=cl(brake/(mu*G)*.82,0,.86),ur=cl((brake*.7+pull*1.25)/(mu*G),0,.9),tyre=(a,B)=>Math.sin(1.45*Math.atan(B*a)),ff=-g2*1.02*tyre(af,8.2)*Math.sqrt(1-uf*uf),fr=-g2*(hand?.36:1.08)*tyre(ar,10.4)*Math.sqrt(1-ur*ur);
  let dw=ff*Math.cos(dl)+fr-c.u*c.r,dr=(LF*ff*Math.cos(dl)-LR*fr)/K2;c.w+=dw*h*kin;c.r+=dr*h*kin;c.u+=(ax+c.w*c.r*kin-Math.abs(ff*Math.sin(dl))*(hand?.25:.6)*sg)*h;
  if(sg&&fx===0&&Math.sign(c.u)!==sg)c.u=0;if(!sg&&fx===0&&Math.abs(c.u)<.05)c.u=0;
  if(kin<1){const f=1-Math.pow(kin,1);c.r=mix(c.r,rk,f*.6);c.w=mix(c.w,rk*LR*.6,f*.35);if(Math.abs(c.u)<.05&&Math.abs(c.w)<.3)c.w*=.7}
  /* stability help: holds the car together unless the handbrake asks for a slide */
  if(!hand){const lim=cl(rk,-mu*G*1.05/u,mu*G*1.05/u),b=Math.atan2(c.w,u),e=cl(Math.abs(b)*4,0,1);c.r+=(lim-c.r)*h*mix(2.2,3.4,e)*kin*(gas>.6&&Math.abs(b)>.18?.35:1);c.w-=c.w*h*.7*kin}
  c.x+=(-c.u*Math.sin(c.yaw)-c.w*Math.cos(c.yaw))*h;c.y+=(c.u*Math.cos(c.yaw)-c.w*Math.sin(c.yaw))*h;c.yaw+=c.r*h;solve(near,h,k)}
 c.yaw=wr(c.yaw);c.w=cl(c.w,-22,22);c.r=cl(c.r,-4.5,4.5);c.sl=hand&&v>5?.25:Math.abs(brk*8.8)>8.6*mu&&v>4?.3:0;
 height(dt,dt?(c.u-(c.pu??c.u))/dt:0);c.pu=c.u};
/* height, slope, jumps, kerbs */
const height=(dt,ax)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw),P=(f,l)=>gnd(c.x-s*f-k*l,c.y+k*f-s*l,c.z),a=P(1.35,.7),b=P(1.35,-.7),e=P(-1.4,0),m=P(0,0),hz0=Math.max((a.z+b.z)/4+e.z/2,m.z-.05),hz=Number.isFinite(hz0)&&Math.abs(hz0-(c.gz??hz0))<45?(c.gz=hz0):(c.gz??c.z),slope=cl(Math.atan2((a.z+b.z)/2-e.z,2.75),-.3,.3),side=cl(Math.atan2(b.z-a.z,1.4),-.2,.2),was=c.sf;let vis=true;
 if(c.air){c.sf=m.surf;if(c.z<=hz){const imp=-c.vz;D.landed=imp;c.z=hz;c.air=0;c.bump=cl(imp/9,.1,1);c.vp-=imp*.12;c.u*=1-cl(imp*.012,0,.25);c.vz=0;if(imp>7.5&&!calm)hit({k:'solid',kind:'ground',side:0,off:0,ang:0,dv:(imp-6)*1.1})}}
 else{const ball=c.z+c.vz*dt-6*dt*dt,rise=hz-c.z;if(rise>1.5+Math.abs(c.u)*dt&&(c.blk=(c.blk||0)+1)<4&&Math.abs(c.u)>2){/* a bank or wall too steep to climb */const r=Math.sign(c.u)||1;hit({k:'solid',kind:'wall',side:r>0?0:1,off:0,ang:0,dv:Math.abs(c.u)});c.x-=-Math.sin(c.yaw)*.25*r;c.y-=Math.cos(c.yaw)*.25*r;c.u*=-.2;c.w*=.3}
  else if(hz<ball-.2&&Math.abs(c.u)>4&&(c.z-hz>1.25||c.vz>1.1&&c.z-hz>.3)){c.air=.01;c.z=ball;c.vz-=12*dt}
  else{/* a step is taken as a slope over two or three metres; kerbs give a knock */const st=rise,lim=Math.max(.03,.45*Math.abs(c.u)*dt);if(Math.abs(st)>.07&&Math.abs(st)<.5&&Math.abs(c.u)>2&&was!==m.surf){c.bump=Math.max(c.bump,cl(Math.abs(st)*Math.min(18,Math.abs(c.u))*.3,.08,.9));c.vp+=st*1.1}if(Math.abs(rise)<.6)c.blk=0;const nz=c.z+cl(st*(Math.abs(st)<.1?1:.6),-lim*1.5,lim);c.vz=cl(mix(c.vz,(nz-c.z)/dt,.6),-9,.35*Math.abs(c.u)+.6);c.z=nz}
  c.sf=m.surf}
 c.gx=c.x;c.gy=c.y;c.rg=(SF[c.sf]||SX)[3];c.bump*=.8;
 /* body on springs */const lat=c.u*c.r,tp=c.air?c.pt-.012*Math.sign(c.u):slope+cl(ax,-9,6)*.0052,tr=c.air?c.rl:side+cl(-lat,-11,11)*-.0062;c.vp+=((tp-c.pt)*90-c.vp*13)*dt;c.vr+=((tr-c.rl)*80-c.vr*12)*dt;c.pt=cl(c.pt+c.vp*dt,-.5,.5);c.rl=cl(c.rl+c.vr*dt,-.5,.5)};
/* ---- contacts ---- */
const hit=h=>{const key=h.k+(h.i??h.id??h.kind),t=cd.get(key)||-99;h.first=tick-t>9;cd.set(key,tick);if(h.first)hits.push(h);if(cd.size>60)for(const[k,v]of cd)if(tick-v>200)cd.delete(k)};
/* everything within reach, once per tick */
const NE={car:[],sol:[]};const gather=()=>{const A=NE.car;A.length=0;const R_=9+Math.abs(c.u)*.12;if(win){const st=new Float32Array(X.memory.buffer,X.st_(),768);for(let i=1;i<48;i++){const p=i*16;if(!st[p]||skip.get(i)>tick)continue;const b=X.br(i);if(b>2)continue;const ds=st[p+1]-D.s;if(b===0&&Math.abs(ds)>42+Math.abs(st[p+3])*.1&&Math.abs(D.l)<14)continue;let q;if(b===0)q=W.pose(win,st[p+1],st[p+2]);else{const d=win.side?.[b-1];if(!d||Math.abs(ds)>400)continue;const z=W.on(d,st[p+1],W.lat(d,st[p+2],st[p+1]));q=[z[0],z[1],z[2],Math.atan2(-z[3],z[4])]}
   if(Math.abs(q[0]-c.x)>24||Math.abs(q[1]-c.y)>24||Math.abs(q[2]-c.z)>3)continue;const bd=st[p+5]&3,bus=st[p+11]===20;A.push({k:'car',i,x:q[0],y:q[1],yaw:q[3]+(X.spin?X.spin(i):0),v:st[p+3],hl:bus?6.1:bd===3?9.5:2.4,hw:bus||bd===3?1.25:.93,m:bus?7:bd===3?9:bd===2?1.35:bd===1?1.25:1,wreck:st[p+6]>0})}
  if(!win.win&&win.org)for(const q of W.crowd(win,X,0)){const x=q.p[0],y=-q.p[2];if(Math.abs(x-c.x)>24||Math.abs(y-c.y)>24||Math.abs(q.p[1]-c.z)>3||skip.get(100+q.k)>tick)continue;A.push({k:'crowd',i:q.k,x,y,yaw:q.yaw,v:q.v,hl:q.len/2,hw:q.body===3?1.25:.93,m:q.body===3?9:q.body===2?1.35:1,wreck:q.wreck})}
  const m=X.blockm?X.blockm():0;if(m){const a=X.blocks(0),b=X.blocks(1);if(D.s>a-30&&D.s<b+30)for(let l=0;l<9;l++)if(m>>l&1){const q=W.pose(win,(a+b)/2,l);A.push({k:'block',i:200+l,x:q[0],y:q[1],yaw:q[3],v:0,hl:(b-a)/2,hw:1.5,m:50,wreck:true})}}}
 const s=solids(c.x,c.y,R_);NE.sol=s||[];return NE};
/* velocity change at a point: n = unit normal towards the car, r = arm; e bounce, f friction, mo = mass of the other (1e9 = fixed) */
const impulse=(nx,ny,px,py,ovx,ovy,mo,e,f)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw),vx=-c.u*s-c.w*k,vy=c.u*k-c.w*s,rx=px-c.x,ry=py-c.y,rvx=vx-c.r*ry-ovx,rvy=vy+c.r*rx-ovy,vn=rvx*nx+rvy*ny;if(vn>=0)return 0;const rn=rx*ny-ry*nx,tx=-ny,ty=nx,rt=rx*ty-ry*tx,im=1/mo,j=-(1+e)*vn/(1+im*1.4+rn*rn/K2),vt=rvx*tx+rvy*ty,jt=cl(-vt/(1+im*1.4+rt*rt/K2),-f*j,f*j),jx=j*nx+jt*tx,jy=j*ny+jt*ty,NX=vx+jx,NY=vy+jy;c.u=-NX*s+NY*k;c.w=-NX*k-NY*s;c.r+=(rx*jy-ry*jx)/K2*.8;impulse.x=jx;impulse.y=jy;return -vn};
/* side and place of a contact at body point (f forward, l left); vf,vl = closing motion in body axes */
const where=(px,py,nx,ny)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=px-c.x,dy=py-c.y,f=-dx*s+dy*k,l=-dx*k-dy*s,nf=-nx*s+ny*k,nl=-nx*k-ny*s;let side;if(Math.abs(nf)>.62||Math.abs(f)>HL-.25&&Math.abs(nf)>.35)side=nf<0?0:1;else side=nl<0?2:3;return{side,off:cl(side<2?-l/HW:f/HL,-1,1),ang:side<2?Math.atan2(nl,Math.abs(nf))*(side?1:-1):Math.atan2(-nf,Math.abs(nl))}};
const tallOk=o=>{const z=o.z??o.z0??c.z,h=o.h??3;return c.z<z+h-.12&&c.z+1.4>z};
const solve=(N,h,sub)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw);
 for(const o of N.car){const ox=o.x-Math.sin(o.yaw)*o.v*h*(sub+1),oy=o.y+Math.cos(o.yaw)*o.v*h*(sub+1),dx=c.x-ox,dy=c.y-oy;if(dx*dx+dy*dy>(HL+o.hl+1)**2)continue;const os=Math.sin(o.yaw),ok=Math.cos(o.yaw);let m=1e9,nx=0,ny=0;
  for(const[ax,ay]of[[-s,k],[k,s],[-os,ok],[ok,os]]){const p=dx*ax+dy*ay,r=HL*Math.abs(-s*ax+k*ay)+HW*Math.abs(k*ax+s*ay)+o.hl*Math.abs(-os*ax+ok*ay)+o.hw*Math.abs(ok*ax+os*ay),d=r-Math.abs(p);if(d<=0){m=-1;break}if(d<m){m=d;const g=p<0?-1:1;nx=ax*g;ny=ay*g}}if(m<=0)continue;
  /* contact point: mean of the corners inside each other */let px=0,py=0,q=0;for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){let X_=c.x-s*HL*a+k*HW*b,Y=c.y+k*HL*a+s*HW*b,u=X_-ox,v=Y-oy;if(Math.abs(-u*os+v*ok)<o.hl+.05&&Math.abs(u*ok+v*os)<o.hw+.05){px+=X_;py+=Y;q++}X_=ox-os*o.hl*a+ok*o.hw*b;Y=oy+ok*o.hl*a+os*o.hw*b;u=X_-c.x;v=Y-c.y;if(Math.abs(-u*s+v*k)<HL+.05&&Math.abs(u*k+v*s)<HW+.05){px+=X_;py+=Y;q++}}if(q){px/=q;py/=q}else{px=(c.x+ox)/2;py=(c.y+oy)/2}
  const ovx=-os*o.v,ovy=ok*o.v,b=where(px,py,nx,ny),back=ovx*nx+ovy*ny,dv=impulse(nx,ny,px,py,ovx,ovy,o.m,.12,.35),cor=Math.min(m,.35,bud);bud-=cor;c.x+=nx*cor;c.y+=ny*cor;
  if(dv>.25){const im=1/o.m,sx=-impulse.x*im,sy=-impulse.y*im,rx=px-ox,ry=py-oy,id=o.k==='crowd'?100+o.i:o.i;if(o.k!=='block'){o.k==='crowd'&&o.i>=1000?W.knock?.(o.i,sx,sy,dv):X.shove?.(id,sx,sy,cl((rx*sy-ry*sx)/2.2*.7,-3,3),dv);o.v=Math.max(0,o.v*(dv>4.5?.3:.7))}const mine=-(( -c.u*s-c.w*k)*nx+(c.u*k-c.w*s)*ny);const e=Math.sin(o.yaw-c.yaw);hit({k:o.k,i:o.i,side:b.side,off:b.off,ang:b.ang,dv,fault:back>dv*.55?'them':'me',side2:Math.abs(e)>.7?(nx*ok+ny*os>0?3:2):(nx*-os+ny*ok>0?0:1),wreck:o.wreck})}
  if(o.k!=='block'){o.t=(o.t||0);const key=(o.k==='crowd'?100:0)+o.i,w=(solve.w[key]||0)+1;solve.w[key]=w;if(w>140){skip.set(key,tick+50);solve.w[key]=0}}}
 for(const o of N.sol){if(o._off>tick)continue;if(o.k==='c'){if(!tallOk(o))continue;const dx=o.x-c.x,dy=o.y-c.y,r=o.r||.2;if(dx*dx+dy*dy>(HL+HW+r)**2)continue;const f=-dx*s+dy*k,l=dx*k+dy*s,qf=cl(f,-HL,HL),ql=cl(l,-HW,HW);let ex=f-qf,ey=l-ql,d=Math.hypot(ex,ey);if(d>=r)continue;let nf,nl,pen;if(d>1e-4){nf=-ex/d;nl=-ey/d;pen=r-d}else{const a=HL-Math.abs(f),b=HW-Math.abs(l);if(a<b){nf=-Math.sign(f);nl=0;pen=a+r}else{nf=0;nl=-Math.sign(l);pen=b+r}}
   const nx=-nf*s+nl*k,ny=nf*k+nl*s,px=c.x-qf*s+ql*k,py=c.y+qf*k+ql*s,vx=-c.u*s-c.w*k,vy=c.u*k-c.w*s,vn=-(vx*nx+vy*ny);if(onLane(o.x,o.y,.5))continue;const b=where(px,py,nx,ny);
   if(o.brk&&vn>=o.brk){o._off=tick+4000;const loss=cl((o.kind==='tree'||o.kind==='pole'||o.kind==='lamp'||o.kind==='signal'||o.kind==='car'?2.4:.45)*Math.min(1,vn/8),0,vn*.6);c.u-=Math.sign(c.u)*Math.min(Math.abs(c.u),loss);c.r+=(ql/HW)*-loss*.12*Math.sign(c.u||1);c.bump=Math.max(c.bump,.35);hit({k:'solid',solid:o,id:o.id,kind:o.kind,own:o.own,brk:o.brk,broke:true,dir:c.yaw,...b,dv:vn});continue}
   const dv=impulse(nx,ny,px,py,0,0,1e9,.12,.3);{const m=Math.min(pen,.5,bud);bud-=m;c.x+=nx*m;c.y+=ny*m}if(dv>.4)hit({k:'solid',solid:o,id:o.id,kind:o.kind||'pole',own:o.own,brk:o.brk||0,...b,dv});continue}
  if(o.k==='seg'){if(o.kind==='curb'||!tallOk(o))continue;edge(o,o.x0,o.y0,o.x1,o.y1,s,k,0);continue}
  if(o.k==='poly'){if(!tallOk(o))continue;const p=o.p,n=p.length;if(!o._b){let a=1e9,b=-1e9,d=1e9,e=-1e9,ar=0;for(let i=0;i<n;i+=2){a=Math.min(a,p[i]);b=Math.max(b,p[i]);d=Math.min(d,p[i+1]);e=Math.max(e,p[i+1]);const j=(i+2)%n;ar+=p[i]*p[j+1]-p[j]*p[i+1]}o._b=[a-3,b+3,d-3,e+3,ar>0?1:-1]}const B=o._b;if(c.x<B[0]||c.x>B[1]||c.y<B[2]||c.y>B[3])continue;polyHit(o,p,n,s,k)}}};
/* building: deepest car corner inside it goes back over the nearest wall; or a corner of the building inside the car is pushed out through the car's side */
const near_={d:0,nx:0,ny:0};const wallOf=(p,n,x,y,sg)=>{let m=1e9;for(let i=0;i<n;i+=2){const j=(i+2)%n,ux=p[j]-p[i],uy=p[j+1]-p[i+1],L2=ux*ux+uy*uy;if(L2<.01)continue;const t=cl(((x-p[i])*ux+(y-p[i+1])*uy)/L2,0,1),qx=p[i]+ux*t-x,qy=p[i+1]+uy*t-y,d=qx*qx+qy*qy;if(d<m){m=d;const L=Math.sqrt(L2);near_.nx=uy/L*sg;near_.ny=-ux/L*sg}}near_.d=Math.sqrt(m);return near_};
const polyHit=(o,p,n,s,k)=>{const sg=o._b[4];let pen=0,nx=0,ny=0,px=0,py=0;for(const[a,b]of [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]){const X_=c.x-s*HL*a+k*HW*b,Y=c.y+k*HL*a+s*HW*b;if(!inside(p,X_,Y))continue;const q=wallOf(p,n,X_,Y,sg);if(q.d>pen){pen=q.d;nx=q.nx;ny=q.ny;px=X_;py=Y}}
 if(!pen)for(let i=0;i<n;i+=2){const dx=p[i]-c.x,dy=p[i+1]-c.y,f=-dx*s+dy*k,l=dx*k+dy*s,a=HL-Math.abs(f),b=HW-Math.abs(l);if(a<=0||b<=0)continue;let nf=0,nl=0;if(a<b*1.4){nf=-Math.sign(f);pen=a}else{nl=-Math.sign(l);pen=b}nx=-nf*s+nl*k;ny=nf*k+nl*s;px=p[i];py=p[i+1];break}
 if(!pen||onLane(px,py,.6))return;const dv=impulse(nx,ny,px,py,0,0,1e9,.1,.3),m=Math.min(pen,.7,bud);bud-=m;c.x+=nx*m;c.y+=ny*m;if(dv>.4)hit({k:'solid',solid:o,id:o.id,kind:o.kind||'wall',own:o.own,brk:0,...where(px,py,nx,ny),dv})};
solve.w={};
const inside=(p,x,y)=>{let r=false;for(let i=0,n=p.length,j=n-2;i<n;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])r=!r;return r};
/* nothing solid may stand in a traffic lane, whatever the data says */
const onLane=(x,y,m)=>{const q=W.pavement(x,y,c.z,-m);return !!q};
/* wall piece against the car. o1 = outside of a polygon (+1 counter-clockwise), 0 = two-sided */
const edge=(o,x0,y0,x1,y1,s,k,o1)=>{let ux=x1-x0,uy=y1-y0;const L=Math.hypot(ux,uy);if(L<.05)return 0;ux/=L;uy/=L;let nx=uy,ny=-ux;if(o1<0){nx=-nx;ny=-ny}const d=(c.x-x0)*nx+(c.y-y0)*ny,t=(c.x-x0)*ux+(c.y-y0)*uy;if(Math.abs(d)>HL+.3||t<-HL-.3||t>L+HL+.3)return 0;let g=1;if(!o1){g=d<0?-1:1;nx*=g;ny*=g}else if(d<-1.6)return 0;const D0=d*g;
 /* deepest corner behind the wall, within its length */let pen=0,px=0,py=0,q=0;for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const X_=c.x-s*HL*a+k*HW*b,Y=c.y+k*HL*a+s*HW*b,e=(X_-x0)*nx+(Y-y0)*ny,w=(X_-x0)*ux+(Y-y0)*uy;if(e<0&&w>-.05&&w<L+.05){if(-e>pen+.02){pen=-e;px=X_;py=Y;q=1}else if(-e>pen-.02&&q){px=(px+X_)/2;py=(py+Y)/2}}}
 if(!q){/* an end of the wall inside the car */for(const[ex,ey]of[[x0,y0],[x1,y1]]){const dx=ex-c.x,dy=ey-c.y,f=-dx*s+dy*k,l=dx*k+dy*s,a=HL-Math.abs(f),b=HW-Math.abs(l);if(a<=0||b<=0)continue;let nf=0,nl=0;if(a<b*1.4){nf=-Math.sign(f);pen=a}else{nl=-Math.sign(l);pen=b}nx=-nf*s+nl*k;ny=nf*k+nl*s;px=ex;py=ey;q=1;break}if(!q)return 0}
 else if(D0>HL+.1)return 0;if(onLane(px,py,.9))return 0;const vx=-c.u*s-c.w*k,vy=c.u*k-c.w*s,vn=-(vx*nx+vy*ny),kd=o.k==='poly'?'wall':o.kind||'wall';
 if(o.brk&&vn>=o.brk){o._off=tick+4000;c.u*=.93;c.bump=.3;hit({k:'solid',solid:o,id:o.id,kind:kd,own:o.own,brk:o.brk,broke:true,dir:c.yaw,...where(px,py,nx,ny),dv:vn});return 1}
 const dv=impulse(nx,ny,px,py,0,0,1e9,kd==='rail'?.22:.1,kd==='barrier'||kd==='rail'?.12:.3);const m=Math.min(pen,.7,bud);bud-=m;c.x+=nx*m;c.y+=ny*m;if(dv>.4)hit({k:'solid',solid:o,id:o.id,kind:kd,own:o.own,brk:0,...where(px,py,nx,ny),dv});return 1};
/* ---- which window should hold him ---- */
const binding=(dt)=>{if(cool>0)cool-=dt;if(win.win){D.bind=null;D.opp=false;return}if(D.bind){if((bindT+=dt)>4){D.bind=null;bindT=0}return}if(tick%2)return;const dT=dt*2,n=lanesR(),lb=lanesL(),near=Math.abs(c.z-D.pz)<3,inn=near&&D.l>-1-lb&&D.l<n+.4,al=Math.abs(D.rel),v=c.u;D.opp=false;let want=null;
 if(cool>0)return;
 /* a link of this road under the wheels */
 if(v>1)for(const o of win.opts){const d=D.s-o.s;if(d<-60||d>150)continue;if(o.kind==='turn'?al<.45:!(o.side==='L'?D.l<-.62:D.l>n-.45))continue;const q=W.onLink(o.link,c.x,c.y);if(!q)continue;const h=Math.abs(wr(c.yaw-q.yaw));if(o.kind==='turn'?q.t>q.len*.4&&q.d<4.5&&h<.6:q.t>10&&q.d<2.4&&h<.45){want={take:o.link};break}}
 if(!want&&(al>.7||!inn||D.s<-150)){if(tick%4)want=hold.w;else{hold.w=null;const r=al<.6&&W.seg(win,D.s).link&&Math.abs(D.l)<1.6?null:W.rebase(c.x,c.y,c.yaw,c.z,45);
  if(r&&r.out<1.2&&Math.abs(r.turn)<.65){const f=W.find(win,r.road,r.s),g=W.seg(win,D.s);if(f&&f.br===0&&Math.abs(f.s-D.s)>30&&f.s>-350){const q=W.locate(win,c.x,c.y,f.s);if(Math.abs(q.l)<9){D.s=q.s;D.l=q.l}}
   else if(!f||f.br!==0||D.s<-150){const o=win.opts.find(o=>o.to===r.road&&Math.abs(o.s-D.s)<90&&Math.abs(r.s-o.sb)<110&&!W.links[o.link].back);if(v>.8||al>1.4)want=o&&D.s>-150?{take:o.link}:{rebase:{road:r.road,s:r.s}}}}
  else if(r&&r.out>=1.2&&near){/* across the middle in his own direction = wrong way on the other carriageway */}
  if(!want){const out=Math.hypot(c.x-(c.wx??c.x),0),dist=Math.abs(D.l)*3.66;if(dist>150||D.s<-250||D.s>3450){const r=W.rebase(c.x,c.y,c.yaw,null,dist>400?900:220);if(r){const f=W.find(win,r.road,r.s);if(!f||f.br!==0||D.s<-250||D.s>3450)want={rebase:{road:r.road,s:r.s},far:1}}}}hold.w=want}}
 /* driving on the opposite lanes in the window's direction */
 if(near&&win.opp&&al<1&&D.l<-.7-lb&&v>2){const q=W.around(c.x,c.y,3,c.z).find(q=>q.road===win.opp.id&&q.out<0);if(q)D.opp=true}
 if(!want){if((hold.t-=dT)<-.4)hold.k='';return}const k=want.take||want.rebase.road;if(hold.k!==k){hold.k=k;hold.t=0}hold.t+=dT;const need=want.take?.12:want.far?.45:Math.abs(D.rel)>2.2?.7:.35;if(hold.t>=need){delete want.far;D.bind=want;bindT=0;hold.t=0;hold.k=''}};
globalThis.Drive=Drive})();
