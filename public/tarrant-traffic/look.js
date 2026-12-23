/* Look: roads, freeway structures, signals, lights, sky, weather, camera feel, final image. Needs global THREE r160, World, Props. */
(root=>{'use strict';
const T=root.THREE,LW=3.66,PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const hs=(a,b=0)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)},cc={},hex=c=>cc[c]??=new T.Color(c);
const Look={},V3=(x,y,z)=>new T.Vector3(x,y,z),calm=()=>S.calm;
const S={tier:1,when:1,W:null,Z0:190,calm:!!root.matchMedia?.('(prefers-reduced-motion:reduce)').matches,groups:new Set,lampSets:new Set,t:0,flash:0,next:9};
/* ---------- uniforms shared by every material in the scene ---------- */
const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
const U={lSun:{value:V3(0,1,0)},lSunC:{value:V3(1,1,1)},lHz:{value:V3()},lHzS:{value:V3()},lMid:{value:V3()},lTop:{value:V3()},lFog:{value:new T.Vector4(1/3000,1.2,.004,1)},lWet:{value:new T.Vector4},lNight:{value:0},lMap:{value:black},lMapB:{value:new T.Vector4(0,0,0,0)},lHP:{value:new T.Vector4(0,0,0,0)},lHD:{value:V3(0,0,-1)},lCity:{value:new T.Vector4(0,-1,0,0)},lT:{value:0},lCut:{value:new T.Vector4(0,0,0,0)},lTex:{value:black},lNoise:{value:black}};
const AIRF=`uniform vec3 lSun,lSunC,lHz,lHzS,lMid,lTop,lHD;uniform vec4 lFog,lWet,lMapB,lHP,lCity;uniform float lNight,lT;
vec3 lookHz(vec3 d){vec2 n=normalize(d.xz+vec2(1e-4));float a=max(dot(n,normalize(lSun.xz+vec2(1e-4))),0.);vec3 c=mix(lHz,lHzS,a*a*a);if(lCity.z>0.){float g=max(dot(n,lCity.xy),0.);c+=vec3(1.,.62,.36)*lCity.z*(.25+g*g*g);}return c;}
vec3 lookSky(vec3 d){float y=max(d.y,0.);vec3 c=mix(lookHz(d),lMid,smoothstep(0.,.27,y));return mix(c,lTop,smoothstep(.12,.85,y));}
`,HEAD=`#define LOOK
varying vec3 vLW;uniform sampler2D lMap;uniform vec4 lCut;float lRetro=0.;
`+AIRF;
/* compile-time variants: hour, wet, tier 2. Part of every program key */
const VAR=m=>(S.when===2?'#define LNIGHT\n':'')+(m?.userData.wetv?(S.tier===2?'#define LHI\n':'')+(S.wetV?'#define LWET\n':''):'');
const C=T.ShaderChunk;
C.lookfog=`
#if defined(LFV) && defined(USE_FOG)
gl_FragColor.rgb=mix(gl_FragColor.rgb,vFg.rgb,vFg.a);
#elif defined(LOOK) && defined(USE_FOG)
{vec3 ld=vLW-cameraPosition;float l=length(ld);ld/=l;float f=(1.-exp(-pow(l*lFog.x,lFog.y)))*exp(-max(vLW.y-lMapB.w-6.,0.)*lFog.z)*lFog.w;gl_FragColor.rgb=mix(gl_FragColor.rgb,lookHz(ld),f);}
#elif defined(USE_FOG)
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#endif
`;
/* lamp pools seen from above, the player's headlights, frost, wet darkening: for all lit materials */
/* whatever stands between the camera and the car is dissolved with a fine dot pattern: leaves of every tree, and roadside objects */
C.alphatest_fragment+=`
#if defined(LOOK) && defined(USE_ALPHATEST)
LCUT
#endif`;
C.lookcut=`if(lCut.w>0.){vec3 ca=lCut.xyz-cameraPosition,cp=vLW-cameraPosition;float cL=length(ca),ct=dot(cp,ca)/cL;if(ct<cL-1.2){float cr=length(cp-ca*(ct/cL)),cw=mix(1.5,2.4,clamp(ct/cL,0.,1.)),cf=1.-smoothstep(cw*.65,cw*1.25,cr);if(ct<2.&&length(cp)<2.4)cf=1.;if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))<cf*.88)discard;}}`;
C.alphatest_fragment=C.alphatest_fragment.replace('LCUT',C.lookcut);
C.lights_fragment_end+=`
#ifdef LNIGHT
{float up=dot(normal,vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2])),uq=clamp(up,0.,1.);vec3 L=vec3(0.);
 vec2 q=(vLW.xz-lMapB.xy)*vec2(lMapB.z,-lMapB.z);float e=max(abs(q.x),abs(q.y)),hy=vLW.y-lMapB.w;if(e<.5&&hy<11.)L=texture2D(lMap,q+.5).rgb*2.*(1.-smoothstep(.42,.5,e))*(.32+.68*uq)*(1.-smoothstep(2.,11.,hy));{float lq=max(L.r,max(L.g,L.b));L/=1.+max(0.,lq-.42)*1.35;L=mix(vec3(dot(L,vec3(.34))),L,.62);}
 if(lHP.w>0.){vec3 h=vLW-lHP.xyz;float f=dot(h,lHD);if(f>0.&&f<120.){vec3 a=h-lHD*f;float w=length(a.xz),k=1.3+f*.20;if(w<k*2.&&a.y<2.2+f*.03){float nl=max(dot(normal,(viewMatrix*vec4(-normalize(h),0.)).xyz),.42*max(up,0.));w/=k;k=f/19.;
  float b=exp(-w*w*1.4)*(1.-smoothstep(.5,2.2+f*.03,a.y))/(1.+k*k)*smoothstep(0.,4.,f)*mix(.38,1.,uq);L+=vec3(1.,.93,.82)*b*lHP.w*nl*(1.+lRetro*5.);}}}
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*L;}
#endif`;
C.lights_fragment_maps=C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','\n#ifdef LOOK\niblIrradiance += .3*getIBLIrradiance( geometryNormal );\n#else\niblIrradiance += getIBLIrradiance( geometryNormal );\n#endif\n');
C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(/float getShadow\([\s\S]*?return shadow;/,m=>m.replace('if ( frustumTest ) {','if(shadowRadius<=0.)return 1.;\nif(frustumTest){vec2 t=1./shadowMapSize,u=shadowCoord.xy*shadowMapSize,b=(floor(u)+.5)*t,f=fract(u)-.5;float a=texture2DCompare(shadowMap,b+vec2(-1.,-1.)*t,shadowCoord.z),c=texture2DCompare(shadowMap,b+vec2(1.,-1.)*t,shadowCoord.z),d=texture2DCompare(shadowMap,b+vec2(-1.,1.)*t,shadowCoord.z),e=texture2DCompare(shadowMap,b+vec2(1.,1.)*t,shadowCoord.z),m=texture2DCompare(shadowMap,b,shadowCoord.z),n=a+c+d+e+m;if(n<.5)shadow=0.;else if(n<4.5){vec2 p=.5*(.5-f)*(.5-f),w=.75-f*f,r=.5*(.5+f)*(.5+f);shadow=p.y*(p.x*a+w.x*texture2DCompare(shadowMap,b+vec2(0.,-1.)*t,shadowCoord.z)+r.x*c)+w.y*(p.x*texture2DCompare(shadowMap,b+vec2(-1.,0.)*t,shadowCoord.z)+w.x*m+r.x*texture2DCompare(shadowMap,b+vec2(1.,0.)*t,shadowCoord.z))+r.y*(p.x*d+w.x*texture2DCompare(shadowMap,b+vec2(0.,1.)*t,shadowCoord.z)+r.x*e);}}\nif(false){').replace('return shadow;','vec2 lq=abs(shadowCoord.xy-.5);return mix(shadow,1.,smoothstep(.40,.5,max(lq.x,lq.y)));'));
/* one filmic curve with a light split grade, used by every tone mapped material and by the final pass */
C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`
vec3 lcv(vec3 x){return clamp((x*(2.36*x+.05))/(x*(2.36*x+.62)+.13),0.,1.);}
vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure*.80;float l=dot(c,vec3(.2126,.7152,.0722));vec3 a=lcv(c),b=c*(lcv(vec3(l)).r/max(l,1e-4));vec3 o=mix(a,min(b,1.),.35);l=dot(o,vec3(.2126,.7152,.0722));o=mix(vec3(l),o,1.20);
o+=(1.-l)*(1.-l)*l*vec3(-.018,.0,.030)+l*l*(1.-l)*vec3(.030,.010,-.022);return clamp(o,0.,1.);}`);
/* air is worked out per vertex. layer 1 paving lots, 2 ground: they lie behind everything that has a depth, so they can be drawn last without overdraw */
const LAY=[,'.99998','.99999'];
const patch=(s,layer,m)=>{if(s.vertexShader.includes('vLW')||!s.vertexShader.includes('#include <fog_vertex>'))return;Object.assign(s.uniforms,U);const V=VAR(m)+'#define LFV\nvarying vec4 vFg;\n';
 s.vertexShader='varying vec3 vLW;\n'+V+AIRF+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvLW=cameraPosition+mvPosition.xyz*mat3(viewMatrix);\n#ifdef USE_FOG\n{vec3 ld=vLW-cameraPosition;float l=max(length(ld),.01);vFg=vec4(lookHz(ld/l),(1.-exp(-pow(l*lFog.x,lFog.y)))*exp(-max(vLW.y-lMapB.w-6.,0.)*lFog.z)*lFog.w);}\n#endif\n'+(layer?`gl_Position.z=gl_Position.w*${LAY[layer]};\n`:''));
 s.fragmentShader=V+HEAD+s.fragmentShader.replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>','#include <lookfog>\n#include <tonemapping_fragment>')};
Look.VAR=VAR;Look.patch=patch;Look.U=U;Look.HEAD=HEAD;
/* every material built after this file is loaded gets the shared air, lamp pools and headlights, also those with an own onBeforeCompile. material.userData.look=0 opts out */
{const P=T.Material.prototype,key=Symbol(),fn=Symbol(),std=new Set(['MeshLambertMaterial','MeshStandardMaterial','MeshPhysicalMaterial','MeshPhongMaterial','MeshBasicMaterial','PointsMaterial','SpriteMaterial','LineBasicMaterial']);
 Object.defineProperty(P,'onBeforeCompile',{configurable:true,get(){if(!this[fn]){const m=this,f=function(s,r){m[key]?.call(m,s,r);if(std.has(m.type)&&m.userData.look!==0)patch(s,m.userData.layer,m)};f.toString=()=>'look'+(m.userData.look===0?0:1+(m.userData.layer||0)+(m.isShaderMaterial?'':VAR(m)))+(m[key]?m[key].toString():'');Object.defineProperty(this,fn,{value:f})}return this[fn]},set(f){Object.defineProperty(this,key,{value:f,configurable:true,writable:true})}})}
/* ---------- textures: tileable noise, painted marks ---------- */
const memo=new Map,once=(k,f)=>{let v=memo.get(k);if(!v)memo.set(k,v=f());return v};
const lattice=(n,seed)=>{const a=new Float32Array(n*n);for(let i=0;i<n*n;i++)a[i]=hs(i%n+seed*17.3,(i/n|0)+seed*5.1);return(x,y)=>{x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const A=((i%n)+n)%n,B=(A+1)%n,c=(((j%n)+n)%n)*n,d=((((j+1)%n)+n)%n)*n;return(a[c+A]*(1-u)+a[c+B]*u)*(1-v)+(a[d+A]*(1-u)+a[d+B]*u)*v}};
const dtex=(d,n,aniso)=>{const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t};
/* R grain, G soft blotches, B tar and cracks, A tining across the lane */
const ANI=()=>S.tier===2?8:2;
const texRoad=()=>once('road',()=>{const n=512,d=new Uint8Array(n*n*4),c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,n,n);g.lineJoin=g.lineCap='round';
 for(let k=0;k<9;k++){let x=hs(k,1)*n,y=hs(k,2)*n,a=hs(k,3)*6.3;const P=[[x,y]];for(let i=0;i<26+k*3;i++){a+=(hs(k*31+i,4)-.5)*.55;x+=Math.cos(a)*9+(hs(i,k)-.5)*5;y+=Math.sin(a)*9+(hs(k,i)-.5)*5;P.push([x,y])}for(const ox of[-n,0,n])for(const oy of[-n,0,n]){g.strokeStyle=k<6?'#ddd':'#777';g.lineWidth=k<6?2.2:1.2;g.beginPath();for(const p of P)g.lineTo(p[0]+ox,p[1]+oy);g.stroke()}}
 const im=g.getImageData(0,0,n,n).data,L=[4,9,19,41].map((q,i)=>lattice(q,i+1)),F=lattice(128,9),F2=lattice(256,8),tn=Array.from({length:n},(_,j)=>hs(Math.floor(j/3),77));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n,v=j/n,o=(j*n+i)*4;let b=0,a=.5;for(const l of L){b+=l(u,v)*a;a*=.55}const r=hs(i*1.7+3,j*2.3+1);d[o]=255*cl(.5+(F(u,v)-.5)*.5+(F2(u,v)-.5)*.45+(r>.985?.35:r<.03?-.4:0));d[o+1]=255*cl(b/1.03);d[o+2]=im[o];d[o+3]=(j%3===0&&tn[j]>.22)?70+60*hs(i>>4,j):215}
 return dtex(d,n,ANI())});
/* sky and puddle noise: R billow, G fine, B stretched wisps, A random */
const texNoise=()=>once('noise',()=>{const n=256,d=new Uint8Array(n*n*4),L=[5,11,23,47,95].map((q,i)=>lattice(q,i+31)),K=[7,17,41].map((q,i)=>lattice(q,i+61));for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n,v=j/n,o=(j*n+i)*4;let a=0,w=.5;for(const l of L){a+=w*(1-Math.abs(l(u,v)*2-1)*.55-.2);w*=.5}let b=0;w=.5;for(const l of K){b+=l(u,v)*w;w*=.55}d[o]=255*cl(a);d[o+1]=255*cl(b*1.05);d[o+2]=255*cl(K[0](u,v*3)*.5+K[1](u,v*5)*.35+K[2](u*2,v*7)*.2);d[o+3]=255*hs(i,j)}return dtex(d,n,4)});
/* painted marks: 4x4 cells, coverage in red. y up in the cell is the travel direction */
const MK={left:0,right:1,through:2,'through-left':3,'through-right':4,only:5,solid:6,zebra:7,chev:8,merge:9,manhole:10,bike:11};
const texMarks=()=>once('marks',()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,1024);const cell=(k,f)=>{const i=MK[k];g.save();g.beginPath();g.rect(i%4*256,(i>>2)*256,256,256);g.clip();g.translate(i%4*256,(i>>2)*256);g.fillStyle=g.strokeStyle='#fff';f();g.restore()},poly=p=>{g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]));g.closePath();g.fill()};
 const stem=(x=128)=>g.fillRect(x-13,90,26,158),up=(x=128)=>poly([[x,8],[x+38,100],[x-38,100]]),turn=q=>{const X=v=>128+(v-128)*q;poly([[X(115),250],[X(141),250],[X(141),150],[X(196),118],[X(196),92],[X(115),138]]);poly([[X(182),62],[X(246),104],[X(186),158]])};
 cell('left',()=>turn(-1));cell('right',()=>turn(1));cell('through',()=>{stem();up()});cell('through-left',()=>{stem(150);up(150);g.translate(16,60);g.scale(.8,.75);turn(-1)});cell('through-right',()=>{stem(106);up(106);g.translate(34,60);g.scale(.8,.75);turn(1)});
 cell('only',()=>{g.font='900 118px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.save();g.translate(128,134);g.scale(.72,1.9);g.fillText('ONLY',0,0);g.restore()});
 cell('solid',()=>g.fillRect(0,0,256,256));cell('zebra',()=>{for(let i=0;i<4;i++)g.fillRect(i*64+16,0,32,256)});cell('chev',()=>{poly([[0,150],[128,30],[256,150],[256,220],[128,100],[0,220]])});cell('merge',()=>{poly([[60,250],[92,250],[92,170],[190,80],[205,112],[236,18],[140,38],[168,58],[60,150]])});
 cell('manhole',()=>{g.beginPath();g.arc(128,128,118,0,7);g.lineWidth=14;g.stroke();for(let i=0;i<7;i++)for(let j=0;j<7;j++)if(Math.hypot(i-3,j-3)<3.3)g.fillRect(40+i*26,40+j*26,15,15)});
 const t=new T.CanvasTexture(c);t.anisotropy=ANI();return t});
