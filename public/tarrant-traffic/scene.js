/* Scene: stylised story scenes and one-thumb games for Tarrant Traffic. Global: Scene. Built from v7/scene/*.js */
(()=>{'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const rng=s=>{let a=0;for(const c of String(s))a=Math.imul(a^c.charCodeAt(0),2654435761)>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const pickOf=(r,a)=>a[Math.floor(r()*a.length)],shuffle=(r,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const reduced=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const coarse=()=>!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
function h(tag,at,...kids){const e=document.createElement(tag);if(at)for(const k in at){const v=at[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else e.setAttribute(k,v===true?'':v)}for(const k of kids.flat())if(k!=null&&k!==false)e.append(k.nodeType?k:String(k));return e}
const CSS=`
.sc-root{position:fixed;inset:0;z-index:1000;overflow:hidden;background:#111315;color:#f6f4ec;font:16px/1.4 Overpass,"Helvetica Neue",Arial,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;animation:sc-in .35s ease-out}
.sc-root *{box-sizing:border-box;margin:0;padding:0}
@keyframes sc-in{from{opacity:0}}@keyframes sc-up{from{opacity:0;transform:translateY(8px)}}
.sc-bg{position:absolute;inset:0;width:100%;height:100%;display:block}
.sc-head{position:absolute;top:calc(10px + env(safe-area-inset-top));left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));display:flex;justify-content:space-between;align-items:flex-start;gap:10px;pointer-events:none}
.sc-sign{background:#00664a;border:2px solid #fff;border-radius:9px;box-shadow:0 0 0 2px #00664a;padding:5px 12px;font-weight:800;line-height:1.15;max-width:70%}
.sc-sign small{display:block;font-weight:600;font-size:13px;opacity:.85}
.sc-root button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation}
.sc-root button:focus-visible,.sc-root input:focus-visible,.sc-root select:focus-visible{outline:3px solid #ffc629;outline-offset:2px}
.sc-head button{pointer-events:auto;background:#17191bcc;border-radius:10px;min-width:44px;min-height:44px;font-weight:800;font-size:13px;padding:0 12px;margin-left:auto}
.sc-panel{position:absolute;left:50%;transform:translateX(-50%);bottom:0;width:min(720px,100%);max-height:66%;display:flex;flex-direction:column;background:#1d2023f4;border-top:3px solid #00664a;border-radius:18px 18px 0 0;box-shadow:0 -6px 30px #0008}
.sc-scroll{overflow:auto;touch-action:pan-y;overscroll-behavior:contain;padding:14px max(14px,env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:9px;min-height:0}
.sc-scroll>*{flex:none;animation:sc-up .25s ease-out}
@media (min-width:860px) and (min-height:521px){.sc-panel{bottom:22px;border-radius:16px;border:1px solid #ffffff22;border-top:3px solid #00664a}}
@media (max-height:520px) and (orientation:landscape){.sc-panel{left:auto;transform:none;right:0;top:0;bottom:0;width:min(52%,460px);max-height:none;border-radius:0;border-top:0;border-left:3px solid #00664a}.sc-scroll{padding-top:62px;justify-content:safe center;height:100%}.sc-scroll{font-size:15px}.sc-head{right:auto;width:46%}.sc-menubtn{position:fixed;right:max(10px,env(safe-area-inset-right));top:8px}}
.sc-who{align-self:flex-start;background:#00664a;border-radius:6px;padding:1px 10px;font-weight:800;font-size:14px}
.sc-line{font-size:clamp(18px,4.6vw,21px);line-height:1.35;min-height:2.7em;text-wrap:pretty}
.sc-line i{color:#0000;font-style:normal}
.sc-dim{color:#b9bab4;font-size:14px;line-height:1.3}
.sc-h{font-weight:800;font-size:20px;line-height:1.15;text-wrap:balance}
.sc-root button.sc-btn{display:block;width:100%;text-align:left;background:#2f353a;border-radius:12px;padding:9px 14px;min-height:48px;font-weight:600;line-height:1.25;border:2px solid transparent}
.sc-root button.sc-btn small{display:block;font-weight:400;font-size:13px;color:#c9cac4}
.sc-root button.sc-btn:hover{border-color:#ffffff55}
.sc-root button.sc-btn[aria-pressed=true]{background:#f6f4ec;color:#1c1d1f;border-color:#ffc629}
.sc-root button.sc-btn[aria-pressed=true] small{color:#44463f}
.sc-root button.sc-btn:disabled{opacity:.45;cursor:default}
.sc-root button.sc-yel small{color:#3d3200}
.sc-root button.sc-go{background:#00664a;border:2px solid #fff;text-align:center;font-weight:800;font-size:18px}
.sc-root button.sc-yel{background:#ffc629;color:#1c1d1f;text-align:center;font-weight:800}
.sc-row{display:flex;gap:8px}.sc-row>*{flex:1 1 0;min-width:0}
.sc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media (min-width:600px){.sc-wide{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}
.sc-root .sc-pad{touch-action:none;text-align:center;min-height:76px;font-size:18px;font-weight:800;background:#2f353a;border:2px solid #ffffff80;border-radius:16px}
.sc-root .sc-pad.on{background:#ffc629;color:#1c1d1f}
.sc-top{display:flex;justify-content:space-between;gap:10px;align-items:center;min-height:24px}
.sc-ring{width:40px;height:40px;flex:none}
.sc-bar{height:9px;border-radius:5px;background:#ffffff26;overflow:hidden}.sc-bar>i{display:block;height:100%;background:#ffc629;width:0}
.sc-meter{display:grid;grid-template-columns:82px 1fr;gap:8px;align-items:center;font-size:13px;font-weight:600}
.sc-card{background:#f6f4ec;color:#1c1d1f;border-radius:10px;padding:10px 13px;line-height:1.3}
.sc-card small{display:block;font-weight:800;font-size:12px;color:#00664a}
.sc-menu{position:absolute;inset:0;background:#0c0d0ee6;display:grid;place-content:center;gap:10px;padding:20px;grid-template-columns:min(320px,100%);z-index:5}
.sc-root .sc-menu button{text-align:center}
.sc-look{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;z-index:2}
.sc-root .sc-look:focus-visible{outline:3px solid #ffc629}
.sc-root .sc-toast{position:absolute;z-index:4;top:calc(66px + env(safe-area-inset-top));left:12px;width:min(420px,calc(100% - 24px));text-align:left;background:#f6f4ec;color:#1c1d1f;border-radius:12px;padding:10px 14px;box-shadow:0 8px 30px #000a;animation:sc-up .25s}
.sc-toast b{display:block;color:#00664a}.sc-toast span{display:block;line-height:1.35}.sc-toast small{display:block;font-size:12px;color:#55574f;margin-top:4px}
.sc-dek{font-style:italic;color:#55574f}.sc-map{width:100%;height:auto;display:block;border-radius:6px;margin:4px 0 14px;box-shadow:0 1px 6px #0005;transform:rotate(-.6deg)}
.sc-story .sc-stamp{display:inline-block;border:3px double #00664a;border-radius:8px;padding:6px 14px;font:800 20px Overpass,Arial,sans-serif;transform:rotate(-2deg);margin:4px 0 0}
.sc-stick{position:sticky;bottom:calc(-14px - env(safe-area-inset-bottom));padding:8px 0;background:#1d2023}
.sc-fence{background:#e9efe6;color:#1c1d1f;border-radius:12px;overflow:hidden;font:15px/1.35 Overpass,Arial,sans-serif;text-align:left}
.sc-fence *{margin:0}.sc-fence header{background:#35502f;color:#fff;padding:8px 12px;display:flex;justify-content:space-between;gap:8px;align-items:baseline}.sc-fence header span{font-size:12px;opacity:.85}
.sc-fence article{display:flex;gap:10px;padding:10px 12px;border-top:1px solid #c9d2c4}.sc-fence article>div{min-width:0}.sc-fence .sc-by{font-size:12px;color:#55574f}.sc-fence .sc-by b{color:#1c1d1f;font-size:14px}
.sc-face{flex:none;width:32px;height:32px;border-radius:50%;color:#fff;display:grid;place-items:center;font-style:normal;font-weight:800}.sc-face.sm{width:20px;height:20px;font-size:11px}
.sc-fence .sc-re{display:flex;gap:6px;margin-top:6px;font-size:14px}.sc-fence .sc-quiet{padding:12px}
.sc-head .sc-menubtn{margin-left:auto}
@media (min-width:1000px) and (min-height:521px){.sc-root:not(.sc-page):not(.sc-dark) .sc-panel{left:auto;transform:none;right:0;top:0;bottom:0;width:460px;max-height:none;border-radius:0;border:0;border-left:3px solid #00664a}.sc-root:not(.sc-page):not(.sc-dark) .sc-scroll{height:100%;justify-content:safe center;padding:64px 22px 22px}}
.sc-black{position:absolute;inset:0;background:#000;transition:opacity 1.6s;pointer-events:none}
.sc-root.sc-dark .sc-panel{background:#000;border:0;box-shadow:none;top:0;bottom:0;max-height:none;width:min(520px,100%);left:50%;transform:translateX(-50%)}
.sc-root.sc-dark .sc-scroll{margin:auto 0;width:100%;text-align:center}
.sc-root.sc-dark .sc-btn{text-align:center}
.sc-root.sc-page .sc-panel{top:calc(64px + env(safe-area-inset-top));bottom:0;max-height:none;width:min(680px,100%);left:50%;right:auto;transform:translateX(-50%);border-radius:14px 14px 0 0}
.sc-root.sc-page .sc-scroll{justify-content:flex-start;padding-top:14px;height:auto}
.sc-root.sc-page .sc-head{right:max(12px,env(safe-area-inset-right));width:auto}
.sc-story{background:#f6f4ec;color:#1c1d1f;border-radius:10px;padding:18px 18px 20px;font:17px/1.55 Georgia,"Times New Roman",serif;user-select:text;-webkit-user-select:text}
.sc-story h2{font:800 26px/1.1 Overpass,Arial,sans-serif;border-bottom:3px solid #00664a;padding-bottom:8px;margin-bottom:12px}
.sc-story p{margin-bottom:10px}.sc-story b{font:800 12px/1.3 Overpass,Arial,sans-serif;color:#00664a;display:block}
.sc-set{display:flex;flex-direction:column;gap:8px;font:15px/1.35 Overpass,Arial,sans-serif;color:#f6f4ec}
.sc-set h3{font-size:15px;color:#ffc629;margin-top:8px}
.sc-set label{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr) 3em;gap:8px;align-items:center;min-height:40px}
.sc-set input[type=range]{width:100%;accent-color:#ffc629;height:32px;margin:0}
.sc-set input[type=text],.sc-set select{width:100%;min-height:44px;background:#2f353a;color:#fff;border:0;border-radius:10px;padding:0 10px;font:inherit}
.sc-set output{text-align:right;font-variant-numeric:tabular-nums;color:#b9bab4}
.sc-set .sc-check{grid-template-columns:28px minmax(0,1fr)}.sc-set input[type=checkbox]{width:24px;height:24px;accent-color:#ffc629}
.sc-set .sc-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.sc-set .sc-seg button{min-height:44px;border-radius:10px;background:#2f353a;font-weight:800;border:0;color:inherit;font-family:inherit;cursor:pointer}
.sc-set .sc-seg button[aria-pressed=true]{background:#f6f4ec;color:#1c1d1f}
@media (prefers-reduced-motion:reduce){.sc-root,.sc-root *{animation:none!important;transition:none!important}}
`;
function css(){if(!document.getElementById('sc-css'))document.head.append(h('style',{id:'sc-css'},CSS))}
const fails={};let cur=null,queue=Promise.resolve();

/* one running scene: every listener, timer and frame goes through here so close() removes all of it */
function Ctx(desc){
 const C={desc,d:desc.data&&typeof desc.data==='object'?desc.data:{},picks:[],out:{},score:1,done:false,paused:false,t:0};
 C.found=new Set;C.spot=null;
 C.seed=String(C.d.seed??(desc.state&&desc.state.seed)??desc.title??desc.kind)+desc.kind;C.r=rng(C.seed);
 const offs=[],loops=new Set,waits=[];let raf=0,last=0,menu=null,keyFn=null;C.held={};
 C.on=(el,ev,fn,opt)=>{el.addEventListener(ev,fn,opt);offs.push(()=>el.removeEventListener(ev,fn,opt))};
 C.loop=fn=>{loops.add(fn);return()=>loops.delete(fn)};
 C.vib=()=>{try{navigator.vibrate&&navigator.vibrate(40)}catch{}};
 C.wait=s=>new Promise(res=>waits.push({s,res}));
 C.onKey=fn=>keyFn=fn;
 css();
 const bg=h('canvas',{class:'sc-bg','aria-hidden':'true'}),sign=h('div',{class:'sc-sign'}),mb=h('button',{class:'sc-menubtn','aria-label':'Scene menu'},'Menu'),
  head=h('div',{class:'sc-head'},sign,mb),body=h('div',{class:'sc-scroll','aria-live':'polite'}),panel=h('div',{class:'sc-panel'},body),
  root=h('div',{class:'sc-root',role:'dialog','aria-modal':'true','aria-label':desc.title||desc.kind},bg,panel,head);
 Object.assign(C,{root,body,panel,bg,g:bg.getContext('2d'),sign});
 const look=h('button',{class:'sc-look',type:'button'});look.hidden=true;look.onclick=()=>notice(C);root.insertBefore(look,head);
 function placeLook(W,H){const s=C.spot,st=s&&stage(W,H),show=!!s&&!C.found.has(s.id)&&!panel.hidden&&!root.classList.contains('sc-page')&&!root.classList.contains('sc-dark-off')&&s.x>10&&s.x<W-10&&s.y>40&&(root.classList.contains('sc-dark')?true:(s.y<st.y+st.h&&s.x<st.x+st.w));
  look.hidden=!show;if(show){look.style.left=s.x+'px';look.style.top=s.y+'px';look.setAttribute('aria-label','Look closer: '+s.name)}}
 const place=desc.place||C.d.place||'';
 C.title=(t,sub)=>{sign.replaceChildren(t||'',sub?h('small',null,sub):'');sign.hidden=!t};
 C.title(desc.title||'',typeof C.d.sub==='string'?C.d.sub:'');
 C.env=makeEnv(C,place);C.art=null;
 C.clear=()=>{body.replaceChildren();body.scrollTop=0};
 C.add=(...e)=>{body.append(...e.flat().filter(Boolean));return e[0]};
 C.btn=(label,fn,o={})=>h('button',{class:'sc-btn '+(o.cls||''),onclick:fn,disabled:o.disabled,'data-id':o.id,type:'button'},label,o.sub?h('small',null,o.sub):null);
 C.focus=()=>{if(!coarse()){const b=body.querySelector('button:not(:disabled),input');b&&b.focus({preventScroll:true})}};
 /* press-and-hold button; also follows the given keys */
 C.pad=(label,onDown,onUp,keys=[' ','Enter'])=>{const b=h('button',{class:'sc-pad',type:'button'},label);let on=false;
  const set=v=>{if(v===on)return;on=v;b.classList.toggle('on',v);v?onDown&&onDown():onUp&&onUp()};
  C.on(b,'pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}set(true)});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])C.on(b,ev,()=>set(false));
  C.on(b,'contextmenu',e=>e.preventDefault());C.on(window,'blur',()=>set(false));
  b.hold=(k,down)=>{if(keys.includes(k)){set(down);return true}return false};b.release=()=>set(false);return b};

 function focusables(){return[...(menu||body).querySelectorAll('button:not(:disabled),input,select')]}
 function nav(dir){const f=focusables();if(!f.length)return;let i=f.indexOf(document.activeElement);i=i<0?0:(i+dir+f.length)%f.length;f[i].focus()}
 function key(k,down,ev,pad){
  C.held[k]=down;
  if(k==='Escape'){if(down&&!(ev&&ev.repeat))toggleMenu();ev&&ev.preventDefault();return}
  if(!menu&&keyFn&&keyFn(k,down,ev)){ev&&ev.preventDefault();return}
  if(!down)return;
  if(k==='l'&&!menu){notice(C);return}
  const a=document.activeElement,form=a&&root.contains(a)&&/INPUT|SELECT/.test(a.tagName);
  if(k.startsWith('Arrow')){if(form&&(k==='ArrowLeft'||k==='ArrowRight')){if(pad&&a.type==='range'){a[k==='ArrowLeft'?'stepDown':'stepUp']();a.dispatchEvent(new Event('input'))}return}ev&&ev.preventDefault();nav(k==='ArrowUp'||k==='ArrowLeft'?-1:1)}
  else if(/^[1-9]$/.test(k)&&!form){const f=[...body.querySelectorAll('[data-n]')];f[k-1]&&f[k-1].click()}
  else if(k==='Enter'||k===' '){if(a&&root.contains(a)&&a!==document.body){if(pad)a.click()}else{ev&&ev.preventDefault();const f=body.querySelector('.sc-tap,.sc-go')||focusables()[0];f&&f.click()}}
 }
 const onkey=down=>ev=>{if(ev.metaKey||ev.ctrlKey||ev.altKey||/^F\d/.test(ev.key))return;ev.stopImmediatePropagation();
  if(ev.key==='Tab')return;if(down&&ev.repeat&&(ev.key===' '||ev.key==='Enter')){ev.preventDefault();return}
  const k=ev.key.length===1?ev.key.toLowerCase():ev.key;key(k,down,ev)};
 C.on(window,'keydown',onkey(true),true);C.on(window,'keyup',onkey(false),true);
 const padPrev={};
 function gamepad(){const p=navigator.getGamepads&&[...navigator.getGamepads()].find(x=>x);if(!p)return;
  const b=i=>!!(p.buttons[i]&&p.buttons[i].pressed),ax=p.axes[0]||0,ay=p.axes[1]||0;
  const now={' ':b(0),Escape:b(9)||b(1),ArrowUp:b(12)||ay<-.6,ArrowDown:b(13)||ay>.6,ArrowLeft:b(14)||ax<-.6,ArrowRight:b(15)||ax>.6,Shift:b(7)||b(2),l:b(3)};
  for(const k in now){if(padPrev[k]===undefined){padPrev[k]=now[k];continue}if(now[k]!==padPrev[k]){padPrev[k]=now[k];key(k,now[k],null,true)}}}

 function toggleMenu(){
  if(menu){menu.remove();menu=null;C.paused=false;C.focus();return}
  C.paused=true;for(const b of body.querySelectorAll('.sc-pad'))b.release&&b.release();
  const act=(label,fn,cls)=>C.btn(label,fn,{cls});
  menu=h('div',{class:'sc-menu'},
   act('Resume',toggleMenu,'sc-go'),
   desc.allowSkip!==false&&act(C.skipLabel||'Skip this scene',()=>C.finish({skipped:true})),
   act('Leave story',()=>C.finish({skipped:true,data:{leave:true}})),
   act('Unstuck',()=>C.finish({skipped:true,data:{unstuck:true}})));
  root.append(menu);menu.querySelector('button').focus()}
 mb.onclick=toggleMenu;

 let promise=new Promise(res=>C.resolve=res);C.promise=promise;
 C.finish=(o={})=>{if(C.done)return;C.done=true;cancelAnimationFrame(raf);for(const f of offs.splice(0))f();loops.clear();waits.length=0;root.remove();
  const skipped=!!o.skipped,score=skipped?0:clamp(+(o.score??C.score)||0,0,1);
  C.resolve({id:o.id!==undefined?o.id:(C.picks.length?C.picks[C.picks.length-1]:null),picks:C.picks.slice(),score,skipped,data:Object.assign({kind:desc.kind,found:[...C.found]},C.out,o.data)})};
 let W=0,H=0,dpr=1;
 function frame(ts){if(C.done)return;raf=requestAnimationFrame(frame);
  const dt=last?clamp((ts-last)/1000,0,.05):.016;last=ts;
  try{
   gamepad();
   const w=root.clientWidth,hh=root.clientHeight,r=Math.min(window.devicePixelRatio||1,1.6);
   if(w!==W||hh!==H||r!==dpr){W=w;H=hh;dpr=r;bg.width=Math.round(W*r);bg.height=Math.round(H*r)}
   if(!C.paused&&!document.hidden){C.t+=dt;
    for(let i=waits.length-1;i>=0;i--){const x=waits[i];x.s-=dt;if(x.s<=0){waits.splice(i,1);x.res()}}
    for(const f of [...loops]){if(C.done)return;f(dt,C.t)}}
   if(C.done)return;
   const g=C.g;g.setTransform(dpr,0,0,dpr,0,0);
   C.spot=null;(C.art||drawPlace)(g,W,H,stage(W,H),C);placeLook(W,H);
  }catch(e){console.error('Scene',e);C.finish({skipped:true,data:{error:String(e)}})}}
 /* the part of the screen the panel leaves free */
 function stage(W,H){const p=panel.offsetParent?{x:panel.offsetLeft,y:panel.offsetTop,w:panel.offsetWidth,h:panel.offsetHeight}:null;
  if(p&&!root.classList.contains('sc-page')&&!root.classList.contains('sc-dark')&&p.y===0&&p.x>100)return{x:0,y:54,w:Math.max(200,W-panel.offsetWidth),h:H-60};
  const top=60,bottom=p&&!root.classList.contains('sc-page')?Math.min(H,p.y):H;return{x:0,y:top,w:W,h:Math.max(150,bottom-top)}}
 document.body.append(root);document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
 raf=requestAnimationFrame(frame);return C}
/* ---------- art ---------- */
function makeEnv(C,place){
 const d=C.d,w=d.weather&&typeof d.weather==='object'?d.weather:{kind:d.weather};
 const kind=String(w.kind||'');
 let clock=d.clock??null;const night=d.night??(C.desc.state&&C.desc.state.night);
 let hr=clock!=null?((clock/3600)%24+24)%24:night===false?14:night===true?23:19.4;
 const tod=hr<5.5||hr>=20.5?'night':hr<8||hr>=18?'dusk':'day';
 const fallback={custody:'squad',court:'court',hospital:'hospital',garage:'garage',confine:'storage',hide:'storage',negotiate:'farmhouse',disclose:'interview',evidence:'office',contradict:'interview',timeline:'office',match:'office',remember:'interview',composure:'shoulder',logic:'storage',landmark:'dark',talk:'gas',recap:'road',settings:'road',creator:'road',blackout:'dark',foot:'alley',timing:'storage'};
 const p=String(place).toLowerCase();
 const keys=[['gas|station|store|pump','gas'],['back ?seat|squad|cruiser|transport','squad'],['interview|interrog|question','interview'],['cell|jail|holding|booking','cell'],['storage|unit|warehouse|shed|barn','storage'],['farm|house|room|motel|cabin','farmhouse'],['court|hearing|trial','court'],['hospital|er|clinic|ambulance','hospital'],['garage|shop|body|mechanic|tow','garage'],['office|desk|lawyer|station house','office'],['shoulder|road|highway|street|lot|bridge','shoulder'],['alley','alley']];
 let pl=null;if(p)for(const[re,n]of keys)if(new RegExp('\\b('+re+')').test(p)){pl=n;break}
 return{place:pl||fallback[C.desc.kind]||'road',tod,night:tod==='night',
  rain:clamp(+w.rain||(/rain|storm/.test(kind)?.7:0),0,1),fog:clamp(+w.fog||(/fog/.test(kind)?.7:0),0,1),ice:clamp(+w.ice||(/ice|sleet|snow/.test(kind)?.6:0),0,1),
  who:null,whoT:0,mood:''}}
const SKY={night:['#070b18','#18213a','#2b2f4a'],dusk:['#232a4e','#8a4f66','#f0a35c'],day:['#4f86b5','#9fc4da','#e8ddc4']};
function lg(g,x0,y0,x1,y1,...st){const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q}
function glow(g,x,y,r,col,a=1){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1}
function poly(g,col,...p){g.fillStyle=col;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
function box(g,col,x,y,w,hh,r=0){g.fillStyle=col;g.beginPath();r&&g.roundRect?g.roundRect(x,y,w,hh,r):g.rect(x,y,w,hh);g.fill()}
function oval(g,col,x,y,rx,ry){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()}
/* side view car, nose right; x,y = centre at road level, s = length */
function car(g,x,y,s,col,police,t){const u=s/100;g.save();g.translate(x,y);g.scale(u,u);
 oval(g,'#0008',0,0,54,4);
 poly(g,col,-50,-6,-49,-19,-34,-22,-20,-36,14,-36,29,-22,48,-18,50,-6);
 poly(g,'#9fb8cc55',-18,-33,-3,-33,-3,-23,-28,-23);poly(g,'#9fb8cc55',1,-33,13,-33,24,-23,1,-23);
 g.fillStyle='#08090a';for(const wx of[-31,31]){g.beginPath();g.arc(wx,-6,9,0,TAU);g.fill()}
 g.fillStyle='#777c';for(const wx of[-31,31]){g.beginPath();g.arc(wx,-6,3.5,0,TAU);g.fill()}
 box(g,'#ffefc0',46,-17,4,4);box(g,'#d8503a',-50,-18,3,5);
 if(police){const k=reduced()?.5:.5+.5*Math.sin(t*TAU*.6);box(g,'#3d7bff',-12,-41,10,5);box(g,'#ff5a4a',-2,-41,10,5);glow(g,-7,-40,46,'#3d7bff',.25+.45*k);glow(g,3,-40,46,'#ff5a4a',.7-.45*k)}
 g.restore()}
/* a named character, s = height of head and chest */
function person(g,x,y,s,who,rim,side,t,o){g.save();g.translate(x,y);g.scale(s/96,s/96);bust(g,who,o&&o.mood||lookMood(who),Object.assign({rim,side,t,lit:.3},o));g.restore()}
const CASTMOOD={marlene:'warm',dub:'dry',june:'dry',salas:'even',whitsett:'curt',pruitt:'quiet',teo:'nervous',voss:'smooth',cody:'uneasy',priya:'tired',walt:'far',ines:'worn',gil:'dry',bex:'hot',reese:'firm',desmond:'bright',lottie:'sly',raylynn:'brisk',greer:'mild',nadia:'quick',tate:'dry',opal:'low',arlo:'bright'};
const lookMood=who=>CASTMOOD[lookOf(who).id]||'even';
/* light that moves and things close to the lens */
function atmosphere(g,W,H,S,u,cx,fy,E,t){const still=reduced(),sway=still?0:Math.sin(t*.23)*1.2*u,P=E.place,L=S.x,R=S.x+S.w,B=S.y+S.h;
 if(!still&&/gas|shoulder|squad|interview|farmhouse|storage|office|garage|road|alley/.test(P)){const c=(t+3)%8.5;if(c<2.6){const k=c/2.6,x=lerp(-.3,1.3,k)*W;g.globalAlpha=Math.sin(k*Math.PI)*.09;poly(g,'#fff3d0',x,S.y,x+9*u,S.y,x-22*u,B,x-44*u,B);g.globalAlpha=1}}
 if(!/dark|squad/.test(P)){const r=rng('motes'+P);g.fillStyle='#fff6d8';for(let i=0;i<34;i++){const bx=cx+(r()-.5)*70*u,by=S.y+r()*(fy-S.y),m=still?0:t*(.3+r()*.5)*u;g.globalAlpha=.08+r()*.2;g.fillRect(bx+Math.sin(t*.4+i)*u*(still?0:1.5),S.y+((by-S.y+m)%Math.max(1,fy-S.y)),1.6,1.6)}g.globalAlpha=1}
 g.save();g.translate(sway*1.8,0);const D='#06070a';
 const edge=(x,y,w,hh,r)=>box(g,D,x,y,w,hh,r);
 if(P==='gas'){edge(L-6*u,B-30*u,8*u,34*u,u);edge(L-5*u,B-27*u,5*u,6*u);g.strokeStyle=D;g.lineWidth=1.6*u;g.beginPath();g.moveTo(L+u,B-24*u);g.quadraticCurveTo(L+13*u,B-6*u,L+3*u,B+2*u);g.stroke();g.fillStyle=D;g.beginPath();g.ellipse(R-4*u,B+6*u,30*u,12*u,-.12,Math.PI,TAU);g.fill()}
 else if(P==='shoulder'){const r=rng('grass');g.strokeStyle=D;g.lineWidth=.8*u;for(let i=0;i<70;i++){const side=i%2,x=side?R-r()*20*u:L+r()*20*u,hh=(4+r()*9)*u;g.beginPath();g.moveTo(x,B+3*u);g.quadraticCurveTo(x,B-hh/2,x+(still?0:Math.sin(t*1.3+i)*u)+(r()-.5)*4*u,B-hh);g.stroke()}}
 else if(P==='squad'){g.strokeStyle=D;g.lineWidth=2.4*u;g.beginPath();g.arc(cx-30*u,B+9*u,17*u,Math.PI,TAU);g.stroke();edge(R-7*u,S.y,10*u,S.h,3*u)}
 else if(P==='storage'){edge(L-4*u,B-22*u,17*u,26*u,u);edge(R-12*u,B-15*u,16*u,19*u,u);box(g,'#1c1612',L-4*u,B-22*u,17*u,1.2*u)}
 else if(P==='hospital'){edge(R-8*u,S.y+8*u,.9*u,S.h,0);edge(R-11*u,S.y+8*u,7*u,10*u,2*u);g.strokeStyle='#7fa0a8';g.lineWidth=.3*u;g.beginPath();g.moveTo(R-7.5*u,S.y+18*u);g.quadraticCurveTo(R-16*u,fy-14*u,cx+18*u,fy);g.stroke()}
 else if(P==='garage'){for(let i=0;i<3;i++){g.strokeStyle=D;g.lineWidth=3.6*u;g.beginPath();g.ellipse(L+5*u,B-3*u-i*5*u,8*u,2.6*u,0,0,TAU);g.stroke()}}
 else if(P==='office'||P==='interview'){for(let i=0;i<9;i++)oval(g,D,L+2*u+Math.sin(i*2.1)*5*u,B-8*u-i*2.2*u+Math.cos(i*3)*2*u,4*u,2*u);edge(L-2*u,B-9*u,9*u,13*u,u)}
 else if(P==='farmhouse'){edge(R-13*u,B-20*u,2.4*u,26*u,u);edge(R-3*u,B-20*u,2.4*u,26*u,u);edge(R-13*u,B-20*u,12*u,3*u,u);edge(R-13*u,B-13*u,12*u,2*u,u)}
 else if(P==='court'){edge(L,B-4*u,S.w,2.6*u,u);for(let x=L+3*u;x<R;x+=8*u)edge(x,B-3*u,1.6*u,10*u,0)}
 else if(P==='road'){g.fillStyle=D;g.beginPath();g.moveTo(L,B+4*u);g.quadraticCurveTo(cx,B-9*u,R,B+4*u);g.fill();g.strokeStyle=D;g.lineWidth=2.4*u;g.beginPath();g.arc(cx-18*u,B+9*u,13*u,Math.PI,TAU);g.stroke()}
 g.restore()}
function sky(g,W,hy,E){g.fillStyle=lg(g,0,0,0,hy,...SKY[E.tod]);g.fillRect(0,0,W,hy);
 if(E.night){const r=rng('stars');g.fillStyle='#cfd8ee';for(let i=0;i<60;i++){g.globalAlpha=r()*.7*(1-E.fog);g.fillRect(r()*W,r()*hy*.75,1.4,1.4)}g.globalAlpha=1}}
function skyline(g,W,hy,u,col){const r=rng('skyline');g.fillStyle=col;for(let x=-10;x<W;){const w=(4+r()*9)*u,hh=(2+r()*r()*11)*u;g.fillRect(x,hy-hh,w,hh+1);x+=w+r()*3*u}}
/* each place: (g,W,H,S,u,cx,fy,E,t) -> rim colour. S stage, u unit, cx/fy figure anchor */
const PLACES={
 gas(g,W,H,S,u,cx,fy,E,t){const hy=S.y+S.h*.66;sky(g,W,hy,E);skyline(g,W,hy,u,'#0d111d');
  box(g,lg(g,0,hy,0,H,'#2a2c32','#121317'),0,hy,W,H-hy);
  const sx=cx-44*u;box(g,'#1a1d27',sx-14*u,hy-22*u,36*u,23*u);box(g,'#ffd98a',sx-11*u,hy-16*u,30*u,13*u);g.fillStyle='#1a1d27';for(let i=0;i<5;i++)g.fillRect(sx-11*u+i*6.6*u,hy-16*u,1*u,13*u);glow(g,sx+4*u,hy-8*u,30*u,'#ffc86a',.35);
  const top=hy-38*u;box(g,'#20242e',cx-20*u,top,70*u,7*u,u);box(g,'#00664a',cx-20*u,top+4.6*u,70*u,2.4*u);box(g,'#fdf3d0',cx-17*u,top+7*u,64*u,.8*u);
  for(const px of[-8,34]){box(g,'#3a3f4a',cx+px*u,top+7*u,2*u,hy-top+6*u);poly(g,'#fff2c01c',cx+px*u-6*u,top+8*u,cx+px*u+8*u,top+8*u,cx+px*u+22*u,hy+16*u,cx+px*u-20*u,hy+16*u)}
  for(const px of[6,24]){box(g,'#c9402c',cx+px*u,hy-9*u,5*u,14*u,u);box(g,'#dfe8ee',cx+px*u+u,hy-7.5*u,3*u,3.5*u)}
  glow(g,cx+14*u,hy+6*u,46*u,'#ffeab0',.22);car(g,cx+32*u,hy+8*u,34*u,'#31445e');return'#ffd890'},
 shoulder(g,W,H,S,u,cx,fy,E,t){const hy=S.y+S.h*.46,vx=cx-10*u;sky(g,W,hy,E);skyline(g,W,hy,u*.7,'#10131c');
  box(g,lg(g,0,hy,0,H,'#3b3a2c','#141610'),0,hy,W,H-hy);
  poly(g,'#2b2d33',vx-2*u,hy,vx+2*u,hy,vx+55*u,H,vx-75*u,H);
  g.strokeStyle='#e9e6da';g.lineWidth=.7*u;g.beginPath();g.moveTo(vx+1.6*u,hy);g.lineTo(vx+38*u,H);g.stroke();
  g.strokeStyle='#ffc629';g.setLineDash([4*u,3*u]);g.beginPath();g.moveTo(vx-u,hy);g.lineTo(vx-38*u,H);g.stroke();g.setLineDash([]);
  for(let i=0;i<4;i++){const k=(i+1)/4,x=vx+6*u+k*k*52*u;box(g,'#1b1d22',x,hy-30*u*k*k-2*u,.6*u+k*u,30*u*k*k+3*u+k*8*u);if(E.night)glow(g,x,hy-30*u*k*k-2*u,9*u*k+2*u,'#ffd690',.8)}
  box(g,'#00664a',vx+17*u,hy-14*u,20*u,8*u,u);box(g,'#f6f4ec',vx+19*u,hy-12*u,14*u,1.2*u);box(g,'#f6f4ec',vx+19*u,hy-9.4*u,10*u,1.2*u);box(g,'#333',vx+26*u,hy-6*u,1.2*u,8*u);
  const stop=/custody|talk|composure|negotiate/.test(E.kind);
  if(stop){car(g,cx-33*u,hy+17*u,34*u,'#1b2235',true,t)}
  car(g,cx+27*u,hy+22*u,40*u,'#6d3a30');
  const bl=reduced()?.6:Math.sin(t*TAU*.7)>0?1:.15;glow(g,cx+7*u,hy+15*u,11*u,'#ffb020',.8*bl);return stop?'#6f9bff':'#ffb45a'},
 squad(g,W,H,S,u,cx,fy,E,t){const y0=S.y+S.h*.08,y1=S.y+S.h*.55;
  box(g,'#0c0e13',0,0,W,H);box(g,lg(g,0,y0,0,y1,...SKY[E.tod]),0,y0,W,y1-y0);
  const mv=reduced()?0:t*14*u;for(let i=0;i<9;i++){const x=((i*29*u-mv)%(W+40*u)+W+40*u)%(W+40*u)-20*u;box(g,'#0c0f18',x,y1-(6+(i*7)%13)*u,11*u,30*u);glow(g,x+19*u,y1-17*u,7*u,i%3?'#ffcf80':'#9fc6ff',.85)}
  g.strokeStyle='#0c0e13';g.lineWidth=7*u;g.strokeRect(-4*u,y0,cx-3*u,y1-y0);g.strokeRect(cx-7*u,y0,W,y1-y0);
  person(g,cx-30*u,fy+2*u,46*u,'officer front','#ffcf80',1,t,'#07080a');
  g.strokeStyle='#4c525c';g.lineWidth=.35*u;g.beginPath();for(let x=S.x-30*u;x<cx-9*u;x+=4*u){g.moveTo(x,y0+4*u);g.lineTo(x+20*u,y1+5*u);g.moveTo(x+20*u,y0+4*u);g.lineTo(x,y1+5*u)}g.save();g.stroke();g.restore();
  box(g,'#171a20',0,y1+3*u,W,H);box(g,'#232832',0,y1+3*u,W,2*u);box(g,'#1d222b',cx-18*u,y1+8*u,46*u,H,7*u);
  return'#9fc6ff'},
 interview(g,W,H,S,u,cx,fy,E,t){box(g,lg(g,0,0,0,H,'#1a2024','#242b30'),0,0,W,H);
  box(g,'#07090b',cx-46*u,S.y+10*u,32*u,20*u,u);poly(g,'#ffffff12',cx-43*u,S.y+10*u,cx-34*u,S.y+10*u,cx-44*u,S.y+30*u,cx-46*u,S.y+30*u);
  const lx=cx,ly=S.y+S.h*.12;box(g,'#0b0c0e',lx-.3*u,0,.6*u,ly);poly(g,'#0b0c0e',lx-7*u,ly+4*u,lx-2.5*u,ly,lx+2.5*u,ly,lx+7*u,ly+4*u);
  poly(g,lg(g,0,ly,0,fy,'#ffe9b04a','#ffe9b008'),lx-6*u,ly+4*u,lx+6*u,ly+4*u,lx+36*u,fy,lx-36*u,fy);glow(g,lx,ly+5*u,12*u,'#ffeab8',.9);
  box(g,'#0e1114',0,fy,W,H-fy);E.front=()=>{box(g,'#4b525a',cx-34*u,fy-3*u,68*u,2.4*u,u*.6);box(g,'#2a3037',cx-32*u,fy-.6*u,64*u,3*u);for(const x of[-30,28])box(g,'#20252b',cx+x*u,fy+2*u,2*u,14*u);box(g,'#e9e4d6',cx+4*u,fy-3.8*u,13*u,.9*u)};return'#ffdf9c'},
 cell(g,W,H,S,u,cx,fy,E,t){box(g,'#20252e',0,0,W,H);g.strokeStyle='#161a21';g.lineWidth=.5*u;for(let y=S.y;y<fy;y+=7*u){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);for(let x=((y/7/u)%2)*8*u;x<W;x+=16*u){g.moveTo(x,y);g.lineTo(x,y+7*u)}g.stroke()}
  const wx=cx-36*u,wy=S.y+9*u;box(g,E.night?'#6f8fc4':'#cfe3f2',wx,wy,16*u,11*u,u);for(let i=1;i<4;i++)box(g,'#14171d',wx+i*4*u,wy,.9*u,11*u);
  poly(g,'#9bbcf01e',wx,wy+11*u,wx+16*u,wy,wx+52*u,fy+8*u,wx+22*u,fy+10*u);
  box(g,'#151920',0,fy,W,H-fy);box(g,'#3b414d',cx-26*u,fy-12*u,54*u,3*u,u);box(g,'#2a2f39',cx-23*u,fy-9*u,2*u,12*u);box(g,'#2a2f39',cx+23*u,fy-9*u,2*u,12*u);
  g.fillStyle=lg(g,0,0,3*u,0,'#0b0d10','#383f4b','#0b0d10');for(let x=S.x+3*u;x<S.x+S.w;x+=15*u)if(Math.abs(x-cx)>17*u){g.save();g.translate(x,0);g.fillRect(0,0,1.8*u,H);g.restore()}return'#a9c4f5'},
 storage(g,W,H,S,u,cx,fy,E,t){box(g,'#221e1c',0,0,W,H);for(let y=S.y-4*u;y<fy;y+=4.6*u){box(g,'#2e2926',0,y,W,2.2*u);box(g,'#171412',0,y+2.2*u,W,.6*u)}
  box(g,'#141110',0,fy,W,H-fy);box(g,'#ffdf9a',cx-48*u,fy-.8*u,96*u,1*u);poly(g,'#ffdf9a22',cx-48*u,fy,cx+48*u,fy,cx+62*u,fy+14*u,cx-62*u,fy+14*u);
  const bulbY=S.y+14*u;box(g,'#0a0908',cx+17*u,0,.4*u,bulbY);glow(g,cx+17*u,bulbY+u,34*u,'#ffcf7a',.45);oval(g,'#fff1c8',cx+17*u,bulbY+u,1.5*u,2*u);
  for(const[x,w,hh]of[[-52,18,16],[-48,13,28],[28,20,13],[36,13,23]]){box(g,'#3d3027',cx+x*u,fy-hh*u,w*u,hh*u,u*.6);box(g,'#58473a',cx+x*u,fy-hh*u,w*u,1.4*u);box(g,'#8c7456',cx+(x+w/2-1.5)*u,fy-hh*u,3*u,5*u)}return'#ffc878'},
 farmhouse(g,W,H,S,u,cx,fy,E,t){box(g,'#2b2723',0,0,W,H);for(let x=S.x;x<S.x+S.w;x+=8*u)box(g,'#332e28',x,0,3*u,fy);
  const wx=cx-44*u,wy=S.y+10*u;box(g,lg(g,0,wy,0,wy+28*u,...SKY[E.tod]),wx,wy,24*u,27*u);box(g,'#0d1014',wx,wy+20*u,24*u,7*u);box(g,'#0d1014',wx+15*u,wy+11*u,.8*u,10*u);for(let i=0;i<4;i++){g.save();g.translate(wx+15.4*u,wy+11*u);g.rotate(i*TAU/4+(reduced()?.5:t*.5));box(g,'#0d1014',0,-.4*u,5*u,.8*u);g.restore()}
  g.strokeStyle='#4a4035';g.lineWidth=1.6*u;g.strokeRect(wx,wy,24*u,27*u);box(g,'#4a4035',wx+11.4*u,wy,1.2*u,27*u);
  poly(g,'#43382c',cx+22*u,S.y+12*u,cx+29*u,S.y+14*u,cx+27*u,S.y+25*u,cx+21*u,S.y+21*u);
  box(g,'#1c1713',0,fy,W,H-fy);box(g,'#3b2d20',cx+22*u,fy-13*u,28*u,3*u);box(g,'#2a2016',cx+25*u,fy-10*u,2*u,14*u);box(g,'#2a2016',cx+45*u,fy-10*u,2*u,14*u);
  box(g,'#6b5030',cx+33*u,fy-22*u,6*u,9*u,u);glow(g,cx+36*u,fy-18*u,40*u,'#ffb050',.42);oval(g,'#ffe6a8',cx+36*u,fy-18*u,1.6*u,2.8*u);return'#ffb45a'},
 court(g,W,H,S,u,cx,fy,E,t){box(g,'#35271d',0,0,W,H);for(let x=cx-99*u;x<W;x+=18*u){box(g,'#3f2e21',x,S.y,15*u,fy-S.y,u);box(g,'#2a1e15',x+2*u,S.y+4*u,11*u,fy-S.y-10*u,u)}
  glow(g,cx,S.y+16*u,40*u,'#ffe2a8',.35);oval(g,'#b08d4c',cx,S.y+14*u,8*u,8*u);oval(g,'#2a1e15',cx,S.y+14*u,6.4*u,6.4*u);g.fillStyle='#d8b96f';g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10-TAU/4,r=(i%2?2.2:5.2)*u;g.lineTo(cx+Math.cos(a)*r,S.y+14*u+Math.sin(a)*r)}g.fill();
  box(g,'#1d140e',0,fy,W,H-fy);E.front=()=>{box(g,'#4a3626',cx-28*u,fy-13*u,56*u,20*u,u);box(g,'#62482f',cx-30*u,fy-14*u,60*u,2.6*u,u);for(const x of[-20,-2,16])box(g,'#3a2a1d',cx+x*u,fy-8*u,12*u,12*u,u)};return'#ffdca0'},
 hospital(g,W,H,S,u,cx,fy,E,t){box(g,lg(g,0,0,0,H,'#24353d','#31464c'),0,0,W,H);
  for(let i=0;i<9;i++){const x=cx+14*u+i*5*u;box(g,i%2?'#4c6a70':'#44636a',x,S.y+6*u,5.2*u,fy-S.y-6*u,2*u)}box(g,'#9fb4b6',cx+12*u,S.y+5*u,50*u,1*u);
  const mx=cx-43*u,my=S.y+14*u;box(g,'#0b1216',mx,my,26*u,17*u,1.5*u);box(g,'#0b1216',mx+12*u,my+17*u,2*u,fy-my-17*u);
  g.strokeStyle='#7fe0ff';g.lineWidth=.55*u;g.beginPath();const sh=reduced()?0:t*.45;for(let i=0;i<=60;i++){const p=(i/60*2-sh%1+2)%1,v=p>.4&&p<.45?-5:p>=.45&&p<.5?3:p>.65&&p<.76?-1.2:0;const x=mx+2*u+i/60*22*u,y=my+9*u+v*u;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
  glow(g,cx,S.y+4*u,45*u,'#e8f6ff',.2);box(g,'#1c2a30',0,fy,W,H-fy);
  E.front=()=>{box(g,'#c9d6d8',cx-27*u,fy-5*u,58*u,9*u,3*u);box(g,'#8fa6ab',cx-27*u,fy+2*u,58*u,3*u);box(g,'#6c7f86',cx-30*u,fy-13*u,2.4*u,24*u,u);box(g,'#6c7f86',cx+31*u,fy-9*u,2.4*u,20*u,u)};return'#d6f0ff'},
 garage(g,W,H,S,u,cx,fy,E,t){box(g,'#262a2e',0,0,W,H);const bx=cx-48*u,by=S.y+12*u;box(g,'#3a342a',bx,by,30*u,22*u,u);g.fillStyle='#9aa0a6';
  for(let i=0;i<6;i++){const x=bx+3*u+i*4.5*u;g.fillRect(x,by+3*u,1*u,(6+i%3*3)*u);oval(g,'#9aa0a6',x+.5*u,by+3*u,1.5*u,1.5*u)}
  box(g,'#eef6ff',cx-20*u,S.y+4*u,44*u,1.4*u,u);glow(g,cx+2*u,S.y+5*u,48*u,'#e6f0ff',.28);
  for(const x of[-31,31])box(g,'#c29a23',cx+x*u-1.4*u,fy-36*u,2.8*u,40*u);box(g,'#8a6d18',cx-31*u,fy-14*u,62*u,2*u);
  car(g,cx+3*u,fy-13.5*u,54*u,'#7a4436');box(g,'#17191c',0,fy+3*u,W,H);box(g,'#8c2f22',cx+36*u,fy-9*u,14*u,13*u,u);for(const y of[-6,-2])box(g,'#d9d4c8',cx+38*u,fy+y*u,10*u,.7*u);return'#e6f0ff'},
 office(g,W,H,S,u,cx,fy,E,t){box(g,'#2a2f2e',0,0,W,H);const wx=cx+16*u,wy=S.y+8*u;box(g,lg(g,0,wy,0,wy+30*u,...SKY[E.tod]),wx,wy,30*u,30*u);for(let y=wy;y<wy+30*u;y+=3*u)box(g,'#1c201f',wx,y,30*u,1.3*u);
  poly(g,'#ffdca012',wx,wy,wx+30*u,wy,wx-10*u,fy+10*u,wx-40*u,fy+10*u);
  box(g,'#3e4644',cx-48*u,fy-34*u,17*u,38*u,u);for(let i=0;i<4;i++){box(g,'#313836',cx-46.5*u,fy-32*u+i*9*u,14*u,7.4*u,.6*u);box(g,'#b9bab4',cx-42*u,fy-29.5*u+i*9*u,5*u,.8*u)}
  box(g,'#181b1b',0,fy,W,H-fy);E.front=()=>{box(g,'#4a3a28',cx-36*u,fy-6*u,72*u,4*u,u);box(g,'#35291c',cx-33*u,fy-2*u,66*u,12*u);box(g,'#e9e4d6',cx-20*u,fy-7*u,14*u,1.4*u);box(g,'#222',cx+22*u,fy-19*u,1*u,13*u);poly(g,'#1f6b4f',cx+17*u,fy-17*u,cx+20*u,fy-22*u,cx+26*u,fy-22*u,cx+28*u,fy-17*u);glow(g,cx+22*u,fy-14*u,20*u,'#ffd890',.6)};return'#ffd890'},
 alley(g,W,H,S,u,cx,fy,E){const hy=S.y+S.h*.5;sky(g,W,hy,E);skyline(g,W,hy,u,'#0d111b');poly(g,'#241b1a',0,0,cx-30*u,S.y+12*u,cx-30*u,fy,0,H);poly(g,'#2a201e',W,0,cx+30*u,S.y+18*u,cx+30*u,fy,W,H);box(g,'#141416',0,fy,W,H-fy);glow(g,cx+28*u,S.y+22*u,24*u,'#ffbb66',.7);return'#ffbb66'},
 road(g,W,H,S,u,cx,fy,E,t){const hy=S.y+S.h*.55;sky(g,W,hy,E);glow(g,cx+22*u,hy-5*u,26*u,E.night?'#9fb4e8':'#ffc070',.8);skyline(g,W,hy,u,'#141826');
  box(g,lg(g,0,hy,0,H,'#2c2a24','#111210'),0,hy,W,H-hy);poly(g,'#292b31',cx-2*u,hy,cx+2*u,hy,cx+60*u,H,cx-60*u,H);g.strokeStyle='#ffc629';g.lineWidth=.8*u;g.setLineDash([4*u,4*u]);g.beginPath();g.moveTo(cx,hy);g.lineTo(cx,H);g.stroke();g.setLineDash([]);
  box(g,'#3b3d48',0,hy-19*u,W,5*u);box(g,'#23242c',0,hy-14*u,W,1.5*u);for(const x of[-36,36])box(g,'#2c2e37',cx+x*u-2.5*u,hy-13*u,5*u,17*u);return'#ffb870'},
 dark(g,W,H,S){box(g,'#050608',0,0,W,H);return'#6f86b8'}};
function weather(g,W,H,S,E,t){const inside=/squad|interview|cell|storage|farmhouse|court|hospital|garage|office|dark/.test(E.place),mv=reduced()?0:t;
 if(E.rain&&E.place!=='interview'&&E.place!=='court'&&E.place!=='dark'){const r=rng('rain');g.strokeStyle=inside?'#bcd6ff30':'#bcd6ff55';g.lineWidth=1;g.beginPath();const n=(inside?35:110)*E.rain;for(let i=0;i<n;i++){const x=r()*W,y=(r()*H+mv*(260+r()*160))%H;g.moveTo(x,y);g.lineTo(x-3,y+(inside?7:15))}g.stroke()}
 if(inside)return;
 if(E.ice){const r=rng('ice');g.fillStyle='#eef6ff';for(let i=0;i<80*E.ice;i++){g.globalAlpha=.6;g.fillRect((r()*W+Math.sin(mv+i)*8+W)%W,(r()*H+mv*(30+r()*30))%H,2,2)}g.globalAlpha=1}
 if(E.fog){const y=S.y+S.h*.55;g.fillStyle=lg(g,0,y-S.h*.4,0,y+S.h*.4,'#c5ccd400',`rgba(190,198,210,${.5*E.fog})`,'#c5ccd400');g.fillRect(0,y-S.h*.4,W,S.h*.8)}}
function drawPlace(g,W,H,S,C){const E=C.env,t=C.t,u=Math.max(1.2,Math.min(S.w/96,S.h/66)),cx=S.x+S.w/2,fy=S.y+S.h*.84;
 E.kind=C.desc.kind;E.front=null;
 const rim=PLACES[E.place](g,W,H,S,u,cx,fy,E,t);
 if(E.who&&!/^(you|radio|narrator|)$/i.test(E.who)){
  const a=reduced()?1:clamp((t-E.whoT)*3.5,0,1);g.globalAlpha=a;
  const back={court:-10,garage:0}[E.place];const py=E.place==='court'?fy-12*u:E.place==='shoulder'?fy+10*u:fy+3*u;
  const px=cx+(E.place==='squad'?16*u:E.place==='garage'?-20*u:E.place==='shoulder'?-3*u:0);
  glow(g,px,py-26*u,30*u,rim,.2);person(g,px,py,(E.place==='court'?34:46)*u,E.who,rim,rng(E.who)()<.5?1:-1,t,{talk:E.talking,gesture:E.talking||/talk|negotiate|custody|court/.test(E.kind),mood:E.mood&&EXPR[E.mood]?E.mood:null});g.globalAlpha=1}
 else if(E.who==='radio'||/^radio$/i.test(E.who||'')){const x=cx,y=fy-16*u;box(g,'#0d0f13',x-12*u,y-7*u,24*u,15*u,2*u);box(g,'#ffc629',x-9*u,y-4*u,9*u,3*u);for(let i=0;i<4;i++)box(g,'#777',x+2*u,y-4*u+i*2.4*u,7*u,.8*u);box(g,'#0d0f13',x+7*u,y-15*u,1*u,9*u)}
 if(!E.who&&/^(storage|interview|farmhouse)$/.test(E.place)){const c='#5c6068',x=cx,y=fy+7*u;oval(g,'#0007',x,y,13*u,2.4*u);box(g,c,x-7*u,y-24*u,1.8*u,24*u);box(g,c,x+5.2*u,y-24*u,1.8*u,24*u);box(g,c,x-7*u,y-24*u,14*u,4*u,u);box(g,c,x-8*u,y-12*u,16*u,2.6*u,u);g.strokeStyle='#c9a46a';g.lineWidth=.8*u;g.beginPath();g.moveTo(x+6*u,y-14*u);g.quadraticCurveTo(x+13*u,y-5*u,x+9*u,y);g.lineTo(x+16*u,y+u);g.stroke()}
 E.front&&E.front();
 const sp=SPOTS[E.place];if(sp&&!(E.kind==='recap'||E.kind==='settings'||E.kind==='creator')){const x=E.place==='dark'?cx:cx+sp[3]*u,y=E.place==='dark'?S.y+S.h*.16:fy-sp[4]*u;drawSpot(g,C,x,y,u)}
 atmosphere(g,W,H,S,u,cx,fy,E,t);
 weather(g,W,H,S,E,t);
 g.fillStyle=lg(g,0,0,0,S.y+24,'#000b','#0000');g.fillRect(0,0,W,S.y+24);
 const v=g.createRadialGradient(cx,S.y+S.h*.5,Math.min(S.w,S.h)*.35,cx,S.y+S.h*.5,Math.max(W,H)*.75);v.addColorStop(0,'#0000');v.addColorStop(1,'#000a');g.fillStyle=v;g.fillRect(0,0,W,H)}
/* ---------- dialogue ---------- */
function lines(C){return(Array.isArray(C.desc.lines)?C.desc.lines:[]).map(l=>typeof l==='string'?{t:l}:l).filter(l=>l&&l.t)}
function speak(C,who,mood){const E=C.env;if(who!==E.who){E.who=who;E.whoT=C.t}E.mood=mood||''}
/* show lines one at a time; resolves after the last has been read. keep: leave last line on screen for choices */
function say(C,list,keep){return new Promise(done=>{let i=0;
 const step=()=>{const l=list[i],last=i===list.length-1;C.clear();speak(C,l.who||'',l.mood);
  const shown=h('span'),rest=h('i'),p=h('p',{class:'sc-line'},shown,rest);let n=reduced()?l.t.length:0;
  const paint=()=>{shown.textContent=l.t.slice(0,Math.floor(n));rest.textContent=l.t.slice(Math.floor(n))};paint();
  const stop=C.loop(dt=>{C.env.talking=n<l.t.length;if(n<l.t.length){n+=dt*55;paint()}else{stop();if(last&&keep)fin()}});
  let ended=false;const fin=()=>{if(ended)return;ended=true;stop();tap.remove();done()};
  const tap=C.btn(last&&keep?'...':'Continue',()=>{if(n<l.t.length){n=l.t.length;paint();if(last&&keep)fin();return}stop();if(last){fin();return}i++;step()},{cls:'sc-go sc-tap'});
  C.add(l.who?h('div',{class:'sc-who'},l.who):null,p,tap);C.focus()};
 if(!list.length)return done();step()})}
/* 2-4 choices with risk text and optional timer ring. resolves id or null on timeout */
function choose(C,opts,secs){return new Promise(done=>{
 let ring,arc,left=secs,off;const end=v=>{off&&off();done(v)};
 const list=h('div',{class:'sc-choices',style:'display:flex;flex-direction:column;gap:8px'},opts.slice(0,6).map((o,i)=>{const b=C.btn(o.t,()=>end(o.id),{sub:o.risk,id:o.id});b.dataset.n=i+1;return b}));
 if(secs>0){ring=h('canvas',{width:80,height:80,class:'sc-ring','aria-label':'time to decide'});
  off=C.loop(dt=>{left-=dt;const g=ring.getContext('2d');g.clearRect(0,0,80,80);g.lineWidth=9;g.strokeStyle='#ffffff30';g.beginPath();g.arc(40,40,32,0,TAU);g.stroke();g.strokeStyle='#ffc629';g.beginPath();g.arc(40,40,32,-TAU/4,-TAU/4+TAU*clamp(left/secs,0,1));g.stroke();g.fillStyle='#f6f4ec';g.font='800 26px Overpass,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(Math.max(0,Math.ceil(left)),40,43);if(left<=0)end(null)});
  C.add(h('div',{class:'sc-top'},h('span',{class:'sc-dim'},'Saying nothing is also an answer.'),ring))}
 C.add(list);C.focus()})}
const DEF_OPTS={court:[{id:'plain',t:'Answer plainly',risk:'Honest, and on the record'},{id:'silent',t:'Say as little as you can',risk:'May look evasive'}],
 negotiate:[{id:'calm',t:'Keep talking, stay calm',risk:'Slow'},{id:'offer',t:'Offer something',risk:'They may ask for more'},{id:'refuse',t:'Refuse',risk:'Could turn things sour'}],
 custody:[{id:'comply',t:'Cooperate',risk:'Low risk'},{id:'ask',t:'Ask for a lawyer',risk:'Slows everything down'}]};
async function talk(C){
 const k=C.desc.kind,L=lines(C);let opts=Array.isArray(C.desc.opts)&&C.desc.opts.length?C.desc.opts:DEF_OPTS[k]||[];
 if(!L.length)L.push({who:k==='court'?'Judge':k==='custody'?'Officer':'',t:{court:'The court will hear you now.',custody:'Watch your head. We have a few questions.',negotiate:'So. What happens now is partly up to you.',disclose:'Tell me what you saw.',confine:'The door shuts. Somewhere a truck idles, then leaves.'}[k]||'They wait for you to say something.'});
 if(k==='disclose'&&Array.isArray(C.d.items)&&C.d.items.length){await say(C,L);C.clear();C.add(h('div',{class:'sc-h'},C.d.prompt||'What do you tell them?'),h('div',{class:'sc-dim'},'Pick what to share. Anything you say can be checked, and anything you hold back can surface later.'));
  const on=new Set,items=C.d.items.map((o,i)=>typeof o==='string'?{id:o,t:o}:{id:o.id??String(i),t:o.t,sub:o.risk});
  items.forEach((o,i)=>{const b=C.btn(o.t,()=>{on.has(o.id)?on.delete(o.id):on.add(o.id);b.setAttribute('aria-pressed',on.has(o.id));go.textContent=on.size?'Tell them this':'Say nothing'},{sub:o.sub});b.setAttribute('aria-pressed','false');b.dataset.n=i+1;C.add(b)});
  const go=C.btn('Say nothing',()=>{C.picks.push(...on);C.out.told=[...on];C.finish({id:C.picks[0]??null,score:1})},{cls:'sc-go'});C.add(go);C.focus();return}
 await say(C,L,opts.length>0);
 if(!opts.length)return C.finish({score:1});
 if(C.d.prompt)C.add(h('div',{class:'sc-h'},C.d.prompt));
 const id=await choose(C,opts,+C.desc.secs||0);C.picks.push(id);
 const reply=id!=null&&C.d.replies&&C.d.replies[id];
 if(reply){await say(C,[].concat(reply).map(x=>typeof x==='string'?{who:C.env.who,t:x}:x))}
 else{for(const b of C.body.querySelectorAll('button')){b.disabled=true;if(b.dataset.id===String(id))b.setAttribute('aria-pressed','true')}await C.wait(.45)}
 C.finish({id,score:1,data:id==null?{timeout:true}:{}})}

/* ---------- blackout, recap, hospital, garage ---------- */
const RECOVER=[{id:'continue',t:'Continue after the consequences'},{id:'retry',t:'Retry from the last decision'},{id:'restart',t:'Restart the encounter'},{id:'checkpoint',t:'Load an earlier checkpoint'},{id:'free',t:'Return to free roam'}];
async function blackout(C){
 const death=!!(C.d.death||(C.desc.state&&C.desc.state.region==='death'));
 C.art=drawPlace;C.env.place='road';C.title('');
 C.panel.hidden=true;const veil=h('div',{class:'sc-black',style:'opacity:0'});C.root.insertBefore(veil,C.panel);
 await C.wait(.05);veil.style.opacity=1;await C.wait(reduced()?.2:1.7);
 C.env.place='dark';C.env.kind='blackout';C.env.rain=C.env.fog=C.env.ice=0;C.root.classList.add('sc-dark');C.panel.hidden=false;veil.remove();
 const L=lines(C);C.clear();C.add(h('p',{class:'sc-line'},L.length?L[0].t:death?'The road goes on without you tonight.':'Everything goes quiet for a while.'));
 await C.wait(reduced()?.3:1.6);
 if(!death&&L.length>1){C.add(h('p',{class:'sc-dim'},L[1].t))}
 const opts=Array.isArray(C.desc.opts)&&C.desc.opts.length?C.desc.opts:RECOVER;
 const id=await choose(C,opts,0);C.picks.push(id);C.finish({id,score:1})}
function fmtT(t){if(t==null)return'';if(typeof t!=='number')return String(t);const s=((Math.floor(t)%86400)+86400)%86400,hr=Math.floor(s/3600),m=Math.floor(s/60)%60;return(hr%12||12)+':'+String(m).padStart(2,'0')+(hr<12?' am':' pm')}
function journalOf(C){let j=C.d.journal;if(!Array.isArray(j)||!j.length)try{j=window.Story&&Story.journal&&Story.journal()}catch{}
 if(!Array.isArray(j)||!j.length)j=lines(C).map(l=>({text:l.t}));return j.map(e=>typeof e==='string'?{text:e}:e).filter(e=>e&&(e.text||e.t))}
async function hospital(C){
 const L=lines(C);await say(C,L.length?L:[{who:'Nurse',t:'There you are. You gave the paramedics a long ride.'},{who:'Nurse',t:'Nothing broken that will not mend. The question is how soon you want to leave.'}],true);
 const id=await choose(C,C.desc.opts&&C.desc.opts.length?C.desc.opts:[{id:'rest',t:'Stay and rest',risk:'Costs hours'},{id:'leave',t:'Sign yourself out',risk:'You drive on sore'}],0);
 C.picks.push(id);C.finish({id,score:1})}
function garage(C){
 const L=lines(C),money=Math.round(+C.d.money||600);
 const items=(Array.isArray(C.d.items)&&C.d.items.length?C.d.items:[{id:'body',t:'Body and lights',cost:240,hp:20},{id:'tires',t:'Two new tires',cost:180,hp:15},{id:'engine',t:'Radiator and belts',cost:320,hp:35},{id:'glass',t:'Windshield',cost:150,hp:10},{id:'paint',t:'Respray',cost:220,hp:0,sub:'Looks only. Harder to recognise.'}]).map((o,i)=>Object.assign({id:String(i),cost:0},o));
 speak(C,L[0]?L[0].who||'Mechanic':'Mechanic');const on=new Set;
 const total=()=>items.reduce((a,o)=>a+(on.has(o.id)?o.cost:0),0);
 C.clear();C.add(L[0]?h('p',{class:'sc-dim'},L[0].t):null);
 const cash=h('div',{class:'sc-h'}),btns=items.map((o,i)=>{const b=C.btn(o.t+'  ·  $'+o.cost,()=>{on.has(o.id)?on.delete(o.id):on.add(o.id);upd()},{sub:o.sub||(o.hp?'+'+o.hp+' condition':null),id:o.id});b.dataset.n=i+1;return b});
 const go=C.btn('',()=>{C.picks.push(...on);const sel=items.filter(o=>on.has(o.id));C.finish({id:sel.length?sel[0].id:null,score:1,data:{spent:total(),repaired:sel.map(o=>o.id),hp:sel.reduce((a,o)=>a+(+o.hp||0),0),money:money-total()}})},{cls:'sc-go'});
 const upd=()=>{const left=money-total();cash.textContent='$'+left+' left of $'+money;btns.forEach((b,i)=>{const o=items[i];b.setAttribute('aria-pressed',on.has(o.id));b.disabled=!on.has(o.id)&&o.cost>left});go.textContent=on.size?'Fix these, $'+total():'Drive it as it is'};
 C.add(cash,h('div',{class:'sc-wide',style:'display:flex;flex-direction:column;gap:8px'},btns),go);upd();C.focus()}
/* ---------- games: shared frame ---------- */
const level=C=>clamp(Math.round(+C.d.level||1),1,3);
function pressure(C){let p=C.d.pressure;if(p==null)p=window.Story&&Story.settings&&Story.settings.pressure;if(p==null)p=C.desc.state&&C.desc.state.time;return clamp(p==null?.5:+p,0,1)}
/* intro card with lines, then run(), then an outcome beat. Games call C.win(score,text) */
async function game(C,title,how,run){
 const L=lines(C);if(L.length)await say(C,L);
 C.clear();speak(C,'');
 const n=fails[C.desc.kind]||0;
 C.add(h('div',{class:'sc-h'},title),h('p',{class:'sc-dim'},how));
 await new Promise(go=>{C.add(C.btn('Start',go,{cls:'sc-go'}));
  if(n>=2&&C.desc.allowSkip!==false)C.add(C.btn('Skip this one',()=>C.finish({skipped:true}),{cls:'sc-yel',sub:'It has beaten you twice. The story carries on either way.'}));C.focus()});
 C.clear();let ended=false;
 C.win=async(score,text,extra)=>{if(ended||C.done)return;ended=true;C.onKey(null);score=clamp(score,0,1);
  fails[C.desc.kind]=score<.4?(fails[C.desc.kind]||0)+1:0;Object.assign(C.out,extra);
  for(const b of C.body.querySelectorAll('button')){b.release&&b.release();b.disabled=true}
  await C.wait(.5);C.clear();
  C.add(h('div',{class:'sc-h'},text||(score>=.7?'That went well.':score>=.4?'Good enough, with a few rough edges.':'That could have gone better. It is a complication, not the end.')));
  C.add(C.btn('Continue',()=>C.finish({score}),{cls:'sc-go'}));C.focus()};
 run()}
const meter=(label)=>{const i=h('i'),el=h('div',{class:'sc-meter'},h('span',null,label),h('div',{class:'sc-bar'},i));el.set=v=>i.style.width=clamp(v,0,1)*100+'%';return el};

/* ---------- remember ---------- */
function remember(C){
 const r=C.r,lv=level(C);let items=Array.isArray(C.d.items)?C.d.items.filter(x=>x&&x.q&&x.a!=null):[],study=null;
 if(!items.length){const col=['White','Dark blue','Red','Silver','Green'],veh=['pickup','sedan','SUV','van'],hat=['Ball cap','Straw hat','Grey beanie','No hat'],plate=()=>''+Math.floor(100+r()*900),tm=()=>(1+Math.floor(r()*11))+':'+pickOf(r,['05','20','35','50']);
  const c=pickOf(r,col),v=pickOf(r,veh),p=plate(),ha=pickOf(r,hat),t=tm();
  study=['The vehicle was a '+c.toLowerCase()+' '+v+'.','Plate ended in '+p+'.','Driver: '+ha.toLowerCase()+'.','The dash clock read '+t+'.'];
  items=shuffle(r,[{q:'What colour was the vehicle?',a:c,wrong:col.filter(x=>x!==c)},{q:'What kind of vehicle?',a:v,wrong:veh.filter(x=>x!==v)},{q:'How did the plate end?',a:p,wrong:[plate(),p.split('').reverse().join('')===p?plate():p.split('').reverse().join(''),plate()]},{q:'What was on the driver\'s head?',a:ha,wrong:hat.filter(x=>x!==ha)},{q:'What time was it?',a:t,wrong:[tm(),tm(),tm()]}])}
 else study=Array.isArray(C.d.study)?C.d.study:null;
 items=items.slice(0,1+lv+(study?0:1));
 game(C,'What do you remember?',study?'Take in the details, then answer. Press Hide when you have them.':'Think back over what you saw. Pick the answer that fits.',async()=>{
  if(study){C.add(h('div',{class:'sc-card'},h('small',null,'AT A GLANCE'),study.map(s=>h('div',null,s))));const bar=meter('Fading');C.add(bar);
   await new Promise(res=>{let left=14-lv*2+(1-pressure(C))*6,all=left;const off=C.loop(dt=>{left-=dt;bar.set(left/all);if(left<=0){off();res()}});C.add(C.btn('Hide it, ask me',()=>{off();res()},{cls:'sc-go'}));C.focus()})}
  let good=0;for(let i=0;i<items.length;i++){const q=items[i];C.clear();
   const seen=new Set([String(q.a)]),wrong=(q.wrong||[]).filter(w=>!seen.has(String(w))&&seen.add(String(w)));
   const opts=shuffle(r,[q.a,...shuffle(r,wrong.length?wrong:['Something else','No idea']).slice(0,3)]);
   C.add(h('div',{class:'sc-dim'},'Question '+(i+1)+' of '+items.length),h('div',{class:'sc-h'},q.q));
   const got=await choose(C,opts.map(o=>({id:String(o),t:String(o)})),0);const ok=got===String(q.a);good+=ok;C.picks.push(got);
   for(const b of C.body.querySelectorAll('[data-id]')){b.disabled=true;if(b.dataset.id===String(q.a)){b.style.opacity=1;b.setAttribute('aria-pressed','true');b.append(h('small',null,'✓ this one'))}else if(b.dataset.id===got){b.append(h('small',null,'✗ not this'))}}
   await C.wait(1.1)}
  C.win(good/items.length,good===items.length?'Clear as day.':good?'Some of it stuck.':'It is all a blur.',{correct:good,total:items.length})})}

/* ---------- landmark ---------- */
const MARKS={
 stockyards:{name:'The Stockyards',clues:[['Cattle lowing, and boots on brick.','steer'],['Warm string lights through a gap.','neon'],['A steam whistle from a tourist train.','rail']]},
 downtown:{name:'Downtown Fort Worth',clues:[['Tower lights, lined in yellow.','towers'],['A crosswalk chirping for nobody.','neon'],['Rail bells two blocks off.','rail']]},
 airport:{name:'Out by the airport',clues:[['A jet so low the walls hum.','jet'],['Another one, ninety seconds later.','jet'],['A shuttle brake hiss and rolling suitcases.','neon']]},
 arlington:{name:'Arlington, near the stadiums',clues:[['A whole crowd roars, far off.','stadium'],['Floodlights turn the sky white.','stadium'],['Fireworks. Somebody won.','neon']]},
 alliance:{name:'Alliance freight yards',clues:[['Couplers bang, long and slow.','rail'],['A cargo jet labours overhead.','jet'],['Truck reverse beepers, dozens of them.','tower']]},
 keller:{name:'Keller',clues:[['Sprinklers ticking across a lawn.','tower'],['A water tower against the sky.','tower'],['A school band practising, badly.','stadium']]},
 northside:{name:'The Northside',clues:[['A paleta cart bell.','neon'],['Accordion from a parked truck.','neon'],['Grain elevator fans droning.','tower']]}};
function glimpse(g,W,H,S,kind,t,n){box(g,'#030405',0,0,W,H);const cx=S.x+S.w/2,w=Math.min(S.w*.86,S.h*1.5,640),hh=Math.min(S.h*.8,w*.6),x=cx-w/2,y=S.y+(S.h-hh)/2,u=w/100,b=y+hh;
 g.save();g.beginPath();g.rect(x,y,w,hh);g.clip();box(g,lg(g,0,y,0,b,'#0a1024','#2a2440','#6a4050'),x,y,w,hh);const mv=reduced()?.3:(t*.12)%1;
 const D='#07080c';
 if(kind==='jet'){const px=x+w*(.15+mv*.7),py=y+hh*.3;poly(g,D,px-22*u,py,px+20*u,py-3*u,px+24*u,py,px+20*u,py+3*u);poly(g,D,px-4*u,py,px-14*u,py-15*u,px-7*u,py-15*u,px+9*u,py);poly(g,D,px-4*u,py,px-14*u,py+13*u,px-7*u,py+13*u,px+9*u,py);poly(g,D,px-18*u,py,px-25*u,py-9*u,px-20*u,py-9*u,px-12*u,py);glow(g,px+22*u,py,8*u,'#ffffff',.8);glow(g,px-10*u,py-15*u,5*u,'#ff6a4d',.8);box(g,D,x,b-7*u,w,7*u);for(let i=0;i<9;i++)glow(g,x+i*12*u+4*u,b-7*u,3*u,'#8ab8ff')}
 else if(kind==='rail'){box(g,D,x,b-10*u,w,10*u);for(let i=0;i<5;i++){const px=x+((i*24+mv*24)-12)*u;box(g,D,px,b-24*u,21*u,15*u);box(g,'#15161d',px+2*u,b-22*u,17*u,11*u)}box(g,'#111',x+70*u,b-40*u,2*u,40*u);const k=reduced()?1:Math.sin(t*TAU*.6)>0?1:0;glow(g,x+65*u,b-38*u,9*u,'#ff5a4a',k?.95:.25);glow(g,x+77*u,b-38*u,9*u,'#ff5a4a',k?.25:.95)}
 else if(kind==='steer'){box(g,D,x,b-9*u,w,9*u);g.strokeStyle=D;g.lineWidth=2.6*u;g.lineCap='round';g.beginPath();g.moveTo(x+22*u,b-31*u);g.quadraticCurveTo(x+30*u,b-22*u,x+44*u,b-27*u);g.moveTo(x+78*u,b-31*u);g.quadraticCurveTo(x+70*u,b-22*u,x+56*u,b-27*u);g.stroke();g.lineCap='butt';poly(g,D,x+43*u,b-29*u,x+57*u,b-29*u,x+54*u,b-14*u,x+50*u,b-9*u,x+46*u,b-14*u);for(let i=0;i<7;i++)box(g,D,x+i*16*u,b-19*u,2*u,19*u);box(g,D,x,b-15*u,w,1.5*u)}
 else if(kind==='towers'){for(const[px,ww,th]of[[8,14,36],[25,11,50],[39,16,42],[60,12,54],[76,17,30]]){box(g,D,x+px*u,b-th*u,ww*u,th*u);box(g,'#ffc629',x+px*u,b-th*u,ww*u,.7*u);box(g,'#ffc62966',x+px*u,b-th*u,.7*u,th*u);box(g,'#ffc62966',x+(px+ww-.7)*u,b-th*u,.7*u,th*u)}}
 else if(kind==='stadium'){for(const px of[20,80]){box(g,D,x+px*u,b-38*u,1.6*u,38*u);box(g,D,x+(px-7)*u,b-44*u,15*u,7*u);for(let i=0;i<8;i++)glow(g,x+(px-5+i%4*3.6)*u,b-(42.4-(i>3)*3)*u,5*u,'#f4f8ff',.9)}g.fillStyle=D;g.beginPath();g.ellipse(x+50*u,b+4*u,34*u,20*u,0,Math.PI,TAU);g.fill()}
 else if(kind==='tower'){box(g,D,x,b-8*u,w,8*u);for(const px of[-9,0,9])box(g,D,x+(58+px)*u,b-34*u,1.4*u,34*u);oval(g,D,x+58.7*u,b-39*u,15*u,9*u);poly(g,D,x+55*u,b-47*u,x+58.7*u,b-52*u,x+62*u,b-47*u);glow(g,x+58.7*u,b-52*u,4*u,'#ff6a4d');for(let i=0;i<6;i++){const px=x+(6+i*7)*u;box(g,D,px,b-13*u,6*u,6*u);box(g,'#ffcf80',px+2*u,b-11*u,2*u,2*u)}}
 else{box(g,D,x+18*u,b-36*u,64*u,36*u);g.strokeStyle='#7fd8ff';g.lineWidth=u;g.strokeRect(x+25*u,b-31*u,50*u,11*u);glow(g,x+50*u,b-25*u,30*u,'#7fd8ff',.35);g.fillStyle='#ffd0e0';g.font=`800 ${6*u}px Overpass,Arial`;g.textAlign='center';g.fillText('OPEN LATE',x+50*u,b-23*u);for(let i=0;i<10;i++)glow(g,x+i*11*u,b-40*u+Math.sin(i)*2*u,3.5*u,'#ffd070')}
 /* slats you are looking through */
 g.fillStyle='#030405';for(let i=0;i<8;i++)g.fillRect(x+i*w/8+w/16,y,w*(.028-n*.008),hh);
 g.restore();g.strokeStyle='#ffffff30';g.lineWidth=2;g.strokeRect(x,y,w,hh);return[x+w*.5,y+hh*.88,u]}
function landmark(C){
 const r=C.r,lv=level(C),keys=Object.keys(MARKS);
 let ans=C.d.answer,clues=Array.isArray(C.d.clues)&&C.d.clues.length?C.d.clues:null,opts=Array.isArray(C.d.options)&&C.d.options.length>1?C.d.options.map(o=>typeof o==='string'?{id:o,t:(MARKS[o]||{}).name||o}:o):null;
 if(!ans&&opts)ans=opts[0].id;
 if(!ans)ans=pickOf(r,keys);
 if(!clues)clues=shuffle(r,(MARKS[ans]||MARKS.downtown).clues).map(c=>({t:c[0],glimpse:c[1]}));
 clues=clues.map(c=>typeof c==='string'?{t:c}:c);
 if(!opts)opts=shuffle(r,[ans,...shuffle(r,keys.filter(k=>k!==ans)).slice(0,1+lv)]).map(k=>({id:k,t:(MARKS[k]||{}).name||k}));
 else{opts=shuffle(r,opts);if(!opts.some(o=>o.id===ans))opts[0]={id:ans,t:(MARKS[ans]||{}).name||ans}}
 game(C,'Where are you?','You can barely see out. Each clue narrows it down. Guess early if you are sure.',()=>{
  let n=0;const kinds=['neon','tower','rail','jet'];
  C.art=(g,W,H,S)=>{const[x,y,u]=glimpse(g,W,H,S,clues[n].glimpse||kinds[n%4],C.t,n);box(g,'#c9a46a',x-3*u,y-2*u,6*u,3.6*u,2);box(g,'#3a2a18',x-2*u,y-u,4*u,.5*u);box(g,'#3a2a18',x-2*u,y+.2*u,3*u,.5*u);spot(C,'stencil','a stencil near your shoe','Sprayed on the floor: PROPERTY OF BUCKNER HAULING. Whatever you are in, somebody will know that name.',x,y);if(!C.found.has('stencil'))glint(g,x+4*u,y-3*u,C.t)};
  const show=()=>{C.clear();C.add(h('div',{class:'sc-dim'},'Clue '+(n+1)+' of '+clues.length),clues.slice(0,n+1).map((c,i)=>h('p',{class:i===n?'sc-h':'sc-dim'},c.t)));
   if(n<clues.length-1)C.add(C.btn('Wait and listen',()=>{n++;show()},{cls:'sc-yel',sub:'Surer, but slower'}));
   C.add(h('div',{class:'sc-grid'},opts.map((o,i)=>{const b=C.btn(o.t,()=>{C.picks.push(o.id);const ok=o.id===ans;C.win(ok?1-n*.15:.15,ok?'You know exactly where this is.':'Not quite. You will find out where soon enough.',{correct:ok,cluesUsed:n+1})},{id:o.id});b.dataset.n=i+1;return b})));C.focus()};
  show()})}

/* ---------- ordering / picking cards: timeline, contradict, evidence, match ---------- */
function timeline(C){
 let ev=(Array.isArray(C.d.events)&&C.d.events.length>2?C.d.events:journalOf(C)).map(e=>typeof e==='string'?e:e.text||e.t).filter(Boolean);
 if(ev.length<3)ev=['You pulled out of the lot.','Headlights settled in behind you.','They stayed through two turns.','You stopped under a light.','Someone walked up to your window.'];
 const n=Math.min(3+level(C),ev.length,6);ev=ev.slice(-n);
 game(C,'Put it in order','Tap the moments from first to last. Tap a numbered one to take it back.',()=>{
  const order=shuffle(C.r,ev.map((_,i)=>i));if(order.every((v,i)=>v===i))order.reverse();const chosen=[];let tries=0;
  C.add(h('div',{class:'sc-h'},'What happened first?'));
  const btns=order.map((i,k)=>{const tag=h('b',{style:'display:inline-block;min-width:1.7em;color:#00664a'}),b=C.btn('',()=>{const at=chosen.indexOf(i);at<0?chosen.push(i):chosen.splice(at,1);upd()});b.append(tag,ev[i]);b.tag=tag;b.i=i;b.dataset.n=k+1;C.add(b);return b});
  const go=C.btn('That is how it went',()=>{const good=chosen.filter((v,i)=>v===i).length;C.picks.push(...chosen.map(String));
   if(good<n&&!tries&&level(C)<3){tries=1;for(const b of btns)if(chosen.indexOf(b.i)!==b.i)b.append(h('small',null,'✗ does not sit right here'));chosen.length=0;upd();return}
   C.win(clamp(good/n-tries*.15,0,1),good===n?'Your account hangs together.':'There are gaps in your account.',{correct:good,total:n})},{cls:'sc-go'});
  C.add(go);
  function upd(){for(const b of btns){const at=chosen.indexOf(b.i);b.tag.textContent=at<0?'·':at+1+'.';b.tag.style.color=at<0?'#ffc629':'#00664a';b.setAttribute('aria-pressed',at>=0)}go.disabled=chosen.length<n}
  upd();C.focus()})}
const CONTRA=[{evidence:'Receipt: fuel paid at 11:14 pm, Keller.',statements:['I filled up a little after eleven.','I was home in bed by ten thirty.','The station lights were on.'],answer:1},
 {evidence:'Weather log: dry all evening.',statements:['I had the window down.','I could not see for the rain on my windshield.','Traffic was light.'],answer:1},
 {evidence:'Photo: the truck has a dented left rear door.',statements:['The truck was white.','It passed me on the right.','I saw it up close and it did not have a scratch.'],answer:2},
 {evidence:'Phone record: a two minute call at 11:30.',statements:['My phone was dead all night.','I pulled over once.','I did not know the other driver.'],answer:0}];
function contradict(C){
 let rounds=Array.isArray(C.d.rounds)?C.d.rounds:C.d.statements?[C.d]:null;
 rounds=(rounds||shuffle(C.r,CONTRA)).filter(x=>x&&Array.isArray(x.statements)).slice(0,rounds?5:1+level(C));if(!rounds.length)rounds=CONTRA.slice(0,2);
 game(C,'Find the clash','One statement cannot be true if the evidence is. Tap it.',async()=>{let good=0;
  for(let i=0;i<rounds.length;i++){const q=rounds[i],ans=+q.answer||0;C.clear();if(q.who)speak(C,q.who);
   C.add(h('div',{class:'sc-card'},h('small',null,'EVIDENCE  '+(i+1)+'/'+rounds.length),q.evidence||C.d.evidence||'The record as you know it.'));
   const got=await choose(C,q.statements.map((s,k)=>({id:String(k),t:'“'+s+'”'})),0);const ok=+got===ans;good+=ok;C.picks.push(got);
   for(const b of C.body.querySelectorAll('[data-id]')){b.disabled=true;if(+b.dataset.id===ans){b.style.opacity=1;b.setAttribute('aria-pressed','true');b.append(h('small',null,'✓ '+(q.why||'This is the one that cannot be true.')))}else if(b.dataset.id===got){b.style.opacity=1;b.append(h('small',null,'✗ that one can still be true'))}}
   await C.wait(1.6)}
  C.win(good/rounds.length,null,{correct:good,total:rounds.length})})}
function evidence(C){
 let items=Array.isArray(C.d.items)&&C.d.items.length?C.d.items:[{t:'Gas receipt with a time stamp',good:true},{t:'Photo of your undamaged bumper',good:true},{t:'A witness who saw you stopped',good:true},{t:'Your opinion of the other driver',good:false},{t:'A receipt from last month',good:false},{t:'A song you had on',good:false}];
 items=items.map((o,i)=>typeof o==='string'?{id:o,t:o}:Object.assign({id:String(i)},o));
 const known=items.some(o=>o.good!=null),max=+C.d.max||(known?items.filter(o=>o.good).length:3)||1;
 game(C,'What do you show?',C.d.claim?'Your claim: '+C.d.claim:'Pick what backs up your side. Weak items hurt more than they help.',()=>{
  const on=new Set;C.add(h('div',{class:'sc-h'},'Choose up to '+max));
  const btns=shuffle(C.r,items).map((o,k)=>{const b=C.btn(o.t,()=>{on.has(o)?on.delete(o):on.size<max&&on.add(o);upd()},{sub:o.d,id:o.id});b.dataset.n=k+1;b.o=o;return b});
  const go=C.btn('',()=>{const sel=[...on],g=sel.filter(o=>o.good).length,bad=sel.length-g,need=items.filter(o=>o.good).length||1;C.picks.push(...sel.map(o=>o.id));
   C.win(known?clamp((g-bad*.5)/Math.min(need,max),0,1):sel.length?1:.5,known?(bad?'Some of that will not help you.':g?'That is a solid showing.':'You have shown them nothing.'):'Submitted.',{shown:sel.map(o=>o.id)})},{cls:'sc-go'});
  function upd(){for(const b of btns)b.setAttribute('aria-pressed',on.has(b.o));go.textContent=on.size?'Present '+on.size:'Present nothing'}
  C.add(h('div',{class:'sc-wide',style:'display:flex;flex-direction:column;gap:8px'},btns),go);upd();C.focus()})}
function match(C){
 let pairs=Array.isArray(C.d.pairs)?C.d.pairs.filter(p=>p&&p.w&&p.e):[];
 if(pairs.length<2)pairs=[{w:'Night clerk: "I only heard the horn."',e:'The near miss at the pumps'},{w:'Trucker: "Saw hazards on the shoulder."',e:'You stopping to wait'},{w:'Jogger: "Somebody left in a hurry."',e:'The pickup pulling out'},{w:'Neighbor: "Lights, then two doors."',e:'The stranger getting in'}];
 pairs=pairs.slice(0,Math.min(2+level(C),4));
 game(C,'Who saw what?','Tap an account, then the moment it describes.',()=>{
  const ord=shuffle(C.r,pairs.map((_,i)=>i)),made=pairs.map(()=>null);let sel=0;
  C.add(h('div',{class:'sc-dim'},'Accounts'));
  const ws=pairs.map((p,i)=>{const s=h('small'),b=C.btn(p.w,()=>{sel=i;upd()});b.append(s);b.s=s;C.add(b);return b});
  C.add(h('div',{class:'sc-dim'},'Moments'));
  const es=ord.map((i,k)=>{const b=C.btn(pairs[i].e,()=>{const prev=made.indexOf(i);if(prev>=0)made[prev]=null;made[sel]=i;const nx=made.indexOf(null);if(nx>=0)sel=nx;upd()});b.dataset.n=k+1;b.i=i;return b});
  C.add(h('div',{class:'sc-grid'},es));
  const go=C.btn('That matches',()=>{const good=made.filter((v,i)=>v===i).length;C.picks.push(...made.map(String));C.win(good/pairs.length,null,{correct:good,total:pairs.length})},{cls:'sc-go'});C.add(go);
  function upd(){ws.forEach((b,i)=>{b.setAttribute('aria-pressed',i===sel);b.s.textContent=made[i]==null?(i===sel?'▶ now pick a moment below':''):'→ '+pairs[made[i]].e});es.forEach(b=>b.style.opacity=made.includes(b.i)?.55:1);go.disabled=made.includes(null)}
  upd();C.focus()})}

/* ---------- composure ---------- */
function composure(C){
 const lv=level(C),pr=pressure(C),dur=20+lv*4;
 const asks=Array.isArray(C.d.asks)&&C.d.asks.length?C.d.asks:[{t:'"Do you know why I stopped you?"',opts:[{id:'honest',t:'Say what you know'},{id:'no',t:'"No, officer."'},{id:'joke',t:'Try a joke'}]},{t:'"Where are you coming from?"',opts:[{id:'plain',t:'Tell them plainly'},{id:'vague',t:'"Around."'}]},{t:'"Anything you want to tell me?"',opts:[{id:'calm',t:'Stay with the facts'},{id:'silent',t:'"I would rather not guess."'}]}];
 game(C,'Keep your breathing steady','Hold the button (or Space) to breathe in, let go to breathe out. Keep the white dot inside the moving yellow band while you answer.',()=>{
  let held=false,v=.5,t=0,inT=0,all=0,ai=0,waiting=0;
  const band=()=>.5+.3*Math.sin(t*TAU/(6.4-lv*.5-pr)),half0=.19-lv*.025;let half=half0;
  C.onFound=()=>{half=half0+.04};
  C.art=(g,W,H,S,C2)=>{drawPlace(g,W,H,S,C2);const x=S.x+S.w-46,y=S.y+18,hh=S.h-42,Y=k=>y+hh*(1-k),b=band();
   box(g,'#000a',x-24,y-10,48,hh+20,24);box(g,'#ffc62955',x-18,Y(clamp(b+half,0,1)),36,Y(clamp(b-half,0,1))-Y(clamp(b+half,0,1)),8);box(g,'#ffc629',x-18,Y(clamp(b+half,0,1)),36,3);box(g,'#ffc629',x-18,Y(clamp(b-half,0,1))-3,36,3);
   const ok=Math.abs(v-b)<=half;oval(g,'#fff',x,Y(v),11,11);if(ok){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x,Y(v),17,0,TAU);g.stroke()}
   g.fillStyle='#f6f4ec';g.font='800 13px Overpass,Arial';g.textAlign='right';g.fillText(ok?'steady':v>b?'let out':'breathe in',x-30,Y(v)+5)};
  const q=h('p',{class:'sc-h',style:'min-height:2.3em'},'Easy. In, and out.'),row=h('div',{style:'display:flex;flex-direction:column;gap:8px;min-height:0'}),prog=meter('Hold on'),pad=C.pad('Hold to breathe in',()=>held=true,()=>held=false);
  C.add(q,row,pad,prog);
  C.onKey((k,d)=>pad.hold(k,d));
  C.loop(dt=>{t+=dt;v=clamp(v+(held?1:-1)*dt*(.34+.03*lv),0,1);if(t>2){all+=dt;if(Math.abs(v-band())<=half)inT+=dt}prog.set(t/dur);
   if(ai<asks.length&&!waiting&&t>3+ai*(dur-6)/asks.length){waiting=1;const a=asks[ai];q.textContent=a.t;row.replaceChildren(...a.opts.slice(0,3).map((o,i)=>{const b=C.btn(o.t,()=>{C.picks.push(o.id);row.replaceChildren();ai++;waiting=0;q.textContent='Breathe.'},{sub:o.risk});b.dataset.n=i+1;return b}))}
   if(t>=dur&&(!waiting||t>dur+6)){const s=clamp(inT/Math.max(1,all)*1.25,0,1);C.win(s,s>=.7?'Your voice comes out even.':s>=.4?'A little shaky, but you get through it.':'Your voice gives you away.')}})})}

/* ---------- logic: code, wires, slide ---------- */
function puzCode(C,el,done){const r=C.r,lv=level(C),n=lv>1?4:3;const code=shuffle(r,[0,1,2,3,4,5,6,7,8,9]).slice(0,n),sum=code[0]+code[n-1];
 const clue=(g)=>{let p=0,w=0;g.forEach((d,i)=>{if(code[i]===d)p++;else if(code.includes(d))w++});return[p,w]};
 /* clues that pin down exactly one code */
 let cand=[];const all=[];(function gen(a){if(a.length===n){all.push(a);return}for(let d=0;d<10;d++)if(!a.includes(d))gen([...a,d])})([]);cand=all;const clues=[];
 for(let i=0;i<400&&cand.length>1&&clues.length<6;i++){let best=null,bs=1e9;for(let k=0;k<18;k++){const g=all[Math.floor(r()*all.length)],[p,w]=clue(g);if(p===n)continue;const left=cand.filter(c=>{let a=0,b=0;g.forEach((d,j)=>{if(c[j]===d)a++;else if(c.includes(d))b++});return a===p&&b===w}).length;if(left<bs){bs=left;best=[g,p,w,left]}}
  if(best){const[g,p,w]=best;cand=cand.filter(c=>{let a=0,b=0;g.forEach((d,j)=>{if(c[j]===d)a++;else if(c.includes(d))b++});return a===p&&b===w});clues.push(best)}}
 const hint=cand.length>1?'The first digit is '+code[0]+'.':null;
 let entry=[],tries=3;const disp=h('div',{class:'sc-h',style:'font-size:30px;letter-spacing:.3em;text-align:center'}),msg=h('div',{class:'sc-dim'},tries+' tries. No digit repeats.');
 const upd=()=>disp.textContent=Array.from({length:n},(_,i)=>entry[i]??'_').join('');
 const key=d=>{if(entry.includes(d)||entry.length>=n)return;entry.push(d);upd();if(entry.length===n){if(entry.every((v,i)=>v===code[i]))return done(1-(3-tries)*.2);tries--;const[p,w]=clue(entry);msg.textContent=`Wrong: ${p} in place, ${w} out of place. ${tries} left.`;entry=[];C.wait(.4).then(upd);if(!tries)done(.1)}};
 el.append(h('div',{class:'sc-h'},'Door keypad'),h('div',{style:'font-variant-numeric:tabular-nums'},clues.map(([g,p,w])=>h('div',null,h('b',{style:'letter-spacing:.2em;color:#ffc629'},g.join('')),`  ${p} in place, ${w} elsewhere`)),hint?h('div',null,hint):null),disp,msg,
  h('div',{style:'display:grid;grid-template-columns:repeat(6,1fr);gap:6px'},[1,2,3,4,5,6,7,8,9,0].map(d=>C.btn(String(d),()=>key(d),{cls:'sc-yel'})),h('button',{class:'sc-btn',style:'grid-column:span 2;text-align:center',onclick:()=>{entry.pop();upd()}},'Undo')));
 const note=h('div',{class:'sc-h'},'That sticky note: the first digit is '+code[0]+'.');const tell=()=>{if(C.found.has('note'))disp.before(note)};C.onFound=id=>{id==='note'&&tell()};tell();
 upd();C.onKey((k,d)=>{if(!d)return false;if(/^\d$/.test(k)){key(+k);return true}if(k==='Backspace'){entry.pop();upd();return true}return false})}
function puzWires(C,el,done){const r=C.r,n=3+level(C),names='ABCDEF'.slice(0,n).split(''),perm=shuffle(r,names.map((_,i)=>i)),start=Math.floor(r()*n);
 const cv=h('canvas',{width:640,height:300,style:'width:100%;height:auto;max-height:32vh;object-fit:contain;background:#101316;border-radius:12px'});
 const g=cv.getContext('2d'),X=i=>50+i*540/(n-1),paths=names.map((_,i)=>({x0:X(i),x1:X(perm[i]),a:X(Math.floor(r()*n))+r()*30-15,b:X(Math.floor(r()*n))+r()*30-15}));
 const draw=hi=>{g.clearRect(0,0,640,300);g.lineCap='round';paths.forEach((p,i)=>{g.beginPath();g.moveTo(p.x0,46);g.bezierCurveTo(p.a,150,p.b,150,p.x1,254);const on=i===start||i===hi;g.strokeStyle='#101316';g.lineWidth=13;g.stroke();g.strokeStyle=on&&hi!=null?'#ffc629':'#b9bab4';g.lineWidth=hi===i?8:5;g.stroke()});
  g.font='800 30px Overpass,Arial';g.textAlign='center';names.forEach((s,i)=>{g.fillStyle=i===start?'#ffc629':'#3a4046';g.fillRect(X(i)-22,8,44,36);g.fillStyle=i===start?'#1c1d1f':'#f6f4ec';g.fillText(i===start?'⚡':'·',X(i),37);g.fillStyle='#f6f4ec';g.fillRect(X(i)-22,256,44,36);g.fillStyle='#1c1d1f';g.fillText(s,X(i),285)})};
 draw();let tries=2;const msg=h('div',{class:'sc-dim'},'Follow the wire from ⚡ down. Which terminal does it feed?');
 el.append(h('div',{class:'sc-h'},'Trace the wire'),msg,cv,h('div',{class:'sc-row'},names.map((s,i)=>{const b=C.btn(s,()=>{if(perm[start]===i){draw(start);done(tries===2?1:.6)}else{tries--;b.disabled=true;msg.textContent='That one is dead. '+tries+' try left.';if(!tries){draw(start);done(.1)}}},{cls:'sc-yel'});b.dataset.n=i+1;return b})));C.onKey(null)}
/* sliding boxes on 5x5: get the yellow crate (row 2) out to the right */
function slideGen(r,lv){const N=5,cells=b=>Array.from({length:b.l},(_,i)=>b.h?(b.y*N+b.x+i):((b.y+i)*N+b.x));
 const occ=(bs,pos,skip)=>{const s=new Set;bs.forEach((b,i)=>{if(i===skip)return;cells(at(b,pos[i])).forEach(c=>s.add(c))});return s};
 const at=(b,p)=>b.h?{...b,x:p}:{...b,y:p};
 const moves=(bs,pos)=>{const out=[];bs.forEach((b,i)=>{const o=occ(bs,pos,i);for(const d of[-1,1]){const p=pos[i]+d;if(p<0||p+b.l>N)continue;if(cells(at(b,p)).some(c=>o.has(c)))continue;const q=pos.slice();q[i]=p;out.push(q)}});return out};
 const solve=(bs,pos)=>{const seen=new Set([pos.join()]);let fr=[pos],d=0;while(fr.length&&d<40){const nx=[];for(const p of fr){if(p[0]===N-2)return d;for(const q of moves(bs,p)){const k=q.join();if(!seen.has(k)){seen.add(k);nx.push(q)}}}fr=nx;d++}return -1};
 const want=[4,6,9][lv-1];let best=null;
 for(let t=0;t<160;t++){const bs=[{x:0,y:2,l:2,h:1}];const used=new Set([10,11]);
  for(let i=0;i<30&&bs.length<5+lv;i++){const b={h:r()<.3,l:r()<.25?3:2};b.x=Math.floor(r()*(b.h?N-b.l+1:N));b.y=Math.floor(r()*(b.h?N:N-b.l+1));if(b.h&&b.y===2)continue;if(bs.length<3){b.h=false;b.x=2+Math.floor(r()*3);b.y=Math.floor(r()*2)+(b.l===2?1:0)}const c=cells(b);if(c.some(v=>used.has(v)))continue;c.forEach(v=>used.add(v));bs.push(b)}
  const pos=bs.map(b=>b.h?b.x:b.y),d=solve(bs,pos);if(d>0&&(!best||Math.abs(d-want)<Math.abs(best.d-want))){best={bs,pos,d};if(d>=want&&d<=want+3)break}}
 return best||{bs:[{x:0,y:2,l:2,h:1},{x:3,y:1,l:2,h:0}],pos:[0,1],d:2}}
function puzSlide(C,el,done){const{bs,pos,d}=slideGen(C.r,level(C)),N=5,start=pos.slice();let moves=0,sel=0;
 const cv=h('canvas',{width:500,height:500,tabindex:0,style:'width:min(100%,34vh);min-width:220px;align-self:center;touch-action:none;background:#101316;border-radius:12px','aria-label':'sliding boxes'}),g=cv.getContext('2d'),msg=h('div',{class:'sc-dim'});
 const C2=88,O=20,rect=i=>{const b=bs[i],x=b.h?pos[i]:b.x,y=b.h?b.y:pos[i];return[O+x*C2+4,O+y*C2+4,(b.h?b.l:1)*C2-8,(b.h?1:b.l)*C2-8]};
 const draw=()=>{g.clearRect(0,0,500,500);g.fillStyle='#1c2126';g.fillRect(O,O,440,440);g.fillStyle='#ffc629';g.fillRect(O+440,O+2*C2+4,20,80);g.font='800 22px Overpass,Arial';g.textAlign='center';g.fillText('▶',480,O+2*C2+52);
  bs.forEach((b,i)=>{const[x,y,w,hh]=rect(i);box(g,i?'#6e5a40':'#ffc629',x,y,w,hh,10);box(g,i?'#86704f':'#ffe08a',x,y,w,9,5);g.strokeStyle=i===sel?'#fff':'#0006';g.lineWidth=i===sel?6:3;g.strokeRect(x+3,y+3,w-6,hh-6);g.fillStyle=i?'#f6f4ec':'#1c1d1f';g.font='800 34px Overpass,Arial';g.fillText(b.h?'↔':'↕',x+w/2,y+hh/2+12)});
  msg.textContent='Get the yellow crate out. Swipe a box, or tap its end. Moves: '+moves+' (best '+d+')'};
 let over=false;
 const move=(i,dir)=>{if(over)return;const b=bs[i],p=pos[i]+dir;sel=i;
  const occ=new Set;bs.forEach((o,k)=>{if(k===i)return;for(let j=0;j<o.l;j++)occ.add(o.h?o.y*N+pos[k]+j:(pos[k]+j)*N+o.x)});
  let ok=p>=0&&p+b.l<=N;if(ok)for(let j=0;j<b.l;j++)if(occ.has(b.h?b.y*N+p+j:(p+j)*N+b.x))ok=false;
  if(ok){pos[i]=p;moves++;if(!i&&p===N-2){over=true;done(clamp(1-(moves-d)/(d*4),.5,1))}}draw()};
 let down=null;const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*500/r.width,(e.clientY-r.top)*500/r.height]};
 C.on(cv,'pointerdown',e=>{e.preventDefault();const[x,y]=pt(e),i=bs.findIndex((_,k)=>{const[a,b,w,hh]=rect(k);return x>=a&&x<=a+w&&y>=b&&y<=b+hh});down=i<0?null:{i,x,y,moved:false};if(i>=0){sel=i;draw();try{cv.setPointerCapture(e.pointerId)}catch{}}});
 C.on(cv,'pointermove',e=>{if(!down)return;const[x,y]=pt(e),b=bs[down.i],dd=b.h?x-down.x:y-down.y;if(Math.abs(dd)>C2*.55){move(down.i,Math.sign(dd));down.x=x;down.y=y;down.moved=true}});
 C.on(cv,'pointerup',e=>{if(down&&!down.moved){const[x,y]=pt(e),[a,b,w,hh]=rect(down.i),k=bs[down.i].h?(x-a)/w:(y-b)/hh;move(down.i,k<.5?-1:1)}down=null});
 C.on(cv,'pointercancel',()=>down=null);
 C.onKey((k,dn)=>{if(!dn)return false;if(document.activeElement&&document.activeElement.tagName==='BUTTON'&&(k===' '||k==='Enter'))return false;
  if(k===' '||k==='Shift'){sel=(sel+1)%bs.length;draw();return true}const m={ArrowLeft:[1,-1],ArrowRight:[1,1],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];if(m){if(bs[sel].h==m[0])move(sel,m[1]);else{sel=(sel+1)%bs.length;draw()}return true}return false});
 el.append(h('div',{class:'sc-h'},'Shift the boxes'),msg,cv,C.btn('Reset the boxes',()=>{pos.splice(0,pos.length,...start);moves=0;draw()}));
 if(!coarse())el.append(h('div',{class:'sc-dim'},'Keys: Space picks a box, arrows slide it.'));draw()}
function logic(C){
 const all={code:puzCode,wires:puzWires,slide:puzSlide};
 let list=[].concat(C.d.puzzles||C.d.puzzle||[]).filter(k=>all[k]);if(!list.length)list=shuffle(C.r,Object.keys(all)).slice(0,level(C)>1?3:2);
 game(C,list.length>1?'A couple of problems':'One problem','Think it through. There is no clock on this.',async()=>{let sum=0;
  for(const k of list){C.clear();C.onKey(null);const el=h('div',{style:'display:flex;flex-direction:column;gap:9px'});C.add(el);
   await new Promise(res=>{let done=false;all[k](C,el,s=>{if(done)return;done=true;sum+=s;for(const b of el.querySelectorAll('button'))b.disabled=true;el.append(h('div',{class:'sc-h'},s>.3?'✓ It gives.':'✗ No luck with that one.'));el.lastChild.scrollIntoView({block:'nearest'});C.wait(1.1).then(res)});
    C.add(C.btn('Give up on this one',()=>{if(!done){done=true;res()}}));C.focus()})}
  C.win(sum/list.length,null,{solved:sum,total:list.length})})}

/* ---------- hide ---------- */
function hide(C){
 const lv=level(C),pr=pressure(C),dur=26+lv*4;
 game(C,'Stay hidden','Someone is searching. Hold "Hold breath" (Space) only while they are close. When you hear something, say which side (arrows). Touch nothing else.',()=>{
  let lungs=1;C.onFound=()=>{lungs=.7};
  let t=0,pos=-1.3,dir=1,air=1,held=false,noise=0,gasp=0,ev=null,evT=4,heard=0,asked=0,pause=0;
  const status=h('div',{class:'sc-h',style:'min-height:2.3em','aria-live':'assertive'}),m1=meter('Breath'),m2=meter('Noise made'),
   pad=C.pad('Hold breath',()=>held=true,()=>held=false,[' ','ArrowDown','Enter']);
  const side=s=>{if(!ev){noise+=.04;status.textContent='You shifted for nothing.';return}const ok=s===ev.s;heard+=ok;if(!ok)noise+=.08;C.picks.push(s<0?'left':'right');status.textContent=ok?'Right. They are moving off that way.':'Wrong side.';if(ok)dir=-s;ev=null};
  const bl=C.btn('◀ Left',()=>side(-1),{cls:'sc-yel'}),br=C.btn('Right ▶',()=>side(1),{cls:'sc-yel'});
  C.add(status,h('div',{class:'sc-row',style:'align-items:stretch'},bl,pad,br),m1,m2);
  C.onKey((k,d)=>{if(d&&(k==='ArrowLeft'||k==='a')){side(-1);return true}if(d&&(k==='ArrowRight'||k==='d')){side(1);return true}return pad.hold(k,d)});
  const near=()=>Math.abs(pos)<.5;
  C.art=(g,W,H,S)=>{box(g,'#020304',0,0,W,H);const cx=S.x+S.w/2,w=Math.min(S.w,760),y=S.y+S.h*.12,hh=S.h*.76,u=Math.min(w/100,S.h/60),x0=cx-w/2;
   g.save();g.beginPath();g.rect(x0,y,w,hh);g.clip();box(g,'#10141c',x0,y,w,hh);box(g,'#1a1d24',x0,y+hh*.76,w,hh);
   const sx=cx+pos*w*.5;poly(g,'#ffe6a033',sx+3*u,y+hh*.5,sx+dir*55*u,y+hh*.55,sx+dir*55*u,y+hh*1.05);glow(g,sx+dir*30*u,y+hh*.8,24*u,'#ffe6a0',.45);
   if(Math.abs(pos)<1.1){person(g,sx,y+hh*.78,hh*.62,'searcher','#ffe6a0',dir,t,'#06070a');for(const k of[-1,1])box(g,'#06070a',sx+k*hh*.08-2*u,y+hh*.76,4*u,hh*.24);glow(g,sx+dir*4*u,y+hh*.56,7*u,'#fff4cc')}
   g.restore();
   g.fillStyle='#020304';const gap=hh/7;for(let i=0;i<=7;i++)g.fillRect(x0,y+i*gap-gap*.19,w,gap*.38);
   const mx=x0+w*.16,my=y+hh*.9;box(g,'#d8503a',mx-2*u,my-1.3*u,4*u,2.6*u,2);box(g,'#f4efe2',mx-1.4*u,my-.5*u,2.8*u,.8*u);spot(C,'rag','something by your knee','A matchbook from a diner on Belknap, and a clean shop rag. The rag over your mouth: each breath lasts longer now.',mx,my);if(!C.found.has('rag'))glint(g,mx+3*u,my-2*u,t)
   if(near()){g.strokeStyle='#ffc629';g.lineWidth=3;g.strokeRect(x0+2,y+2,w-4,hh-4)}
   g.fillStyle='#f6f4ec';g.textAlign='center';g.font=`800 ${Math.max(14,3.4*u)}px Overpass,Arial`;g.fillText(near()?'CLOSE':Math.abs(pos)<.9?'nearer':'far',cx,y-6);
   if(ev){const k=reduced()?1:.5+.5*(1-(ev.left%1));g.globalAlpha=1;g.strokeStyle='#f6f4ec';g.lineWidth=3;const ex=cx+ev.s*w*.38,ey=y+hh*.3;for(let i=1;i<4;i++){g.beginPath();g.arc(ex,ey,i*4*u*k,ev.s<0?TAU*.33:-TAU*.17,ev.s<0?TAU*.67:TAU*.17);g.stroke()}g.fillText(ev.w,ex,ey-14*u)}};
  status.textContent='Be still.';
  C.loop(dt=>{t+=dt;gasp-=dt;pause-=dt;
   if(pause<=0){pos+=dir*dt*(.19+lv*.035+pr*.04)*(Math.abs(pos)<.3?.55:1);if(C.r()<dt*.08)pause=1+C.r()}
   if(Math.abs(pos)>1.4){pos=Math.sign(pos)*1.4;dir=-Math.sign(pos);pause=C.r()*1.5}
   if(held&&air>0&&gasp<=0){air-=dt*(.17+lv*.015)*lungs;if(air<=0){air=0;gasp=2.5;noise+=.18;status.textContent='You gasp.';pad.release();held=false;C.vib()}}
   else air=Math.min(1,air+dt*.3);
   if(near()&&(!held||gasp>0)){noise+=dt*(.07+lv*.02);if(!ev)status.textContent='They are close. Hold it.'}
   else if(!ev&&gasp<=0&&!near()&&Math.abs(pos)>.8)status.textContent=held?'Save your air.':'Breathe while you can.';
   evT-=dt;if(evT<=0&&!ev){ev={s:C.r()<.5?-1:1,left:3.2-lv*.4,w:pickOf(C.r,['gravel','a door','keys','a cough','boots'])};asked++;status.textContent='Which side was that?';evT=6+C.r()*3}
   if(ev){ev.left-=dt;if(ev.left<=0){ev=null;noise+=.03}}
   m1.set(air);m2.set(noise);
   if(noise>=1)C.win(.12,'The light finds you. So much for that.',{caught:true});
   else if(t>=dur)C.win(clamp(1-noise*.7-(asked-heard)*.05,0,1),noise<.4?'The steps fade. You are still here.':'They leave, but not quite satisfied.',{caught:false})})})}

/* ---------- timing: slip past a guard ---------- */
function timing(C){
 const lv=level(C),pr=pressure(C),who=C.d.guard||'the guard';
 game(C,'Get the key, get out','Hold "Creep" (Space) while '+who+' looks away, and freeze when the yellow beam swings your way. Crates hide you. Grab the key on the middle crate. Toss a bolt (B) to draw them off.',()=>{
  let held=false,x=.04,t=0,phase=0,pt=2.2,alerts=0,flash=0,caught=0,key=false,bolts=2,lure=0,lx=0,gp=.68,face=1,warn=0,step=0;
  const covers=[.04,.27,.48,.79],max=3,keyAt=.48;C.onFound=()=>{warn=.5};
  const dur=()=>[2.5-lv*.25-pr*.4+C.r()*1.2,1.05-lv*.12+warn,1.3+C.r()*.9+lv*.15][phase];
  const inCover=()=>covers.some(c=>Math.abs(x-c)<.05);
  const status=h('div',{class:'sc-h',style:'min-height:2.3em'}),al=h('div',{class:'sc-dim'}),pad=C.pad('Creep',()=>held=true,()=>held=false,[' ','Enter','ArrowRight']);
  const toss=()=>{if(!bolts||C.done||lure>0)return;bolts--;lure=3.6;lx=clamp(x-.02,.05,.4)<gp-.2?.93:.05;phase=0;pt=3.6;bt.textContent='Toss a bolt ('+bolts+')';bt.disabled=!bolts;C.picks.push('bolt');C.vib()};
  const bt=C.btn('Toss a bolt (2)',toss,{cls:'sc-yel'});
  const upd=()=>{al.textContent='Noticed: '+'●'.repeat(alerts)+'○'.repeat(max-alerts)+(key?'   Key: got it':'   Key: not yet')};upd();
  C.add(status,al,h('div',{class:'sc-row',style:'align-items:stretch'},bt,pad));C.onKey((k,d)=>{if(d&&(k==='b'||k==='ArrowUp')){toss();return true}return pad.hold(k,d)});
  C.art=(g,W,H,S)=>{box(g,'#10131a',0,0,W,H);const w=Math.min(S.w,900),ox=S.x+(S.w-w)/2,u=Math.min(w/72,S.h/58),fy=S.y+S.h*.76,X=k=>ox+w*(.07+k*.86),sway=reduced()?0:Math.sin(t*.4)*u;
   box(g,lg(g,0,fy-60*u,0,fy,'#161b26','#242833'),0,0,W,fy);
   for(let i=-1;i<7;i++){const px=ox+w*(i*.19)-x*w*.08;box(g,'#1b202b',px,fy-52*u,w*.13,52*u);box(g,'#111520',px+w*.015,fy-48*u,w*.1,17*u,u);box(g,'#3d5478',px+w*.022,fy-46*u,w*.086,13*u);box(g,'#111520',px+w*.064,fy-48*u,.6*u,17*u);poly(g,'#6f8cc012',px+w*.022,fy-33*u,px+w*.108,fy-33*u,px+w*.16,fy,px+w*.03,fy)}
   box(g,'#2b303b',0,fy-56*u,W,1.6*u);box(g,'#2b303b',0,fy-53*u,W,.7*u);
   box(g,lg(g,0,fy,0,fy+22*u,'#343640','#111216'),0,fy,W,H-fy);box(g,'#4a4d59',0,fy,W,.6*u);
   for(const k of[.18,.53,.88]){const px=ox+w*k,ly=fy-49*u;box(g,'#090a0d',px-.3*u,0,.6*u,Math.max(0,ly));poly(g,'#090a0d',px-5*u,ly+3*u,px-2*u,ly,px+2*u,ly,px+5*u,ly+3*u);poly(g,'#ffdf9a18',px-4*u,ly+3*u,px+4*u,ly+3*u,px+15*u,fy+4*u,px-15*u,fy+4*u);glow(g,px,ly+4*u,8*u,'#ffdf9a',.85);oval(g,'#ffdf9a14',px,fy+3*u,14*u,3*u)}
   /* door */
   box(g,'#08090c',X(.97)-7*u,fy-33*u,12*u,33*u,u);box(g,key?'#00a070':'#8a3a2c',X(.97)-5*u,fy-37*u,8*u,3*u,u);g.fillStyle='#f6f4ec';g.font=`800 ${Math.max(12,2.8*u)}px Overpass,Arial`;g.textAlign='center';g.fillText(key?'OPEN':'LOCKED',X(.97)-u,fy-39*u);
   const gx=X(gp),gy=fy-25*u,f=phase===2?-1:phase===1?0:face;
   if(phase===2){poly(g,'#ffc6293a',gx-3*u,gy,ox,fy-38*u,ox,fy+2*u);g.strokeStyle='#ffc629';g.lineWidth=.5*u;g.setLineDash([2*u,2*u]);g.beginPath();g.moveTo(ox,fy-38*u);g.lineTo(gx-3*u,gy);g.lineTo(ox,fy+2*u);g.stroke();g.setLineDash([])}
   else poly(g,'#ffffff12',gx+4*u*(f||1),gy,gx+34*u*(f||1),gy-10*u,gx+34*u*(f||1),gy+25*u);
   /* guard: legs walk, head and shoulders drawn like everyone else */
   const sw=phase===0&&!reduced()?Math.sin(step*7)*2.6*u:0;oval(g,'#0008',gx,fy+u,9*u,1.8*u);g.strokeStyle='#151922';g.lineWidth=3.4*u;g.lineCap='round';g.beginPath();g.moveTo(gx-2*u,fy-12*u);g.lineTo(gx-2*u+sw,fy);g.moveTo(gx+2*u,fy-12*u);g.lineTo(gx+2*u-sw,fy);g.stroke();g.lineCap='butt';
   g.save();g.translate(gx,fy-10*u);g.scale(u*.27,u*.27);bust(g,'officer guard',phase===2?'suspicious':'tired',{rim:phase===2?'#ffc629':'#8fa8d8',side:f||1,t,lit:.3});g.restore();
   for(const c of covers.slice(1)){const px=X(c);oval(g,'#0008',px,fy+u,8*u,1.6*u);box(g,'#5a4730',px-5.5*u,fy-11*u,11*u,12*u,u*.5);box(g,'#77603f',px-5.5*u,fy-11*u,11*u,1.8*u);box(g,'#463620',px-5.5*u,fy-5.5*u,11*u,.8*u);g.strokeStyle='#33271a';g.lineWidth=.7*u;g.beginPath();g.moveTo(px-4.5*u,fy);g.lineTo(px+4.5*u,fy-9*u);g.stroke()}
   if(!key){const px=X(keyAt)+2*u,py=fy-13.5*u;g.strokeStyle='#ffd34d';g.lineWidth=.9*u;g.beginPath();g.arc(px,py,1.6*u,0,TAU);g.moveTo(px+1.6*u,py);g.lineTo(px+5.6*u,py);g.moveTo(px+4.4*u,py);g.lineTo(px+4.4*u,py+1.6*u);g.stroke();glow(g,px+2*u,py,6*u,'#ffd34d',.45);glint(g,px+6*u,py-2*u,t)}
   if(lure>0){const px=X(lx);g.fillStyle='#f6f4ec';g.textAlign='center';g.font=`800 ${3.6*u}px Overpass,Arial`;g.fillText('clink',px,fy-6*u-(3.6-lure)*u);oval(g,'#c9ced6',px,fy-u,u,.7*u)}
   const px=X(x),hid=inCover()&&!held,bob=held&&!reduced()?Math.abs(Math.sin(t*9))*u:0,py=fy-bob;
   oval(g,'#0008',px,fy+u,6*u,1.4*u);g.globalAlpha=hid?.72:1;g.strokeStyle='#e9e4d6';g.lineWidth=2.8*u;g.lineCap='round';const lg2=held&&!reduced()?Math.sin(t*9)*2*u:0;g.beginPath();g.moveTo(px-u,py-6*u);g.lineTo(px+2*u+lg2,py-3*u);g.lineTo(px+1.5*u+lg2,fy);g.moveTo(px-u,py-6*u);g.lineTo(px-3*u-lg2,py-3*u);g.lineTo(px-4*u-lg2,fy);g.stroke();
   g.strokeStyle='#ffc629';g.lineWidth=5*u;g.beginPath();g.moveTo(px-u,py-7*u);g.lineTo(px+u,py-(hid?9:12)*u);g.stroke();oval(g,'#f6f4ec',px+2.4*u,py-(hid?12.6:16)*u,2.7*u,2.7*u);g.lineCap='butt';g.globalAlpha=1;
   if(hid){g.fillStyle='#f6f4ec';g.textAlign='center';g.font=`800 ${Math.max(12,2.6*u)}px Overpass,Arial`;g.fillText('hidden',px,fy+5*u)}
   const nx=X(.37),ny=fy-24*u;box(g,'#b08a55',nx-2.4*u,ny-3*u,4.8*u,6*u,2);box(g,'#f4efe2',nx-1.8*u,ny-2*u,3.6*u,4.4*u);for(let i=0;i<3;i++)box(g,'#555',nx-1.3*u,ny-1.2*u+i*1.2*u,2.6*u,.3*u);spot(C,'schedule','a clipboard on the wall','The guard\'s rounds, initialled every ten minutes. He always clears his throat before he turns. You will hear him sooner now.',nx,ny);if(!C.found.has('schedule'))glint(g,nx+3*u,ny-3*u,t);
   g.textAlign='center';if(phase===1){g.fillStyle='#ffc629';g.font=`800 ${8*u}px Overpass,Arial`;g.fillText('?',gx,fy-48*u)}else if(phase===2){g.fillStyle='#ffc629';g.font=`800 ${5.5*u}px Overpass,Arial`;g.fillText('LOOKING',gx,fy-46*u)}
   if(flash>0){g.fillStyle='#f6f4ec';g.font=`800 ${5*u}px Overpass,Arial`;g.fillText('"Hey!"',gx-12*u,fy-41*u)}
   /* foreground */
   box(g,'#05060a',ox-6*u+sway*3-x*w*.1,fy+9*u,26*u,H,u);box(g,'#05060a',ox+w*.72+sway*3-x*w*.1,fy+13*u,20*u,H,u)};
  C.loop(dt=>{t+=dt;pt-=dt;flash-=dt;caught-=dt;lure-=dt;
   if(pt<=0){phase=(phase+1)%3;pt=dur();if(phase===0)face=C.r()<.6?1:-1}
   if(phase===0){step+=dt;const to=lure>0?(lx>.5?.74:.6):face>0?.74:.6;gp+=clamp(to-gp,-dt*.045,dt*.045);if(lure>0)face=lx>gp?1:-1}
   if(held&&caught<=0){x=Math.min(x+dt*(.092-lv*.004),key?1:.9);if(phase===2&&!inCover()){alerts++;upd();flash=1.3;caught=1.4;x=covers.filter(c=>c<x).pop()||.04;pad.release();held=false;C.vib()}}
   if(!key&&x>=keyAt-.02){key=true;upd();C.vib()}
   status.textContent=caught>0?'Spotted. Back behind the crate.':phase===2?'Looking. Freeze.':phase===1?'They are turning...':lure>0?'Off to check the noise. Go.':x>=.9&&!key?'Locked.':'Clear. Move.';
   if(x>=.96&&key)C.win(1-alerts*.25,alerts?'Out, though someone noticed something.':'Out with their key, and nobody the wiser.',{alerts,key});
   else if(alerts>=max)C.win(.15,'They have you. That complicates things.',{alerts,caught:true,key});
   else if(t>80)C.win(.3,'The moment passes.',{alerts,key})})})}

/* ---------- foot: behind the runner, down the alley ---------- */
function foot(C){
 const lv=level(C),pr=pressure(C),len=170+lv*25,F=9;
 game(C,'Run for it','Arrows, or tap a side of the picture: change lanes. Jump (up) clears fences and cans, not bins. Sprint (Space) while your legs last. Water helps.',()=>{
  const r=C.r;let lane=1,lx=1,dist=0,t=0,stam=1,gap=.55,sprint=false,stumble=0,hits=0,route=null,forkAsked=false,jump=0,pop='',popT=0,clean=0;
  C.onFound=null;const obs=[];let y=24;const low=k=>k==='fence'||k==='cans';
  const make=(to,dense)=>{while(y<to){const free=Math.floor(r()*3),n=r()<dense?2:1;shuffle(r,[0,1,2].filter(l=>l!==free)).slice(0,n).forEach(l=>obs.push({y,l,k:pickOf(r,['bin','crate','fence','cans','fence'])}));if(r()<.14)obs.push({y:y+6,l:free,k:'water'});y+=17-lv+r()*5}};
  make(len*.42,.2+lv*.12);y=len*.42+24;
  const loot={y:len*.28,l:Math.floor(r()*3)};
  const status=h('div',{class:'sc-h',style:'min-height:1.2em'}),m1=meter('Legs'),m2=meter('Lead'),forkEl=h('div',{class:'sc-row'}),pad=C.pad('Sprint',()=>sprint=true,()=>sprint=false,[' ','Shift']);
  const steer=d=>{lane=clamp(lane+d,0,2)},hop=()=>{if(jump<=0&&stumble<=0)jump=.62};
  let end=len;const take=w=>{if(route)return;route=w;C.picks.push(w);forkEl.replaceChildren();end=w==='short'?len*.82:len*1.12;make(end-8,w==='short'?.8:.08);status.textContent=w==='short'?'Tight alley. Watch it.':'Open lot. The long way.'};
  C.add(status,forkEl,h('div',{class:'sc-row',style:'align-items:stretch'},C.btn('◀',()=>steer(-1),{cls:'sc-yel'}),C.btn('Jump',hop,{cls:'sc-yel'}),pad,C.btn('▶',()=>steer(1),{cls:'sc-yel'})),m1,m2);
  C.onKey((k,d)=>{const fk=forkAsked&&!route;if(d&&(k==='ArrowLeft'||k==='a')){fk?take('short'):steer(-1);return true}if(d&&(k==='ArrowRight'||k==='d')){fk?take('long'):steer(1);return true}if(d&&(k==='ArrowUp'||k==='w')){hop();return true}return pad.hold(k,d)});
  let mid=0;C.on(C.bg,'pointerdown',e=>steer(e.clientX<mid?-1:1));
  C.art=(g,W,H,S)=>{const E=C.env,cx=S.x+S.w/2,w=Math.min(S.w,S.h*1.25,760),hy=S.y+S.h*.34,py=S.y+S.h*.86,lw=w*.22;mid=cx;
   const still=reduced(),bob=still?0:Math.sin(dist*1.3)*(sprint?4:2.5),pr_=z=>F/(F+Math.max(z,-F*.45)),X=(l,k)=>cx+(l-1)*lw*k-(lx-1)*lw*.35*k,Y=(k,up=0)=>hy+(py-hy)*k-up*k+bob*(1-k);
   sky(g,W,hy+2,E);skyline(g,W,hy,Math.min(w,500)/100,'#0d111c');box(g,lg(g,0,hy,0,H,'#1a1b21','#2c2d34'),0,hy,W,H-hy);
   const half=lw*1.6;
   /* walls, far to near */
   const seg=12,off=dist%seg;for(let i=13;i>=-1;i--){const z0=i*seg-off,z1=z0+seg-.6,a=pr_(z0),b=pr_(z1),id=Math.floor(dist/seg)+i,rr=rng('wall'+id);
    for(const s of[-1,1]){if(route==='long'&&rr()<.6)continue;const hh=(2.1+rr()*1.8)*(py-hy)*.55,xa=X(1,a)+s*half*a,xb=X(1,b)+s*half*b,fog=clamp(i/13,0,1);
     const col=['#3d2a27','#2b3440','#3a3128','#26363a'][((id*7+(s>0?3:0))%4+4)%4];
     poly(g,shade(col,-fog*.55),xa,Y(a),xb,Y(b),xb,Y(b,hh),xa,Y(a,hh));poly(g,shade(col,-.45-fog*.3),xa,Y(a,hh),xb,Y(b,hh),xb+s*W,Y(b,hh),xa+s*W,Y(a,hh));
     for(let j=0;j<2;j++){const f=.2+j*.42,k1=pr_(z0+(z1-z0)*f),k2=pr_(z0+(z1-z0)*(f+.22)),x1=X(1,k1)+s*half*k1,x2=X(1,k2)+s*half*k2,on=rr()<.4;poly(g,on?'#ffcf80':'#10131a',x1,Y(k1,hh*.62),x2,Y(k2,hh*.62),x2,Y(k2,hh*.4),x1,Y(k1,hh*.4))}
     if(rr()<.3){const k=pr_(z0+3),gx=X(1,k)+s*(half-6)*k;box(g,'#777b84',gx-1.5*k,Y(k,hh),3*k,hh*k);glow(g,gx,Y(k,hh*.8),50*k,'#ffd690',.8)}}
    if(i%1===0){const k=pr_(z0),k2=pr_(z0+4);for(const l of[.5,1.5])poly(g,'#ffffff1c',X(l,k)-2*k,Y(k),X(l,k)+2*k,Y(k),X(l,k2)+2*k2,Y(k2),X(l,k2)-2*k2,Y(k2))}}
   const sign=(z,txt,l,col)=>{if(z<-2||z>90)return;const k=pr_(z),x=X(l,k),yy=Y(k,lw*1.25);g.fillStyle='#000c';g.font=`800 ${Math.max(10,22*k)}px Overpass,Arial`;g.textAlign='center';const tw=g.measureText(txt).width;box(g,col,x-tw/2-8*k,yy-20*k,tw+16*k,28*k,5*k);g.fillStyle='#fff';g.fillText(txt,x,yy)};
   const fz=len*.42-dist;if(!route){sign(fz,'◀ ALLEY',-.15,'#00664a');sign(fz,'LOT ▶',2.15,'#00664a')}
   const things=obs.filter(o=>!o.hit||o.k!=='water').map(o=>[o.y-dist,o]).filter(a=>a[0]>-3&&a[0]<110).sort((a,b)=>b[0]-a[0]);
   const draw=(z,o)=>{const k=pr_(z),x=X(o.l,k),yy=Y(k),s=lw*.82*k;oval(g,'#0007',x,yy,s*.6,s*.12);
    if(o.k==='water'){box(g,'#8fd4ff',x-s*.09,yy-s*.5,s*.18,s*.4,s*.05);box(g,'#f6f4ec',x-s*.05,yy-s*.58,s*.1,s*.1);glow(g,x,yy-s*.3,s*.6,'#8fd4ff',.5);return}
    if(o.k==='fence'){for(let i=0;i<6;i++){box(g,'#c9b08a',x-s/2+i*s/5.4,yy-s*.46,s*.09,s*.46);poly(g,'#c9b08a',x-s/2+i*s/5.4,yy-s*.46,x-s/2+i*s/5.4+s*.045,yy-s*.54,x-s/2+i*s/5.4+s*.09,yy-s*.46)}box(g,'#8f7b5c',x-s/2,yy-s*.32,s,s*.07)}
    else if(o.k==='cans'){for(const[a,b]of[[-.3,0],[.04,0],[.3,0],[-.12,.3],[.16,.3]]){box(g,'#9aa3ad',x+a*s-s*.13,yy-s*(b+.3),s*.26,s*.3,s*.05);box(g,'#d6dbe2',x+a*s-s*.13,yy-s*(b+.3),s*.26,s*.05)}}
    else if(o.k==='bin'){box(g,'#2f6d94',x-s*.46,yy-s*.95,s*.92,s*.9,s*.08);box(g,'#3f86b0',x-s*.52,yy-s*1.06,s*1.04,s*.16,s*.06);box(g,'#111',x-s*.36,yy-s*.08,s*.14,s*.1);box(g,'#111',x+s*.22,yy-s*.08,s*.14,s*.1);box(g,'#ffffff22',x-s*.34,yy-s*.8,s*.08,s*.6)}
    else{for(const[a,b]of[[0,0],[-.05,.5]]){box(g,'#a07c4c',x-s*.46+a*s,yy-s*(b+.5),s*.92,s*.48,s*.03);g.strokeStyle='#5c4428';g.lineWidth=Math.max(1,s*.05);g.strokeRect(x-s*.4+a*s,yy-s*(b+.44),s*.8,s*.36);g.beginPath();g.moveTo(x-s*.4+a*s,yy-s*(b+.08));g.lineTo(x+s*.4+a*s,yy-s*(b+.44));g.stroke()}}};
   for(const[z,o]of things)if(z>=.3)draw(z,o);
   const ez=end-dist;if(route&&ez<100){const k=pr_(ez);box(g,'#ffc629',X(1,k)-half*k,Y(k,lw*1.7),half*2*k,lw*.14*k);for(const s of[-1,1])box(g,'#ffc629',X(1,k)+s*half*k-3*k,Y(k,lw*1.7),6*k,lw*1.7*k);sign(ez,'GET CLEAR',1,'#8a6a10');glow(g,X(1,k),Y(k,lw*.6),lw*2*k,'#ffe9b0',.6)}
   if(!C.found.has('keycard')){const z=loot.y-dist;if(z>-1&&z<80){const k=pr_(z),x=X(loot.l,k),yy=Y(k,lw*.3);box(g,'#f6f4ec',x-14*k,yy-9*k,28*k,18*k,3*k);box(g,'#00664a',x-14*k,yy-3*k,28*k,6*k);glint(g,x+18*k,yy-14*k,t)}}
   /* you, from behind */
   const s=lw*.9,x=X(lx,1),air=jump>0?Math.sin((1-jump/.62)*Math.PI):0,yy=py-air*s*.75+(stumble>0&&!still?Math.sin(t*25)*3:0),a=still?.35:Math.sin(dist*1.3);
   oval(g,'#0008',x,py+2,s*.34*(1-air*.4),s*.07);glow(g,x,yy-s*.5,s*1.2,'#ffe9b0',.16);
   g.save();g.translate(x,yy);if(stumble>0&&!still)g.rotate(Math.sin(t*14)*.14);g.lineCap='round';
   for(const sd of[-1,1]){const ph=a*sd;g.strokeStyle='#39486a';g.lineWidth=s*.15;g.beginPath();g.moveTo(sd*s*.12,-s*.52);g.lineTo(sd*s*.15,-s*.28-Math.max(0,ph)*s*.08-air*s*.1);g.lineTo(sd*s*.13,-Math.max(0,ph)*s*.22-air*s*.18);g.stroke();box(g,'#f6f4ec',sd*s*.13-s*.08,-Math.max(0,ph)*s*.22-air*s*.18-s*.03,s*.16,s*.08,s*.03);
    g.strokeStyle='#d8a200';g.lineWidth=s*.12;g.beginPath();g.moveTo(sd*s*.24,-s*.94);g.lineTo(sd*s*.38,-s*.74);g.lineTo(sd*s*.34,-s*.56+ph*s*.2-air*s*.3);g.stroke()}
   poly(g,'#ffc629',-s*.26,-s*.98,s*.26,-s*.98,s*.19,-s*.48,-s*.19,-s*.48);box(g,'#e0ac18',-s*.19,-s*.58,s*.38,s*.1);oval(g,'#c99b72',0,-s*1.14,s*.14,s*.16);oval(g,'#3a2416',0,-s*1.17,s*.15,s*.14);g.restore();g.lineCap='butt';
   for(const[z,o]of things)if(z<.3)draw(z,o);
   /* whoever is behind you: torch, shoulder and reach grow as the lead shrinks */
   const near=1-gap,gs=lw*(.9+near*.9),gx=X(lx,1)+(still?0:Math.sin(t*2.3)*lw*.25)-lw*.75,gy=Math.min(S.y+S.h,py+gs*(1.35-near*1.2))+(still?0:Math.abs(Math.sin(dist*1.1))*5);
   poly(g,`rgba(200,220,255,${.05+near*.12})`,gx+gs*.3,gy-gs*.5,cx-half*.7,hy+10,cx+half*.5,hy+10);
   g.save();g.beginPath();g.rect(0,0,W,S.y+S.h);g.clip();g.translate(gx,gy+gs*.3);g.scale(gs/80,gs/80);
   /* their back: hood, shoulders, one arm reaching as they close */
   for(const[c,dx,dy]of[['#7f9fe0',2,-2],['#0b0d14',0,0]]){g.fillStyle=c;g.beginPath();g.moveTo(-46+dx,30+dy);g.bezierCurveTo(-44+dx,-30+dy,-18+dx,-30+dy,-13+dx,-40+dy);g.bezierCurveTo(-26+dx,-76+dy,26+dx,-76+dy,13+dx,-40+dy);g.bezierCurveTo(18+dx,-30+dy,44+dx,-30+dy,46+dx,30+dy);g.fill()}
   if(near>.4){g.strokeStyle='#0b0d14';g.lineCap='round';g.lineWidth=13;g.beginPath();g.moveTo(34,-18);g.lineTo(52+near*10,-42-near*30);g.stroke();oval(g,'#b98a6a',52+near*10,-45-near*30,8,9);g.lineCap='butt'}
   g.restore();
   if(near>.55){const v=g.createRadialGradient(cx,S.y+S.h*.5,S.h*.2,cx,S.y+S.h*.5,Math.max(S.w,S.h)*.8);v.addColorStop(0,'#0000');v.addColorStop(1,`rgba(10,20,60,${(near-.55)*1.4})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
   g.textAlign='center';if(popT>0){g.fillStyle='#ffc629';g.font='800 24px Overpass,Arial';g.fillText(pop,cx,hy-12-(1-popT)*14)}
   const prog=clamp(dist/end,0,1);box(g,'#ffffff30',cx-w*.25,S.y+4,w*.5,5,3);box(g,'#ffc629',cx-w*.25,S.y+4,w*.5*prog,5,3)};
  status.textContent='Go.';
  C.loop(dt=>{t+=dt;stumble-=dt;jump-=dt;popT-=dt;lx+=(lane-lx)*Math.min(1,dt*(reduced()?30:13));
   const sp=sprint&&stam>.02&&stumble<=0;stam=clamp(stam+(sp?-dt*.22:dt*.09),0,1);if(sprint&&stam<=.02)status.textContent='Legs are gone. Ease off.';
   const speed=(stumble>0?4:sp?13:9.5)*(1+lv*.05),before=dist;dist+=speed*dt;
   for(const o of obs)if(!o.hit&&o.y>=before-.3&&o.y<dist+.3&&o.l===lane&&Math.abs(lx-lane)<.55){o.hit=true;
    if(o.k==='water'){stam=Math.min(1,stam+.45);pop='Water';popT=1}
    else if(low(o.k)&&jump>0){clean++;gap=Math.min(1,gap+.045);pop=clean>1?'Clean x'+clean:'Clean';popT=1}
    else{hits++;clean=0;stumble=.9;status.textContent=low(o.k)?'Jump those.':'Oof. Go round the big ones.';C.vib()}}
   if(!C.found.has('keycard')&&lane===loot.l&&loot.y>=before-.5&&loot.y<dist+.5){C.spot={id:'keycard',name:'a dropped key card',text:'You scoop it up without stopping: a motel key card, room number written on tape.',x:0,y:0};notice(C)}
   gap=clamp(gap+dt*((sp?.045:-.014-pr*.008)+(stumble>0?-.09:0)),0,1);
   if(!forkAsked&&dist>len*.42-30){forkAsked=true;status.textContent='Which way?';forkEl.replaceChildren(C.btn('◀ Alley',()=>take('short'),{sub:'Shorter, crowded'}),C.btn('Lot ▶',()=>take('long'),{sub:'Open, longer'}))}
   if(!route&&dist>len*.42)take(lane<1?'short':'long');
   m1.set(stam);m2.set(gap);
   if(gap<=0)C.win(.12,'A hand on your collar. That is that, for now.',{caught:true,route,hits});
   else if(dist>=end)C.win(clamp(.45+gap*.7-hits*.05,0,1),'You lose them between two buildings.',{caught:false,route,hits});
   else if(t>60)C.win(.5,'You both run out of wind.',{caught:false,route,hits})})})}
/* ---------- things worth a second look ---------- */
const NOTICED=new Map;
/* place -> [id, name, what you learn, x(u from centre), y(u above floor), drawing] */
const SPOTS={
 gas:['flyer','a flyer on the post','LOST: grey tailgate, off a 2006 pickup. "No questions asked." Somebody has drawn a yellow car in the margin.',34,15,(g,u)=>{box(g,'#f2ead2',-2.2*u,-3*u,4.4*u,6*u,3);box(g,'#8a2f22',-1.6*u,-2.3*u,3.2*u,.9*u);for(let i=0;i<4;i++)box(g,'#555',-1.6*u,(-.5+i*.8)*u,(3.2-i%2)*u,.3*u)}],
 shoulder:['boot','one boot by the fog line','A single left boot, nearly new, a feed store receipt tucked inside. Paid cash at 2:14 this morning.',40,3,(g,u)=>{poly(g,'#9a6b3f',-2*u,-4*u,u,-4*u,u,-1*u,3.5*u,0,3.5*u,1.5*u,-2*u,1.5*u);box(g,'#4a3018',-2*u,1.2*u,5.5*u,.7*u)}],
 squad:['scratch','scratches on the seat back','Somebody patient has scratched in: ASK FOR THE DASH TAPE. Below it, a date from last spring.',-17,1,(g,u)=>{g.strokeStyle='#c9ced6';g.lineWidth=.3*u;g.beginPath();for(let i=0;i<7;i++){g.moveTo((-4+i*1.3)*u,-u);g.lineTo((-3.5+i*1.3)*u,u)}g.stroke()}],
 interview:['cup','the other coffee cup','The cup has a name on it in marker, and it is not the detective\'s. Someone was in this chair before you, about an hour ago.',26,5,(g,u)=>{poly(g,'#e9e4d6',-2*u,-3*u,2*u,-3*u,1.4*u,2*u,-1.4*u,2*u);box(g,'#6b4a2a',-1.7*u,-1.2*u,3.4*u,1.6*u)}],
 cell:['tally','tally marks low on the wall','Nineteen marks, then a phone number and the words "Nadine. Cheap. Actually shows up." Worth remembering.',-30,5,(g,u)=>{g.strokeStyle='#aab3c4';g.lineWidth=.35*u;g.beginPath();for(let i=0;i<14;i++){const x=(-5+i*.7+Math.floor(i/5))*u;g.moveTo(x,-1.5*u);g.lineTo(x,1.5*u)}g.stroke()}],
 storage:['note','a sticky note inside a box flap','In tidy capitals: "KEYPAD STARTS WITH THE UNIT ROW. STOP FORGETTING." People are wonderful.',33,7,(g,u)=>{box(g,'#ffe45c',-1.8*u,-1.8*u,3.6*u,3.6*u);for(let i=0;i<3;i++)box(g,'#554',-1.2*u,(-.9+i*.9)*u,2.4*u,.25*u)}],
 farmhouse:['photo','a photograph by the window','Two kids and a yellow dog in front of this house, newer paint. On the back: "Come home for Thanksgiving, Dwayne."',23,27,(g,u)=>{box(g,'#8a6a3a',-3.4*u,-2.8*u,6.8*u,5.6*u);box(g,'#d8cdb4',-2.7*u,-2.1*u,5.4*u,4.2*u);oval(g,'#665',-u,0,.7*u,u);oval(g,'#665',.8*u,.2*u,.6*u,.8*u);oval(g,'#a97',0,1.3*u,.8*u,.5*u)}],
 court:['hat','a straw hat on the rail','Somebody in the back row has been to every one of your dates. They leave the hat and step out before it is your turn.',-36,16,(g,u)=>{oval(g,'#d9bd7a',0,u,4.5*u,1.2*u);box(g,'#d9bd7a',-2*u,-1.8*u,4*u,3*u,1.6*u);box(g,'#5a3b22',-2*u,0,4*u,.8*u)}],
 hospital:['card','a card on the tray','"Glad you are vertical. You do not know me. I was behind you on the road." No signature, just a drawing of a longhorn.',-31,12,(g,u)=>{poly(g,'#f4efe2',-2.6*u,-2.6*u,0,-3.2*u,0,2*u,-2.6*u,2.6*u);poly(g,'#d9d2c0',0,-3.2*u,2.6*u,-2.6*u,2.6*u,2.6*u,0,2*u)}],
 garage:['tracker','a small box under the bumper','A magnetic GPS tracker, still blinking. Mr. Ruiz did not put it there. Neither did you.',27,13,(g,u,t)=>{box(g,'#111',-1.8*u,-1.2*u,3.6*u,2.4*u,u*.4);oval(g,!reduced()&&Math.sin(t*3)<0?'#345':'#7fe0ff',.7*u,0,.5*u,.5*u)}],
 office:['folder','a folder with your plate on it','The tab has your plate number, and the date on it is three days before any of this started.',-12,8,(g,u)=>{poly(g,'#d8b45c',-4*u,-2*u,-1*u,-2*u,0,-1*u,4*u,-1*u,4*u,1.5*u,-4*u,1.5*u);box(g,'#fff',-2.6*u,-.4*u,4*u,1.1*u)}],
 alley:['cat','two eyes behind a bin','An orange cat with one ear. It looks at you, then pointedly at the gate that does not latch.',-24,3,(g,u)=>{oval(g,'#c9772f',0,0,2.4*u,1.8*u);poly(g,'#c9772f',-2*u,-u,-1.6*u,-3*u,-.3*u,-1.4*u);for(const x of[-.8,.8])oval(g,'#fff2a0',x*u,-.2*u,.4*u,.5*u)}],
 road:['billboard','the billboard past the overpass','PECK & DAUGHTER, ATTORNEYS. "Bad night? Call before you explain." The number is mostly sevens.',-30,34,(g,u)=>{box(g,'#f4efe2',-7*u,-3.5*u,14*u,7*u);box(g,'#00664a',-7*u,-3.5*u,14*u,2*u);for(let i=0;i<2;i++)box(g,'#333',-5*u,(-.2+i*1.5)*u,10*u,.6*u);box(g,'#222',-.4*u,3.5*u,.8*u,6*u)}],
 dark:['sound','something you can still hear','A turn signal, ticking. Someone switched it on for you, so that somebody would find the car.',0,8,(g,u,t)=>{glow(g,0,0,7*u,'#ffc629',reduced()?.5:.3+.3*(Math.sin(t*4)>0))}]};
function spot(C,id,name,text,x,y){if(C.d.secret===false){C.spot=null;return}const s=C.d.secret||{};C.spot={id:s.id||id,name:s.name||name,text:s.text||text,x,y}}
function drawSpot(g,C,x,y,u){const E=C.env,[id,name,text,,,draw]=SPOTS[E.place];g.save();g.translate(x,y);draw(g,u,C.t);g.restore();
 spot(C,id,name,text,x,y);if(C.spot&&!C.found.has(C.spot.id))glint(g,x+2.6*u,y-2.6*u,C.t)}
function glint(g,x,y,t){const k=reduced()?.7:Math.max(0,Math.sin(t*1.8))*.8+.2,r=3+5*k;g.globalAlpha=.35+.6*k;g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);g.stroke();g.globalAlpha=1}
function notice(C){const s=C.spot;if(!s||C.found.has(s.id)||C.done||C.paused)return;C.found.add(s.id);NOTICED.set(s.id,s.name);
 C.toast&&C.toast.remove();const t=C.toast=h('button',{class:'sc-toast',type:'button',onclick:()=>t.remove(),'aria-live':'polite'},h('b',null,'You notice '+s.name),h('span',null,s.text),h('small',null,'Tap to put it out of your mind'));
 C.root.append(t);C.wait(12).then(()=>t.remove());C.vib();C.onFound&&C.onFound(s.id)}

/* ---------- Fencepost, the neighbourhood app ---------- */
function postsOf(Story,n){let p=null;try{p=Story&&Story.posts&&Story.posts(n)}catch(e){console.error(e)}return Array.isArray(p)?p.filter(x=>x&&x.t).slice(0,n):[]}
const ago=a=>typeof a==='number'?(a<60?'just now':a<3600?Math.round(a/60)+' min':Math.round(a/3600)+' hr'):a||'';
function posts(el,Story,n=4){css();const list=postsOf(Story||window.Story,n);
 const tint=s=>['#2f6f8f','#8a5a2b','#6b4f8a','#3f7a4a','#8f3d4a'][Math.floor(rng(s)()*5)];
 const face=(who,sm)=>h('i',{class:'sc-face'+(sm?' sm':''),style:'background:'+tint(who||'?'),'aria-hidden':'true'},String(who||'?')[0].toUpperCase());
 el.replaceChildren(h('section',{class:'sc-fence','aria-label':'Fencepost neighbourhood posts'},h('header',null,h('b',null,'▥ Fencepost'),h('span',null,'what the neighbours are saying')),
  list.length?list.map(p=>h('article',null,face(p.who),h('div',null,h('p',{class:'sc-by'},h('b',null,p.who||'A neighbour'),' '+[p.area,ago(p.ago)].filter(Boolean).join(' · ')),h('p',null,p.t),
   (p.replies||[]).slice(0,3).map(r=>h('p',{class:'sc-re'},face(r.who,1),h('span',null,h('b',null,r.who+' '),r.t))))))
  :h('p',{class:'sc-quiet'},'Quiet on the app. Somebody\'s peacock is loose, and nobody has mentioned a yellow coupe. Yet.')));
 return el}

/* ---------- recap: a keepsake of the drive ---------- */
function sketch(j,route,seed){
 const W=600,H=380,cv=h('canvas',{width:W,height:H,class:'sc-map',role:'img'}),g=cv.getContext('2d'),r=rng('map'+seed);
 const has=e=>e&&isFinite(e.x)&&isFinite(e.y);
 let marks=j.map((e,i)=>({e,i})).filter(m=>has(m.e)),line=(Array.isArray(route)?route.map(p=>Array.isArray(p)?{x:p[0],y:p[1]}:p).filter(has):[]);
 if(line.length<2)line=marks.map(m=>m.e);
 let real=line.length>1,P;
 if(real){const xs=line.concat(marks.map(m=>m.e)).map(p=>+p.x),ys=line.concat(marks.map(m=>m.e)).map(p=>+p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  if(x1-x0<1&&y1-y0<1)real=false;else{const k=Math.min((W-140)/Math.max(1,x1-x0),(H-110)/Math.max(1,y1-y0));P=p=>[W/2+(p.x-(x0+x1)/2)*k,H/2-(p.y-(y0+y1)/2)*k]}}
 if(!real){marks=j.slice(0,8).map((e,i)=>({e,i}));const n=marks.length;if(n<2)return null;line=marks.map((m,i)=>({x:70+i*(W-140)/(n-1),y:H/2+(i%2?-1:1)*(40+r()*55)}));marks.forEach((m,i)=>m.p=line[i]);P=p=>[p.x,p.y]}
 g.fillStyle='#efe6cc';g.fillRect(0,0,W,H);g.fillStyle='#8a7a4f22';for(let i=0;i<500;i++)g.fillRect(r()*W,r()*H,2,2);
 g.strokeStyle='#7d9bb055';g.lineWidth=1;for(let x=20;x<W;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=20;y<H;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
 const pts=line.map(P),j1=()=>(r()-.5)*4;
 g.lineCap='round';g.lineJoin='round';
 for(const[col,w]of[['#1c1d1f',7],['#ffc629',3.5]]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){const[ax,ay]=pts[i-1],[bx,by]=pts[i];g.quadraticCurveTo((ax+bx)/2+j1()*3,(ay+by)/2+j1()*3,bx,by)}g.stroke()}
 const named=[],dots=[];g.textAlign='center';
 for(const m of marks){let[x,y]=P(m.p||m.e);while(dots.some(d=>Math.hypot(d[0]-x,d[1]-y)<28)){x+=24;y-=14}x=clamp(x,18,W-18);y=clamp(y,18,H-18);dots.push([x,y]);
  g.fillStyle='#fff';g.strokeStyle='#1c1d1f';g.lineWidth=3;g.beginPath();g.arc(x,y,13,0,TAU);g.fill();g.stroke();g.fillStyle='#1c1d1f';g.font='800 16px Overpass,Arial';g.fillText(m.i+1,x,y+6);
  const road=m.e.road;if(road&&!named.includes(road)&&named.length<5){named.push(road);g.font='italic 18px Georgia,serif';const w=g.measureText(road).width,tx=clamp(x,w/2+8,W-w/2-8),ty=y>H-50?y-22:y+32;g.fillStyle='#efe6ccdd';g.fillRect(tx-w/2-4,ty-16,w+8,22);g.fillStyle='#3a3424';g.fillText(road,tx,ty)}}
 g.fillStyle='#1c1d1f';g.font='800 14px Overpass,Arial';g.textAlign='left';g.fillText(real?'As best you remember it':'From memory, not to scale',14,H-12);
 if(real){g.textAlign='center';g.fillText('N',W-28,24);poly(g,'#1c1d1f',W-28,30,W-22,52,W-28,47,W-34,52)}
 cv.setAttribute('aria-label','Sketch map of the drive with '+marks.length+' marked moments');return cv}
function headline(C,j){if(C.d.headline||C.desc.title)return C.d.headline||C.desc.title;
 const e=j.find(x=>x.road),t=j.find(x=>typeof x.t==='number'),hr=t?((t.t/3600)%24+24)%24:20,when=hr<5?'small hours':hr<12?'morning':hr<18?'afternoon':hr<22?'evening':'night';
 return e?'The '+when+' on '+e.road:j.length?'A '+when+' in Tarrant County':'A quiet one'}
function recap(C){
 C.root.classList.add('sc-page');C.title('The drive','Yours to keep');C.skipLabel='Close';
 const j=journalOf(C);let seed=C.d.seed;if(seed==null)try{seed=window.Story&&Story.share&&Story.share()}catch{}
 const roads=new Set(j.map(e=>e.road).filter(Boolean)),seen=[...new Set([...NOTICED.values(),...[].concat(C.d.found||[])])],map=sketch(j,C.d.route,seed);
 const story=h('article',{class:'sc-story'},h('h2',null,headline(C,j)),
  j.length?h('p',{class:'sc-dek'},[j.length+' moment'+(j.length>1?'s':''),roads.size?roads.size+' road'+(roads.size>1?'s':''):null].filter(Boolean).join(', ')):null,map,
  j.length?j.map((e,i)=>h('p',null,h('b',null,[i+1,e.text?fmtT(e.t):null,e.road].filter(v=>v||v===0).join('  ·  ')),e.text||e.t)):h('p',null,'You drove, the county let you, and nobody had a thing to say about it. Some nights are like that.'),
  seen.length?h('p',null,h('b',null,'Things you noticed'),seen.join(', ')+'.'):null,
  seed!=null?h('p',{class:'sc-stamp'},h('b',null,'Drive it again'),String(seed)):null);
 const fence=h('div');if(postsOf(window.Story,1).length)posts(fence,window.Story,4);
 const copy=seed!=null&&C.btn('Copy seed',()=>{const ok=()=>{copy.textContent='Copied: '+seed},no=()=>{copy.textContent='Seed: '+seed};try{navigator.clipboard.writeText(String(seed)).then(ok,no)}catch{no()}},{cls:'sc-yel'});
 C.clear();C.add(story,fence,h('div',{class:'sc-row sc-stick'},copy,C.btn('Done',()=>C.finish({id:'done',score:1}),{cls:'sc-go'})))}
/* ---------- the people: drawn portraits, one look per name ---------- */
/* skin,hair style,hair colour,hat,clothes,cut,extras(space separated) */
const LOOK={
 marlene:['#b9825c','bob','#8d8a86','','#6e2a36','cardigan','glasses earring'],
 dub:['#c98f6a','short','#b9b4aa','cap','#7a6a45','work','beard wrench'],
 june:['#c4906c','pony','#6b3f22','','#3f5f52','coat','rag'],
 salas:['#a9714c','bun','#1c1512','campaign','#2e3b52','uniform','badge'],
 whitsett:['#d3a07e','buzz','#7a5a3a','campaign','#3a3f48','uniform','badge stubble'],
 pruitt:['#8a5a3c','short','#2a2320','','#5d6166','blazer','glasses notebook'],
 teo:['#d8a883','curly','#3a2416','','#8a8f96','hoodie',''],
 voss:['#d0a180','slick','#c9c6bd','cowboy','#17191d','blazer','mustache bolo'],
 cody:['#c2916f','short','#6a4a2c','cap','#4d4a3c','work','stubble'],
 priya:['#9c6b48','pony','#14100e','','#2f7a84','scrubs','stetho'],
 walt:['#d6ab8e','bald','#e8e6e0','rail','#44506a','work','mustache glasses'],
 ines:['#a87452','long','#77716c','','#6f7460','cardigan','photo'],
 gil:['#c99b72','short','#1a1412','','#7a4a2c','shirt','glasses nametag'],
 bex:['#dd9c7c','buzz','#a9561f','cap','#8f1d1d','shirt','beard'],
 reese:['#6e442e','short','#17110f','cap','#1f3a6b','work','whistle'],
 desmond:['#7d5038','afro','#1b1412','','#a9adb8','tux','mustache'],
 lottie:['#dcae92','curly','#e7e2d6','','#4f8f88','shirt','umbrella earring'],
 raylynn:['#c78e6a','long','#a35a22','','#b8a684','blazer','clipboard'],
 greer:['#cfa482','bald','#8a7a68','cap','#5a6a50','shirt','glasses wheel'],
 nadia:['#c29270','bun','#2b1a12','','#23272e','blazer','glasses case'],
 tate:['#b98a6a','short','#d9d6cf','','#0e0f12','robe','glasses'],
 opal:['#8d5d42','afro','#b9b4ac','','#5b3b6e','shirt','headset earring'],
 arlo:['#d4a684','long','#8a6a3a','cowboy','#7a3b2e','coat','beard accordion'],
 disp:['#b07c5a','bun','#241a14','','#33424f','shirt','headset']};
const ALIAS={odom:'marlene',kettering:'dub',renata:'salas',clay:'whitsett',imogen:'pruitt',marchetti:'teo',harlan:'voss',ames:'cody',raman:'priya',abernathy:'walt',tran:'gil',bexley:'bex',stroud:'bex',yolanda:'reese',pruett:'desmond',brandt:'lottie',mabry:'raylynn',ray:'raylynn',hollis:'greer',kessler:'nadia',corwin:'tate',finch:'arlo',dispatch:'disp'};
function lookOf(who){const w=String(who||'someone').toLowerCase().replace(/ray-lynn/,'raylynn'),words=w.split(/[^a-z]+/);
 let id=LOOK[w]?w:null;
 if(!id)for(const x of words){if(x==='pruett'){id='desmond';break}const k=LOOK[x]?x:ALIAS[x];if(k){id=k;break}}
 if(id==='walt'&&/ines/.test(w))id='ines';if(id==='dub'&&/june/.test(w))id='june';
 let v=id&&LOOK[id];
 if(!v){const r=rng('look'+w),cop=/officer|deputy|sergeant|trooper|police|guard/.test(w),judge=/judge/.test(w),med=/nurse|doctor|medic/.test(w);
  const woman=/woman|lady|mrs|ms\b|girl|nurse/.test(w),man=/\bman\b|mr\b|guy|boy/.test(w);
  v=[pickOf(r,['#d6a786','#c28d68','#a9714c','#8a5a3c','#dcb094']),pickOf(r,woman?['bob','long','bun','pony','curly']:man?['short','buzz','bald','slick','curly']:['short','bob','curly','buzz','long','pony']),pickOf(r,['#1a1412','#3a2416','#6a4a2c','#8d8a86','#a35a22']),
   cop?'campaign':judge||med?'':pickOf(r,['','','','cap','cowboy']),cop?'#2e3b52':judge?'#0e0f12':med?'#2f7a84':pickOf(r,['#4d5663','#6b4a3a','#3f5f52','#6e2a36','#57506e','#7a6a45']),cop?'uniform':judge?'robe':med?'scrubs':pickOf(r,['shirt','coat','work','hoodie','cardigan']),
   [cop?'badge':'',med?'stetho':'',/clerk/.test(w)?'nametag':'',r()<.25?'glasses':'',man&&r()<.4?'mustache':''].join(' ')]}
 return{id:id||w,skin:v[0],hair:v[1],hc:v[2],hat:v[3],coat:v[4],cut:v[5],x:' '+v[6]+' ',wide:.92+rng('w'+w)()*.2}}
/* brow tilt(+ = stern), brow height, eyelid openness, mouth curve, mouth open */
const EXPR={even:[0,0,.8,0,0],warm:[-.1,.5,.75,.7,0],dry:[0,-.3,.55,.15,0],curt:[.5,-.5,.6,-.3,0],quiet:[0,-.2,.6,0,0],nervous:[-.6,.9,1,-.2,.35],smooth:[.15,.4,.55,.55,0],uneasy:[-.5,.3,.85,-.4,0],tired:[-.2,-.3,.4,-.15,0],worn:[-.45,0,.55,-.4,0],hot:[1,-1,.9,-.7,.6],angry:[1,-1,.9,-.7,.45],firm:[.55,-.3,.75,-.1,0],bright:[-.1,.8,1,.9,.4],happy:[-.1,.8,.8,1,.3],sly:[.3,.2,.45,.5,0],brisk:[.1,.3,.85,.1,0],mild:[-.15,.2,.7,.25,0],quick:[.15,.5,.95,0,.15],low:[0,0,.6,.3,0],far:[-.3,.4,.45,0,0],scared:[-.8,1,1.15,-.5,.6],sad:[-.7,.2,.5,-.7,0],calm:[0,0,.7,.2,0],suspicious:[.6,-.4,.4,-.25,0]};
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=c=>clamp(Math.round(k<0?c*(1+k):c+(255-c)*k),0,255);return'#'+[n>>16,n>>8&255,n&255].map(c=>f(c).toString(16).padStart(2,'0')).join('')};
/* bust in a 100 unit box: origin bottom centre, head top near -92. o:{rim,side,t,talk,gesture,lit} */
function bust(g,who,mood,o={}){
 const L=lookOf(who),e=EXPR[mood]||EXPR[L.id==='disp'?'even':'even'],rim=o.rim||'#ffd890',t=o.t||0,side=o.side||1,lit=o.lit??.34,still=reduced();
 const dim=c=>shade(c,-lit),skin=dim(L.skin),skinD=dim(shade(L.skin,-.22)),hc=dim(L.hc),coat=dim(L.coat),coatD=dim(shade(L.coat,-.35)),has=k=>L.x.includes(' '+k+' ');
 const ph=rng('b'+L.id)()*9,br=still?0:Math.sin(t*1.5+ph)*.5,tilt=still?0:Math.sin(t*.53+ph)*.025,w=L.wide;
 const P=(c,d)=>{g.fillStyle=c;g.fill(new Path2D(d))},S=(c,lw,d)=>{g.strokeStyle=c;g.lineWidth=lw;g.lineCap='round';g.stroke(new Path2D(d))},O=(c,x,y,rx,ry,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);g.fill()};
 g.save();g.scale(side,1);
 /* torso */
 const torso=`M${-44*w} 2C${-43*w} -24 ${-31*w} -34 -12 -39L-8 -46H8L12 -39C${31*w} -34 ${43*w} -24 ${44*w} 2Z`;
 g.save();g.translate(1.8,-1.2+br);P(rim,torso);g.restore();g.save();g.translate(0,br);P(coat,torso);
 P(coatD,`M${-44*w} 2C${-43*w} -20 ${-32*w} -32 -20 -36C-24 -20 -26 -10 -25 2Z`);
 if(L.cut==='blazer'||L.cut==='tux'||L.cut==='coat'){P(L.cut==='tux'?dim('#f4f1ea'):shade(coat,.25),'M-9 -40L0 -14L9 -40Z');S(coatD,2.2,'M-10 -40L-2 -16L-14 2M10 -40L2 -16L14 2');if(L.cut==='tux')P('#111','M-5 -38L0 -35L5 -38V-32L0 -35L-5 -32Z')}
 else if(L.cut==='uniform'){S(coatD,1.6,'M-8 -41L0 -30L8 -41M0 -30V2M-30 -18H-12M12 -18H30');P(dim('#c9a227'),'M-33 -31l9 -4 2 4 -9 4Z M33 -31l-9 -4 -2 4 9 4Z')}
 else if(L.cut==='scrubs'){P(skinD,'M-9 -41L0 -27L9 -41Z');S(coatD,1.4,'M-12 -39L0 -24L12 -39')}
 else if(L.cut==='robe'){P(dim('#e9e6dd'),'M-7 -41L0 -24L7 -41L3 -42L0 -34L-3 -42Z');S(shade(coat,.18),1.4,'M-18 -30C-14 -18 -16 -6 -18 2M18 -30C14 -18 16 -6 18 2')}
 else if(L.cut==='hoodie'){P(coatD,'M-18 -40C-14 -26 14 -26 18 -40L12 -44C8 -34 -8 -34 -12 -44Z');S(shade(coat,.4),1,'M-5 -31V-14M5 -31V-16')}
 else if(L.cut==='work'){S(coatD,1.8,'M0 -38V2');S(coatD,1.2,'M-28 -16h14v10h-14zM14 -16h14v10h-14z')}
 else if(L.cut==='cardigan'){P(dim('#d9d2c0'),'M-8 -41C-6 -22 6 -22 8 -41Z');S(coatD,2,'M-9 -41L-3 -14V2M9 -41L3 -14V2')}
 else S(coatD,1.6,'M-9 -41L0 -33L9 -41M0 -33V2');
 if(has('badge'))P(dim('#e0c060'),'M-24 -26l3 1.5 3.3-.3-1 3.2 1 3.2-3.3-.3-3 1.8-3-1.8-3.3.3 1-3.2-1-3.2 3.3.3Z');
 if(has('nametag')){P(dim('#f4efe2'),'M12 -24h15v7h-15z');S('#333',.9,'M14 -20.5h11')}
 if(has('whistle')){S(dim('#e9e4d6'),.8,'M-9 -41L-2 -17L9 -41');O(dim('#d9dde2'),-2,-14,4,3);O(dim('#d9dde2'),2.5,-15,2,1.6)}
 if(has('bolo')){S('#c9ced6',.8,'M-6 -41L0 -28L6 -41M0 -28L-2 -14M0 -28L2 -14');O(dim('#7fc4d0'),0,-28,2.6,3.2)}
 if(has('stetho')){S('#c9ced6',1.4,'M-10 -40C-12 -22 -6 -16 -2 -16M10 -40C14 -30 14 -24 10 -20');O('#c9ced6',10,-19,2.6,2.6)}
 g.restore();
 /* head */
 g.save();g.translate(0,-48+br*.6);g.rotate(tilt);g.translate(0,48);
 const back=()=>{if(L.hair==='long')P(hc,'M-19 -74C-24 -56 -20 -44 -26 -32C-14 -34 -8 -40 -8 -50H10C12 -40 18 -34 26 -33C19 -46 23 -60 19 -74Z');else if(L.hair==='bob')P(hc,'M-20 -73C-22 -62 -22 -54 -18 -49L-8 -52H10L19 -49C22 -56 21 -64 19 -74Z');else if(L.hair==='pony')P(hc,'M-14 -78C-30 -74 -26 -56 -30 -44C-18 -48 -18 -62 -11 -70Z');else if(L.hair==='afro')O(hc,0,-72,26,24);else if(L.hair==='bun')O(hc,-9,-88,8,7.5)};back();
 P(skinD,'M-7 -52V-42C-3 -38 4 -38 7 -42V-52Z');
 const head='M-15.5 -68C-16 -84 -8 -89 1 -89C11 -89 17 -82 16.5 -68C16 -56 9 -47 1 -47C-8 -47 -15 -55 -15.5 -68Z';
 g.save();g.translate(1.7,-1);P(rim,head);g.restore();P(skin,head);
 P(skinD,'M-15.5 -68C-15 -55 -8 -47 1 -47C-6 -52 -10 -60 -9 -72L-13 -76Z');
 O(skin,-15.5,-66,2.6,4.2);if(has('earring'))O(dim('#f0c850'),-15.8,-60.5,1.3,1.6);
 /* eyes, brows, nose, mouth */
 const blink=!still&&((t+ph)%4.3)<.13?.08:1,open=clamp(e[2],.2,1.15)*blink,gx=still?0:Math.sin(t*.37+ph)*.5;
 for(const x of[-5.5,7.5]){O(shade(skin,-.22),x,-68,4.6,3.6);O(dim('#f4f0e8'),x,-68,3.3,2.2*open+.15);if(open>.3){g.save();g.beginPath();g.ellipse(x,-68,3.3,2.2*open+.15,0,0,TAU);g.clip();O('#14100e',x+gx+.3,-67.8,1.65,1.75);O('#fff',x+gx+.9,-68.5,.5,.5);g.restore()}
  const inn=x<0?1:-1,by=-73-e[1]*1.6,tl=e[0]*2.2;S(shade(hc,-.15),1.7,`M${x-inn*3.6} ${by-tl*.6}Q${x} ${by-1.4} ${x+inn*3.6} ${by+tl}`)}
 S(shade(skin,-.3),1.2,'M2 -67C2.5 -63 4.5 -60 4 -59C3 -58 1.5 -58 .5 -58.5');
 const talk=o.talk&&!still?Math.abs(Math.sin(t*11)*Math.sin(t*3.7)):0,mo=clamp(e[4]*.6+talk,0,1)*3.6,c=e[3]*2.6,lip=dim(shade(L.skin,-.42));
 if(mo>.5){P('#1a0c0c',`M-3.6 ${-53.4-c*.5}Q1 ${-54+c*.3} 5.6 ${-53.4-c*.5}Q1 ${-53+c+mo*1.7} -3.6 ${-53.4-c*.5}Z`);S(lip,1,`M-3.6 ${-53.4-c*.5}Q1 ${-54+c*.3} 5.6 ${-53.4-c*.5}`)}else S(lip,1.6,`M-3.8 ${-53.2-c*.45}Q1 ${-53.2+c} 5.8 ${-53.2-c*(L.id==='voss'||mood==='sly'?.9:.45)}`);
 if(has('beard'))P(hc,'M-15 -63C-14 -52 -7 -44 1 -44C10 -44 16 -52 16 -63C12 -58 9 -57 7 -56.5Q1 -59 -5 -56.5C-9 -57 -12 -59 -15 -63Z M-4 -52Q1 -49 6 -52Q1 -46 -4 -52Z');
 if(has('mustache'))P(shade(hc,.1),'M1 -57.5C-4 -58 -7 -54 -8 -52C-4 -54 -1 -54 1 -55C3 -54 6 -54 10 -52C9 -54 6 -58 1 -57.5Z');
 if(has('stubble')){g.globalAlpha=.28;P('#000','M-13 -60C-12 -52 -6 -47.5 1 -47.5C9 -47.5 14 -52 15 -60C9 -55 -7 -55 -13 -60Z');g.globalAlpha=1}
 if(has('glasses')){S('#d8dce4',1,'M-10.5 -71h10v7h-10zM2.5 -71h10v7h-10zM-.5 -69h3M-10.5 -69l-5 -1');g.globalAlpha=.18;P('#fff','M-10 -71l5 0 -5 6Z M3 -71l5 0 -5 6Z');g.globalAlpha=1}
 /* hair on top */
 const H={short:'M-16 -66C-20 -86 -6 -93 4 -91C16 -90 19 -80 17 -68C15 -76 12 -80 8 -81C0 -78 -8 -80 -11 -76C-14 -74 -14 -70 -16 -66Z',buzz:'M-15.6 -70C-16 -85 -8 -89.6 1 -89.6C11 -89.6 17 -84 16.6 -71C12 -82 -10 -83 -15.6 -70Z',slick:'M-16 -65C-22 -88 -4 -96 8 -92C18 -89 19 -80 17 -70C13 -84 -6 -84 -12 -72Z',bob:'M-18 -62C-22 -88 -6 -93 3 -92C16 -91 21 -80 19 -64C15 -70 16 -78 9 -82C2 -76 -10 -76 -14 -72Z',long:'M-18 -60C-22 -88 -6 -93 3 -92C16 -91 21 -80 19 -60C15 -70 15 -80 6 -83C0 -76 -10 -74 -14 -68Z',pony:'M-16 -66C-20 -87 -6 -93 3 -91C15 -90 19 -81 17 -68C14 -80 8 -83 2 -83C-6 -82 -12 -76 -16 -66Z',bun:'M-16 -66C-20 -87 -6 -92 3 -91C15 -90 19 -81 17 -68C14 -80 6 -84 0 -83C-8 -82 -13 -76 -16 -66Z',afro:'M-17 -68C-20 -88 -6 -94 2 -93C14 -92 20 -84 17 -68C14 -81 -10 -84 -17 -68Z',curly:'',bald:'M-16 -64C-19 -72 -17 -77 -14 -79C-14 -74 -13 -70 -13 -66Z M17 -64C19 -72 18 -76 15 -79C15 -74 14 -70 14 -66Z'};
 if(L.hair==='curly')for(const[x,y,r]of[[-14,-73,7],[-11,-82,7.5],[-3,-87,8],[6,-86,8],[13,-80,7],[16,-72,5.5],[-16,-64,5]])O(hc,x,y,r,r);else P(hc,H[L.hair]||H.short);
 if(L.hat==='campaign'){O(rim,2,-82,28,4.2);O(dim('#6a5a3c'),0,-80.8,28,4.4);P(dim('#76653f'),'M-13 -81L-9 -97L0 -102L12 -97L15 -81Z');P(dim('#2a2016'),'M-12.3 -86L14.2 -86L14.8 -82.5L-12.9 -82.5Z')}
 else if(L.hat==='cowboy'){const hcol=L.id==='voss'?'#2b2a2c':'#c9a870';g.save();g.translate(1.5,-1.2);P(rim,'M-30 -84Q0 -70 31 -84Q18 -80 14 -81L11 -99Q1 -93 -9 -99L-13 -81Q-18 -80 -30 -84Z');g.restore();P(dim(hcol),'M-30 -84Q0 -70 31 -84Q18 -80 14 -81L11 -99Q1 -93 -9 -99L-13 -81Q-18 -80 -30 -84Z');S(dim('#3a2418'),2.4,'M-12.5 -82Q1 -78 13.5 -82')}
 else if(L.hat==='cap'){P(dim(shade(L.coat,.12)),'M-16 -77C-16 -93 -5 -95 3 -94C13 -93 18 -87 17 -77Q0 -82 -16 -77Z');P(coatD,'M4 -80Q20 -82 31 -75Q16 -74 6 -76Z')}
 else if(L.hat==='rail'){P(dim('#8a93a8'),'M-18 -79C-20 -94 20 -96 18 -79Z');S(dim('#3c4560'),.8,'M-12 -80L-10 -90M-5 -80L-4 -93M2 -80V-94M9 -80L8 -92M15 -80L13 -89');P(dim('#2c3350'),'M-16 -80H17L24 -75Q4 -73 -14 -76Z')}
 if(has('headset')){S('#aab0bb',2,'M-16 -68C-18 -96 18 -96 17 -68');O('#2b2f36',-16,-66,4,6);S('#aab0bb',1.3,'M-16 -62Q-14 -50 -5 -51');O('#111',-5,-51,2,1.6)}
 g.restore();
 /* hand gesture and props */
 const hand=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);P(coat,'M-7 8L-5 30H9L7 6Z');O(skin,0,0,6.5,8);for(let i=0;i<4;i++)S(skin,2.8,`M${-4.4+i*3} -4L${-5.6+i*3.7} -12`);S(skin,3,'M-5 2L-11 -3');S(rim,.7,'M6 -4Q8 2 6 7');g.restore()};
 const cyc=((t*.22+ph)%2.6),g1=o.gesture&&!still&&cyc<1?Math.sin(cyc*Math.PI):0;
 if(g1>.02)hand(30,8-g1*32,.25-.3*g1+Math.sin(t*5)*.06*g1);
 if(has('photo')){g.save();g.translate(-20,-14+br);g.rotate(-.12);P('#e9e2cc','M-10 -12h20v24h-20z');P('#77705f','M-7 -9h14v15h-14z');O('#d8c9a8',0,-4,3.2,3.6);P('#d8c9a8','M-5 6Q0 -2 5 6Z');O(skin,7,10,4.5,3.5,-.5);g.restore()}
 if(has('clipboard')||has('notebook')){g.save();g.translate(-24,-10+br);g.rotate(-.18);P(dim('#9a744a'),'M-11 -15h22v30h-22z');P(dim('#f4efe2'),'M-9 -12h18v25h-18z');for(let i=0;i<5;i++)S('#777',.8,`M-6 ${-7+i*4}h${i%2?9:12}`);O(skin,9,8,4.5,3.8);g.restore()}
 if(has('umbrella')){S('#b9bab4',1.6,'M30 2L20 -92');P(dim('#c94f5a'),'M-16 -90Q18 -126 58 -97Q48 -100 42 -94Q32 -101 24 -94Q14 -102 6 -93Q-4 -98 -16 -90Z');P(dim('#f4efe2'),'M6 -93Q10 -112 24 -114Q20 -102 24 -94Q14 -102 6 -93Z');O(skin,30,-8,5,5)}
 if(has('wrench')){g.save();g.translate(28,-12);g.rotate(.5);S('#aeb4bd',4.5,'M0 14V-14');S('#aeb4bd',3.4,'M-6 -22Q-7 -13 0 -14Q7 -13 6 -22');O(skin,0,8,6,5.5);g.restore()}
 if(has('case')){P(dim('#5a3b22'),'M18 -12h26v16h-26z');S(dim('#3a2416'),2,'M26 -12v-4h10v4');O(skin,31,-16,5,4)}
 if(has('accordion')){for(let i=0;i<9;i++)P(i%2?dim('#d9d2c0'):dim('#8f2f2a'),`M${-22+i*5} -20h5v24h-5z`);P(dim('#2a1c14'),'M-30 -23h9v28h-9z M23 -23h9v28h-9z');O(skin,-27,-8,4.5,5);O(skin,28,-6,4.5,5)}
 if(has('rag'))P(dim('#c0472f'),'M16 -20l9 -3 3 14 -8 -3Z');
 if(has('wheel')){g.strokeStyle='#e0b030';g.lineWidth=2.4;g.beginPath();g.arc(30,-6,10,0,TAU);g.stroke();S('#e0b030',1.6,'M30 -16V4M20 -6H40M30 -6L22 -34')}
 g.restore()}
function face(name,mood,size=160){const c=h('canvas',{width:size,height:size,class:'sc-facecv',role:'img','aria-label':String(name||'someone')}),g=c.getContext('2d');paintFace(g,size,name,mood,0);return c}
function paintFace(g,size,name,mood,t,talk){const L=lookOf(name);g.clearRect(0,0,size,size);const hue=rng('bg'+L.id)();
 const bg=[['#243a4a','#0f171f'],['#3d2b33','#171015'],['#23402f','#0e1a14'],['#40351f','#19140b'],['#2e2a46','#121020']][Math.floor(hue*5)];
 g.fillStyle=lg(g,0,0,0,size,...bg);g.fillRect(0,0,size,size);glow(g,size*.78,size*.25,size*.6,'#ffd890',.28);
 g.save();g.translate(size*.5,size*1.04);g.scale(size/100,size/100);if(L.x.includes(' umbrella '))g.scale(.82,.82);bust(g,name,mood||'even',{rim:'#ffd890',t,talk,lit:.12});g.restore()}

/* ---------- overlays over the drive: the phone, the introduction card, stunts ---------- */
const OV=`
.sc-ov{position:fixed;z-index:900;font:15px/1.35 Overpass,"Helvetica Neue",Arial,sans-serif;color:#f6f4ec;box-sizing:border-box;text-align:left}
.sc-ov *{box-sizing:border-box;margin:0;padding:0}
.sc-phone{left:calc(8px + env(safe-area-inset-left));bottom:calc(146px + env(safe-area-inset-bottom));width:min(236px,64vw);max-height:min(46vh,360px);overflow:auto;background:#15171af2;border:2px solid #5d636b;border-radius:22px;padding:10px;box-shadow:0 10px 30px #0009;animation:sc-ovin .3s ease-out;touch-action:pan-y;pointer-events:auto}
.sc-phone .hd{display:flex;gap:8px;align-items:center}.sc-phone .hd canvas{width:44px;height:44px;border-radius:50%;flex:none}.sc-phone .hd b{display:block;line-height:1.15}.sc-phone .hd small{color:#b9bab4;font-size:12px}
.sc-phone.ring .hd canvas{animation:sc-ring 1s infinite}
.sc-phone .msg{background:#2f353a;border-radius:14px 14px 14px 4px;padding:8px 10px;margin-top:8px}
.sc-phone .dots{display:inline-flex;gap:4px;padding:5px 2px}.sc-phone .dots i{width:7px;height:7px;border-radius:50%;background:#b9bab4;animation:sc-dot 1s infinite}.sc-phone .dots i:nth-child(2){animation-delay:.18s}.sc-phone .dots i:nth-child(3){animation-delay:.36s}
.sc-phone button{display:block;width:100%;font:600 14px/1.2 Overpass,Arial,sans-serif;color:#f6f4ec;background:#00664a;border:0;border-radius:12px;min-height:44px;padding:6px 10px;margin-top:7px;cursor:pointer;touch-action:manipulation}
.sc-phone button small{display:block;font-weight:400;font-size:12px;opacity:.85}.sc-phone button.no{background:#3a3f46}.sc-phone .two{display:flex;gap:7px}.sc-phone button.decl{background:#a8382a}
.sc-phone .time{height:4px;border-radius:2px;background:#ffc629;margin-top:8px;transform-origin:left}
.sc-card3{pointer-events:none;left:calc(8px + env(safe-area-inset-left));bottom:calc(266px + env(safe-area-inset-bottom));width:min(340px,calc(100vw - 16px));display:flex;gap:10px;align-items:stretch;background:linear-gradient(90deg,#111315f5,#111315d0);border-left:5px solid #ffc629;border-radius:0 12px 12px 0;padding:8px 12px 8px 8px;animation:sc-ovin .45s cubic-bezier(.2,.8,.2,1);transition:opacity .5s,transform .5s}
.sc-card3 canvas{width:64px;height:64px;border-radius:8px;flex:none;align-self:center}.sc-card3 div{min-width:0}.sc-card3 .k{color:#ffc629;font-weight:800;font-size:12px}.sc-card3 b{display:block;font-size:17px;line-height:1.15}.sc-card3 p{font-size:13px;line-height:1.3;color:#d9d8d1}
.sc-card3.out{opacity:0;transform:translateX(-40px)}
.sc-stunt{pointer-events:none;left:0;right:0;top:19%;text-align:center;text-shadow:0 2px 0 #000,0 0 14px #0009;transition:opacity .4s,transform .4s}
.sc-stunt b{display:inline-block;font-size:clamp(24px,7vw,40px);font-weight:800;line-height:1.05;transform:skewX(-7deg);animation:sc-pop .35s cubic-bezier(.2,1.8,.4,1)}
.sc-stunt span{display:block;font-weight:800;font-size:18px;color:#ffc629}.sc-stunt i{font-style:normal;background:#ffc629;color:#1c1d1f;border-radius:6px;padding:0 7px;margin-left:8px;text-shadow:none}
.sc-stunt.out{opacity:0;transform:translateY(-16px)}
@keyframes sc-ovin{from{opacity:0;transform:translateX(-30px)}}@keyframes sc-pop{from{transform:scale(1.6) skewX(-7deg);opacity:0}}
@keyframes sc-ring{0%,60%,100%{transform:none}10%,30%{transform:rotate(-9deg)}20%,40%{transform:rotate(9deg)}}@keyframes sc-dot{40%{opacity:.25;transform:translateY(-3px)}}
@media (min-width:860px) and (min-height:521px){.sc-phone{left:auto;right:18px;bottom:190px;width:290px;max-height:min(56vh,440px)}.sc-card3{left:22px;bottom:232px}}
@media (max-height:520px) and (orientation:landscape){.sc-phone{bottom:auto;top:84px;width:310px;max-height:calc(100vh - 190px);min-height:160px;padding:7px 8px;font-size:13px}.sc-phone .hd canvas{width:30px;height:30px}.sc-phone .msg{margin-top:5px;padding:5px 9px}.sc-phone .opts{display:flex;gap:5px}.sc-phone .opts button{flex:1 1 0;min-width:0;margin-top:5px;font-size:13px;padding:4px}.sc-phone .time{margin-top:5px}.sc-card3{left:50%;margin-left:-150px;width:300px;bottom:10px}.sc-card3 canvas{width:48px;height:48px}.sc-stunt{top:24%}}
@media (prefers-reduced-motion:reduce){.sc-ov,.sc-ov *{animation:none!important;transition:none!important}}
`;
function ovcss(){css();if(!document.getElementById('sc-ovcss'))document.head.append(h('style',{id:'sc-ovcss'},OV))}
/* a clock that stops itself once the host throws the element away */
function ticker(node,fn){let last=performance.now();const id=setInterval(()=>{const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;if(!node.isConnected){stop();return}if(!document.hidden&&node.getClientRects().length)fn(dt)},80),offs=[];
 const stop=()=>{clearInterval(id);for(const f of offs.splice(0))f()};return{stop,offs}}
function phoneUI(el,d={}){ovcss();const call=d.kind!=='text',who=d.who||'Unknown number',opts=(Array.isArray(d.opts)?d.opts:[]).slice(0,3);
 const pic=face(who,d.mood,96),status=h('small',null,call?'incoming call':'new message'),body=h('div'),bar=h('div',{class:'time'}),
  root=h('div',{class:'sc-ov sc-phone'+(call?' ring':''),role:'dialog','aria-label':(call?'Call from ':'Message from ')+who},h('div',{class:'hd'},pic,h('div',null,h('b',null,who),status)),body);
 el.replaceChildren(root);let done=false,left=+d.secs>0?+d.secs:0,total=left,state=call?'ring':'typing',age=0,ringT=0,keys=[];
 const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
 const T=ticker(root,dt=>{age+=dt;
  if(state==='ring'){ringT-=dt;if(ringT<=0){ringT=2;buzz([120,80,120])}if(!total&&age>14)pick(null)}
  if(state==='typing'&&age>(reduced()?.2:1.1))show();
  if(total&&state!=='typing'){left-=dt;bar.style.transform=`scaleX(${clamp(left/total,0,1)})`;if(left<=0)pick(null)}});
 function pick(id){if(done)return;done=true;T.stop();for(const b of root.querySelectorAll('button'))b.disabled=true;try{d.onpick&&d.onpick(id)}catch(e){console.error(e)}}
 const btn=(label,fn,cls,sub)=>h('button',{type:'button',class:cls||'',onclick:fn},label,sub?h('small',null,sub):null);
 function show(){state='open';age=0;root.classList.remove('ring');status.textContent=call?'on the line':'now';
  const list=opts.length?opts.map(o=>btn(o.t,()=>pick(o.id),'',o.risk)):[btn(call?'Hang up':'OK',()=>pick('ok'))];keys=opts.length?opts.map(o=>o.id):['ok'];
  body.replaceChildren(h('div',{class:'msg'},d.t||'...'),h('div',{class:'opts'},list,opts.length?btn('Ignore',()=>pick(null),'no'):null),total?bar:'')}
 if(call){keys=['answer'];body.replaceChildren(h('div',{class:'two'},btn('Decline',()=>pick(null),'decl'),btn('Answer',show)))}
 else body.replaceChildren(h('div',{class:'msg'},h('span',{class:'dots','aria-label':'typing'},h('i'),h('i'),h('i'))));
 /* laptop: digits answer and choose, 0 ignores */
 const onkey=e=>{if(!root.isConnected){T.stop();return}if(done||window.Scene&&Scene.active||e.repeat)return;if(e.key==='0')pick(null);else if(/^[1-3]$/.test(e.key)){if(state==='ring')show();else if(state==='open'&&keys[e.key-1]!==undefined)pick(keys[e.key-1])}};
 window.addEventListener('keydown',onkey);T.offs.push(()=>window.removeEventListener('keydown',onkey));
 return{close(){done=true;T.stop();root.remove()}}}
function cardUI(el,d={}){ovcss();const who=d.who||'',secs=+d.secs>0?+d.secs:6,cv=face(who||d.title,d.mood,128);
 const root=h('div',{class:'sc-ov sc-card3',role:'status'},cv,h('div',null,d.title?h('div',{class:'k'},d.title):null,who?h('b',null,who):null,d.t?h('p',null,d.t):null));
 el.replaceChildren(root);let age=0;const g=cv.getContext('2d');
 const clear=()=>{const p=document.querySelector('.sc-phone');root.style.bottom='';if(!p)return;const a=p.getBoundingClientRect(),b=root.getBoundingClientRect();if(a.height&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)root.style.bottom=(innerHeight-a.top+8)+'px'};
 clear();const T=ticker(root,dt=>{age+=dt;clear();if(!reduced())paintFace(g,128,who||d.title,d.mood,age,age<1.8);if(age>secs)root.classList.add('out');if(age>secs+.6){T.stop();root.remove()}});
 return{close(){T.stop();root.remove()}}}
function stuntUI(el,d={}){ovcss();const root=h('div',{class:'sc-ov sc-stunt',role:'status'},h('b',null,d.name||'Nice'),h('span',null,d.points!=null?'+'+d.points:'',d.combo>1?h('i',null,'x'+d.combo):null));
 el.replaceChildren(root);let age=0;const T=ticker(root,dt=>{age+=dt;if(age>1.5)root.classList.add('out');if(age>2){T.stop();root.remove()}});
 return{close(){T.stop();root.remove()}}}
/* ---------- settings and creator ---------- */
const PRESETS={relaxed:{freq:.25,police:.3,severity:.2,npc:.2,complexity:.3,permanence:.2,pressure:.2},cinematic:{freq:.5,police:.5,severity:.5,npc:.5,complexity:.6,permanence:.5,pressure:.5},chaotic:{freq:.85,police:.7,severity:.75,npc:.7,complexity:.8,permanence:.6,pressure:.7}};
const SLIDERS=[['freq','Random events'],['police','Police activity'],['severity','Encounter severity'],['npc','Driver aggression'],['complexity','Story complexity'],['permanence','Lasting consequences'],['pressure','Decision pressure']];
const VOLS=[['master','Overall volume',.8],['score','Dynamic score',.7],['vehicle','Vehicle audio',.8],['env','Surroundings',.7],['speech','Dialogue',.9],['radio','Radio music',.5]];
const sCopy=Story=>{const s=(Story&&Story.settings)||{};return Object.assign({preset:'cinematic',seed:'',hints:false},PRESETS[s.preset]||PRESETS.cinematic,s,{volumes:Object.assign({intensity:.7},Object.fromEntries(VOLS.map(v=>[v[0],v[2]])),s.volumes)})};
const call=(o,f,...a)=>{try{return o&&o[f]&&o[f](...a)}catch(e){console.error(e)}};
function range(label,val,fn){const out=h('output',null,Math.round(val*100)+''),i=h('input',{type:'range',min:0,max:100,step:5,value:Math.round(val*100),'aria-label':label});i.oninput=()=>{out.textContent=i.value;fn(i.value/100)};const l=h('label',null,h('span',null,label),i,out);l.set=v=>{i.value=Math.round(v*100);out.textContent=i.value};return l}
function check(label,val,fn){const i=h('input',{type:'checkbox'});i.checked=!!val;i.onchange=()=>fn(i.checked);return h('label',{class:'sc-check'},i,h('span',null,label))}
function segment(cur,fn){const bs=Object.keys(PRESETS).map(k=>h('button',{type:'button','aria-pressed':k===cur,onclick:()=>{bs.forEach(b=>b.setAttribute('aria-pressed',b===bs.find(x=>x.dataset.k===k)));fn(k)},'data-k':k},k[0].toUpperCase()+k.slice(1)));return h('div',{class:'sc-seg'},bs)}
function settings(el,Story,Score){
 css();Story=Story||window.Story;Score=Score||window.Score;const s=sCopy(Story),set=(k,v)=>{s[k]=v;call(Story,'set',k,v)};
 const rows={},seed=h('input',{type:'text',value:s.seed||'',placeholder:'random','aria-label':'Scenario seed',maxlength:40});seed.onchange=()=>{set('seed',seed.value.trim());seed.value.trim()&&call(Story,'useSeed',seed.value.trim())};
 const vol=(k,v)=>{s.volumes[k]=v;call(Story,'set','volumes',Object.assign({},s.volumes));call(Score,'volume',{score:s.volumes.score*s.volumes.master,intensity:s.volumes.intensity})};
 el.replaceChildren(h('div',{class:'sc-set'},
  h('h3',null,'Pace'),segment(s.preset,k=>{set('preset',k);for(const[n,v]of Object.entries(PRESETS[k])){set(n,v);rows[n].set(v)}}),
  SLIDERS.map(([k,l])=>rows[k]=range(l,s[k],v=>set(k,v))),
  h('label',null,h('span',null,'Scenario seed'),seed),
  check('Live hints: extra nudges while you drive',s.hints,v=>set('hints',v)),
  h('h3',null,'Sound'),VOLS.map(([k,l])=>range(l,s.volumes[k],v=>vol(k,v))),range('Musical intensity',s.volumes.intensity,v=>vol('intensity',v))));
 return el}
const FAMILIES=['following','road rage','traffic stop','stranger','breakdown','late night','weather','capture','court'];
function creator(el,Story,done){
 css();Story=Story||window.Story;const s=sCopy(Story),cfg=Object.assign({name:'',preset:s.preset,seed:'',families:FAMILIES.slice()},PRESETS[s.preset]||PRESETS.cinematic);
 const rows={},txt=(k,ph)=>{const i=h('input',{type:'text',placeholder:ph,maxlength:40,'aria-label':ph});i.oninput=()=>cfg[k]=i.value.trim();return i};
 const save=h('button',{type:'button',class:'sc-btn sc-go',onclick:()=>{call(Story,'set','preset',cfg.preset);for(const[k]of SLIDERS)call(Story,'set',k,cfg[k]);if(cfg.seed){call(Story,'set','seed',cfg.seed);call(Story,'useSeed',cfg.seed)}call(Story,'set','custom',Object.assign({},cfg));save.textContent='Scenario set';done&&done(cfg)}},'Use this scenario');
 el.replaceChildren(h('div',{class:'sc-set'},h('label',null,h('span',null,'Name'),txt('name','Tuesday, late')),h('label',null,h('span',null,'Seed'),txt('seed','random')),
  h('h3',null,'Start from'),segment(cfg.preset,k=>{cfg.preset=k;for(const[n,v]of Object.entries(PRESETS[k])){cfg[n]=v;rows[n].set(v)}}),
  SLIDERS.map(([k,l])=>rows[k]=range(l,cfg[k],v=>cfg[k]=v)),
  h('h3',null,'Kinds of trouble'),h('div',{class:'sc-grid'},FAMILIES.map(f=>check(f,true,v=>{cfg.families=v?[...cfg.families,f]:cfg.families.filter(x=>x!==f)}))),save));
 return el}
function panelScene(C){
 C.root.classList.add('sc-page');C.skipLabel='Close';const cr=C.desc.kind==='creator';C.title(C.desc.title||(cr?'Build a scenario':'Story settings'));
 const el=h('div');C.clear();const done=C.btn('Done',()=>C.finish({id:'done',score:1}),{cls:cr?'':'sc-go'});
 cr?creator(el,window.Story,cfg=>{C.out.config=cfg;C.finish({id:'use',score:1})}):settings(el,window.Story,window.Score);
 C.add(el,done);C.focus()}

/* ---------- entry ---------- */
const KINDS={talk,negotiate:talk,disclose:talk,custody:talk,court:talk,confine:talk,remember,landmark,timeline,contradict,composure,timing,logic,evidence,match,hide,foot,hospital,garage,blackout,recap,creator:panelScene,settings:panelScene};
function run(desc){
 let C;try{C=Ctx(desc);cur=C;
  Promise.resolve((KINDS[desc.kind]||talk)(C)).catch(e=>{console.error('Scene',e);C.finish({skipped:true,data:{error:String(e)}})});
  return C.promise.then(r=>{if(cur===C)cur=null;return r})}
 catch(e){console.error('Scene',e);C&&C.finish({skipped:true});return Promise.resolve({id:null,picks:[],score:0,skipped:true,data:{kind:desc.kind,error:String(e)}})}}
window.Scene={
 posts,face,phoneUI,cardUI,stuntUI,
 play(desc){desc=Object.assign({kind:'talk'},desc);const p=cur?queue.then(()=>run(desc)):run(desc);queue=p.then(()=>{},()=>{});return p},
 settings,creator,
 get active(){return!!cur},
 abort(){cur&&cur.finish({skipped:true,data:{aborted:true}})},
 kinds:Object.keys(KINDS)};
})();