/* ---------- materials ---------- */
const ROAD=`
flat varying vec4 vB;varying vec3 vA;varying vec4 vSh;uniform sampler2D lTex,lNoise;
float lh(vec2 p){p=fract(p*vec2(.1031,.1030)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float LL(float d,float h,float f){return clamp((h-abs(d))/f+.5,0.,1.)*min(1.,2.*h/f);}
`;
const roadFS=`
float rx=vA.x,rr=vA.y,rs=vA.z,fx=max(fwidth(rx),.004),fs=max(fwidth(rs),.004);int ty=int(vB.x);float sd=fract(vB.x)*97.;int fl=int(vB.y+.5);float sL=vB.z,sR=vB.w;
bool inl=rx>0.&&rr>0.,conc=ty==0||ty==2||ty==4;float li0=floor(rx/3.66),lx=rx-li0*3.66;vec2 uv=vec2(rx,rs);
vec4 n1=texture2D(lTex,uv/2.3),n2,n4;float n3=0.;
#if defined(LRICH) || defined(LWET)
n2=texture2D(lTex,uv.yx/43.+sd*.13);n3=texture2D(lTex,uv/17.3+sd*.37).b;n4=texture2D(lTex,uv.yx/vec2(190.,57.)+sd*.21);
#else
/* one macro read gives both tone fields */
{vec4 q=texture2D(lNoise,uv.yx/vec2(120.,50.)+sd*.13);n2=vec4(clamp(q.g*1.5-.25,0.,1.));n4=vec4(clamp(q.r*1.3-.12,0.,1.));}if(!conc)n3=texture2D(lTex,uv/17.3+sd*.37).b;
#endif

float wp=exp(-pow((abs(lx-1.83)-.86)/.40,2.)),oil=exp(-pow((lx-1.83)/.36,2.));if(!inl&&(fl&1536)==0){wp=0.;oil=0.;}if((fl&2048)!=0){wp*=.35;oil*=.5;}
vec3 c;float rough=.5,nr=1.-smoothstep(.02,.12,fx);
if(conc){c=ty==2?vec3(.315,.300,.268):ty==4?vec3(.385,.37,.338):vec3(.365,.350,.316);float jl=ty==4?18.3:4.6,sq=rs/jl+sd*.31,sl=floor(sq),h=lh(vec2(sl,li0+sd));c*=.925+.13*h;if(h>.972&&ty!=4)c*=vec3(1.17,1.16,1.13);if(h<.009&&ty!=4)c*=vec3(.66,.655,.65);
 float jd=(fract(sq+.5)-.5)*jl;c*=1.-.62*LL(jd,ty==4?.05:.013,fs)-.10*LL(jd,.12,fs);c*=1.-.5*LL(lx-(lx>1.83?3.66:0.),.012,fx)*(inl?1.:0.);
 c*=.80+.34*n1.r;c*=.84+.30*n2.g;c*=mix(1.,.80+.24*n1.a,ty==2?.45:1.);c*=1.-(.27*wp+.30*oil*(.45+n4.g))*(.55+.9*n4.g);c*=1.-.45*n3*smoothstep(.60,.66,n4.g)*(ty==4?0.:1.);}
else if(ty==3){vec2 b=vec2(rx/.205,rs/.102);b.x+=.5*mod(floor(b.y),2.);vec2 i=floor(b),f=abs(fract(b)-.5);float far=smoothstep(.02,.10,max(fx/.205,fs/.102*.35));float h=lh(i);vec3 bc=mix(vec3(.24,.098,.066),vec3(.33,.155,.108),h);if(h>.9)bc=vec3(.15,.075,.062);float g=max(smoothstep(.44,.48,f.x),smoothstep(.40,.47,f.y));bc=mix(bc,vec3(.20,.17,.145),g);c=mix(bc,vec3(.265,.125,.088),far);c*=.78+.4*n2.g;c*=.86+.26*n1.r;c*=1.-.14*wp-.16*oil;}
else{c=vec3(.118,.115,.111);c*=.62+.74*n1.r;c*=.72+.56*n2.g;c*=1.+.16*wp-.24*oil*(.4+n4.g);
 vec2 pc=vec2(floor(rx/1.83),floor(rs/9.+sd));float h=lh(pc);if(h>.945){vec2 q=vec2(fract(rx/1.83),fract(rs/9.+sd));float e=min(min(q.x,1.-q.x)*1.83,min(q.y,1.-q.y)*9.);c*=mix(.62,.80,step(.055,e));}
 float cu=fract(rs/83.+sd*.7)*83.;c*=1.-.34*LL(cu-9.,.55,fs);c*=1.-.60*n3*smoothstep(.44,.5,n4.g);}
/* gutter pan and dirt along the edges */
float eL=rx+sL,eR=rr+sR;if((fl&128)!=0&&ty!=3){float g=clamp((.47-eR)/fx+.5,0.,1.);c=mix(c,vec3(.33,.315,.28)*(.8+.35*n1.r)*(1.-.4*LL(mod(rs,3.05)-1.5,.012,fs)),g);c*=1.-.5*LL(eR-.47,.012,fx);}
if((fl&256)!=0&&ty!=3){float g=clamp((.47-eL)/fx+.5,0.,1.);c=mix(c,vec3(.33,.315,.28)*(.8+.35*n1.r),g);}
if((fl&2048)==0){c*=1.-.30*exp(-max(eR,0.)*3.4)*(.5+n1.g)-.28*exp(-max(eL,0.)*3.4)*(.5+n1.g);}
if((fl&64)!=0){float o=max(-rx,-rr);c*=vec3(.97,.955,.93);float z=clamp((o-.50)/fx+.5,0.,1.)*clamp((.80-o)/fx+.5,0.,1.);float q=abs(fract(rs/.31)-.5);c*=1.-z*mix(.22*smoothstep(.27,.12,q),.065,smoothstep(.05,.25,fs));}
/* worn paint, buttons */
{float p=0.,k=0.;vec3 pc=vec3(.74,.74,.71);float yl=0.,w=(fl&64)!=0?.075:.058;float x0=(fl&512)!=0?-(sL-.4):0.;
 if((fl&1)!=0)yl=max(yl,LL(rx-x0-.16,w,fx));if((fl&8)!=0)yl=max(yl,LL(rx-x0+.12,w,fx));if((fl&512)!=0)p=max(p,LL(rx,w,fx));if((fl&1024)!=0)p=max(p,LL(rr,w,fx));
 if((fl&2)!=0)p=max(p,LL(rr-.16,w,fx));
 float li=floor(rx/3.66+.5),dx=rx-li*3.66;if((fl&4)!=0&&li>.5&&rr>1.9){float ds=mod(rs,12.2),on=clamp((1.52-abs(ds-1.52))/fs+.5,0.,1.)*min(1.,3.05/fs);bool ex=(fl&32)!=0&&rr<5.6;if((fl&16)!=0)on=1.;if(ex){ds=mod(rs,3.66);on=clamp((.46-abs(ds-.46))/fs+.5,0.,1.)*min(1.,.92/fs);on=mix(on,.25,smoothstep(1.,3.,fs));}float l=LL(dx,ex?.1:w,fx);p=max(p,l*on);if(conc&&!ex&&(fl&16)==0){float kb=clamp((1.52-abs(ds-4.57))/fs+.5,0.,1.);k=l*kb*.58;}
  if(fx<.06){float bs=mod(rs+4.6,12.2)-1.;float bt=clamp((.055-max(abs(dx),abs(bs)))/max(fx,fs*.5)+.5,0.,1.);if(bt>0.&&nr>0.){p=max(p,bt*nr);lRetro=max(lRetro,bt*3.);}}}
 float wear=smoothstep(.10,.42,n1.r*.7+n4.g*.55-.12*wp);p*=.32+.60*wear;yl*=.40+.55*wear;c*=1.-k;c=mix(c,pc,p);c=mix(c,vec3(.70,.40,.035),yl);lRetro=max(lRetro,max(p,yl));}

#ifdef LWET
float pud=smoothstep(.50,.74,n2.g*.55+n4.g*.35+wp*.14+(1.-smoothstep(0.,1.2,min(eR,eL)))*.12);
float wet=lWet.x;c*=1.-wet*(.50+.18*pud);
if(lWet.z>0.){float tk=inl?wp*.75:0.;float fr=smoothstep(.30,.75,n2.g*.8+n4.g*.5+(inl?-.17:.28)-tk*.75);c=mix(c,vec3(.62,.66,.72)*(.8+.3*n1.r),fr*lWet.z*.72);pud=max(pud,(1.-fr)*lWet.z*.8);}
#endif
diffuseColor.rgb*=c;
`;
const roadGloss=`
#if !defined(LWET) && !defined(LRICH)
outgoingLight=mix(outgoingLight,vSh.rgb,vSh.a);
#else
#ifndef LWET
float pud=0.;
#endif
{vec3 V=normalize(vLW-cameraPosition);vec2 rn=(texture2D(lTex,vA.xz/vec2(1.9,2.6)+lT*vec2(.0,.35)*lWet.y).rg-.5)*(.05+.10*lWet.y)+(n1.rg-.5)*.05*(1.-pud);vec3 R=reflect(V,normalize(vec3(rn.x,1.,rn.y)));R.y=abs(R.y);
 float wq=max(lWet.x,lWet.z*.75),F=mix(.03,.06,wq)+.94*pow(1.-clamp(-V.y,0.,1.),mix(5.,2.7,wq)),m=mix(.10,(.55+.45*pud),wq);vec3 sk=lookSky(R);float g=max(dot(R,lSun),0.);sk+=lSunC*(pow(g,90.)*1.2+pow(g,14.)*.10);outgoingLight=mix(outgoingLight,sk,F*m);}
#endif
#include <opaque_fragment>`;
const addAttr=(m,vs,vm,fs,rep,more)=>{m.onBeforeCompile=s=>{s.uniforms.lTex=U.lTex;s.uniforms.lMark={value:texMarks()};s.vertexShader=vs+(vs.includes('aA')?s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);'):s.vertexShader).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vm);s.fragmentShader=fs+s.fragmentShader;for(const[a,b]of rep)s.fragmentShader=s.fragmentShader.replace(a,b);s.uniforms.lNoise=U.lNoise;more?.(s)};return m};
const roadMat=off=>{const m=addAttr(new T.MeshLambertMaterial({vertexColors:true,...(off?{polygonOffset:true,polygonOffsetFactor:off,polygonOffsetUnits:off*2}:{})}),'attribute vec3 aA;attribute vec4 aB;varying vec3 vA;flat varying vec4 vB;varying vec4 vSh;\n','vA=aA;vB=aB;',ROAD,[['#include <color_fragment>','#include <color_fragment>\n'+roadFS],['#include <opaque_fragment>',roadGloss]],
 /* low sun and sky on dry pavement far ahead */s=>{const r=S.tier===2?'#define LRICH\n':'';s.fragmentShader=r+s.fragmentShader;s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n{vec3 V=normalize(mvPosition.xyz*mat3(viewMatrix)),R=reflect(V,vec3(0.,1.,0.));R.y=abs(R.y);float g=max(dot(R,lSun),0.);vSh=vec4(lookSky(R)+lSunC*(pow(g,60.)*.8+pow(g,14.)*.10),(.03+.97*pow(1.-clamp(-V.y,0.,1.),5.))*.10);}')});m.userData.rd=1;return m};
/* concrete, wall panels, grass, steel, walks: one material, style in aS.z, metres in aS.xy, dither fade in aS.w */
const SOLID=`varying vec4 vS;uniform sampler2D lTex;float lh(vec2 p){p=fract(p*vec2(.1031,.1030)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float LL(float d,float h,float f){return clamp((h-abs(d))/f+.5,0.,1.)*min(1.,2.*h/f);}\n`;
const solidFS=`
#include <lookcut>
{int st=int(vS.z+.5);vec2 u=vS.xy;vec2 f=max(fwidth(u),vec2(.004));vec3 k=vec3(1.);
 if(st==3){vec4 a=texture2D(lTex,vLW.xz/3.1),b=texture2D(lTex,vLW.zx/47.),e=texture2D(lTex,vLW.zx/.93);float t=a.r*.35+a.g*.35+e.r*.30;if(vS.w>0.&&vS.w>.25+.7*t)discard;k=vec3(.42+1.12*t)*mix(vec3(.84,.88,.80),vec3(1.12,1.06,1.0),b.g);k=mix(k,k*vec3(.74,.86,.68),smoothstep(.55,.78,b.g));}
 else if(st==4||st==7){k=vec3(1.);}
 else{vec4 a=texture2D(lTex,u/2.7+vS.w),b=texture2D(lTex,vec2(u.x/9.+vS.w,u.y/31.));k=vec3(.82+.32*a.r)*(.86+.28*b.g);
  if(st==1){k*=1.-.45*LL(fract(u.x/6.1+.5)*6.1-3.05,.014,f.x);k*=mix(vec3(.60,.56,.50),vec3(1.),smoothstep(-.02,.30,u.y+a.g*.12-.04));k*=1.-.22*smoothstep(.55,.75,b.r)*smoothstep(.2,.6,u.y);}
  if(st==2){vec2 q=u/vec2(1.52,1.52);q.y+=.5*mod(floor(q.x),2.);vec2 p=abs(fract(q)-.5)*1.52;float e=max(LL(p.x-.76,.014,f.x),LL(p.y-.76,.014,f.y));vec2 r=u/vec2(.38,.253);r.x+=.5*mod(floor(r.y),2.);float h=lh(floor(r)),fa=1.-smoothstep(.05,.2,max(f.x,f.y));vec2 rf=fract(r);k*=mix(1.,(.80+.34*h)*(.80+.35*smoothstep(0.,.14,rf.y)*smoothstep(1.,.93,rf.x)),fa*.9);k*=1.-.55*e;k*=.80+.2*smoothstep(0.,3.,u.y);}
  if(st==5){k*=1.-.5*LL(fract(u.x/1.52+.5)*1.52-.76,.012,f.x);k*=.93+.14*lh(vec2(floor(u.x/1.52),3.));}
  if(st==6){k*=1.-.20*b.r;k*=mix(vec3(.72,.68,.62),vec3(1.),smoothstep(.5,.2,b.g*b.r*1.2));}
  if(st==9){vec2 q=u/vec2(.21,.105);q.x+=.5*mod(floor(q.y),2.);vec2 p=abs(fract(q)-.5);float fa=1.-smoothstep(.02,.09,max(f.x,f.y));k*=mix(.93,(.84+.3*lh(floor(q)))*(1.-.4*max(smoothstep(.45,.49,p.x),smoothstep(.42,.48,p.y))),fa);}}
 diffuseColor.rgb*=k;
#ifdef LWET
vec3 gn=normalize(cross(dFdx(vLW),dFdy(vLW)));if(gn.y<0.)gn=-gn;diffuseColor.rgb*=1.-lWet.x*.28*smoothstep(.0,.6,gn.y);
 if(st!=7)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.70,.76)*(.7+.3*k),lWet.z*smoothstep(.6,.95,gn.y)*(st==3?.50:.48));
#endif
}
`;
const solidMat=()=>addAttr(new T.MeshLambertMaterial({vertexColors:true,side:2}),'attribute vec4 aS;varying vec4 vS;\n','vS=aS;',SOLID,[['#include <color_fragment>','#include <color_fragment>\n'+solidFS]]);
const decalMat=()=>addAttr(new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'attribute vec4 aS;varying vec4 vS;\n','vS=aS;','varying vec4 vS;uniform sampler2D lTex,lMark;\n',[['#include <color_fragment>','#include <color_fragment>\n{vec2 q=vS.xy;if(vS.z>=0.){float i=floor(vS.z+.5);q=(vec2(mod(i,4.),3.-floor(i/4.))+clamp(fract(vS.xy)*.984+.008,0.,1.))/4.;}float a=vS.z<0.?1.:textureGrad(lMark,q,dFdx(vS.xy)*.25,dFdy(vS.xy)*.25).r;vec4 n=texture2D(lTex,vLW.xz/2.3),n4=texture2D(lTex,vLW.zx/57.);diffuseColor.a*=a*vS.w*(.42+.5*smoothstep(.12,.5,texture2D(lTex,vLW.zx/6.1).g*.6+n4.g*.35)*(.75+.5*n.g));diffuseColor.rgb*=1.-.3*lWet.x;lRetro=1.;}']]);
const mats=()=>{if(!S.m){S.m={near:roadMat(2),main:roadMat(0),solid:solidMat(),decal:decalMat()};for(const k in S.m)S.m[k].userData.wetv=1}return S.m};
Look.mats=()=>mats();
/* ---------- geometry buffers: interleaved, indexed quads, solids split by map square so that culling works ---------- */
class Buf{constructor(n){this.n=n;this.a=new Float32Array(n*2048);this.v=0;this.i=[]}
 need(k){if((this.v+k)*this.n>this.a.length){const b=new Float32Array(this.a.length*2);b.set(this.a);this.a=b}}
 put(...x){this.a.set(x,this.v*this.n);return this.v++}}
const CELL=640;
const bufs=()=>({P:new Buf(14),Q:new Buf(14),D:new Buf(13),C:new Map,S:null,at(x,z){const k=Math.floor(x/CELL)+'_'+Math.floor(z/CELL);return this.S=this.C.get(k)||(this.C.set(k,new Buf(13)),this.C.get(k))},lens:[],lod:[],lamps:[],sol:[],apr:[]});
/* corners p0 p1 / p2 p3, normal from p0 p1 p2; colour at the first and second row; st style, uv in metres, w extra per row */
const quad=(b,p,q,r,s,c,st=0,u0=0,v0=0,u1=1,v1=1,c2=c,w0=0,w1=0,n)=>{b.need(4);let nx,ny,nz,rv=0;{const ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2],bx=r[0]-p[0],by=r[1]-p[1],bz=r[2]-p[2];nx=ay*bz-az*by;ny=az*bx-ax*bz;nz=ax*by-ay*bx;let l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;if(n){rv=nx*n[0]+ny*n[1]+nz*n[2]<0;[nx,ny,nz]=n}}
 const e=b.put(p[0],p[1],p[2],nx,ny,nz,c.r,c.g,c.b,u0,v0,st,w0);b.put(q[0],q[1],q[2],nx,ny,nz,c.r,c.g,c.b,u1,v0,st,w0);b.put(r[0],r[1],r[2],nx,ny,nz,c2.r,c2.g,c2.b,u0,v1,st,w1);b.put(s[0],s[1],s[2],nx,ny,nz,c2.r,c2.g,c2.b,u1,v1,st,w1);rv?b.i.push(e,e+2,e+1,e+1,e+2,e+3):b.i.push(e,e+1,e+2,e+1,e+3,e+2)};
/* local frame: metres right (+X), up, back (+Z) of a point with a heading */
const frame=p=>{const c=Math.cos(p[3]||0),s=Math.sin(p[3]||0);return(x,y,z)=>[p[0]+x*c+z*s,p[1]+y,p[2]-x*s+z*c]};
const box=(b,F,x,y,z,w,h,l,c,st=0,skip=0)=>{const P=[[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]].map(q=>F(x+q[0]*w/2,y+q[1]*h/2,z+q[2]*l/2)),f=(a,d,e,g,u,v)=>quad(b,P[a],P[d],P[e],P[g],c,st,0,0,u,v);f(0,1,4,5,w,h);f(2,3,6,7,w,h);f(1,2,5,6,l,h);f(3,0,7,4,l,h);f(4,5,7,6,w,l);if(!skip)f(3,2,0,1,w,l)};
const cyl=(b,F,x,y0,y1,z,r0,r1,n,c,st=0,cap)=>{for(let i=0;i<n;i++){const a=i/n*2*PI,d=(i+1)/n*2*PI,A=Math.cos(a),B=Math.sin(a),D=Math.cos(d),E=Math.sin(d);const p=F(x+D*r0,y0,z+E*r0),q=F(x+A*r0,y0,z+B*r0),r=F(x+D*r1,y1,z+E*r1),s=F(x+A*r1,y1,z+B*r1);quad(b,q,p,s,r,c,st,i,0,i+1,y1-y0);if(cap)quad(b,F(x,y1,z),r,s,F(x,y1,z),c,st)}};
/* tube along local x or any two points, square section turned 45 degrees */
const rod=(b,A,B,r,c,st=4)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d)||1;d.forEach((v,i)=>d[i]=v/l);const up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];let s=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]];const sl=Math.hypot(...s);s=s.map(v=>v/sl*r);const u=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]],R=[s,u,s.map(v=>-v),u.map(v=>-v)],ad=(p,v)=>[p[0]+v[0],p[1]+v[1],p[2]+v[2]];for(let i=0;i<4;i++){const e=R[i],f=R[(i+1)%4];quad(b,ad(A,f),ad(A,e),ad(B,f),ad(B,e),c,st,0,0,r,l)}};
const toGeo=(b,at)=>{const g=new T.BufferGeometry,d=new T.InterleavedBuffer(b.a.slice(0,b.v*b.n),b.n);let o=0;for(const[k,n]of at){g.setAttribute(k,new T.InterleavedBufferAttribute(d,n,o));o+=n}g.setIndex(b.v>65535?new T.BufferAttribute(new Uint32Array(b.i),1):new T.BufferAttribute(new Uint16Array(b.i),1));return g};
const AS=[['position',3],['normal',3],['color',3],['aS',4]];
const flush=(g,B,which)=>{const M=mats(),add=(b,at,m,o)=>{if(!b||!b.v)return;const x=new T.Mesh(toGeo(b,at),m);Object.assign(x,o);x.userData.shared=1;g.add(x);return x};
 if(which!=='main')add(B.P,AR,M.near,{renderOrder:-4.5,receiveShadow:true});if(which!=='near'){add(B.Q,AR,M.main,{renderOrder:-5,receiveShadow:true});add(B.D,AS,M.decal,{renderOrder:-1.5,receiveShadow:true});for(const b of B.C.values())add(b,AS,M.solid,{castShadow:true,receiveShadow:true,renderOrder:0});B.C.clear()}
 if(which==='near')B.P=new Buf(14);else{B.Q=new Buf(14);B.D=new Buf(13)}return g};
/* same as flush(both) in small steps */
const flushG=function*(g,B){const M=mats(),J=[[B.P,AR,M.near,{renderOrder:-4.5,receiveShadow:true}],[B.Q,AR,M.main,{renderOrder:-5,receiveShadow:true}],[B.D,AS,M.decal,{renderOrder:-1.5,receiveShadow:true}],...[...B.C.values()].map(b=>[b,AS,M.solid,{castShadow:true,receiveShadow:true}])];for(const[b,at,m,o]of J){if(!b.v)continue;const x=new T.Mesh(toGeo(b,at),m);Object.assign(x,o);x.geometry.computeBoundingSphere();x.userData.shared=1;b.mesh=x;g.add(x);yield}};
const AR=[['position',3],['color',3],['aA',3],['aB',4],['pad',1]];
/* ---------- where every road is: 60 m grid of points with half widths ---------- */
const grid=new Map,gk=(i,j)=>(i+9000)*20000+j+9000,gput=(G,p)=>{const k=gk(Math.floor(p[0]/60),Math.floor(p[1]/60));(G.get(k)||G.set(k,[]).get(k)).push(p)};
const indexGen=function*(){if(S.idx)return;S.rp??={};const W=root.World,Z0=S.Z0;let c=0;S.idxG??={ids:Object.keys(W.roads),i:0};const g=S.idxG;while(g.i<g.ids.length){const id=g.ids[g.i++],r=W.roads[id],pt=S.rp[id]=[];for(let s=0;s<r.len;s+=10){const n=Math.max(1,r.lanes[Math.min(r.lanes.length-1,s/50|0)]),q=W.lane(id,s,(n-1)/2),h=n*LW/2,dx=-Math.sin(q[3]),dy=Math.cos(q[3]);const p=[q[0],q[1],q[2]-Z0,q[3],dx,dy,h,id,q[0]-dy*h,q[1]+dx*h,0,s,r.road];pt.push(p);gput(grid,p)}yield}S.idx=1},index=()=>{if(!S.idx)for(const _ of indexGen());return grid};
const query=(G,x,y,r,f)=>{const a=Math.floor((x-r)/60),b=Math.floor((x+r)/60),c=Math.floor((y-r)/60),d=Math.floor((y+r)/60);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const L=G.get(gk(i,j));if(L)for(const p of L)if((p[0]-x)**2+(p[1]-y)**2<r*r&&f(p))return p}return null};
Look.index=index;Look.indexGen=indexGen;Look.near2=(x,y,r,f)=>query(index(),x,y,r,f);
const gy=(x,y,d)=>S.gyAt?S.gyAt(x,y,d):d;
/* lateral distance of a point from the line of a road point, and along it */
const lat=(p,x,y)=>(x-p[0])*p[5]-(y-p[1])*p[4],alo=(p,x,y)=>(x-p[0])*p[4]+(y-p[1])*p[5];
/* is there pavement of another road at x,y (local index L holds ramps and small streets of this window) */
const cover=(L,x,y,z,id,m=.4)=>{const f=p=>p[7]!==id&&p[12]!==2&&Math.abs(p[2]-z)<2.6&&Math.abs(alo(p,x,y))<6.5&&Math.abs(lat(p,x,y))<p[6]+m;return query(index(),x,y,16,f)||(L&&query(L,x,y,16,f))};
const COL={conc:hex('#cfcabd'),conc2:hex('#b7b1a3'),kerb:hex('#c4bfb1'),kerbS:hex('#9d988c'),walk:hex('#bdb7a8'),grass:hex('#9a8c70'),grass2:hex('#8b7f68'),steel:hex('#a9b0b5'),steelD:hex('#7b8388'),wood:hex('#6b5a48'),tact:hex('#6d4437'),yel:hex('#e3a918'),blk:hex('#17191b'),wall:hex('#b9ae98'),cope:hex('#d2cabb'),dark:hex('#5f5c56'),paver:hex('#8f6653'),white:hex('#f2f2ee'),galv:hex('#8e969b')};
Look.COL=COL;
const ONE=new T.Color(1,1,1);const bkey=(k,x,y)=>k+Math.round(x)+','+Math.round(y),broke=(k,x,y)=>S.brk&&(S.brk.has(bkey(k,x,y)));const DISTCONC={keller:1,southlake:1,alliance:1,midcities:1,arlington:1,airport:1};
const pave=(k)=>k.type??(k.link||k.fw?0:k.dist==='downtown'&&k.brick?3:DISTCONC[k.dist]||(k.dist==null&&hs(k.seed||1,3)>.45)?2:1);
/* one carriageway. k: {w,n(s),a,b,fw,link,main,up(s),step} as before, plus kind 'fw'|'street'|'ramp'|'managed', turn, dist, brick, id, opp (id of the other side), rs (road s minus window s), sigs [[stop,mid]..], bays [{s0,s1,side,n}], loc (local index), walk */
const road=function*(B,k){const W=root.World,w=k.w,Z0=S.Z0,fw=k.fw||k.kind==='managed',link=k.link,str=!fw&&!link,FL=(l,s)=>W.lat(w,l,Math.max(k.a,Math.min(k.b-.02,s))),nn=s=>{let a=0;for(let q=-3;q<=3;q++)a+=k.n(Math.max(k.a,Math.min(k.b-.02,s+q*12)));return a/7},st=k.step||10;
 const seed=k.seed??=hs(String(k.id||k.rs||1).split('').reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)%997,5),rs=k.rs||0,opp=k.opp,LI=k.loc,b=k.main?B.Q:B.P;
 const sl=k.turn?.3:link?1.0:fw?2.6:.5,sr=k.turn?.3:link?2.0:fw?3.0:.5,Lb=(s,side)=>{let m=0;for(const q of k.bays||[])if(q.side===side&&s>q.s0-.01&&s<q.s1+.01)m=Math.max(m,q.n*LW*cl((s-q.s0)/22));return m};
 const E=s=>{const q=W.on(w,s,0),l=FL(-.5,s);return{s,x:q[0],y:q[1],z:q[2]-Z0,dx:q[3],dy:q[4],l,a:l+nn(s)*LW}},P=(e,o,h=0)=>[e.x+e.dy*o,e.z+h,-(e.y-e.dx*o)],X=(e,o)=>e.x+e.dy*o,Y=(e,o)=>e.y-e.dx*o,up=s=>k.up?.(s)?1:0;
 /* free distance from our left edge to the left edge of the other side */
 const gap=e=>{if(!opp)return null;const x=X(e,e.l),y=Y(e,e.l);let bp=null,bd=1e9;query(index(),x,y,42,p=>{if(p[7]===opp){const d=(p[8]-x)**2+(p[9]-y)**2;if(d<bd){bd=d;bp=p}}return 0});if(!bp)return null;const den=e.dy*bp[5]+e.dx*bp[4];if(Math.abs(den)<.6)return null;const t=((bp[8]-x)*bp[5]-(bp[9]-y)*bp[4])/den;return -t>38||t>.5?null:{g:Math.max(0,-t),z:bp[2]}};
 /* openings on both sides and the box where a crossing road runs through; worked out for all roads first (prep), so that both roads of a corner use one radius */
 const LX=p=>p[10]===1||p[10]===3;
 if(!k.op){const box_=k.box_=[],op=k.op=[];if(str&&!k.turn){let cb=null;const cs=[null,null];let og=null,oc=99;for(let s=k.a,c=0;s<=k.b;s+=2.5){if(++c%24===0)yield;const e=E(s),m=(e.l+e.a)/2,mx=X(e,m),my=Y(e,m),cr=p=>Math.abs(p[2]-e.z)<2.6&&Math.abs(p[4]*e.dy-p[5]*e.dx)>.4,bf=p=>cr(p)&&Math.abs(alo(p,mx,my))<6&&Math.abs(lat(p,mx,my))<p[6]+1;
   if(query(index(),mx,my,14,bf)||LI&&query(LI,mx,my,14,p=>p[10]===3&&bf(p))){if(cb&&s-cb[1]<26)cb[1]=s;else box_.push(cb=[s,s])}
   if(++oc>4){oc=0;og=opp?gap(e):null}
   for(const d of og?[1]:[1,-1]){const o=d>0?e.a+3.6:e.l-3.6,ex=X(e,o),ey=Y(e,o),f=p=>cr(p)&&Math.abs(alo(p,ex,ey))<6&&Math.abs(lat(p,ex,ey))<p[6]+.3;
    const H=query(index(),ex,ey,14,f)||LI&&query(LI,ex,ey,14,p=>LX(p)&&f(p)),h=H?H[10]===1?5:8:0;let co=cs[d>0?0:1];if(h){if(co&&s-co[1]<9){co[1]=s;co[2]=Math.max(co[2],h)}else{const la=H[4]*e.dy-H[5]*e.dx,al=H[4]*e.dx+H[5]*e.dy;op.push(co=cs[d>0?0:1]=[s,s,h,cl(al/la,-1.1,1.1)*d,H[7],d])}}}}
  /* bring the edges of a skewed crossing back to our own kerb line, then widen each corner until no turning path runs over it */
  const tl=(x,y,z)=>LI&&query(LI,x,y,15,p=>p[10]===2&&p[12]&&Math.abs(p[2]-z)<2.6&&Math.abs(alo(p,x,y))<6.5&&Math.abs(lat(p,x,y))<p[6]);
  for(const q of op){q[0]-=3.6*q[3];q[1]-=3.6*q[3];q.R=[q[2],q[2]];const ed=e=>q[5]>0?e.a+sr:e.l-sl;for(const u of[0,1]){const se=q[u],d=u?1:-1;let R=q[2];for(;R<24;R+=2){let hit=0;for(let i=1;i<9&&!hit;i++){const t=i/9*PI/2,y=R-Math.cos(t)*R,s=se+d*(R-Math.sin(t)*R)+y*q[3],e=E(cl(s,k.a,k.b)),o=ed(e)+q[5]*(y+.35);if(tl(X(e,o),Y(e,o),e.z))hit=1}if(!hit)break}
    const e=E(cl(se,k.a,k.b)),x=X(e,ed(e)),y=Y(e,ed(e));let c=k.corners?.find(c=>(c.x-x)**2+(c.y-y)**2<30&&Math.abs(c.z-e.z)<3);if(!c)k.corners?.push(c={x,y,z:e.z,R});if(c){c.R=Math.max(c.R,R);(q.C??=[])[u]=c}q.R[u]=R}}}
  if(k.prep)return}
 const box_=k.box_,op=k.op;for(const q of op)for(const u of[0,1])if(q.C?.[u])q.R[u]=q.C[u].R;
 const sg=(k.sigs||[]).map(q=>[q[0],q[1]]);for(const q of box_){const g=sg.find(v=>Math.abs(v[1]-(q[0]+q[1])/2)<24);q.sig=!!g;q.stop=g&&q[0]-g[0]>2&&q[0]-g[0]<26?g[0]:q[0]-5.5;q.out=q[1]+4.5}
 k.boxes=box_;
 const ev=[k.a,k.b];for(const q of box_)ev.push(q.stop,q.stop-36,q[0],q[1],q.out);for(const q of op)ev.push(q[0]-q.R[0],q[0],q[1],q[1]+q.R[1]);for(const q of k.bays||[])ev.push(q.s0,q.s0+22,q.s1);
 {let s=k.a+st;while(s<k.b-.5){ev.push(s);let d=st;if(!k.main&&st===10&&s+20<k.b){const p=W.on(w,s),q=W.on(w,s+20);if(Math.abs(p[3]*q[4]-p[4]*q[3])<.012&&k.n(s)===k.n(s+20))d=20}s+=d}}
 const SS=[];for(const s of ev.sort((x,y)=>x-y))if(s>=k.a&&s<=k.b&&(!SS.length||s-SS.at(-1)>.35))SS.push(s);
 const ty=pave(k),tint=k.tint||ONE,inn=(L,s)=>L.find(q=>s>=q[0]&&s<=q[1]);
 let p0=null,g0=null,cnt=0,lastCol=-1e9;
 /* things to run into. sg: a strip along the road, merged while straight; ob: a post. fn builds it and its vertex range is kept so that it can fall over later */
 const run=new Map,sgm=(e,f,o,o2,h0,h,kind,brk=0,rec)=>{const x0=X(e,o),y0=Y(e,o),x1=X(f,o2),y1=Y(f,o2),z=e.z+Z0+h0,key=kind+Math.sign(o)+(h>.3?1:0),q=run.get(key);if(!rec&&q&&Math.abs(q.x1-x0)+Math.abs(q.y1-y0)<.15&&Math.hypot(x1-q.x0,y1-q.y0)<90){const l=Math.hypot(x1-q.x0,y1-q.y0)||1;if(Math.abs((x0-q.x0)*(y1-q.y0)-(y0-q.y0)*(x1-q.x0))/l<.10&&Math.abs(q.z-z)<1.2){q.x1=x1;q.y1=y1;return q}}const n={k:'seg',x0,y0,x1,y1,z,h,kind,brk,id:0,own:'Look',rec};B.sol.push(n);if(!rec)run.set(key,n);return n};
 const mark_=()=>[B.S,B.S.v,B.S.i.length],done=m=>[m[0],m[1],m[0].v,m[2],m[0].i.length];
 const pv=(e,o,sL,sR,fl,t)=>{const p=P(e,o);return b.put(p[0],p[1],p[2],tint.r,tint.g,tint.b,o-e.l,e.a-o,e.s+rs,t+seed*.5,fl,sL,sR,0)};
 const sheet=(e,f,a0,a1,b0,b1,sL,sR,fl,t=ty)=>{b.need(4);const i=pv(e,a0,sL,sR,fl,t);pv(e,a1,sL,sR,fl,t);pv(f,b0,sL,sR,fl,t);pv(f,b1,sL,sR,fl,t);b.i.push(i,i+1,i+2,i+1,i+3,i+2)};
 const wallP=(e,f,o,o2,h0,h1,st_,c,c2,v1=h1-h0)=>quad(B.S,P(e,o,h0),P(f,o2,h0),P(e,o,h1),P(f,o2,h1),c2||c,st_,e.s+rs,0,f.s+rs,v1,c);
 const flat=(e,f,a0,a1,b0,b1,h0,h1,st_,c,w0=0,w1=0,c2=c)=>quad(B.S,P(e,a0,h0[0]??h0),P(f,b0,h0[1]??h0),P(e,a1,h1[0]??h1),P(f,b1,h1[1]??h1),c,st_,e.s+rs,0,f.s+rs,Math.abs(a1-a0),c2,w0,w1,[0,1,0]);
 /* grass from the edge down (or up) to the ground, then a ragged skirt lying on it; a wall where another road is in the way */
 const gd=(z,o)=>cl(gy(X(z,o),Y(z,o),z.z-.3)+.03-z.z,-16,1.5);
 const under=(x,y,z,m=.8)=>query(index(),x,y,16,p=>p[7]!==k.id&&p[2]<z-2.2&&Math.abs(alo(p,x,y))<6.5&&Math.abs(lat(p,x,y))<p[6]+m);
 const slope=(e,f,o,o2,q,h)=>{const d=h-gd(e,o+q*4),wd=cl(Math.abs(d)*2.7,2.2,14),free=w=>!cover(LI,X(e,o+q*w),Y(e,o+q*w),e.z,k.id)&&!under(X(e,o+q*w),Y(e,o+q*w),e.z);if(!free(wd*.75)||d>3&&!(free(wd*.4)&&free(wd*1.1))||d>6&&!free(wd*.6)){if(Math.abs(d)>1.3){wallP(e,f,o,o2,Math.min(h,h-d-.3),Math.max(h,h-d),2,COL.wall);sgm(e,f,o,o2,Math.min(h,h-d),Math.abs(d),'wall')}else if(free(1.2))flat(e,f,o,o+q*1.3,o2,o2+q*1.3,h,h-.12,3,COL.grass);return}const A=[gd(e,o+q*wd),gd(f,o2+q*wd)];flat(e,f,o,o+q*wd,o2,o2+q*wd,h,A,3,COL.grass);if(free(wd+1.8))flat(e,f,o+q*wd,o+q*(wd+2),o2+q*wd,o2+q*(wd+2),A,[gd(e,o+q*(wd+2)),gd(f,o2+q*(wd+2))],3,COL.grass,0,1.02)};
 /* painted area between a ramp and its road: paved, not grass */
 const fill=(e,f,a0,a1,b0,b1,ze=0,zf=0,q=1)=>{let hA=[0,ze,0,zf];if(a0>a1){[a0,a1,b0,b1]=[a1,a0,b1,b0];hA=[ze,0,zf,0]}const p=B.P;p.need(4);const v=(z,o,h)=>{const t=P(z,o,h-.02);return p.put(t[0],t[1],t[2],tint.r,tint.g,tint.b,o-z.l,z.a-o,z.s+rs,seed*.5,2048,99,99,0)},i=v(e,a0,hA[0]);v(e,a1,hA[1]);v(f,b0,hA[2]);v(f,b1,hA[3]);p.i.push(i,i+1,i+2,i+1,i+3,i+2)};
 const gapTo=(e,o,q)=>{for(let d=.6;d<7;d+=.8){const c=cover(LI,X(e,o+q*d),Y(e,o+q*d),e.z,k.id,.2);if(c)return !link&&c[10]!==2||Math.abs(c[2]-e.z)>.9?null:[d,c[2]-e.z]}return null};
 const gore_=(e,f,o,o2,q)=>{const a=gapTo(e,o,q),c=a===null?null:gapTo(f,o2,q);if(a===null)return 0;const m=c??[Math.min(8,a[0]+1.5),a[1]];if(a[0]>.7||m[0]>.7)fill(e,f,o,o+q*(a[0]+1),o2,o2+q*(m[0]+1),a[1],m[1],q);return 1};
 /* profile extruded along the road: list of [offset,height,colour] */
 const ext=(e,f,o,o2,q,L,st_)=>{let v=0;for(let i=1;i<L.length;i++){const[a,h]=L[i-1],[c,g]=L[i],d=Math.hypot(c-a,g-h);const x0=e.s+rs,x1=f.s+rs;q>0?quad(B.S,P(f,o2+a,h),P(e,o+a,h),P(f,o2+c,g),P(e,o+c,g),L[i-1][2]||L[i][2],st_,x1,st_===1?h:v,x0,st_===1?g:v+d,L[i][2]):quad(B.S,P(e,o-a,h),P(f,o2-a,h),P(e,o-c,g),P(f,o2-c,g),L[i-1][2]||L[i][2],st_,x0,st_===1?h:v,x1,st_===1?g:v+d,L[i][2]);v+=d}};
 const KERB=[[0,0,COL.kerbS],[.03,.11,COL.kerb],[.08,.15,COL.kerb],[.17,.155,COL.kerb]],FB=[[0,0,COL.conc2],[.03,.08,COL.conc2],[.19,.33,COL.conc],[.29,.82,COL.conc],[.45,.82,COL.conc],[.55,.33,COL.conc],[.71,.08,COL.conc2],[.74,0,COL.conc2]];
 /* kerb, verge and walk on side q; open where a street comes in */
 const town=k.dist==='downtown'||k.dist==='stockyards',curbSide=(e,f,o,o2,q,m)=>{if(op.some(v=>v[5]===q&&m>v[0]-v.R[0]&&m<v[1]+v.R[1]))return;if(op.length&&box_.some(v=>q<0&&m>v[0]&&m<v[1]))return;const cv=d=>cover(LI,X(e,o+q*d),Y(e,o+q*d),e.z,k.id),c1=cv(1.2);if(c1&&c1[10]===2)return;ext(e,f,o,o2,q,KERB,0);sgm(e,f,o+q*.05,o2+q*.05,0,.15,'curb');if(c1)return;const c3=cv(4),F_=(a,b,h0,h1,st,c)=>flat(e,f,o+q*a,o+q*b,o2+q*a,o2+q*b,h0,h1,st,c);
  if(town){F_(.17,cv(4.6)?2:4.6,.155,.2,k.dist==='downtown'?9:5,k.dist==='downtown'?COL.paver:COL.walk);return}
  const wk=k.walk!==false&&!c3;F_(.17,1.9,.13,.17,3,COL.grass);if(!wk&&!c3)F_(1.9,3.5,.17,.12,3,COL.grass);if(wk){F_(1.9,3.4,.20,.20,5,COL.walk);wallP(e,f,o+q*1.9,o2+q*1.9,.12,.2,5,COL.kerbS)}if(!c3)slope(e,f,o+q*3.4,o2+q*3.4,q,wk?.17:.12)};
 for(let i=0;i<SS.length;i++){const f=E(SS[i]),e=p0;p0=f;if(k.main)f.g=null;f.g=(k.main||k.half!==0)&&!link?gap(f):null;if(i%5===0)yield;if(!e)continue;const m=(e.s+f.s)/2,len=f.s-e.s;B.at(e.x,-e.y);
  const bx_=str&&box_.find(q=>m>q.stop&&m<q.out),appr=str&&box_.find(q=>q.sig&&m>q.stop-36&&m<q.stop),gz=gy(X(e,(e.l+e.a)/2),Y(e,(e.l+e.a)/2),e.z-.3),rise=e.z-gz,hi=up(e.s)&&up(f.s)||(fw||link)&&!k.turn&&rise>3.4&&(rise>8||!!under(e.x,e.y,e.z-1,2)||!!under(X(e,e.a),Y(e,e.a),e.z-1,3)||!!under(X(e,e.l),Y(e,e.l),e.z-1,3)),bl=Lb(e.s,'L'),bl2=Lb(f.s,'L'),br=Lb(e.s,'R'),br2=Lb(f.s,'R'),bay=bl+bl2>.2;
  let G=e.g&&f.g&&Math.abs(e.g.g-f.g.g)<9?[Math.max(0,e.g.g-bl),Math.max(0,f.g.g-bl2),(e.g.g+f.g.g)/2-(bl+bl2)/2]:null;const zG=G?cl((e.g.z+f.g.z)/2-(e.z+f.z)/2,-1.5,1.5)/2:0,med=k.med?.(m);
  let mode='';if(G)mode=fw?(G[2]<15||med===2?'bar':'grass'):med===2?'bar':med===0||G[2]<.9?'paint':G[2]<2.4?'conc':'turf';if(str&&bx_&&m>bx_[0]-3&&m<bx_[1]+3&&G)mode='open';
  let L0=e.l-sl-bl,L1=f.l-sl-bl2;const R0=e.a+sr+br,R1=f.a+sr+br2;if(mode==='bar'){L0=e.l-bl-G[0]/2+.05;L1=f.l-bl2-G[1]/2+.05}else if(mode==='paint'||mode==='open'){L0=e.l-bl-G[0]/2-.02;L1=f.l-bl2-G[1]/2-.02}
  let fl=0;if(k.turn)fl=2048;else if(bx_)fl=2048|(str?128:0);else{fl=(mode==='paint'&&G[2]<.9?9:1)|(str?128:2)|4|(fw?64:0)|(k.managed?16:0);if(str&&(mode==='conc'||mode==='turf'||!G)&&!bay)fl|=256;if(appr)fl|=16;if(bay)fl|=512;if(br+br2>.2)fl|=1024;if(fw&&k.exits?.some(q=>m>q-230&&m<q))fl|=32}
  /* wide freeway shoulders keep joints: split the sheet so that its texture and dirt stay in road space */
  sheet(e,f,L0,R0,L1,R1,Math.max(.01,(e.l-L0+f.l-L1)/2)+(bay?0:0),(R0-e.a+R1-f.a)/2,fl,hi&&(link||fw)?4:ty);
  if(hi){/* deck or wall */
   const low=query(index(),e.x,e.y,26,q=>q[2]<e.z-4),span=low||rise>7,V=.86;
   for(const q of[-1,1]){if(q<0&&(mode==='bar'||mode==='paint'))continue;const o=q<0?L0:R0,o2=q<0?L1:R1;if(!str&&gore_(e,f,o,o2,q))continue;ext(e,f,o,o2,q,[[-.02,0,COL.conc2],[.1,.3,COL.conc],[.14,V,COL.conc],[.4,V,COL.cope],[.42,span?-.28:-.06,COL.conc]],1);sgm(e,f,o+q*.2,o2+q*.2,0,V,'barrier');
    if(span){ext(e,f,o,o2,q,[[.42,-.28,COL.conc2],[-.55,-.34,COL.dark],[-.6,-1.5,COL.conc2]],6)}
    else{const H=Math.max(gy(X(e,o),Y(e,o),e.z-6)-e.z-.6,-14),H2=Math.max(gy(X(f,o2),Y(f,o2),f.z-6)-f.z-.6,-14);if(H<-.5)quad(B.S,P(e,o+q*.3,-.06),P(f,o2+q*.3,-.06),P(e,o+q*.3,H),P(f,o2+q*.3,H2),COL.wall,2,e.s+rs,0,f.s+rs,-H,COL.wall)}}
   if(span){quad(B.S,P(e,R0-.5,-1.5),P(e,L0+.5,-1.5),P(f,R1-.5,-1.5),P(f,L1+.5,-1.5),COL.dark,6,0,0,R0-L0,len);
    if(m-lastCol>26&&rise>4){const wd=R0-L0,cx=(L0+R0)/2,n=wd>19?3:wd>11?2:1,H=-rise-.3,at=[];for(let j=0;j<n;j++)at.push(cx+(j-(n-1)/2)*wd*.42);const clr=o=>!query(index(),X(e,o),Y(e,o),13,q=>q[2]<e.z-3.5&&Math.abs(lat(q,X(e,o),Y(e,o)))<q[6]+2.6);
     if(at.every(clr)){lastCol=m;const F=frame([...P(e,cx),Math.atan2(-e.dx,e.dy)]),cw=wd*.92,S_=B.S,q=[[-cw/2,-1.5],[cw/2,-1.5],[cw/2,-2.1],[cw*.28,-2.9],[-cw*.28,-2.9],[-cw/2,-2.1]];for(let z=-1;z<2;z+=2){quad(S_,F(q[0][0],-1.5,z*.65),F(q[1][0],-1.5,z*.65),F(q[5][0],-2.1,z*.65),F(q[2][0],-2.1,z*.65),COL.conc,6,0,0,cw,.6);quad(S_,F(q[5][0],-2.1,z*.65),F(q[2][0],-2.1,z*.65),F(q[4][0],-2.9,z*.65),F(q[3][0],-2.9,z*.65),COL.conc,6,0,.6,cw,1.4,COL.conc2)}for(const j of[1,2,3,4]){const A=q[j],D=q[(j+1)%6];quad(S_,F(A[0],A[1],.65),F(A[0],A[1],-.65),F(D[0],D[1],.65),F(D[0],D[1],-.65),COL.conc2,6,0,0,1.3,1)}
      for(const o of at){cyl(S_,F,o-cx,H,-2.85,0,.62,.62,12,COL.conc,6);B.sol.push({k:'c',x:X(e,o),y:Y(e,o),r:.62,z:e.z+Z0+H,h:-H-2.85,kind:'column',brk:0,own:'Look'})}}}}
   }
  else if(!k.turn){
   /* left side */
   const own=!G,covL=own&&cover(LI,X(e,L0-1.6),Y(e,L0-1.6),e.z,k.id);
   if(mode==='bar'){if(G[2]>1.0||k.half!==0){sgm(e,f,L0+.3,L1+.3,0,.82,'barrier');const half=G[2]>2.6;ext(e,f,L0-.05,L1-.05,-1,half?FB.slice(0,5).map(q=>[q[0]-.37,q[1]+(q[1]>.5?0:0),q[2]]):FB.slice(0,5).map(q=>[q[0]-.37,q[1],q[2]]),1)}}
   else if(mode==='conc'||mode==='turf'){const g=G[0]/2-.5,h=G[1]/2-.5;if(g>.05){sgm(e,f,L0-.05,L1-.05,0,.15,'curb');ext(e,f,L0,L1,-1,KERB,0);if(mode==='conc'||g<.6)flat(e,f,L0-.17,Math.min(L0-.17,L0-g),L1-.17,Math.min(L1-.17,L1-h),.155,.17+zG,5,COL.walk);else flat(e,f,L0-.17,L0-g,L1-.17,L1-h,.13,.26+zG,3,COL.grass)}
     else flat(e,f,L0,L0-G[0]/2,L1,L1-G[1]/2,.0,.02,5,COL.walk);
     const nose=box_.find(q=>Math.abs(q[0]-3-f.s)<.6||Math.abs(q[1]+3-e.s)<.6);if(nose&&g>.05){const z=Math.abs(nose[0]-3-f.s)<.6?f:e;quad(B.S,P(z,L1,0),P(z,L1-h,0),P(z,L1,.155),P(z,L1-h,.17),COL.yel,4)}}
   else if(mode==='grass'){flat(e,f,L0,L0-G[0]/2+2,L1,L1-G[1]/2+2,-.02,-.5+zG,3,COL.grass);flat(e,f,L0-G[0]/2+2.05,L0-G[0]/2+1.6,L1-G[1]/2+2.05,L1-G[1]/2+1.6,-.5+zG,-.5+zG,3,COL.grass)}
   else if(own){if(str)curbSide(e,f,L0,L1,-1,m);else if(!covL){if(fw&&k.main){ext(e,f,L0,L1,-1,FB,1);sgm(e,f,L0-.35,L1-.35,0,.82,'barrier')}else if(!gore_(e,f,L0,L1,-1))slope(e,f,L0,L1,-1,-.02)}}
   /* right side */
   const cv=d=>cover(LI,X(e,R0+d),Y(e,R0+d),e.z,k.id);
   if(str)curbSide(e,f,R0,R1,1,m);
   else if(gore_(e,f,R0,R1,1)){if(k.managed&&k.main)for(let z=0;z<len;z+=5){const F=frame([...P(e,R0+.3),0]);box(B.S,F,e.dx*z,.5,-e.dy*z,.09,1.0,.09,COL.white,4,1)}}
   else if(k.managed&&!cv(1)){ext(e,f,R0,R1,1,FB,1);sgm(e,f,R0+.35,R1+.35,0,.82,'barrier')}else{const c1=cv(1.4);if(!c1){const fill=rise>1.5,rail=(fw||link)&&k.main&&(fill||hs(Math.floor((m+rs)/180),seed*90)>.72)&&!k.exits?.some(q=>m>q-14&&m<q+110);
      flat(e,f,R0,R0+1.6,R1,R1+1.6,-.02,-.12,3,COL.grass2);slope(e,f,R0+1.6,R1+1.6,1,-.12);
      if(rail&&!broke('rail',X(e,R0),Y(e,R0))){const mk=mark_();/* W beam: three bands, posts */ext(e,f,R0+.25,R1+.25,1,[[.02,.46,COL.galv],[-.05,.53,COL.steel],[.03,.60,COL.galv],[-.05,.68,COL.steel],[.02,.75,COL.galv]],4);for(let z=0;z<len-.5;z+=3.81){const t=z/len,p=P(e,mix(R0,R1,t)+.42);const F=frame([p[0]+e.dx*z,mix(e.z,f.z,t),p[2]-e.dy*z,Math.atan2(-e.dx,e.dy)]);box(B.S,F,0,.36,0,.16,.76,.18,COL.wood,6,1)}sgm(e,f,R0+.3,R1+.3,0,.75,'rail',21,done(mk))}
      else if(!rail&&k.main&&Math.floor((m+rs)/60)!==Math.floor((m+rs+len)/60)&&!broke('post',X(e,R0+.7),Y(e,R0+.7))){const mk=mark_(),F=frame([...P(e,R0+.7),Math.atan2(-e.dx,e.dy)]);box(B.S,F,0,.55,0,.09,1.1,.05,COL.white,4,1);box(B.S,F,0,.95,.03,.08,.12,.02,COL.white,8,1);B.sol.push({k:'c',x:X(e,R0+.7),y:Y(e,R0+.7),r:.07,z:e.z+Z0,h:1.1,kind:'post',brk:1.5,own:'Look',rec:done(mk)})}}}}
  }
 /* corner returns: paved aprons, rounded kerbs with a ramp in the middle, walk around the outside */
 for(const q of op){const d5=q[5],ed=e=>d5>0?e.a+sr:e.l-sl,mid=E((q[0]+q[1])/2),SG=[],WW=town?4.6:3.4;B.at(mid.x,-mid.y);for(const u of[0,1]){const R=q.R[u],d=u?1:-1,se=q[u],N=R>12?8:6,A=[];for(let i=0;i<=N;i++){const t=i/N*PI/2,y=R-Math.cos(t)*R;let sx=se+d*(R-Math.sin(t)*R)+y*q[3];if(y>.8)for(let g=0;g<14;g++,sx+=d*.45){const e=E(cl(sx,k.a,k.b)),o=ed(e)+d5*y;if(!cover(LI,X(e,o),Y(e,o),e.z,k.id,q[4]==='minor'?.1:.42))break}A.push([sx,y])}SG.push([A,N]);if(se+d*R<k.a||se+d*R>k.b||q[4]!=='minor'&&!(k.main||String(k.id)<String(q[4])&&!k.mine?.(q[4])))continue;
   for(let i=1;i<=N;i++){const a=A[i-1],c=A[i],e=E(a[0]),f=E(c[0]),oa=ed(e)+d5*a[1],oc=ed(f)+d5*c[1],an=(i-.5)/N*PI/2,pt=(e_,o,h,w,an_)=>{const p=P(e_,o+d5*Math.cos(an_)*w,h),z=d*Math.sin(an_)*w;return[p[0]+e_.dx*z,p[1],p[2]-e_.dy*z]},a0=(i-1)/N*PI/2,a1=i/N*PI/2;if(cover(LI,X(e,oa+d5*.5),Y(e,oa+d5*.5),e.z,k.id,-.2))continue;
    const rp=i===(N>>1)+1,H=rp?.12:1;for(let j=1;j<KERB.length;j++){const V=[pt(e,oa,KERB[j-1][1]*H,KERB[j-1][0],a0),pt(f,oc,KERB[j-1][1]*H,KERB[j-1][0],a1),pt(e,oa,KERB[j][1]*H,KERB[j][0],a0),pt(f,oc,KERB[j][1]*H,KERB[j][0],a1)],[k0,k1,k2,k3]=d5*d<0?[V[1],V[0],V[3],V[2]]:V;quad(B.S,k0,k1,k2,k3,KERB[j-1][2],0,0,0,1,.1,KERB[j][2])}
    const w0=rp?1.5:.17,cW=town&&k.dist==='downtown'?COL.paver:COL.walk,sW=cW===COL.paver?9:5;if(rp)quad(B.S,pt(e,oa,.02,.17,a0),pt(f,oc,.02,.17,a1),pt(e,oa,.17,1.5,a0),pt(f,oc,.17,1.5,a1),COL.tact,5,0,0,2,1.4,COL.tact,0,0,[0,1,0]);
    const wo=w=>{const p=pt(f,oc,0,w,a1);return cover(LI,p[0],-p[2],e.z,k.id,.1)};quad(B.S,pt(e,oa,.155,w0,a0),pt(f,oc,.155,w0,a1),pt(e,oa,.2,wo(WW)?w0+.3:WW,a0),pt(f,oc,.2,wo(WW)?w0+.3:WW,a1),cW,sW,0,0,R*.26,WW,cW,0,0,[0,1,0]);
    if(!rp){const p=pt(e,oa,0,.05,a0),r=pt(f,oc,0,.05,a1);B.sol.push({k:'seg',x0:p[0],y0:-p[2],x1:r[0],y1:-r[2],z:e.z+Z0,h:.15,kind:'curb',brk:0,own:'Look'})}}}
  const[[A,Na],[D,Nd]]=SG,N=Math.max(Na,Nd),RM=Math.max(q.R[0],q.R[1]);/* apron: slices of equal depth between both arcs */
  const at=(u,y)=>{const R=q.R[u],d=u?1:-1,yy=Math.min(y,R),x=Math.sqrt(Math.max(0,R*R-(R-yy)**2));return q[u]+d*(R-x)+y*q[3]};let pr=null;for(let i=0;i<=N;i++){const y=RM*(i/N)**1.6,e=E(at(0,y)),f=E(at(1,y)),v=(z,t)=>{const o=ed(z)+d5*t,p=P(z,o,-.004*t);b.need(4);return[b.put(p[0],p[1],p[2],tint.r,tint.g,tint.b,o-z.l,-t,z.s+rs,ty+seed*.5,2048,99,99,0),p[0],-p[2]]},c=[v(e,y),v(f,y)];if(pr){const[g,h]=pr;d5>0?b.i.push(g[0],c[0][0],h[0],h[0],c[0][0],c[1][0]):b.i.push(g[0],h[0],c[0][0],h[0],c[1][0],c[0][0]);B.apr.push([g[1],g[2],h[1],h[2],c[1][1],c[1][2],c[0][1],c[0][2],e.z+Z0])}pr=c}
 }
 yield;
 /* decals: stop bars, crosswalks, arrows, manholes */
 const dec=(s,o,wd,ln,mk,c,a=1,rep=1)=>{const e=E(s),f=E(s+ln),i=mk==='solid'?-1:MK[mk];const lo=o-e.l,p=P(e,o-wd/2,.012),q=P(e,o+wd/2,.012),r=P(f,f.l+lo-wd/2,.012),t=P(f,f.l+lo+wd/2,.012);quad(B.D,p,q,r,t,c,i,0,0,rep,1,c,a,a,[0,1,0])};k.dec=dec;
 if(str&&!k.turn){for(const q of box_){if(q.stop<k.a+4||q.out>k.b-4)continue;const e=E(q.stop),wd=e.a-e.l;if(q.sig){dec(q.stop-.6,(e.l+e.a)/2-Lb(q.stop-1,'L')/2,wd+Lb(q.stop-1,'L')-.3,.6,'solid',COL.white,.95);
    const cw=q[0]-q.stop>4.6?q.stop+1.4:q.stop+.4,cd=(s)=>{const g=E(s);dec(s,(g.l+g.a)/2,g.a-g.l+.4,2.7,'zebra',COL.white,.95,Math.round((g.a-g.l)/4.88))};cd(cw);cd(q[1]+1.2);
    const n=k.n(q.stop-2),ar=k.arrows?.(q)||{L:n>2?'left':null,R:n>3?'right':null},ln=(l,mk)=>{const y=W.lat(w,l,q.stop-12);for(const s of[q.stop-13,q.stop-38])if(s>k.a+4){dec(s,y,1.35,3.4,mk,COL.white);if(mk==='left'||mk==='right')dec(s-8,y,1.9,2.6,'only',COL.white)}};
    if(Lb(q.stop-2,'L')>1){dec(q.stop-13,e.l-LW/2,1.35,3.4,'left',COL.white);dec(q.stop-36,e.l-LW/2,1.35,3.4,'left',COL.white);dec(q.stop-22,e.l-LW/2,1.9,2.6,'only',COL.white)}else if(ar.L)ln(0,ar.L);if(ar.R)ln(n-1,ar.R)}}
  for(let c=Math.ceil((k.a+rs)/71);c*71<k.b+rs-5;c++){const s=c*71-rs+hs(c,seed)*30;if(s<k.a+2||s>k.b-4||hs(c,seed+2)>.55)continue;const n=k.n(s);dec(s,W.lat(w,Math.floor(hs(c,9)*n),s)+(hs(c,8)-.5)*1.2,.82,.82,'manhole',COL.dark1||(COL.dark1=hex('#2c2b2a')),1.6)}}
};
/* flat position inside a corner apron of the window being built */
const inP=(p,x,y)=>{let s=0;for(let i=0;i<8;i+=2){const j=(i+2)%8,c=(p[j]-p[i])*(y-p[i+1])-(p[j+1]-p[i+1])*(x-p[i]);if(Math.abs(c)<1e-6)continue;if(s&&Math.sign(c)!==s)return false;s=Math.sign(c)}return true};
Look.road=road;Look.bufs=bufs;Look.flush=flush;Look.kit={quad,box,cyl,rod,frame,Buf,toGeo,AS,query,cover,hs};
/* ---------- lamps: glow, light pools on everything (a small map seen from above), streaks on wet roads ---------- */
const QG=()=>{const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,1,3,2]);return g};
const smat=(vs,fs,o)=>{const m=new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:HEAD+fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,...o});return m};
const FOGA=`float fa(){float l=length(vLW-cameraPosition);return exp(-pow(l*lFog.x,lFog.y)*.8);}`;
/* iA xyz + size, iC colour (0 when dark) */
const glowMat=()=>once('glowM',()=>smat(`varying vec3 vLW,vC;varying vec2 vU;attribute vec4 iA;attribute vec3 iC;uniform float lNight;void main(){vec4 q=modelMatrix*vec4(iA.xyz,1.),m=viewMatrix*q;float d=-m.z;vLW=q.xyz;vC=iC;vU=position.xy;float s=iA.w*mix(.42,1.,lNight);s=max(s,d*.0052);m.xy+=position.xy*s;m.z+=min(.5,d*.2);gl_Position=projectionMatrix*m;if(dot(iC,iC)<1e-4)gl_Position=vec4(2.,2.,2.,1.);}`,
 `varying vec3 vC;varying vec2 vU;${FOGA}void main(){float r=length(vU);if(r>1.)discard;float a=pow(1.-r,3.2)*.55+exp(-r*r*70.)*1.1;gl_FragColor=vec4(vC*a*fa()*mix(.35,1.,lNight),1.);}`));
/* a light at height h over the road leaves a stretched reflection between it and the eye. iB = road height */
const streakMat=()=>once('streakM',()=>smat(`varying vec3 vLW,vC;varying vec2 vU;attribute vec4 iA;attribute vec3 iC;attribute float iB;uniform vec4 lWet;uniform float lNight;void main(){vec3 A=(modelMatrix*vec4(iA.xyz,1.)).xyz;vec3 g=vec3(A.x,A.y-iA.y+iB+.05,A.z);vec2 q=cameraPosition.xz-g.xz;float D=length(q),h=max(iA.y-iB,.3),c=max(cameraPosition.y-iB,.5);q/=max(D,.01);float t=D*h/(h+c),a=t-D*.34*h/(h+c)-.4,b=min(D*.97,t+D*.20*c/(h+c)+.8);float k=position.y*.5+.5;g.xz+=q*mix(a,b,k)+vec2(-q.y,q.x)*position.x*(.16+.013*(D-t)+.11*sqrt(h));vLW=g;vU=vec2(position.x,k);vC=iC*max(lWet.x,lWet.z*.45)*(.12+.88*lNight);gl_Position=projectionMatrix*viewMatrix*vec4(g,1.);if(dot(vC,vC)<1e-4||D>330.||D<1.)gl_Position=vec4(2.,2.,2.,1.);}`,
 `varying vec3 vC;varying vec2 vU;uniform sampler2D lTex;${FOGA}void main(){vec4 n=texture2D(lTex,vLW.xz/2.1);float a=pow(max(1.-abs(vU.x),0.),1.6)*smoothstep(0.,.35,vU.y)*smoothstep(1.,.45,vU.y);a*=.45+1.1*n.g*n.r;gl_FragColor=vec4(vC*a*.5*fa(),1.);}`,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}));
const poolMat=()=>once('poolM',()=>new T.ShaderMaterial({uniforms:{},vertexShader:'attribute vec4 iA;attribute vec3 iC;varying vec2 vU;varying vec3 vC;void main(){vU=position.xy;vC=iC;gl_Position=projectionMatrix*viewMatrix*vec4(iA.x+position.x*iA.w,0.,iA.z+position.y*iA.w,1.);}',fragmentShader:'varying vec2 vU;varying vec3 vC;void main(){float r=length(vU);if(r>1.)discard;float f=1.-r*r;gl_FragColor=vec4(vC*f*f*(.55+.45*f)*.5,1.);}',transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:2}));
/* L: [x,y,z,r,g,b,size,poolRadius,poolStrength,roadY] */
class Lamps{constructor(L){this.L=L;const n=L.length,A=new Float32Array(n*4),C_=new Float32Array(n*3),B=new Float32Array(n);L.forEach((l,i)=>{A.set([l[0],l[1],l[2],l[6]],i*4);C_.set([l[3],l[4],l[5]],i*3);B[i]=l[9]??l[1]-6});const g=QG();g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));g.setAttribute('iC',this.c=new T.InstancedBufferAttribute(C_,3));g.setAttribute('iB',new T.InstancedBufferAttribute(B,1));g.instanceCount=n;this.g=g;const m=(x,o)=>{const q=new T.Mesh(g,x);q.frustumCulled=false;q.renderOrder=o;return q};this.glow=m(glowMat(),6);this.streak=m(streakMat(),1);this.streak.onBeforeRender=()=>{};S.lampSets.add(this);this.sync();S.poolAt=null}
 sync(){this.streak.visible=(U.lWet.value.x>.15||U.lWet.value.z>.3)&&(this.day||U.lNight.value>.5);this.glow.visible=!this.noglow&&(this.day||U.lNight.value>.5)}
 color(i,r,g,b){this.c.setXYZ(i,r,g,b);this.c.needsUpdate=true}
 free(){S.lampSets.delete(this);this.g.dispose()}}
const pools=()=>{if(S.when!==2||!S.R)return;const P=S.P||[0,0,0];if(S.poolAt&&Math.hypot(P[0]-S.poolAt[0],P[2]-S.poolAt[2])<26)return;const f=S.yaw||0,cx=P[0]-Math.sin(f)*70,cz=P[2]-Math.cos(f)*70,SZ=440;S.poolAt=[P[0],P[1],P[2]];if(!S.prt){const n=S.tier?512:256;S.prt=new T.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter});S.psc=new T.Scene;S.pcam=new T.OrthographicCamera(-1,1,1,-1,-10,10);S.pcam.up.set(0,0,-1);const g=QG();S.pg=g;g.setAttribute('iA',new T.InstancedBufferAttribute(new Float32Array(600*4),4));g.setAttribute('iC',new T.InstancedBufferAttribute(new Float32Array(600*3),3));const m=new T.Mesh(g,poolMat());m.frustumCulled=false;S.psc.add(m)}
 const A=S.pg.attributes.iA,C_=S.pg.attributes.iC;let n=0;for(const s of S.lampSets)for(const l of s.L){const r=l[7];if(!r||n>=600||Math.abs(l[0]-cx)>SZ/2+r||Math.abs(l[2]-cz)>SZ/2+r||Math.abs((l[9]??P[1])-P[1])>9)continue;A.setXYZW(n,l[0]+(l[10]||0),0,l[2]+(l[11]||0),r);const k=l[8];C_.setXYZ(n++,l[3]*k,l[4]*k,l[5]*k)}A.needsUpdate=C_.needsUpdate=true;S.pg.instanceCount=n;
 const h=SZ/2,c=S.pcam;c.left=-h;c.right=h;c.top=h;c.bottom=-h;c.position.set(cx,5,cz);c.lookAt(cx,0,cz);c.updateProjectionMatrix();c.updateMatrixWorld();const R=S.R,o=R.getRenderTarget(),ac=R.autoClear,sa=R.shadowMap.autoUpdate,cc_=R.getClearColor(new T.Color),ca=R.getClearAlpha();R.shadowMap.autoUpdate=false;R.setRenderTarget(S.prt);R.setClearColor(0,1);R.clear();R.autoClear=false;R.render(S.psc,c);R.setRenderTarget(o);R.autoClear=ac;R.shadowMap.autoUpdate=sa;R.setClearColor(cc_,ca);U.lMap.value=S.prt.texture;U.lMapB.value.x=cx;U.lMapB.value.y=cz;/* seen from above with -Z up, v grows to the north */U.lMapB.value.z=1/SZ};
/* ---------- street lights: [[x,y,z,h,yaw,kind]] east, north, height above datum, pole height. yaw as a road heading with the road on the left; kind 0 LED, 1 sodium, 2 high mast, 3 lantern, 4 double LED */
const LEDC=[1.0,.93,.80],SOD=[1.0,.56,.20];
const poleGeo=k=>once('pole'+k,()=>{const b=new Buf(13),F=frame([0,0,0,0]),c=k===3?COL.blk:COL.steel,H=1;const at=(y0,y1,r0,r1,n=6)=>cyl(b,F,0,y0,y1,0,r0,r1,n,c,4);
 if(k===3){at(0,.12,.2,.2,8);at(.12,.5,.13,.08,8);at(.5,3.6,.06,.05);cyl(b,F,0,3.6,3.7,0,.10,.16,8,c,4);cyl(b,F,0,3.7,4.25,0,.13,.2,6,hex('#fff0cc'),8);cyl(b,F,0,4.25,4.55,0,.25,.03,6,c,4)}
 else if(k===2){at(0,30,.42,.18,8);cyl(b,F,0,29.4,29.7,0,1.5,1.5,10,c,4);for(let i=0;i<8;i++){const a=i/8*2*PI;box(b,F,Math.cos(a)*1.6,29.2,Math.sin(a)*1.6,.5,.28,.5,COL.white,8)}}
 else{at(0,.35,.26,.24,8);at(.35,10,.12,.075,6);for(const q of k===4?[-1,1]:[-1]){rod(b,F(0,9.7,0),F(q*1.2,10.25,0),.05,c);rod(b,F(q*1.2,10.25,0),F(q*2.4,10.35,0),.045,c);box(b,F,q*2.75,10.35,0,.75,.11,.32,COL.steelD,4);box(b,F,q*2.8,10.285,0,.5,.03,.24,k===1?hex('#ffc27a'):COL.white,8)}}return toGeo(b,AS)});
Look.lights=list=>{const g=new T.Group,K=[[],[],[],[],[]],L=[],Q=[],m=new T.Matrix4,q=new T.Quaternion,Yq=V3(0,1,0);for(const[x,y,z,h,yaw=0,k=0]of list){const Y=z-S.Z0,s=k===2?(h||30)/30:k===3?(h||4.5)/4.5:(h||10)/10;if(broke('lamp',x,y))continue;const rc={k,i:K[k].length,u:[L.length,0]};Q.push({k:'c',x,y,r:k===2?.45:k===3?.14:.17,z,h:k===2?30:k===3?4.5:10,kind:k===2?'pole':'lamp',brk:k===2?0:k===3?6:10,id:0,own:'Look',rec:rc});K[k].push(m.compose(V3(x,Y,-y),q.setFromAxisAngle(Yq,yaw),V3(1,s,1)).clone());const c=k===1?SOD:k===3?[1,.78,.46]:LEDC,cs=Math.cos(yaw),sn=Math.sin(yaw);if(k===2)L.push([x,Y+29.3*s,-y,2.2*c[0],2.2*c[1],2.2*c[2],3.6,46,.42,Y]);else if(k===3)L.push([x,Y+4*s,-y,c[0]*.8,c[1]*.8,c[2]*.8,1.05,8.5,1.0,Y]);else for(const e of k===4?[-1,1]:[-1])L.push([x+cs*e*2.8,Y+10.2*s,-y-sn*e*2.8,c[0]*1.5,c[1]*1.5,c[2]*1.5,1.7,17.5*s*(k===4?1.55:1),k===4?.85:1.0,Y,cs*e*2,-sn*e*2]);rc.u[1]=L.length}
 K.forEach((M,k)=>{if(!M.length)return;const x=new T.InstancedMesh(poleGeo(k),mats().solid,M.length);M.forEach((a,i)=>x.setMatrixAt(i,a));x.castShadow=k!==2;x.frustumCulled=false;x.geometry.keep=1;g.add(x);for(const q of Q)if(q.rec.k===k)q.rec.im=x});addSol(g,Q);if(L.length&&S.when===2){const l=new Lamps(L);g.add(l.glow,l.streak);g.userData.lamps=l;for(const q of Q)q.rec.lp=l}track(g);return g};
/* ---------- signals: static metal goes into the shared solids, all lenses of a window are one instanced mesh ---------- */
const lensMat=()=>once('lensM',()=>new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vLW,vC;varying vec2 vU;varying float vK;attribute vec4 iA;attribute vec3 iC;attribute vec2 iK;void main(){vU=position.xy;vC=iC;vK=iK.x;float c=cos(iK.y),s=sin(iK.y);vec3 p=(modelMatrix*vec4(iA.xyz+vec3(c,0.,-s)*position.x*iA.w+vec3(0.,position.y*iA.w,0.),1.)).xyz;vLW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:HEAD+`varying vec3 vC;varying vec2 vU;varying float vK;float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}void main(){float r=length(vU),a=1.;bool sq=vK>1.5;if(!sq&&r>1.)discard;float on=step(.001,dot(vC,vC));vec3 c=vec3(.028,.030,.032)+.03*(1.-r);float m=1.-smoothstep(.86,.98,r);
 if(vK>.5&&vK<1.5){float d=min(seg(vU,vec2(-.62,0.),vec2(.62,0.)),min(seg(vU,vec2(-.62,0.),vec2(-.12,.48)),seg(vU,vec2(-.62,0.),vec2(-.12,-.48))));m=1.-smoothstep(.13,.2,d);}
 if(vK>2.5){vec2 q=vU*vec2(1.,1.);float d=length(q-vec2(.05,.66))-.13;d=min(d,seg(q,vec2(.05,.42),vec2(0.,-.1))-.14);d=min(d,seg(q,vec2(0.,-.1),vec2(-.28,-.75))-.09);d=min(d,seg(q,vec2(0.,-.1),vec2(.3,-.72))-.09);d=min(d,seg(q,vec2(.05,.35),vec2(-.36,.05))-.07);d=min(d,seg(q,vec2(.05,.35),vec2(.40,.08))-.07);m=1.-smoothstep(0.,.08,d);}
 else if(vK>1.5){vec2 q=vU;float d=seg(q,vec2(0.,-.25),vec2(0.,-.3))-.36;for(int i=0;i<4;i++){float x=-.30+float(i)*.2;d=min(d,seg(q,vec2(x,-.1),vec2(x*1.15,.62-abs(x+.05)*.5))-.075);}d=min(d,seg(q,vec2(.3,-.3),vec2(.62,.12))-.08);m=1.-smoothstep(0.,.08,d);}
 c+=vC*m*(1.5+1.2*(1.-r))*on;gl_FragColor=vec4(c,1.);
 #include <lookfog>
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,fog:false}));
const RYG={r:[1.0,.06,.03],y:[1.0,.52,.02],g:[.04,1.0,.52],w:[.85,.9,1.0],h:[1.0,.30,.05]};
class Lenses{constructor(L){this.L=L;const n=L.length,A=new Float32Array(n*4),K=new Float32Array(n*2),l=[];L.forEach((e,i)=>{A.set([...e.p,e.r||.15],i*4);K.set([e.k||0,e.yaw],i*2);const c=Math.cos(e.yaw),s=Math.sin(e.yaw);l.push([e.p[0]+s*.12,e.p[1],e.p[2]+c*.12,0,0,0,e.k>1?.5:.95,0,0,e.p[1]-6])});const g=QG();g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));g.setAttribute('iC',this.c=new T.InstancedBufferAttribute(new Float32Array(n*3),3));g.setAttribute('iK',new T.InstancedBufferAttribute(K,2));g.instanceCount=n;this.mesh=new T.Mesh(g,lensMat());this.mesh.frustumCulled=false;this.g=g;this.gl=new Lamps(l);this.gl.day=1;this.gl.sync();this.key=[]}
 /* st: {role:on} for a signal group */
 set(grp,on){const k=grp+':'+JSON.stringify(on);if(this.key[grp]===k)return;this.key[grp]=k;this.L.forEach((e,i)=>{if(e.g!==grp)return;const v=on[e.role]?RYG[e.c]:[0,0,0];this.c.setXYZ(i,...v);this.gl.color(i,...v.map(q=>q*1.15))});this.c.needsUpdate=true}
 free(){this.g.dispose();this.gl.free()}}
/* one mast. F: frame at the pole foot, arm toward -X, faces look to +Z. heads [{x,left}] x = metres left of the pole */
const mast=(b,F,yaw,o,lens,grp,ax)=>{const v0=b.v,i0=b.i.length,l0=lens.L.length,u0=lens.lum.length;const c=COL.galv,len=o.len,H=6.35,A=x=>H-.25+.42*Math.min(1,x/len*1.4);cyl(b,F,0,0,.22,0,.36,.36,8,COL.conc,6,1);cyl(b,F,0,.22,o.lum?9.6:7,0,.17,.11,8,c,4);for(let i=0;i<4;i++){const a=i/4*len,d=(i+1)/4*len;rod(b,F(-a,A(a),0),F(-d,A(d),0),.135-.017*i,c)}
 if(o.lum){rod(b,F(0,9.5,0),F(-2.3,10,0),.045,c);box(b,F,-2.6,9.98,0,.75,.11,.32,COL.steelD,4);const p=F(-2.7,9.85,0),e=F(-5,0,0);lens.lum.push([p[0],p[1],p[2],...LEDC.map(v=>v*1.5),1.7,19,1.0,p[1]-9.85,e[0]-p[0],e[2]-p[2]])}
 const head=(x,y,z,left,sc=1)=>{const w=.62*sc,h=1.42*sc;quad(b,F(x-w/2-.045,y-h/2-.045,z-.02),F(x+w/2+.045,y-h/2-.045,z-.02),F(x-w/2-.045,y+h/2+.045,z-.02),F(x+w/2+.045,y+h/2+.045,z-.02),COL.yel,4);quad(b,F(x-w/2,y-h/2,z),F(x+w/2,y-h/2,z),F(x-w/2,y+h/2,z),F(x+w/2,y+h/2,z),COL.blk,7);quad(b,F(x+w/2+.045,y-h/2-.045,z-.03),F(x-w/2-.045,y-h/2-.045,z-.03),F(x+w/2+.045,y+h/2+.045,z-.03),F(x-w/2-.045,y+h/2+.045,z-.03),COL.blk,7);box(b,F,x,y,z-.10,.33,1.06,.19,o.body||COL.blk,7);
  ['r','y','g'].forEach((q,i)=>{const Y=y+(1-i)*.35*sc,r=.145*sc;for(let j=0;j<4;j++){const a=PI*(j/4),d=PI*((j+1)/4),R=r*1.18;quad(b,F(x+Math.cos(a)*R,Y+Math.sin(a)*R,z),F(x+Math.cos(d)*R,Y+Math.sin(d)*R,z),F(x+Math.cos(a)*R,Y+Math.sin(a)*R-.03,z+.27),F(x+Math.cos(d)*R,Y+Math.sin(d)*R-.03,z+.27),COL.blk,7)}lens.L.push({p:F(x,Y,z+.02),yaw,r,k:left?1:0,g:grp,role:ax+(left?'l':'')+q,c:q})})};
 for(const h of o.heads)head(-h.x,A(h.x)-.12,.24,h.left);if(o.side!==false)head(.0,3.6,.30,0);
 /* walk signal and push button */
 if(o.ped!==false){const q=1;box(b,F,-.30,2.75,-.1,.42,.42,.18,COL.blk,7);lens.L.push({p:F(-.30,2.75,.0),yaw,r:.17,k:2,g:grp,role:ax+'dw',c:'h'},{p:F(-.30,2.75,.002),yaw,r:.17,k:3,g:grp,role:ax+'wk',c:'w'});box(b,F,.0,1.1,.2,.12,.3,.08,COL.yel,4)}return{v:[b,v0,b.v,i0,b.i.length],l:[l0,lens.L.length],u:[u0,lens.lum.length]}};
/* roles for a state of our road: v 0 green 1 yellow 2 red, lv left arrow (default follows v), t for flashing */
const roles=(v,lv)=>{const o={};for(const[a,s,l]of[['a',v,lv??(v===2?2:v)],['x',v===2?0:2,2]]){o[a+'gyr'[s]]=1;o[a+'l'+'gyr'[l]]=1;o[a+(s===0?'wk':'dw')]=1}return o};
const track=g=>{S.groups.add(g);return g};
Look.signal=(o={})=>{const g=new T.Group,b=new Buf(13),lens={L:[],lum:[]};mast(b,frame([0,0,0,0]),0,{len:o.len||9,heads:o.heads||[{x:3.2},{x:6.9},{x:8.6,left:1}],lum:o.lum??1,ped:o.ped,side:o.side},lens,0,'a');const m=new T.Mesh(toGeo(b,AS),mats().solid);m.castShadow=true;const N=new Lenses(lens.L);N.gl.glow.position.set(0,0,0);g.add(m,N.mesh);/* lenses are placed in the group frame */
 return{group:g,set:(v,l)=>N.set(0,roles(v,l)),dispose(){N.free();m.geometry.dispose()}}};
/* ---------- sign bridge over the road: truss into the solids, only the panels are own meshes ---------- */
const truss=(b,F,x0,x1,o={})=>{const c=COL.steel,H=o.h||7.75,w=x1-x0;for(const x of o.cant?[x1]:[x0,x1]){cyl(b,F,x,-.3,.5,-.45,.55,.55,10,COL.conc,6,1);cyl(b,F,x,.5,H+.65,-.45,.27,.21,10,c,4,1)}for(const y of[H-.62,H+.62])for(const z of[-.95,.05])rod(b,F(x0,y,z),F(x1,y,z),.075,c);const n=Math.max(4,Math.round(w/1.5));for(let i=0;i<n;i++){const a=x0+w*i/n,d=x0+w*(i+1)/n,s=i%2?1:-1;for(const z of[-.95,.05])rod(b,F(a,H-.62*s,z),F(d,H+.62*s,z),.035,c);rod(b,F(a,H+.62,-.95),F(d,H+.62,.05),.03,c)}
 for(const p of o.panels||[]){box(b,F,p.x,H,.13,p.w-.1,p.h-.1,.04,COL.steelD,4);for(const q of[-.3,.3])rod(b,F(p.x+q*p.w,H-p.h/2-.05,.12),F(p.x+q*p.w,H-p.h/2-.3,.95),.03,c);box(b,F,p.x,H-p.h/2-.3,.95,p.w*.75,.09,.16,COL.steelD,4)}};
/* express lane price sign, generic: static header, price text can change */
Look.toll=(o={})=>{const g=new T.Group,b=new Buf(13),F=frame([0,0,0,0]),w=o.span||14,c=document.createElement('canvas'),W=5.6,H=3.3;c.width=896;c.height=528;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const x=o.x??0;truss(b,F,-w/2,w/2,{panels:[{x,w:W,h:H}]});/* tag reader and cameras */for(let i=-1;i<2;i++){box(b,F,x+i*2.6,6.75,-1.9,.55,.12,.75,COL.white,4);rod(b,F(x+i*2.6,6.8,-1.9),F(x+i*2.6,7.1,-.9),.04,COL.steel)}const m=new T.Mesh(toGeo(b,AS),mats().solid),p=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:t,toneMapped:false}));m.castShadow=true;p.position.set(x,7.75,.17);g.add(m,p);
 const set=(price,rows=o.rows||['Express lanes'],st='')=>{const q=c.getContext('2d'),f='"Overpass","Helvetica Neue",Arial,sans-serif';q.fillStyle='#123f7a';q.fillRect(0,0,896,528);q.strokeStyle='#fff';q.lineWidth=9;q.strokeRect(12,12,872,504);q.fillStyle='#fff';q.textBaseline='middle';q.textAlign='left';q.font=`800 78px ${f}`;q.fillText(rows[0],46,84,800);q.fillRect(12,146,872,6);q.font=`700 66px ${f}`;(rows.slice(1).length?rows.slice(1):['']).slice(0,2).forEach((r,i)=>q.fillText(r,46,238+i*130,440));q.fillStyle='#07090b';q.fillRect(520,184,332,120);q.fillStyle='#ffb02e';q.textAlign='center';q.font=`800 96px ${f}`;q.fillText(typeof price==='number'?'$'+price.toFixed(2):String(price),686,248,310);q.fillStyle='#fff';q.font=`600 46px ${f}`;q.fillText(st||'Toll tag price',686,372,320);t.needsUpdate=true};set(o.price??1.35);return{group:g,set,dispose(){t.dispose();m.geometry.dispose()}}};
/* ---------- the whole road picture of a window: replaces roadGen of game.js ---------- */
const DIR=/ (north|south|east|west)(bound)?$/i,P3=(w,s,o)=>{const q=root.World.on(w,s,o);return[q[0],q[2]-S.Z0,-q[1],Math.atan2(-q[3],q[4])]},put3=(m,p)=>{m.position.set(p[0],p[1],p[2]);m.rotation.y=p[3];return m};
Look.roadGen=function*(w,c={}){const W=root.World,g=new T.Group,B=bufs(),LI=new Map,dist=c.dist||(()=>null),Pr=root.Props;yield*indexGen();yield;
 const lk=(q,i,n,e)=>{const p=W.on(q,-400+10*i,(n-1)/2*LW+e),x=p[0],y=p[1],h=Math.max(1,n)*LW/2+.8;gput(LI,[x,y,p[2]-S.Z0,Math.atan2(-p[3],p[4]),p[3],p[4],h,q.link||'path',x-p[4]*h,y+p[3]*h,2,i,q.road===2&&!['ramp','slip','managed','fw'].includes(q.kind)?1:0])};
 S.LI=LI;
 for(const n of w.near)if(n.road===2&&n.kind!=='managed')for(let i=0;i<n.lanes.length;i++)lk(n,i,n.lanes[i],n.e[i]);for(const q of w.segs)if(q.link!=null)for(let s=Math.max(-390,q.s0);s<Math.min(3640,q.s1);s+=8){const n=W.lanesAt(w,s),o=W.lat(w,(n-1)/2,s),p=W.on(w,s,o),h=n*LW/2+.8;gput(LI,[p[0],p[1],p[2]-S.Z0,0,p[3],p[4],h,'path',p[0]-p[4]*h,p[1]+p[3]*h,2,0,q.kind==='turn'||q.kind==='uturn'?1:0])}
 for(const n of w.near)if(n.kind==='cross')for(let i=0;i<n.lanes.length;i++){const m=n.lanes[i],p=W.on(n,-400+10*i,(m-1)/2*LW+n.e[i]),h=m*LW/2;gput(LI,[p[0],p[1],p[2]-S.Z0,0,p[3],p[4],h,n.id,p[0]-p[4]*h,p[1]+p[3]*h,3,i,1])}
 /* every turn at the junctions of this window, so that no corner, pole or walk is built into a turning path */
 {const ids=new Set([...w.segs.map(q=>q.road),w.opp?.id,...w.side.map(d=>d.id),...w.near.map(n=>n.id)]),c0=W.on(w,300,0),BL=S.bl??=(()=>{const m=new Map;for(const l of Object.values(W.links))if(l.kind==='turn'){(m.get(l.from)||m.set(l.from,[]).get(l.from)).push(l)}return m})();for(const id of ids)for(const l of BL.get(id)||[]){if(!ids.has(l.to))continue;const L=S.ll??={},q=L[l.id]??=(()=>{const z=W.linkLine(l.id),o=[];if(!z)return o;const P=Array.isArray(z[0])?z:Array.from({length:z.length/3|0},(_,i)=>[z[i*3],z[i*3+1],z[i*3+2]]);let d=9;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],h=Math.hypot(b[0]-a[0],b[1]-a[1]);d+=h;if(d<3.5||h<.01)continue;d=0;const ux=(b[0]-a[0])/h,uy=(b[1]-a[1])/h;o.push([a[0],a[1],a[2]-S.Z0,0,ux,uy,2.1,l.id,0,0,2,0,2])}return o})();if(!q.length||Math.abs(q[0][0]-c0[0])+Math.abs(q[0][1]-c0[1])>5200)continue;for(const p of q)gput(LI,p)}yield}
 let cn=0;for(const[,nl,p]of c.minor||w.r||[]){for(let i=3;i<p.length;i+=3){const dx=p[i]-p[i-3],dy=p[i+1]-p[i-2],l=Math.hypot(dx,dy);if(l<.5)continue;const n=Math.ceil(l/9);for(let k=0;k<=n;k++){const f=k/n;gput(LI,[p[i-3]+dx*f,p[i-2]+dy*f,mix(p[i-1],p[i+2],f)-S.Z0,0,dx/l,dy/l,Math.max(2,nl)*1.85,'minor',0,0,1])}}if(++cn%80===0)yield}
 const own=new Set(w.segs.map(q=>q.road)),mine=id=>own.has(id),sigs=(id,rs)=>(W.roads[id]?.sig||[]).map(t=>[t-rs-14,t-rs]),D=(q,s)=>{const p=W.on(q,s,0);return dist(p[0],p[1])};
 const KS=[],corners=[];
 for(const n of w.near){const k=n.lanes.length;if(k<2)continue;const b=-400+10*(k-1),ix=s=>Math.max(0,Math.min(k-1,Math.round((s+400)/10))),rs=n.rs0+400;KS.push({w:n,n:s=>n.lanes[ix(s)],a:-400,b,fw:n.road===0||n.kind==='managed',link:n.road===2&&n.kind!=='managed',turn:n.road===2&&!['ramp','slip','managed','fw'].includes(n.kind),up:s=>n.up?.[ix(s)],opp:n.opp,id:n.id,rs,sigs:n.road===1?sigs(n.id,rs):null,loc:LI,mine,dist:D(n,(b-400)/2),managed:n.kind==='managed'})}
 const o=w.opp;if(o)KS.push({w:o,n:s=>o.lanes[cl(s/50|0,0,65)],a:Math.max(o.s0,-390),b:Math.min(o.s1,3640),fw:o.road===0,up:s=>o.up?.[Math.round((s+400)/10)],opp:W.roads[o.id]?.opp,id:o.id,rs:o.rs0,sigs:o.road?sigs(o.id,o.rs0):null,loc:LI,mine,dist:D(o,400)});
 for(const d of w.side)KS.push({w:d,n:s=>d.lanes[cl(s/50|0,0,65)],a:d.s0,b:d.s1,fw:d.road===0,up:s=>d.up?.[Math.round((s+400)/10)],opp:W.roads[d.id]?.opp,id:d.id,rs:d.rs0-d.s0,sigs:d.road?sigs(d.id,d.rs0-d.s0):null,loc:LI,mine,dist:D(d,(d.s0+d.s1)/2)});
 const seg=s=>w.segs.find(q=>s>=q.s0&&s<q.s1)||w.segs.at(-1),R_=s=>W.lat(w,W.lanesAt(w,s)-.5,s),L_=s=>W.lat(w,-.5,s),ramps=w.opts.filter(q=>q.kind==='ramp'),MK_=[];
 for(const q of w.segs){const a=Math.max(-390,q.s0),b=Math.min(3640,q.s1);if(b-a<1)continue;const r=W.roads[q.road],rs=q.rs0-q.s0,k={w,n:s=>W.lanesAt(w,s),a,b,step:q.kind==='turn'?4:10,fw:q.kind==='fw'||q.kind==='managed',managed:q.kind==='managed',link:q.link!=null&&q.kind!=='cont',turn:q.kind==='turn'||q.kind==='uturn',main:1,up:s=>w.up?.[Math.round((s+400)/10)],opp:r?.opp,id:q.road||q.link,rs,loc:LI,mine,dist:D(w,(a+b)/2),brick:c.brick?.(q.road),exits:ramps.map(v=>v.s),
   sigs:w.sig.filter(z=>!z.xing).map(z=>[z.s,z.mid??z.s+16]),bays:(c.bays?.(q.road)||r?.bay||[]).map(v=>({s0:v[0]-rs,s1:v[1]-rs,side:v[2],n:v[3]||1})).filter(v=>v.s1>a+2&&v.s0<b-2).map(v=>({...v,s0:Math.max(a,v.s0),s1:Math.min(b,v.s1)})),med:r?.med?s=>r.med[Math.max(0,Math.floor((s+rs)/50))]:null,
   arrows:z=>{const t=v=>w.opts.some(p=>p.kind==='turn'&&p.side===v&&Math.abs(p.s-z.stop)<40);return{L:t('L')||hs(z.stop|0,3)>.5?'left':'through',R:t('R')?'through-right':null}}};KS.push(k);MK_.push(k)}
 for(const k of KS){k.corners=corners;k.prep=1;yield*road(B,k)}for(const k of KS){k.prep=0;yield*road(B,k)}
 /* gores: fill, chevrons, sign, cushion */
 for(const v of ramps){const n=w.near.find(n=>n.link===v.link);if(!n||v.s<-300||v.s>3500)continue;let last=0,end=0;const A=[];for(let t=0;t<150&&t<(n.lanes.length-2)*10;t+=6){const p=W.on(n,t-400,W.lat(n,-.5,t-400)),q=W.on(w,v.s+t,0),d=(p[0]-q[0])*q[4]-(p[1]-q[1])*q[3],al=(p[0]-q[0])*q[3]+(p[1]-q[1])*q[4],s=v.s+t+al,r=R_(Math.min(3645,s))-0;const z=W.on(w,s,0);A.push([s,r,(p[0]-z[0])*z[4]-(p[1]-z[1])*z[3],p[2]-z[2]]);if(A.at(-1)[2]-r>9)break}
  for(let i=1;i<A.length;i++){const[a,r,d,z]=A[i-1],[e,u,h,y]=A[i];if(d-r<.5||Math.abs(z)>1)continue;end=e;const P=(s,o,H)=>{const q=W.on(w,s,o);return[q[0],q[2]-S.Z0+H,-q[1]]};
   const m=(r+d)/2,wd=Math.min(d-r-1.1,8);if(wd>.7&&d-r<9){const zh=o=>.03+Math.max(0,z*(o-r)/(d-r)),L=a+Math.min(5,wd*1.1);quad(B.D,P(a,m-wd/2,zh(m-wd/2)),P(a,m+wd/2,zh(m+wd/2)),P(L,m-wd/2,zh(m-wd/2)),P(L,m+wd/2,zh(m+wd/2)),COL.white,MK.chev,0,0,1,1,COL.white,.95,.95,[0,1,0])}}
  if(end&&end<3500&&Pr){const last=A.at(-1),p=P3(w,end+2,(last[1]+last[2])/2);if(!w.up?.[Math.round((end+400)/10)]){const m=put3(Pr.goreSign(),[p[0],p[1]-.05,p[2],p[3]]);g.add(m);B.lod.push([m,420])}}yield}
 yield;
 const AG=new Map;for(const a of B.apr){const x=(a[0]+a[4])/2,y=(a[1]+a[5])/2,k=gk(Math.floor(x/30),Math.floor(y/30));(AG.get(k)||AG.set(k,[]).get(k)).push(a)}S.AG=AG;
 const apron=(x,y,m=0)=>{const i=Math.floor(x/30),j=Math.floor(y/30);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const p of AG.get(gk(a,b))||[])if(inP(p,x,y)||m&&(inP(p,x+m,y)||inP(p,x-m,y)||inP(p,x,y+m)||inP(p,x,y-m)))return p;return null},busy=(x,y,z,m=.6)=>!!(cover(LI,x,y,z,null,m)||apron(x,y,m)||query(LI,x,y,12,p=>p[12]===2&&Math.abs(p[2]-z)<2.6&&(p[0]-x)**2+(p[1]-y)**2<8)),
  /* record a post: [three x,y,z] foot, its vertex range or what else has to fall */
  post_=(p,r,h,kind,brk,rec)=>{const n={k:'c',x:p[0],y:-p[2],r,z:p[1]+S.Z0,h,kind,brk,id:0,own:'Look',rec};B.sol.push(n);return n};
 /* overhead signs */
 const G=[];for(const v of ramps)for(const[d,t]of[[805,'1/2 MILE'],[250,null]]){const s=v.s-d;if(s>20&&s<3300&&seg(s).kind==='fw')G.push([s,t?[String(v.label),t]:[String(v.label)],t?{}:{arrow:'up-right'},v])}G.sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<G.length;i++){let[s,rows,op]=G[i];const near=G[i+1]&&G[i+1][0]-s<70?G[i+1]:null;if(near)i++;while(query(index(),...W.on(w,s,0).slice(0,2),26,q=>q[2]>W.on(w,s,0)[2]-S.Z0+3.5)&&s<G[i][0]+80)s+=20;if(!Pr)break;const x0=L_(s)-2.3,x1=R_(s)+4.1,p=P3(w,s,0),F=frame(p);B.at(p[0],p[2]);const pan=[];let x=x1-1.1;for(const[,r,o_]of near?[near,G[i-1]]:[[0,rows,op]]){const f=Pr.signFace(r,o_,1.3);x-=f.w/2;f.f.userData.shared=1;const m=put3(new T.Group,p),z=f.f;z.position.set(x,7.75,.17);m.add(z);g.add(m);B.lod.push([m,1000]);pan.push({x,w:f.w,h:f.h});x-=f.w/2+.5}truss(B.S,F,Math.min(x0,x),x1,{panels:pan});for(const q of[Math.min(x0,x),x1])post_(F(q,0,-.45),.5,8,'column',0);yield}
 /* roadside: street names ahead, lane ends, speed limits, route shields */
 const post=(s,o,m,d=380)=>{const p=P3(w,s,o);if(cover(LI,p[0],-p[2],p[1],seg(s).road,seg(s).kind==='street'?.4:4)||apron(p[0],-p[2],.4)||broke('sign',p[0],-p[2]))return;g.add(put3(m,p));const l=[m,d];B.lod.push(l);post_(p,m.userData.size?.[0]>1.6?.5:.12,2.6,'sign',4,{o:m,l})};if(Pr){let lastS=-1e9;for(const v of w.opts)if(v.kind==='turn'&&(v.side==='R'||!w.opts.some(q=>q!==v&&q.side==='R'&&Math.abs(q.s-v.s)<40))){const s=v.s-110;if(s<20||s-lastS<60||s>3400)continue;lastS=s;post(s,R_(s)+2.6,Pr.exitSign([String(v.label).replace(DIR,'')],{size:.55}));yield}
  for(let k=2;k<64;k++){const s=k*50,a=w.lanes[k-1],b=w.lanes[k];if(b<a&&seg(s).road&&seg(s-60).road===seg(s).road&&!w.cut.some(c=>Math.abs(c.s-s)<360)&&s>250){post(s-160,R_(s-160)+(seg(s).kind==='fw'?4.2:2.3),Pr.exitSign(['Right lane','ends'],{bg:'#ffc629',ink:'#111',size:.6}));yield}}
  let q0=null;for(let S_=w.segs.find(q=>q.s1>60),s=60+(650-((60+(S_?.rs0||0)-(S_?.s0||0))%650+650)%650);s<3400;s+=650){const z=seg(s),m=w.mph?.[cl((s/50)|0,0,65)];if(!z.road)continue;if(m)post(s,R_(s)+(z.kind==='fw'?4:1.1),Pr.stockSign('speed',String(Math.round(m/5)*5)));yield}}
 /* signals */
 g.sig=[];const lens={L:[],lum:[]};let gi=0;for(const q of w.sig){if(q.s<-90||q.s>3500)continue;const s=q.s;
  if(q.xing){if(!Pr)continue;const p=P3(w,s+6,W.lat(w,0,s)),x=Pr.crossing({oneWay:!!W.roads[q.xing.road]?.opp,right:R_(s)-W.lat(w,0,s)+.6,left:W.lat(w,0,s)-L_(s)+.6});put3(x.group,p);g.add(x.group);B.lod.push([x.group,900]);g.sig.push({s,x,k:q.k,q});yield;continue}
  const k=MK_.find(k=>s>=k.a&&s<=k.b),bx=k?.boxes.find(b=>Math.abs(b.stop-s)<14)||null,far=bx?bx[1]+3.2:(q.mid??s+17)+9,n=W.lanesAt(w,s-2),a=R_(s-2),l=L_(s-2),grp=gi++,t=w.opts.filter(o=>o.kind==='turn'&&Math.abs(o.s-s)<45),lt=t.some(o=>o.side==='L')||n>=3,hd=[];const yaw=W.pose(w,Math.max(-399,s-1),0)[3],e=W.on(w,Math.min(3645,far),0),e0=W.on(w,s-1,0);
  const pt=(o,d)=>{const x=e0[0]+e0[4]*o+(e0[3])*d,y=e0[1]-e0[3]*o+(e0[4])*d;return[x,e0[2]-S.Z0,-y,yaw]};
  /* move a pole outward until it stands clear of every lane, turning path and corner */const clr=(o,d,q)=>{for(let i=0;i<20;i++,o+=q*.8){const p=pt(o,d);if(!busy(p[0],-p[2],p[1]))return[p,o]}return null},poles=[],M_=(p,yw,o,ax)=>{if(broke('signal',p[0],-p[2]))return;B.at(p[0],p[2]);post_(p,.2,8,'signal',19,mast(B.S,frame(p),yw,o,lens,grp,ax))};
  const D_=far-s+1,[p,a2]=clr(a+2.0,D_,1)||[pt(a+2,D_),a+2];for(let i=0;i<n;i++)hd.push({x:a2-W.lat(w,i,s-2)});if(lt)hd[0].left=1;M_(p,yaw,{len:hd[0].x+.9,heads:hd,lum:1},'a');
  if(t.length&&Pr){const m=new T.Group,b=Pr.streetSign(String((t.find(o=>o.side==='R')||t[0]).label).replace(DIR,''),{h:.56});b.position.set(-1.75,6.05,.12);m.add(b);g.add(put3(m,p));B.lod.push([m,330])}
  /* the other three corners: opposite traffic and the crossing road */
  const gp=k?.opp&&w.opp?(()=>{const u=3250-(s+D_/2);if(u<w.opp.s0||u>w.opp.s1)return null;const z=W.on(w.opp,u,W.lat(w.opp,W.roads[k.opp]?(w.opp.lanes[cl(u/50|0,0,65)]-.5):.5,u));return(z[0]-e0[0])*e0[4]-(z[1]-e0[1])*e0[3]})():null,lo=(gp??l-1.5)-2.0;
  {const[f,lo2]=clr(lo,1.2,-1)||[null,0];if(f){f[3]=yaw+PI;const m=[];const nn=w.opp?w.opp.lanes[cl((3250-s)/50|0,0,65)]:1;for(let i=0;i<nn;i++)m.push({x:3.9+lo-lo2+i*LW,left:i===nn-1&&lt});M_(f,f[3],{len:m.at(-1).x+.9,heads:m,lum:1,side:false},'a')}}
  if(bx||D_>14){for(const[o_,d,y]of[[a+2.6,-.2,-PI/2],[lo-.4,D_+.6,PI/2]]){const f=clr(o_,d,Math.sign(o_-(a+l)/2))?.[0];if(!f)continue;f[3]=yaw+y;/* far right corner for the crossing traffic */M_(f,f[3],{len:8.6,heads:[{x:4},{x:7.6}],lum:0,side:false},'x')}}
  g.sig.push({s,q,grp,set(v,lv){N.set(grp,roles(v,lv))}});yield}
 const N=new Lenses(lens.L);if(lens.L.length)g.add(N.mesh,N.gl.glow,N.gl.streak);g.userData.lens=N;g.sig.forEach(q=>q.set?.(q.q.ph!=null&&hs(q.s|0)>.5?0:2));yield;
 /* lights */
 if(c.lights!==0){const L=c.lights?c.lights.filter(l=>!busy(l[0],l[1],l[2]-S.Z0,.3)):[];if(!c.lights)for(const q of w.segs){if(!q.road)continue;const fw=q.kind!=='street',kx=ramps.length+w.near.filter(n=>n.road===2).length;const sp=fw?80:62,r0=q.rs0-q.s0;for(let i=Math.ceil((Math.max(-370,q.s0+10)+r0)/sp),s=i*sp-r0;s<Math.min(3600,q.s1-6);s+=sp,i++){const d=dist(...W.on(w,s,0).slice(0,2)),dt=d==='downtown'||d==='stockyards';if(w.up?.[Math.round((s+400)/10)]&&!fw)continue;const o=fw?L_(s)-3.0:R_(s)+(dt?1.3:1.35),p=W.on(w,s,o),Y=p[2]-S.Z0;if(!fw&&busy(p[0],p[1],Y))continue;if(!fw&&MK_.some(k=>k.boxes?.some(b=>s>b.stop-6&&s<b.out+6)))continue;const yaw=Math.atan2(-p[3],p[4]);if(fw&&kx>6&&i%3===0&&ramps.some(r=>Math.abs(r.s-s)<500)){const z=W.on(w,s,R_(s)+13);if(!cover(LI,z[0],z[1],Y,0,2)){L.push([z[0],z[1],z[2],30,yaw,2]);}}L.push([p[0],p[1],p[2],fw?12:dt?4.6:9.6,yaw,dt?3:fw?4:hs(i,7)>.86?1:0])}}
  if(L.length)g.add(Look.lights(L));if(lens.lum.length&&S.when===2){const l=new Lamps(lens.lum);g.add(l.glow,l.streak);g.userData.lum=l}}yield;
 /* bus stops */
 if(c.stopsOn&&Pr){let n=0;for(const q of w.segs){if(!q.road||q.s1<0||q.s0>3300)continue;for(const z of c.stopsOn(q.road)){const s=q.s0+z.s-q.rs0;if(s<Math.max(10,q.s0)||s>Math.min(3300,q.s1)||n>22)continue;n++;const nr=(z.routes||[]).length;const m=nr>1&&/transfer|station|center/i.test(z.nm)?Pr.shelter(z.nm):Pr.busStop(z.nm);post(s,R_(s)+.75,m,300);yield}}}
 /* coloured spill of shop signs along the kerb at night: pools and wet streaks, no lamp of its own */
 if(S.when===2){const L=[],PAL=[[1,.16,.10],[.10,.55,1],[1,.42,.06],[.12,.9,.45],[.9,.2,.75],[1,.75,.3]];for(const q of w.segs){if(q.kind!=='street')continue;const r0=q.rs0-q.s0;for(let i=Math.ceil((Math.max(-300,q.s0)+r0)/46),s=i*46-r0;s<Math.min(3300,q.s1);s+=46,i++){if(hs(i,31)<.42)continue;const d=hs(i,33)<.5&&w.opp?0:1,o=d?R_(s)+5.5:L_(s)-(w.opp?19:5),p=W.on(w,s,o),c=PAL[hs(i,35)*6|0],Y=p[2]-S.Z0;L.push([p[0],Y+5,-p[1],c[0]*1.3,c[1]*1.3,c[2]*1.3,.01,14,1.25,Y])}}if(L.length){const l=new Lamps(L);l.glow.visible=false;l.noglow=1;l.sync();g.add(l.streak);g.userData.neon=l}}
 yield*flushG(g,B);g.userData.lensObj=N;for(const o of B.sol)if(o.rec)o.rec.N=N,o.rec.g=g;addSol(g,B.sol);g.userData.road=1;S.AG=AG;g.userData.AG=AG;g.userData.LI=LI;g.win=w;g.userData.lod=B.lod;for(const[o]of B.lod)o.visible=false;g.userData.dispose=()=>{N.free();g.userData.lum?.free();g.userData.neon?.free();g.traverse(o=>{o.userData.lamps?.free()})};return track(g)};
/* ---------- things to drive into, and what happens to them ---------- */
let solV=0,sid=1;const sC=new Map,EMP=[],SM=new Map,CZ=25,sk=(i,j)=>(i+30000)*60000+j+30000;
const addSol=(g,L)=>{const m=new Map;for(const o of L){o.id=sid++;const x0=o.k==='c'?o.x-o.r:Math.min(o.x0,o.x1),x1=o.k==='c'?o.x+o.r:Math.max(o.x0,o.x1),y0=o.k==='c'?o.y-o.r:Math.min(o.y0,o.y1),y1=o.k==='c'?o.y+o.r:Math.max(o.y0,o.y1);for(let i=Math.floor(x0/CZ);i<=Math.floor(x1/CZ);i++)for(let j=Math.floor(y0/CZ);j<=Math.floor(y1/CZ);j++){if(o.k==='seg'){/* only cells near the line */const cx=(i+.5)*CZ,cy=(j+.5)*CZ,dx=o.x1-o.x0,dy=o.y1-o.y0,t=cl(((cx-o.x0)*dx+(cy-o.y0)*dy)/(dx*dx+dy*dy||1));if(Math.hypot(o.x0+dx*t-cx,o.y0+dy*t-cy)>CZ*.72)continue}const k=sk(i,j);(m.get(k)||m.set(k,[]).get(k)).push(o)}}g.userData.sol=m;solV++};
/* groups that are in the scene now; the check is cheap and catches window changes */
let vis_='';const live=()=>{let s=solV;for(const g of S.groups)if(g.userData.sol){let q=g;while(q.parent&&q!==S.scene)q=q.parent;const on=q===S.scene;if(on)s+=g.id*31;g.userData.on=on}if(s!==vis_){vis_=s;sC.clear()}};
Look.solids=(x,y,r=6)=>{if(S.t!==S.sT){S.sT=S.t;live()}const i=Math.floor(x/CZ),j=Math.floor(y/CZ),n=Math.ceil(r/CZ),k=sk(i,j)*8+Math.min(7,n);let a=sC.get(k);if(a)return a;if(sC.size>240)sC.clear();const seen=new Set;for(const g of S.groups){const m=g.userData.sol;if(!m||!g.userData.on)continue;for(let u=i-n;u<=i+n;u++)for(let v=j-n;v<=j+n;v++)for(const o of m.get(sk(u,v))||EMP)if(!o.dead)seen.add(o)}a=seen.size?[...seen]:EMP;for(const o of a)SM.set(o.id,o);if(SM.size>6000){SM.clear();sC.clear()}sC.set(k,a);return a};
/* carriageways, decks, medians, walks beside them. z in and out are world heights. The result object is reused after eight calls */
const RS=Array.from({length:8},()=>({z:0,surf:'road',road:null,link:null}));let ri=0;
Look.surface=(x,y,z)=>{const zz=z===undefined?null:z-S.Z0;let b=null,bs=1e9,bl=0,bz=0,road=null;const try_=(p,q)=>{const a=alo(p,x,y);if(Math.abs(a)>(q?12:6.6))return;let l=lat(p,x,y),pz=p[2];if(q){const dx=q[0]-p[0],dy=q[1]-p[1],L=dx*dx+dy*dy;if(L>1){const t=((x-p[0])*dx+(y-p[1])*dy)/L;if(t<0||t>1)return;pz=mix(p[2],q[2],t);const m=Math.sqrt(L),lc=((x-p[0])*dy-(y-p[1])*dx)/m;l=lc}}if(zz!==null&&Math.abs(pz-zz)>2.4)return;const h=mix(p[6],q?q[6]:p[6],.5),o=Math.abs(l)-h,fw=p[12]===0&&p[10]===0,wd=p[10]===2?.6:p[10]?.4:fw?3:4.4;if(o>wd)return;const s=Math.max(0,o)*3+(zz===null?-pz:Math.abs(pz-zz))+(p[10]?.05:0);if(s<bs){bs=s;b=p;bl=l;bz=pz;road=fw}};
 const f=p=>{const A=S.rp?.[p[7]];if(A&&p[10]===0){const i=p[11]/10|0;try_(p,A[i+1])}else try_(p,null);return 0};query(index(),x,y,17,f);const LI=S.LI;if(LI)query(LI,x,y,17,p=>p[10]===1||p[12]===2?0:f(p));
 let a=null;if(!b||Math.abs(bl)>b[6]){const AG=S.AG;if(AG){const i=Math.floor(x/30),j=Math.floor(y/30);for(let u=i-1;u<=i+1&&!a;u++)for(let v=j-1;v<=j+1&&!a;v++)for(const p of AG.get(gk(u,v))||EMP)if(inP(p,x,y)&&(zz===null||Math.abs(p[8]-z)<2.4)){a=p;break}}}
 if(!b&&!a)return null;const r=RS[ri=ri+1&7];r.road=r.link=null;if(a){r.z=a[8];r.surf='road';r.road=b?.[10]===0?b[7]:null;return r}
 const h=b[6],o=Math.abs(bl)-h;if(b[10]===2)r.link=b[7]==='path'?null:b[7];else r.road=b[7];r.z=bz+S.Z0;
 if(o<=(road?0:.5)||b[10]===2||b[10]===3)r.surf='road';else if(road)r.surf='shoulder';else if(o<.7){r.surf='curb';r.z+=.1}else{const L=bl<0&&S.opp_?.(b[7]);r.surf=L?'median':o>2.3&&o<4?'walk':'grass';r.z+=.17}return r};
S.opp_=id=>root.World?.roads?.[id]?.opp;
/* ---------- breaking: the piece is cut out of the shared mesh and falls or flies by itself ---------- */
const deb=S.deb=[];
const cut=(rec)=>{const[b,v0,v1,i0,i1]=rec,x=b.mesh;if(!x||v1<=v0)return null;const at=x.geometry.attributes.position.data,A=at.array,n=b.n,a=A.slice(v0*n,v1*n),I=x.geometry.index.array,ix=new Uint16Array(i1-i0);for(let i=i0;i<i1;i++)ix[i-i0]=I[i]-v0;for(let v=v0;v<v1;v++)A[v*n+1]=-9999;for(let i=i0;i<i1;i++)I[i]=v0;at.addUpdateRange?.(v0*n,(v1-v0)*n);at.needsUpdate=true;const J=x.geometry.index;J.addUpdateRange?.(i0,i1-i0);J.needsUpdate=true;return{a,ix}};
const loose=(a,ix,px,py,pz)=>{for(let i=0;i<a.length;i+=13){a[i]-=px;a[i+1]-=py;a[i+2]-=pz}const g=new T.BufferGeometry,d=new T.InterleavedBuffer(a,13);let o=0;for(const[k,n]of AS){g.setAttribute(k,new T.InterleavedBufferAttribute(d,n,o));o+=n}g.setIndex(new T.BufferAttribute(ix,1));const m=new T.Mesh(g,mats().solid);m.castShadow=true;m.receiveShadow=true;m.position.set(px,py,pz);m.frustumCulled=false;return m};
const drop=q=>{S.scene?.remove(q.m);if(!q.keep)q.m.geometry?.dispose()};
Look.smash=(id,dir=0,v=10)=>{const o=typeof id==='object'?id:SM.get(id);if(!o||o.dead||!S.scene)return null;const spd=Math.abs(v);if(!o.brk||spd<o.brk*.8)return null;o.dead=1;sC.clear();(S.brk??=new Set).add(bkey(o.kind==='rail'||o.kind==='post'?o.kind:o.kind,o.k==='seg'?o.x0:o.x,o.k==='seg'?o.y0:o.y));const fx=-Math.sin(dir),fy=Math.cos(dir),R=o.rec||{},X=o.k==='seg'?(o.x0+o.x1)/2:o.x,Y=o.k==='seg'?(o.y0+o.y1)/2:o.y,PY=o.z-S.Z0;let m=null,keep=0;
 if(Array.isArray(R)){const c=cut(R);if(c)m=loose(c.a,c.ix,X,PY,-Y)}else if(R.v){const c=cut(R.v);if(c)m=loose(c.a,c.ix,X,PY,-Y);const N=R.N;if(N&&R.l){for(let i=R.l[0];i<R.l[1];i++){N.g.attributes.iA.setW(i,0);N.gl.g.attributes.iA.setW(i,0);N.gl.g.attributes.iA.setY(i,-9999)}N.g.attributes.iA.needsUpdate=N.gl.g.attributes.iA.needsUpdate=true}const l=R.g?.userData.lum;if(l&&R.u)off(l,R.u)}
 else if(R.im){const M=new T.Matrix4,p=V3(),q=new T.Quaternion,s=V3();R.im.getMatrixAt(R.i,M);M.decompose(p,q,s);R.im.setMatrixAt(R.i,new T.Matrix4().makeScale(0,0,0));R.im.instanceMatrix.needsUpdate=true;m=new T.Mesh(R.im.geometry,R.im.material);m.position.copy(p);m.quaternion.copy(q);m.scale.copy(s);m.castShadow=true;keep=1;if(R.lp)off(R.lp,R.u)}
 else if(R.o){m=R.o;m.visible=true;const i=R.g?.userData.lod?.indexOf(R.l)??-1;if(i>=0)R.g.userData.lod.splice(i,1);m.parent?.remove(m);keep=1}
 if(!m)return o;S.scene.add(m);const big=o.kind==='signal'||o.kind==='lamp',rail=o.kind==='rail';deb.push({m,keep,q0:m.quaternion.clone(),ax:V3(fy,0,fx).normalize().multiplyScalar(-1),an:.06,w:big?.9+spd*.05:3+spd*.3,big,vx:big?fx*spd*.04:fx*spd*(rail?.35:.75),vz:big?-fy*spd*.04:-fy*spd*(rail?.35:.75),vy:big?0:2+spd*(rail?.08:.22),y0:PY,t:0,sp:(hs(o.id)-.5)*(big?.2:5),h:o.h||3});while(deb.length>14)drop(deb.shift());
 burst(X,Y,o.z+.5,fx*spd*.5,fy*spd*.5,o.kind==='rail'?'spark':'spark',big||rail?16:6);burst(X,Y,o.z+.2,fx*spd*.3,fy*spd*.3,rail?'wood':'dirt',8);return o};
const off=(l,[a,b])=>{for(let i=a;i<b;i++){l.color(i,0,0,0);if(l.L[i])l.L[i][8]=0}S.poolAt=null};
const dq=new T.Quaternion,dy=V3(0,1,0),dq2=new T.Quaternion;
const debris=dt=>{for(let i=deb.length;i--;){const d=deb[i],m=d.m;d.t+=dt;if(d.big){if(d.an<1.5){d.w+=dt*(1.1+3.2*Math.sin(d.an));d.an+=d.w*dt;if(d.an>=1.5){d.an=1.5;if(d.w>1.2){d.w=-d.w*.16;d.an=1.49;const e=d.ax;burst(m.position.x+e.z*-d.h*.5,-m.position.z-e.x*d.h*.5*-1,d.y0+S.Z0+.2,0,0,'dirt',10)}else d.w=0}}else d.an=1.5;m.position.x+=d.vx*dt;m.position.z+=d.vz*dt;d.vx*=1-dt*2;d.vz*=1-dt*2}
  else if(!d.rest){d.vy-=9.8*dt;m.position.x+=d.vx*dt;m.position.y+=d.vy*dt;m.position.z+=d.vz*dt;d.an+=d.w*dt;const fl=gy(m.position.x,-m.position.z,d.y0);if(m.position.y<fl+.12){m.position.y=fl+.12;d.vy=Math.abs(d.vy)*.3;d.vx*=.55;d.vz*=.55;d.w*=.5;d.sp*=.5;if(d.vy<.7){d.rest=1;d.an=Math.round(d.an/PI-.5)*PI+PI/2}}}
  dq.setFromAxisAngle(d.ax,d.an);dq2.setFromAxisAngle(dy,d.sp*Math.min(d.t,2));m.quaternion.copy(dq).multiply(dq2).multiply(d.q0);if(d.t>28){drop(d);deb.splice(i,1)}}};
/* ---------- particles: one instanced mesh, motion worked out in the vertex shader ---------- */
const KD={dirt:[0,[.46,.37,.26],.5,1.1,.42],grass:[1,[.42,.40,.20],.07,1.0,1],wood:[1,[.40,.28,.17],.10,1.2,1],leaf:[1,[.48,.26,.10],.10,2.6,1],spark:[2,[1,.62,.22],.030,.55,1],water:[3,[.72,.77,.82],.28,.75,.42],smoke:[0,[.80,.80,.80],.5,1.5,.24],brick:[0,[.52,.30,.22],.35,.8,.3],lot:[0,[.62,.58,.52],.4,.9,.26]};
const parts=()=>{const n=S.tier===2?420:S.tier?260:130,g=QG(),A=['iA','iV','iC'].map(k=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a});for(let i=0;i<n;i++)A[0].setW(i,-99);g.instanceCount=n;const m=new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec4 iA,iV,iC;varying vec2 vU;varying vec4 vC;varying float vK;uniform float lT,lNight;uniform vec3 lHz,lSunC;void main(){float k=floor(iC.w),L=fract(iC.w)*10.,t=lT-iA.w;vU=position.xy;vK=k;if(t<0.||t>L){gl_Position=vec4(2.,2.,2.,1.);return;}float q=t/L;vec3 p=iA.xyz;float dr=k==0.?3.2:k==1.?1.6:.9;p.xz+=iV.xz*(1.-exp(-dr*t))/dr;p.y+=k==0.?iV.y*(1.-exp(-2.5*t))/2.5:max(iV.y*t-(k==1.?2.6:4.9)*t*t,-.25);float s=iV.w*(k==0.?1.+3.4*q:k==3.?1.+1.8*q:1.);vec4 v=viewMatrix*vec4(p,1.);vec2 o=position.xy*s;if(k==1.){float a=t*(5.+iC.x*20.);o=vec2(o.x*cos(a),o.y*(.4+.6*abs(sin(a*1.3))));}if(k==2.){vec3 w=(viewMatrix*vec4(iV.x,iV.y-9.8*t,iV.z,0.)).xyz;vec2 d=normalize(w.xy+1e-4);o=d*position.y*s*7.+vec2(-d.y,d.x)*position.x*s*.7;}v.xy+=o;gl_Position=projectionMatrix*v;float a=k==0.||k==3.?(1.-q)*(1.-q)*smoothstep(0.,.08,q):1.-smoothstep(.7,1.,q);vec3 lit=k==2.?iC.rgb*(3.-2.*q):iC.rgb*mix(vec3(.38)+lHz*.35+lSunC*.35,vec3(.16),lNight);vC=vec4(lit,a);}`,
 fragmentShader:`varying vec2 vU;varying vec4 vC;varying float vK;void main(){float r=length(vU);if(r>1.)discard;float s=vK==0.||vK==3.?(1.-r*r)*.42:1.;float a=vC.a*s;gl_FragColor=vec4(vC.rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,vK==2.?0.:a);}`,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});const x=new T.Mesh(g,m);x.frustumCulled=false;x.renderOrder=5;return S.pt={x,A,n,i:0,d:0}};
const burst=(x,y,z,vx,vy,kind,n)=>{const P=S.pt,K_=KD[kind]||KD.dirt;if(!P)return;n=Math.min(n,S.tier?n:Math.ceil(n/2));for(let j=0;j<n;j++){const i=P.i=(P.i+1)%P.n,r=Math.random,k=K_[0],u=k===2?5:k===1?2.4:1.3;P.A[0].setXYZW(i,x+(r()-.5)*.5,z-S.Z0+r()*.15,-y+(r()-.5)*.5,U.lT.value-r()*.05);P.A[1].setXYZW(i,vx*(.5+r()*.7)+(r()-.5)*u,(k===2?1.2+r()*3:k===0?.5+r()*.9:1.2+r()*2.6),-vy*(.5+r()*.7)+(r()-.5)*u,K_[2]*(.7+r()*.7));const w=.8+r()*.4;P.A[2].setXYZW(i,K_[1][0]*w,K_[1][1]*w,K_[1][2]*w,k+Math.min(.999,K_[3]*(.7+r()*.5)/10))}P.d=1};
/* v = speed or [vx,vy] in map metres; surf also names a kind: spark, water, leaf, wood, smoke */
Look.dust=(x,y,z,v=5,surf='dirt',n)=>{const a=S.yaw||0,s=Array.isArray(v)?Math.hypot(v[0],v[1]):Math.abs(v),vx=Array.isArray(v)?v[0]:-Math.sin(a)*v*.45,vy=Array.isArray(v)?v[1]:Math.cos(a)*v*.45,wet=U.lWet.value.x>.3;let k=surf;if(!KD[k]||k==='grass'||k==='dirt')k=surf==='grass'||surf==='median'?(Math.random()<.45?'grass':wet?'water':'dirt'):surf==='plaza'?'brick':surf==='lot'||surf==='walk'||surf==='street'||surf==='shoulder'?(wet?'water':'lot'):surf==='road'?(wet?'water':'smoke'):'dirt';burst(x,y,z+.12,vx,vy,k,n??Math.min(5,1+s*.12|0));if((surf==='grass'||surf==='median')&&Math.random()<.18)burst(x,y,z+.2,vx,vy,'leaf',1)};
Look.sparks=(x,y,z,vx=0,vy=0,n=8)=>burst(x,y,z,vx,vy,'spark',n);
/* ---------- tyre marks: a ring of quads that fade with age ---------- */
const skids=()=>{const n=S.tier===2?900:S.tier?560:260,g=new T.BufferGeometry,P=new T.BufferAttribute(new Float32Array(n*12),3),A=new T.BufferAttribute(new Float32Array(n*16),4),I=new Uint16Array(n*6);for(let i=0;i<n;i++){const v=i*4;I.set([v,v+1,v+2,v+1,v+3,v+2],i*6)}P.setUsage(T.DynamicDrawUsage);A.setUsage(T.DynamicDrawUsage);g.setAttribute('position',P);g.setAttribute('iA',A);g.setIndex(new T.BufferAttribute(I,1));A.array.fill(-999);const m=new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec4 iA;varying vec4 vS;varying float vF;uniform float lT;uniform vec4 lFog;void main(){vS=iA;vec4 v=viewMatrix*vec4(position,1.);vF=exp(-length(v.xyz)*lFog.x*1.5)*(1.-smoothstep(35.,70.,lT-iA.w))*step(iA.w,lT+.5);gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec4 vS;varying float vF;uniform sampler2D lTex;uniform float lNight;void main(){float e=1.-smoothstep(.55,1.,abs(vS.x));float n=texture2D(lTex,vec2(vS.x*.12,vS.y*.9)).r;float s=floor(vS.z),a=fract(vS.z)*1.02*e*(.45+.75*n)*vF;vec3 c=s<.5?vec3(.018):s<1.5?vec3(.10,.07,.04):vec3(.10,.085,.07);gl_FragColor=vec4(c*mix(1.,.4,lNight),a);
 #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,side:2});const x=new T.Mesh(g,m);x.frustumCulled=false;x.renderOrder=-1;return S.sk={x,P,A,n,i:0,L:null,d:0,lo:1e9,hi:0}};
/* x y z = middle of the car on the ground, both rear tyres are drawn */
Look.skid=(x,y,z,yaw,amount=1,surf='road')=>{const K_=S.sk;if(!K_)return;const c=Math.cos(yaw),s=Math.sin(yaw),t=U.lT.value,bx=x+s*1.42,by=y-c*1.42,soft=surf==='grass'||surf==='median'||surf==='dirt'?1:surf==='walk'||surf==='plaza'?2:0,Z=z-S.Z0+.035,N=[];for(const q of[-.78,.78])N.push([bx+c*q,by+s*q]);const L=K_.L;K_.L={N,Z,t,u:(L?.u||0)+(L?Math.hypot(N[0][0]-L.N[0][0],N[0][1]-L.N[0][1]):0),a:amount};if(!L||t-L.t>.35||Math.hypot(N[0][0]-L.N[0][0],N[0][1]-L.N[0][1])>6)return;const d=Math.hypot(N[0][0]-L.N[0][0],N[0][1]-L.N[0][1]);if(d<.12){K_.L=L;return}
 const nx=c*.115,ny=s*.115,w=1;for(let q=0;q<2;q++){const i=K_.i=(K_.i+1)%K_.n,a=L.N[q],b=N[q],v=i*4,hx=(b[0]-a[0])/d,hy=(b[1]-a[1])/d,sx=hy*.115,sy=-hx*.115,V=[[a,L.Z,-1,L.u,L.a],[a,L.Z,1,L.u,L.a],[b,Z,-1,K_.L.u,amount],[b,Z,1,K_.L.u,amount]];V.forEach(([p,h,e,u,m],j)=>{K_.P.setXYZ(v+j,p[0]+sx*e,h,-(p[1]+sy*e));K_.A.setXYZW(v+j,e,u%512,soft+cl(m*(soft?.55:.72),0,.95),t)});K_.lo=Math.min(K_.lo,i);K_.hi=Math.max(K_.hi,i)}K_.d=1};
/* per frame: flush buffers, move wreckage. D (optional) is Drive's state: marks, dust and sparks by themselves */
let fxT=0;const play=dt=>{debris(dt);const P=S.pt;if(P?.d){P.d=0;for(const a of P.A)a.needsUpdate=true}const K_=S.sk;if(K_?.d){K_.d=0;for(const[a,m]of[[K_.P,3],[K_.A,4]]){a.clearUpdateRanges();a.addUpdateRange(K_.lo*4*m,(K_.hi-K_.lo+1)*4*m);a.needsUpdate=true}K_.lo=1e9;K_.hi=0}};
/* ---------- camera for a car that goes anywhere ---------- */
const KC={rev:0,rt:0,bm:1,dk:0,dip:0,dv:0,air:0,lat:0,wide:0,n:0,want:1,top:99},DS=[.25,.42,.58,.75,.9,1];
/* how much of the boom is free: buildings and walls stop it, posts and trees are faded instead */
const boom=(p,ex,ey,ez)=>{const x=p[0],y=-p[2],z=p[1]+S.Z0+1.1,cx=ex,cy=-ez,cz=ey+S.Z0,mx=(x+cx)/2,my=(y+cy)/2;let f=1;for(const Q of[root.City?.solids?.(mx,my,12),Look.solids(mx,my,12)])if(Q)for(const o of Q){if(o.k==='c')continue;const top=o.k==='poly'?o.z0+o.h:o.z+o.h,A=o.k==='poly'?o.p:null,n=A?A.length:4;if(!A&&o.h<1.2)continue;for(let i=0;i<n;i+=2){const ax=A?A[i]:o.x0,ay=A?A[i+1]:o.y0,bx=A?A[(i+2)%n]:o.x1,by=A?A[(i+3)%n]:o.y1,dx=cx-x,dy=cy-y,ux=bx-ax,uy=by-ay,D=dx*uy-dy*ux;if(Math.abs(D)<1e-6)continue;const t=((ax-x)*uy-(ay-y)*ux)/D,u=((ax-x)*dy-(ay-y)*dx)/D;if(t>0&&t<f&&u>-.02&&u<1.02&&mix(z,cz,t)<top)f=t;if(!A)break}}
 KC.top=99;const d=query(index(),cx,cy,16,q=>q[2]>p[1]+3&&q[2]-1.9<ey+.6&&Math.abs(lat(q,cx,cy))<q[6]+3.4&&Math.abs(alo(q,cx,cy))<7);if(d)KC.top=d[2]-2.4;return f};
Look.camera=({cam=S.cam,p,v=0,a=0,mode=0,dt=.016,road=0,yaw=road,steer=0,ox=0,oy=0,fov=58,base=[9.4,3.5,11,.75,0],rough=0,busy=1,slip,air=0,reverse=false,off=false,snap=0})=>{const fin=x=>Number.isFinite(x)?x:0;ox=fin(ox);oy=fin(oy);slip=slip===undefined?slip:fin(slip);a=fin(a);v=fin(v);steer=fin(steer);road=fin(road);yaw=fin(yaw);dt=Math.min(fin(dt),.12);/* one bad number must never blank the picture for good */if(!Number.isFinite(K.y+K.b+K.h+K.lx+K.r+K.kick[0]+K.kick[1]+K.kick[2]+KC.wide+KC.dip+KC.dv+KC.bm+KC.dk+KC.rev)||!Number.isFinite(cam.fov)){Object.assign(KC,{rev:0,rt:0,bm:1,dk:0,dip:0,dv:0,air:0,wide:0,want:1,top:99});K.y=null;K.b=K.h=K.lx=K.r=0;K.kick[0]=K.kick[1]=K.kick[2]=0;cam.fov=fov;cam.updateProjectionMatrix()}const[B,H,A,Q,F]=base,sp=Math.abs(v),z=Math.min(1.35,sp/36),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),ea=r=>1-Math.exp(-dt*r),free=slip!==undefined,lt=slip||0;
 KC.rt=reverse?KC.rt+dt:0;const rv=KC.rt>1?1:0;KC.rev+=(rv-KC.rev)*ea(3.2);if(KC.rev<.002)KC.rev=0;
 if(K.y===null||snap||!free&&Math.abs(wrap(road-K.y))>1.3){K.y=road;K.b=K.r=0;KC.bm=1;KC.rev=0}
 /* behind the car, a little toward where it really goes; lazier when fast or sliding */const tg=road-(free?Math.atan2(lt,Math.max(6,sp))*.22:0);K.y+=wrap(tg-K.y)*ea(free?mix(4.6,3.1,Math.min(1,z))*(1-.35*Math.min(1,Math.abs(lt)/7)):4.2);
 KC.wide+=((free?Math.min(1,Math.abs(lt)/8)*.9+(off?.5:0)+(air>0?.9:0):0)-KC.wide)*ea(2.5);K.b+=((mode===0?1.5:.8)*z*z*.9+cl(a/5,-1,1)*.62-K.b)*ea(3);K.h+=(-.30*z-K.h)*ea(2);K.lx+=((free?0:wrap(yaw-road)*.55)-K.lx)*ea(5);K.r+=((S.calm?0:cl(-steer*.35*z-wrap(yaw-road)*.12+(free?lt*.0045:0),-.045,.045))-K.r)*ea(4);for(let i=0;i<3;i++)K.kick[i]*=Math.exp(-dt*(i===2?9:5));
 /* landing: a damped spring */if(KC.air>.12&&!air)KC.dv-=Math.min(3.2,1+KC.air*3.2)*(S.calm?.3:1);KC.air=air?KC.air+dt:0;for(let i=0;i<3;i++){KC.dv+=(-KC.dip*95-KC.dv*13)*dt/3;KC.dip+=KC.dv*dt/3}
 const y=K.y+K.lx*.6+ox+KC.rev*PI,fx=-Math.sin(y),fz=-Math.cos(y),rx=Math.cos(y),rz=-Math.sin(y),t=S.t,am=S.calm?0:busy*(.0035+.010*z*z*(mode===2?.55:1)+Math.min(1,rough)*.030*Math.min(1,sp/9)),n=(k,o)=>Math.sin(t*k+o)*.6+Math.sin(t*k*1.73+o*2.1)*.4,jx=n(31,0)*am+(K.kick[1]*.35*Math.cos(t*38)),jy=n(43,2)*am*1.25+K.kick[0]*.22*Math.sin(t*46)+KC.dip*.55;let cutw=0;
 if(mode===3){cam.up.set(-Math.sin(K.y),0,-Math.cos(K.y));const q=[p[0]-Math.sin(K.y)*A,p[2]-Math.cos(K.y)*A];cam.position.set(q[0],p[1]+H,q[1]);cam.lookAt(q[0],p[1],q[1])}
 else if(mode===2){const y2=yaw+ox+KC.rev*PI,gx=-Math.sin(y2),gz=-Math.cos(y2);cam.up.set(0,1,0);cam.position.set(p[0]+gx*.75+rx*jx*.4,p[1]+H+jy*.5,p[2]+gz*.75+rz*jx*.4);cam.lookAt(p[0]+gx*A,p[1]+Q+oy*8,p[2]+gz*A);cam.rotateZ(K.r*.5)}
 else{const b=B+K.b+KC.wide+K.kick[0]*.5,e=cl(oy,-.12,1.1),ce=Math.cos(e),h=H+K.h+KC.wide*.25,ah=A*(1-Math.min(1,Math.abs(ox)))+z*4;let cy=p[1]+Math.max(.7,h+Math.sin(e)*b);if(free||mode===1){if(KC.n++%3===0)KC.want=cl(boom(p,p[0]-fx*b*ce,cy,p[2]-fz*b*ce)-.09,.22,1);KC.bm+=(KC.want-KC.bm)*ea(KC.want<KC.bm?16:1.8);if(snap)KC.bm=KC.want}
  const m=KC.bm,bb=b*m;cy=mix(p[1]+1.9,cy,Math.pow(m,.7))+(1-m)*.8;KC.dk+=((KC.top<cy?cy-KC.top:0)-KC.dk)*ea(7);cy=Math.max(p[1]+1.0,cy-KC.dk);cam.up.set(0,1,0);cam.position.set(p[0]-fx*bb*ce+rx*jx,cy+jy,p[2]-fz*bb*ce+rz*jx);cam.lookAt(p[0]+fx*ah*mix(.5,1,m)+rx*jx*.4,p[1]+Q+jy*.5,p[2]+fz*ah*mix(.5,1,m)+rz*jx*.4);cam.rotateZ(K.r+K.kick[1]*.03);cutw=1}
 U.lCut.value.set(p[0],p[1]+.9,p[2],cutw);
 const fv=fov+F+(S.calm||mode===3?0:11*Math.min(1.2,z*z)+KC.wide*2+K.kick[2]*3);if(Math.abs(fv-cam.fov)>.03){cam.fov+=(fv-cam.fov)*ea(5);cam.updateProjectionMatrix()}cam.updateMatrixWorld()};
/* ---------- sky ---------- */
const skyMat=()=>once('skyM',()=>new T.ShaderMaterial({uniforms:{...U,lCl:{value:new T.Vector4(.4,.2,0,0)},lClC:{value:V3(1,1,1)},lClS:{value:V3(.5,.55,.65)},lFl:{value:0},lDk:{value:1}},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:HEAD+`varying vec3 vD;uniform vec4 lCl;uniform vec3 lClC,lClS;uniform float lFl;uniform sampler2D lNoise;
 float cd(vec2 u,float w){vec4 a=texture2D(lNoise,u),b=texture2D(lNoise,u*3.1+.37);return mix(a.r*.72+b.r*.28,a.b*.7+b.b*.3,w);}
 void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=lookSky(d);if(y<0.)c=mix(c,lHz*.55,smoothstep(0.,-.35,y));float m=max(dot(d,lSun),0.),day=1.-lNight;
 c+=lSunC*day*(.075*pow(m,5.)+.16*pow(m,48.)+.30*pow(m,520.))*(1.-lCl.w);
 if(lNight>.5&&y>0.){vec2 q=vec2(atan(d.x,d.z)*95.,asin(y)*95.),i=floor(q);vec4 r=texture2D(lNoise,(i+.5)/256.);float s=smoothstep(.945,1.,r.a)*(1.-lCl.w);vec2 o=fract(q)-.5-(vec2(r.r,r.g)-.5)*.7;s*=1.-smoothstep(.0,.0+.17,length(o*vec2(cos(asin(y)),1.)));c+=s*vec3(.55,.62,.8)*smoothstep(.02,.45,y);}
 if(y>.004){vec2 p=d.xz/(y+.09)*.115+lCl.xy*.01*lT+.3;float w=lCl.z<.45?1.-smoothstep(.25,.45,lCl.z)*.7:.3*(1.-lCl.z);float n=cd(p,w),t=mix(.70,.30,lCl.z),a=smoothstep(t,t+mix(.26,.20,lCl.z),n);
  float n2=cd(p+normalize(lSun.xz+1e-4)*.022,w);float li=clamp(.55+(n-n2)*3.4,0.,1.);vec3 k=mix(lClS,lClC,li*mix(1.,.55,smoothstep(.5,.9,n)));k+=lSunC*day*.35*pow(m,9.)*(1.-a*.7)*(1.-lCl.w);k+=vec3(1.,.66,.44)*lCity.z*.55;k=mix(lookHz(d),k,smoothstep(.0,.20,y));
  c=mix(c,k,a*smoothstep(.004,.10,y)*mix(.86,1.,lCl.z));c=mix(c,mix(lClS,lClC,.25+.35*n)*mix(.8,1.1,y),lCl.w*smoothstep(-.05,.12,y)*.92);}
 float disc=smoothstep(.99988,.99996,m);if(lNight<.5)c+=lSunC*disc*14.*(1.-lCl.w);else{float q=smoothstep(.99985,.9999,m);c+=vec3(.75,.80,.9)*q*(1.-lCl.w)+vec3(.05,.06,.09)*pow(m,60.)*(1.-lCl.w);}
 c+=lFl*vec3(.55,.62,.85)*(.35+.65*texture2D(lNoise,d.xz*.3+.5).r);
 float f=lFog.w>.99?0.:0.;float fz=1.-exp(-pow(9000.*lFog.x*.08,1.2));c=mix(c,lookHz(d),clamp(lWet.w,0.,1.)*exp(-max(y,0.)*2.2*(1.-lWet.w*.75)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,depthWrite:false,side:1,fog:false}));
/* ---------- light and air for the hour and the weather. All colours linear ---------- */
const AIR=[{top:[.085,.215,.50],mid:[.36,.50,.74],hz:[.60,.52,.60],hzS:[1.42,.82,.38],sun:[1,.68,.38],si:6.0,dir:[.875,.235,.42],hs:[.42,.58,1.02],hg:[.44,.34,.24],hi:1.38,clC:[1.50,.94,.62],clS:[.44,.42,.52],ex:1.02,city:0},
 {top:[.032,.115,.36],mid:[.155,.36,.70],hz:[.50,.64,.79],hzS:[.72,.79,.86],sun:[1,.93,.80],si:5.9,dir:[.42,.60,.68],hs:[.52,.72,1.05],hg:[.48,.42,.31],hi:1.22,clC:[1.15,1.14,1.12],clS:[.52,.60,.70],ex:1.0,city:0},
 {top:[.0045,.0075,.021],mid:[.011,.015,.034],hz:[.034,.034,.050],hzS:[.036,.036,.052],sun:[.60,.72,1],si:.20,dir:[-.40,.62,-.35],hs:[.20,.25,.42],hg:[.17,.15,.14],hi:.60,clC:[.050,.050,.065],clS:[.016,.018,.028],ex:1.32,city:.085}];
const lum=a=>a[0]*.21+a[1]*.71+a[2]*.08,L3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),sv=(u,a,k=1)=>u.value.set(a[0]*k,a[1]*k,a[2]*k);
/* shadows are switched by a uniform, never by a new shader */
const shade=()=>{const on=S.when!==2&&S.sunK>.12&&S.tier>0;S.shOn=on;S.sun.shadow.radius=on?1.4:0;S.R.shadowMap.autoUpdate=on};
const air=()=>{const A=AIR[S.when],W=S.W||{},k=W.kind||'clear',cv=cl(W.cloud??.25),ov=sst(.58,.95,cv),dk=k==='storm'?.42:mix(1,.72,ov),gr=a=>{const l=lum(a);return[l*.97,l*1.0,l*1.05]},fogA=cl(W.fog||0),rain=cl(W.rain||0),ice=cl(W.ice||0);
 const day=S.when!==2,base=day?[.50,.53,.57]:[.030,.031,.040],O=base.map((v,i)=>v*dk*(S.when===0?[1.02,.95,.92][i]:1));
 sv(U.lTop,L3(A.top,O.map(v=>v*.80),ov*.94));sv(U.lMid,L3(A.mid,O.map(v=>v*.95),ov*.94));let hz=L3(A.hz,O.map(v=>v*1.08),ov*.9),hs_=L3(A.hzS,O.map(v=>v*1.16),ov*.88);if(fogA){const f=day?(S.when?[.66,.69,.72]:[.72,.66,.62]):[.050,.047,.052];hz=L3(hz,f,fogA*.9);hs_=L3(hs_,f.map((v,i)=>v*[1.12,1.06,1][i]),fogA*.85)}sv(U.lHz,hz);sv(U.lHzS,hs_);
 const vis=Math.exp(mix(Math.log(mix(mix(4300,3000,ov),k==='storm'?640:1050,rain)),Math.log(66),Math.pow(fogA,.6)))*(ice?mix(1,.55,ice):1);U.lFog.value.set(1/vis,mix(1.22,1.05,Math.max(fogA,rain)),mix(.0035,.0006,Math.max(ov,fogA)),mix(.96,1,Math.max(fogA,rain,ov)));
 U.lWet.value.set(cl(W.wet||0),rain,ice,cl(Math.max(fogA*1.05,rain*.55)));S.sunK=(1-ov*.97)*(1-fogA*.9);sv(U.lSunC,A.sun,day?A.si*.36*S.sunK:0);U.lSun.value.set(...A.dir).normalize();U.lNight.value=day?0:1;U.lCity.value.z=1.15*A.city*(1+ov*.35+fogA*.3);
 const m=skyMat().uniforms;m.lCl.value.set(.25+(W.wind||.2),.12,Math.min(cv,.9),ov);sv(m.lClC,L3(A.clC,O.map(v=>v*1.25),ov*.9));sv(m.lClS,L3(A.clS,O.map(v=>v*.62),ov*.9));
 S.ex=A.ex*(day?mix(1,1.05,ov):1);if(S.R)S.R.toneMappingExposure=S.ex;
 if(S.sun){S.sun.color.setRGB(...L3(A.sun,[.8,.88,1],ov*.6));S.sunI=A.si*S.sunK;S.sun.intensity=S.sunI;const c=L3(A.hs,[.80,.86,.95],ov*.85),g=L3(A.hg,[.42,.42,.40],ov*.5);S.hemi.color.setRGB(...c);S.hemi.groundColor.setRGB(...g);S.hemiI=A.hi*mix(1,day?1.22:1.15,Math.max(ov,fogA))*(k==='storm'?.62:1);S.hemi.intensity=S.hemiI;S.sun.castShadow=day;shade()}
 if(S.scene?.fog){S.scene.fog.color.setRGB(...hz);S.scene.fog.near=vis*.1;S.scene.fog.far=vis*1.5}for(const l of S.lampSets)l.sync();if(S.rain){S.rain.visible=rain>.02||ice>.1;S.splash.visible=rain>.05&&S.tier>0}S.poolAt=null};
/* reflections: the same sky, ground below, lamp boxes at night */
const envMap=()=>{if(!S.R)return;S.pm??=new T.PMREMGenerator(S.R);const s=new T.Scene,sk=new T.Mesh(once('skyG',()=>new T.SphereGeometry(50,32,20)),skyMat());sk.frustumCulled=false;s.add(sk);const h=U.lHz.value,day=S.when!==2,add=(g,c,x,y,z,ry=0)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:2,fog:false,toneMapped:false}));m.material.userData.look=0;m.position.set(x,y,z);m.rotation.y=ry;s.add(m);return m};const wd=1-.5*U.lWet.value.x;add(new T.CircleGeometry(48,24).rotateX(-PI/2),day?new T.Color(.26*wd,.245*wd,.22*wd).lerp(new T.Color(h.x,h.y,h.z),.18):new T.Color(.035,.033,.032),0,-2.2,0);
 /* a low broken skyline so that car sides show a horizon line */for(let i=0;i<14;i++){const a=i/14*6.28;add(new T.PlaneGeometry(9+hs(i)*9,1.8+hs(i,2)*2.4),day?new T.Color(h.x*.34,h.y*.34,h.z*.33):new T.Color(.018,.018,.022),Math.sin(a)*40,-.6,Math.cos(a)*40,a+PI)}
 if(!day)for(let i=0;i<9;i++)add(new T.PlaneGeometry(1.3,.8).rotateX(PI/2),new T.Color(9,8.2,6.6),i%2?-6:6,7,-24+i*6);const t=S.pm.fromScene(s,.0,.1,100),o=S.envT;S.scene.environment=t.texture;S.envT=t;o?.dispose();s.traverse(m=>{if(m!==sk&&m.geometry){m.geometry.dispose();m.material.dispose()}});return t.texture};
/* ---------- falling water, sleet, splashes ---------- */
const fall=()=>{const n=S.tier===2?3400:S.tier?1700:700,g=QG(),a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([hs(i,1),hs(i,2),hs(i,3),hs(i,4)],i*4);g.setAttribute('iA',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;const m=new T.ShaderMaterial({uniforms:{...U,rV:{value:V3(0,-9,0)},rO:{value:V3()},rA:{value:1}},vertexShader:`varying vec2 vU;varying float vA;attribute vec4 iA;uniform vec3 rV,rO;uniform vec4 lWet;void main(){vec3 b=vec3(26.,15.,26.);vec3 q=mod(iA.xyz*b+rO,b)-b*.5;q.y+=1.;vec3 p=cameraPosition+q;vec3 v=rV;float L=length(v);vec3 d=v/max(L,.01);vec3 e=normalize(cross(d,normalize(q+1e-3)));float ic=step(lWet.y,.02);float len=mix(clamp(L*.026,.28,1.3),.07+L*.004,ic),w=mix(.0085,.018,ic)*(.6+.8*iA.w)*(1.+length(q)*.09);p+=d*position.y*len*.5+e*position.x*w;vU=position.xy;float D=length(q);vA=smoothstep(.8,3.,D)*(1.-smoothstep(9.,13.,D));vA*=step(iA.w,max(lWet.y*.85+.15,lWet.z*.6));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 vU;varying float vA;uniform vec3 lHz;uniform float rA,lNight;uniform vec4 lWet;void main(){float a=(1.-vU.y*vU.y)*(1.-abs(vU.x)*.7)*vA*mix(.46,.75,step(lWet.y,.02))*rA;gl_FragColor=vec4((lHz*1.25+.10)*mix(1.,2.2,lNight),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false,side:2});const r=new T.Mesh(g,m);r.frustumCulled=false;r.renderOrder=8;
 const n2=S.tier===2?420:180,h=QG(),b=new Float32Array(n2*4);for(let i=0;i<n2;i++)b.set([hs(i,5),hs(i,6),hs(i,7),hs(i,8)],i*4);h.setAttribute('iA',new T.InstancedBufferAttribute(b,4));h.instanceCount=n2;const m2=new T.ShaderMaterial({uniforms:{...U,sP:{value:V3()}},vertexShader:`varying vec2 vU;varying float vT;attribute vec4 iA;uniform vec3 sP;uniform float lT;uniform vec4 lWet;void main(){float t=lT*(2.6+iA.w)+iA.z*7.,k=floor(t);vT=fract(t);vec2 r=fract(iA.xy*vec2(1.,1.)+vec2(k*.754877,k*.56984));vec2 b=vec2(34.);vec2 q=mod(r*b-sP.xz,b)-b*.5;vec3 p=vec3(sP.x+q.x,sP.y+.05,sP.z+q.y);vU=position.xy;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);p+=R*position.x*(.04+.09*vT)+vec3(0.,(position.y*.5+.5)*(.025+.075*sin(vT*3.14)),0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(iA.w>lWet.y*1.1)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`varying vec2 vU;varying float vT;uniform vec3 lHz;uniform float lNight;void main(){vec2 q=vec2(vU.x,vU.y*.5+.5);float a=max(smoothstep(.22,.0,abs(length(vec2(q.x,(q.y-.22)*3.2))-.72)),.8*smoothstep(.16,0.,abs(q.x))*smoothstep(.9,.1,q.y)*step(.2,q.y))*(1.-vT)*.42;gl_FragColor=vec4((lHz+.12)*mix(1.,2.,lNight),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false});const s=new T.Mesh(h,m2);s.frustumCulled=false;s.renderOrder=2;return[r,s]};
/* drops on the glass, hood view only: 90 lens shaped sprites in front of the camera */
const glass=()=>{const n=90,g=QG(),a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([hs(i,11)*2-1,hs(i,12)*2-1,hs(i,13),hs(i,14)],i*4);g.setAttribute('iA',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;const m=new T.ShaderMaterial({uniforms:{...U,gS:{value:1}},vertexShader:`varying vec2 vU;varying float vA;attribute vec4 iA;uniform float lT,gS;uniform vec4 lWet;void main(){float t=lT*.55+iA.z*3.,k=fract(t);vU=position.xy;float wipe=abs(fract(lT*.62)*2.-1.)*2.6-1.3;vec2 p=iA.xy;p.x=fract(p.x*.5+.5+floor(t)*.618)*2.-1.;p.y+=k*k*.22*step(.6,iA.w);float s=(.010+.020*iA.w)*smoothstep(0.,.08,k);vA=(1.-smoothstep(.75,1.,k))*smoothstep(0.,.25,abs(p.x-wipe))*step(iA.z,lWet.y);gl_Position=vec4(p+position.xy*s*vec2(1./projectionMatrix[1][1]*projectionMatrix[0][0],1.15),0.,1.);}`,fragmentShader:`varying vec2 vU;varying float vA;uniform vec3 lHz,lTop;void main(){float r=length(vU);if(r>1.)discard;vec3 c=mix(lHz*1.2,lTop*.5+.02,smoothstep(-.7,.7,vU.y));gl_FragColor=vec4(c,vA*(.18+.5*smoothstep(.45,1.,r))*(1.-smoothstep(.9,1.,r)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false,depthTest:false});const x=new T.Mesh(g,m);x.frustumCulled=false;x.renderOrder=20;x.visible=false;return x};
/* ---------- set-up ---------- */
Look.init=o=>{Look.dispose();Object.assign(S,{R:o.renderer,scene:o.scene,cam:o.camera,when:o.when??1,tier:o.tier??1,W:o.W||{kind:'clear',cloud:.25},Z0:o.Z0??190,gyAt:o.gyAt||S.gyAt,calm:o.calm??S.calm,t:0,flash:0,next:6});S.wetV=wetV();const vk=S.when+'|'+S.wetV+(S.tier===2);if(S.m&&S.vk!==vk)for(const k in S.m)S.m[k].needsUpdate=true;S.vk=vk;const R=S.R,sc=S.scene;U.lTex.value=texRoad();U.lNoise.value=texNoise();
 R.toneMapping=T.CustomToneMapping;R.outputColorSpace=T.SRGBColorSpace;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.enabled=S.when!==2;S.warm=0;S.q=null;S.pend=null;S.hdr=S.tier===2;sc.fog=new T.Fog('#ffffff',100,3000);
 const sky=S.sky=new T.Mesh(once('skyG',()=>new T.SphereGeometry(50,32,20)),skyMat());sky.renderOrder=20;sky.frustumCulled=false;const h=S.hemi=new T.HemisphereLight('#fff','#888',1),s=S.sun=new T.DirectionalLight('#fff',1);s.shadow.mapSize.setScalar(S.tier===2?2048:1024);Object.assign(s.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:5,far:560});s.shadow.bias=-.0005;s.shadow.normalBias=.16;S.own=[sky,h,s,s.target,...([S.rain,S.splash]=fall()),S.glass=glass(),parts().x,skids().x];S.LI=null;S.AG=null;S.brk=null;sc.add(...S.own);air();S.env=envMap();U.lHP.value.w=0;
 root.Props?.night?.(S.when===2);return{sun:s,hemi:h,env:S.env,sky}};
Look.dispose=()=>{for(const d of S.deb||[])drop(d);if(S.deb)S.deb.length=0;S.pt=S.sk=null;solV++;if(S.R)S.R.shadowMap.autoUpdate=true;S.want=0;S.rt?.forEach(r=>r.dispose());S.rt=null;for(const o of S.own||[]){o.parent?.remove(o);if(o===S.rain||o===S.splash||o===S.glass||o===S.pt?.x||o===S.sk?.x){o.geometry.dispose();o.material.dispose()}o.shadow?.map?.dispose();if(o.shadow)o.shadow.map=null}S.own=null;for(const l of[...S.lampSets])l.free();S.groups.clear();S.envT?.dispose();S.envT=null;S.prt?.dispose();S.prt=null;S.poolAt=null;U.lMap.value=black;S.pm?.dispose();S.pm=null;S.scene=null};
const wetV=()=>{const w=S.W||{};return!!((w.wet||0)>.02||(w.rain||0)>.02||(w.ice||0)>.02)},redo=f=>S.scene.traverse(o=>{for(const m of[].concat(o.material||[]))if(m&&!m.isShaderMaterial&&(!f||f(m)))m.needsUpdate=true});
Look.setWeather=W=>{S.W=W;if(!S.scene)return;const w=wetV();if(w!==S.wetV){S.wetV=w;redo(m=>m.userData.wetv)}air();S.env=envMap()};
Look.setTier=t=>{if(t===S.tier)return;const hi=t===2||S.tier===2;S.tier=t;if(!S.scene)return;if(hi)redo(m=>m.userData.wetv);if(t===2&&!S.hdr)S.want=1;shade();const n=t===2?2048:1024;if(S.sun.shadow.mapSize.x!==n){S.sun.shadow.mapSize.setScalar(n);S.sun.shadow.map?.dispose();S.sun.shadow.map=null}S.rain.geometry.instanceCount=Math.min(S.rain.geometry.attributes.iA.count,t===2?3400:t?1700:700);S.splash.visible=t>0&&U.lWet.value.y>.05;};
/* direction to downtown for the sky glow, optional: Look.city(dx,dy) east, north */
Look.city=(x,y)=>{const l=Math.hypot(x,y)||1;U.lCity.value.x=x/l;U.lCity.value.y=-y/l};
/* ---------- per frame ---------- */
const tv=V3(),tr=V3(),tu=V3();let fr=0;
Look.frame=({dt=.016,p,yaw=0,v=0,view=0,head=1})=>{if(!S.scene)return;const c=S.cam;S.t+=dt;U.lT.value=S.t%2000;S.P=p;S.yaw=yaw;U.lMapB.value.w=p[1];const fx=-Math.sin(yaw),fz=-Math.cos(yaw);S.v=v;
 /* sun box ahead of the car, moved in whole texels */
 if(S.shOn){const s=S.sun,q=view===3?95:80,A=view===3?0:52,d=tv.copy(U.lSun.value);if(s.shadow.camera.right!==q){Object.assign(s.shadow.camera,{left:-q,right:q,top:q,bottom:-q});s.shadow.camera.updateProjectionMatrix()}tr.set(d.z,0,-d.x).normalize();tu.crossVectors(d,tr);const x=p[0]+fx*A,z=p[2]+fz*A,k=2*q/s.shadow.mapSize.x;s.shadow.normalBias=.06+1.3*k;s.shadow.bias=S.when===0?-.0008:-.0005;let a=tr.x*x+tr.z*z,b=tu.x*x+tu.y*p[1]+tu.z*z,e=d.x*x+d.y*p[1]+d.z*z;a=Math.round(a/k)*k;b=Math.round(b/k)*k;s.target.position.set(tr.x*a+tu.x*b+d.x*e,tu.y*b+d.y*e,tr.z*a+tu.z*b+d.z*e);s.position.copy(s.target.position).addScaledVector(d,280);s.target.updateMatrixWorld()}
 U.lHP.value.set(p[0]+fx*2.2,p[1]+.68,p[2]+fz*2.2,S.when===2&&head?5.4*head:0);U.lHD.value.set(fx,-.012,fz).normalize();
 /* weather */
 const w=U.lWet.value;if(S.rain.visible){const m=S.rain.material.uniforms,ice=w.y<.02,wx=(S.W?.wind||.2)*7,vy=ice?-5.5:-9.5;const V=m.rV.value.set(wx*.8-fx*v*.62,vy,wx*.4-fz*v*.62),O=m.rO.value;S.ro??=V3();S.lc??=c.position.clone();S.ro.x+=wx*.8*dt;S.ro.y+=vy*dt;S.ro.z+=wx*.4*dt;O.set(S.ro.x-c.position.x,S.ro.y-c.position.y,S.ro.z-c.position.z);O.x%=26;O.y%=15;O.z%=26;S.splash.material.uniforms.sP.value.set(p[0]+fx*12,p[1],p[2]+fz*12)}
 S.glass.visible=view===2&&w.y>.05;
 if(S.W?.kind==='storm'){S.next-=dt;if(S.next<0){S.next=5+Math.random()*11;S.flash=S.calm?.10:.55;S.onflash?.()}}if(S.flash>.002){S.flash*=Math.exp(-dt*(S.calm?1.2:3.2));const f=S.flash;skyMat().uniforms.lFl.value=f*(S.when===2?.35:.55);S.hemi.intensity=S.hemiI*(1+f*(S.when===2?5:1.1))}else if(S.flash){S.flash=0;skyMat().uniforms.lFl.value=0;S.hemi.intensity=S.hemiI}
 if(fr++%7===0)for(const g of S.groups){if(fr>9&&!g.parent&&g.userData.lod){S.groups.delete(g);g.userData.dispose?.();continue}if(g.userData.lod)for(const[o,d]of g.userData.lod){const q=o.position;o.visible=(q.x-p[0])**2+(q.z-p[2])**2<d*d*(S.tier===2?1.5:1)&&((q.x-p[0])*fx+(q.z-p[2])*fz>-45||view===3)}}
 play(dt);pools()};
Look.onLightning=f=>S.onflash=f;
/* ---------- chase camera feel. Look.camera({cam,p,v,a,mode,dt,road,yaw,steer,ox,oy,fov,base}) ----------
   road = heading of the road ~v*.25 s ahead, yaw = heading of the car, ox oy = look-around by the user, base = [back,height,ahead,look height,fov add] */
const K={y:null,b:0,f:0,h:0,r:0,kick:[0,0,0],sh:0,lx:0};Look.cam=K;
Look.kick=(k=1,side=0)=>{if(S.calm)k*=.2;K.kick[0]=k;K.kick[1]=side*k;K.kick[2]=k};
/* ---------- final image ---------- */
const FS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',pass=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:FS,fragmentShader:'varying vec2 vUv;\n'+fs,depthTest:false,depthWrite:false,toneMapped:true});
const post=()=>{const R=S.R,g=R.getContext();if(S.nopost)return null;if(S.rt)return S.rt;if(!R.extensions.has('EXT_color_buffer_float')&&!R.extensions.has('EXT_color_buffer_half_float')){S.nopost=1;return null}const o={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};S.rt=[new T.WebGLRenderTarget(4,4,{...o,depthBuffer:true,samples:4})];for(let i=0;i<5;i++)S.rt.push(new T.WebGLRenderTarget(2,2,o));
 S.pp??=(()=>{const sc=new T.Scene,m=new T.Mesh(new T.PlaneGeometry(2,2));m.frustumCulled=false;sc.add(m);return{sc,m,c:new T.Camera,
  dn:pass(`uniform sampler2D t;uniform vec2 px;uniform float th;vec3 ok(vec3 c){return vec3(c.r>0.&&c.r<9e4?c.r:0.,c.g>0.&&c.g<9e4?c.g:0.,c.b>0.&&c.b<9e4?c.b:0.);}void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.);vec3 q=min(ok(texture2D(t,vUv+o*px).rgb),vec3(24.));if(th>0.){float l=max(q.r,max(q.g,q.b));q*=max(l-th,0.)/max(l,1e-3);q/=1.+.12*max(q.r,max(q.g,q.b));}c+=q;}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new T.Vector2},th:{value:0}}),
  up:(()=>{const m=pass(`uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,vUv).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.);c+=texture2D(t,vUv+o*px).rgb*.125;c+=texture2D(t,vUv+(i<2?vec2(o.x,0.):vec2(0.,o.x))*px*1.4).rgb*.0625;}gl_FragColor=vec4(c*k,1.);}`,{t:{value:null},px:{value:new T.Vector2},k:{value:1}});m.blending=T.AdditiveBlending;m.transparent=true;return m})(),
  fin:pass(`uniform sampler2D t,b;uniform vec4 k;uniform vec2 as;vec3 ok(vec3 c){return vec3(c.r>0.&&c.r<9e4?c.r:0.,c.g>0.&&c.g<9e4?c.g:0.,c.b>0.&&c.b<9e4?c.b:0.);}void main(){vec2 q=vUv-vec2(.5,.56);float r=length(q*as);vec3 c=ok(texture2D(t,vUv).rgb);float w=k.y*smoothstep(.34,.95,r);if(w>.002){for(int i=1;i<6;i++)c+=ok(texture2D(t,vUv-q*w*float(i)*.2).rgb);c/=6.;}c+=texture2D(b,vUv).rgb*k.x;c*=1.-k.z*smoothstep(.35,1.15,length((vUv-.5)*vec2(1.15,1.)*1.5));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,{t:{value:null},b:{value:null},k:{value:new T.Vector4(.5,0,.25,0)},as:{value:new T.Vector2(1,1)}})}})();return S.rt};
/* shaders for states that are not on screen yet: started in the background, finished a few at a time. The float target of tier 2 stays in use when the tier drops, and a rise to tier 2 waits until its shaders are ready */
const comp=(L,cam)=>{const R=S.R,o=R.getRenderTarget();if((S.hdr||S.want)&&post())R.setRenderTarget(S.rt[0]);R.compile({traverse:f=>L.forEach(f),traverseVisible:()=>{}},cam,S.scene);R.setRenderTarget(o)};
const objs=vis=>{const m=new Set,L=[];S.scene[vis?'traverseVisible':'traverse'](o=>{const a=o.material;if(!a||m.has(a))return;m.add(a);L.push(o)});return L};
const warm=(scene,cam)=>{const R=S.R,q=S.q??=[];if(!S.warm){S.warm=1;q.length=0;S.pend=null;comp(objs(1),cam)}
 else if(S.warm<5&&++S.warm===5){const V=new Set(objs(1).map(o=>o.material)),own=Object.values(mats());for(const o of objs(0))if(!V.has(o.material))q.push(()=>comp([o],cam));
  for(const m of own){const o=objs(0).find(o=>o.material===m);if(o)for(const[w,t]of[[1,0],[0,1],[1,1]])q.push(()=>{const a=S.wetV,b=S.tier,h=b===2;S.wetV=w?!a:a;S.tier=t?(h?1:2):b;m.needsUpdate=true;comp([o],cam);S.wetV=a;S.tier=b;m.needsUpdate=true;comp([o],cam)})}q.push(()=>{S.pend=R.info.programs.slice()})}
 if(S.want===1){if(!post())S.want=0;else{S.want=2;for(const o of objs(0))q.push(()=>comp([o],cam));q.push(()=>{S.pend=R.info.programs.slice();S.want=3})}}
 else if(S.want===3&&!q.length&&!S.pend?.length){S.want=0;S.hdr=true}
 if(q.length)q.shift()();
 /* linking one ready program per frame */if(S.pend?.length){for(let i=S.pend.length;i--;){const p=S.pend[i];if(p.usedTimes<=0){S.pend.splice(i,1);continue}if(p.isReady&&!p.isReady())continue;S.pend.splice(i,1);const t=performance.now();p.getUniforms();p.getAttributes();if(performance.now()-t>1)break}}};
Look.render=(scene=S.scene,cam=S.cam)=>{const R=S.R,sz=R.getDrawingBufferSize(S.vz??=new T.Vector2);warm(scene,cam);const rt=S.hdr&&S.usePost!==0?post():null,full=S.tier===2;if(!rt){R.setRenderTarget(null);R.render(scene,cam);return}
 try{const w=sz.x,h=sz.y;if(rt[0].width!==w||rt[0].height!==h){rt[0].setSize(w,h);for(let i=1;i<6;i++)rt[i].setSize(Math.max(2,w>>i),Math.max(2,h>>i))}R.setRenderTarget(rt[0]);R.render(scene,cam);const ar=R.autoClear,sa=R.shadowMap.autoUpdate,inf=R.info.autoReset;R.shadowMap.autoUpdate=false;R.autoClear=false;const{sc,m,c,dn,up,fin}=S.pp;if(full){
  m.material=dn;for(let i=1;i<6;i++){dn.uniforms.t.value=rt[i-1].texture;dn.uniforms.px.value.set(.5/rt[i-1].width*(i>1?2:1),.5/rt[i-1].height*(i>1?2:1));dn.uniforms.th.value=i===1?(S.when===2?.62:1.55):0;R.setRenderTarget(rt[i]);R.render(sc,c)}
  m.material=up;for(let i=5;i>1;i--){up.uniforms.t.value=rt[i].texture;up.uniforms.px.value.set(1/rt[i].width,1/rt[i].height);up.uniforms.k.value=.85;R.setRenderTarget(rt[i-1]);R.render(sc,c)}}
  const z=(S.v||0)/36;fin.uniforms.t.value=rt[0].texture;fin.uniforms.b.value=rt[1].texture;fin.uniforms.k.value.set(!full?0:S.when===2?.34:.16,S.calm||!full?0:Math.max(0,z*z-.35)*.030,.22,0);fin.uniforms.as.value.set(Math.min(1.6,w/h),1);m.material=fin;R.setRenderTarget(null);R.render(sc,c);R.autoClear=ar;R.shadowMap.autoUpdate=sa}
 catch(e){console.warn('post off',e);S.nopost=1;R.setRenderTarget(null);R.render(scene,cam)}};
Look.state=S;Look.roles=roles;root.Look=Look;
})(typeof window!=='undefined'?window:globalThis);
