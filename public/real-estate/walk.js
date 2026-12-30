{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall=innerHeight>innerWidth*1.05,set=tall?'m':'d';
// The film: only the hero shots, joined into one move that never cuts. 24 pictures for each second, in files of 128. Scrolling is the projector.
const NF=1104,CHUNK=128,FPS=24;
// The clear part of each shot. Between two of them the camera is travelling from one room to the next.
const CLEAR=[[0,36],[55,76],[99,113],[144,170],[195,220],[247,267],[288,308],[329,367],[388,415],[438,455],[480,506],[531,549],[574,594],[617,675],[688,732],[751,767],[788,808],[829,855],[874,892],[917,945],[972,987],[1022,NF-1]];
const PACE=[[0,1],[655,1.7],[676,1],[1022,.8],[NF,.8]]; // nightfall on the balcony passes slower
const PER_SCREEN=50,HOLD=1070; // HOLD: the frame the page slides over
const at=new Float32Array(NF+1);{let k=0;for(let f=0;f<NF;f++){while(PACE[k+1]&&PACE[k+1][0]<=f)k++;at[f+1]=at[f]+PACE[k][1]/PER_SCREEN}}
const posOf=f=>{const i=Math.max(0,Math.min(NF-1,Math.floor(f)));return at[i]+(at[i+1]-at[i])*(f-i)};
const frameAt=p=>{let a=0,b=NF;while(b-a>1){const m=a+b>>1;at[m]<=p?a=m:b=m}return a+Math.min(1,Math.max(0,(p-at[a])/(at[b]-at[a])))};
const ROOMS=[['arrive','Arrive',0,0],['city','Towers',90,106],['living','Living',184,206],['kitchen','Kitchen',318,402],['sitting','Sitting',426,447],['skyline','City',468,492],['dining','Dining',518,541],['water','Waterfront',562,585],['balcony','Balcony',604,630],['bedroom','Bedroom',682,722],['dressing','Dressing',778,799],['bath','Bath',818,844],['above','Above',904,930],['ocean','Ocean',958,981],['sunset','Sunset',1006,1040]];
const WALKEND=posOf(HOLD),TAIL=1.7,TOTAL=WALKEND+TAIL;
// A phone's address bar changes innerHeight while scrolling, so one screen is measured once.
const ruler=document.createElement('div');ruler.style.cssText='position:absolute;visibility:hidden;height:100vh;height:100lvh;width:1px;top:0';document.body.append(ruler);
document.body.classList.toggle('tall',tall);
let VH=1,VW=1,pageH=0;const more=$('#page');
function layout(){VH=ruler.offsetHeight||innerHeight;VW=innerWidth;$('#track').style.height=(WALKEND+1)*VH+'px';pageH=more.offsetHeight;$('#dawn').style.height=TAIL*VH+'px'}
const camera=y=>{const s=y/VH,o=pageH/VH;return s<=WALKEND?s:s<WALKEND+1+o-1?WALKEND:s-o};
const scrollFor=p=>(p<=WALKEND?p:p+pageH/VH)*VH;

// ---------- film files: read an mp4 and hand out single frames ----------
function parse(buf){
 const v=new DataView(buf),s=o=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));
 const box={};const go=(o,end)=>{while(o<end-7){const n=v.getUint32(o),t=s(o+4);if(n<8)break;box[t]??=[o+8,o+n];
  if(['moov','trak','mdia','minf','stbl'].includes(t))go(o+8,o+n);if(t==='stsd')go(o+16,o+n);if(t==='avc1')go(o+86,o+n);o+=n}};
 go(0,buf.byteLength);
 const u=(b,k)=>v.getUint32(box[b][0]+k*4),n=u('stsz',2),size=i=>u('stsz',3+i),frames=[];
 const runs=[];for(let i=0;i<u('stsc',1);i++)runs.push([u('stsc',2+i*3),u('stsc',3+i*3)]);
 let f=0;for(let c=1,r=0;c<=u('stco',1);c++){while(runs[r+1]&&runs[r+1][0]<=c)r++;let o=u('stco',1+c);
  for(let k=0;k<runs[r][1]&&f<n;k++){frames.push([o,size(f)]);o+=size(f++)}}
 const keys=[];for(let i=0;i<u('stss',1);i++)keys.push(u('stss',2+i)-1);
 const d=box.avcC,desc=new Uint8Array(buf,d[0],d[1]-d[0]);
 const codec='avc1.'+[1,2,3].map(i=>desc[i].toString(16).padStart(2,'0')).join('');
 return{buf,frames,keys,desc,codec,n};
}

const canvas=$('#view'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
canvas.style.backgroundImage=`url(p/${set}-00.jpg)`;
const MAXTEX=tall?64:44,pool=new Map;let tick=0;
function newTex(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
function put(key,src){let t;
 if(pool.size>=MAXTEX){let old,min=1/0;for(const[k,e]of pool)if(e.used<min){min=e.used;old=k}t=pool.get(old).t;pool.delete(old)}else t=newTex();
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);pool.set(key,{t,used:tick})}
const reels=Array.from({length:Math.ceil(NF/CHUNK)},()=>({}));
async function load(k,on){const c=reels[k];if(c.m||c.going)return c.going;return c.going=(async()=>{
 const r=await fetch(`${set}/${String(k).padStart(2,'0')}.mp4`);if(!r.ok)throw Error(r.status);const len=+r.headers.get('content-length')||0;let got=0;const parts=[];
 if(r.body&&on){const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;on(len?Math.min(1,got/len):.5)}}else parts.push(await r.arrayBuffer());
 const buf=await new Blob(parts).arrayBuffer();c.m=parse(buf);
 if(mode==='seek'){const v=c.v=document.createElement('video');v.muted=v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(new Blob([buf],{type:'video/mp4'}))}
 })().catch(e=>{c.going=null;c.fails=(c.fails||0)+1;console.warn('reel',k,e.message)})}
let mode='frames',dec=null,lat=.12,held=0;const waiting=[],due=new Map; // due: asked of the decoder or waiting for a place on the graphics chip, with the time it was asked
const drop=()=>{for(const[,fr]of waiting)fr.close();waiting.length=0;due.clear();dec=null};
function open(m){if(dec&&dec.state!=='closed')return;due.clear();dec=new VideoDecoder({output:f=>waiting.push([f.timestamp,f]),error:e=>{console.warn(e.message);drop()}});dec.configure({codec:m.codec,description:m.desc,optimizeForLatency:true})}
// Decode in groups of eight. A picture takes a moment to arrive, so start with the group the visitor will have reached by then,
// not the one on screen now. When the visitor flies, the first picture of each group is enough.
function want(f,dir,rate){if(mode!=='frames')return;const fast=rate>200,g=Math.floor((f+dir*Math.min(56,rate*lat))/8);
 for(let n=0;n<(fast?6:4);n++){const q=g+n*dir;if(q<0||q>=NF/8)continue;const a=q*8,m=reels[a>>7].m;if(!m)continue;const b=fast?a+1:lat>.3&&rate>20?a+4:a+8; // a slow device gets the first half of each group
  let miss=false;for(let i=a;i<b;i++){const e=pool.get(i);if(e)e.used=tick;else if(!due.has(i))miss=true}
  if(!miss)continue;if(due.size>(n?16:24))break;
  try{open(m);const now=performance.now();for(let i=a;i<b;i++){const[o,s]=m.frames[i&127];due.set(i,now);dec.decode(new EncodedVideoChunk({type:i===a?'key':'delta',timestamp:i,data:new Uint8Array(m.buf,o,s)}))}held=now}catch(e){drop()}}
 // no flush while moving, it would make the decoder wait for the page; only push out what is held back once it goes quiet
 if(due.size&&dec&&!dec.decodeQueueSize&&performance.now()-held>90){held=1/0;dec.flush().catch(()=>{})}}
// Hand decoded pictures to the graphics chip, the ones coming up first; those already passed are let go.
function upload(f,dir,rate){const t0=performance.now(),far=k=>{const x=(k-f)*dir;return x>=-1?x:1e3-x};
 let near=1/0;for(const k of pool.keys())near=Math.min(near,Math.abs(k-f));
 for(let n=0;n<6&&waiting.length&&(n<3||performance.now()-t0<7);){let b=0;for(let i=1;i<waiting.length;i++)if(far(waiting[i][0])<far(waiting[b][0]))b=i;
  const[key,fr]=waiting.splice(b,1)[0];lat+=((performance.now()-(due.get(key)??t0-lat*1e3))/1e3-lat)*.06;lat=Math.min(.6,lat);due.delete(key);
  if(!pool.has(key)&&!(rate>20&&far(key)>1008&&Math.abs(key-f)>near)){put(key,fr);near=Math.min(near,Math.abs(key-f));n++}fr.close()}}
let sk=-1;function seek(f){const c=reels[f>>7],v=c.v;if(!v||v.seeking)return;if(v.readyState>1&&c.shown!==undefined)put(c.shown,v);if(sk===f)return;sk=c.shown=f;v.currentTime=((f&127)+.5)/FPS}
function pick(f){const a=Math.floor(f),b=Math.min(NF-1,a+1),A=pool.get(a),B=pool.get(b);if(A)A.used=tick;if(B)B.used=tick;
 if(A&&B)return[A.t,B.t,f-a];if(A||B){const t=(A||B).t;return[t,t,0]}
 let best,d=1/0;for(const[k,e]of pool){const x=Math.abs(k-f);if(x<d){d=x;best=e}}
 const p=reels[a>>7].post;if(p&&d>CHUNK/2)return[p,p,0];return best?[best.t,best.t,0]:p?[p,p,0]:null}

// ---------- drawing ----------
const VS=`#version 300 es
in vec2 p;out vec2 s;void main(){s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 s;out vec4 o;uniform sampler2D A,B;uniform float mx,time,dim,zoom;uniform vec2 cover,ptr,px;uniform float fit;
vec3 f(vec2 u){return mix(texture(A,u).rgb,texture(B,u).rgb,mx);}
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u;vec3 c;float under=0.;
 if(fit<1.){ // phone: the whole width of the room, kept at the top; the floor runs on softly below it, under the title
  float y=s.y/fit;u=vec2((s.x-.5)*cover.x+.5,y);under=smoothstep(.86,1.,y);
  if(y>.86){vec2 q=vec2(u.x,y>1.?2.-y:y);vec3 a=vec3(0);float r=.012+.05*smoothstep(.9,1.25,y);
   for(int k=0;k<12;k++){float g=float(k)*2.39996,d=sqrt((float(k)+.5)/12.);a+=texture(A,clamp(q+vec2(cos(g),sin(g)*.64)*d*r,vec2(.002),vec2(.998))).rgb;}
   c=mix(f(vec2(u.x,min(y,1.))),a/12.,under)*(1.-.22*under);}else c=f(u);
 }else{u=(s-.5)*cover/zoom+.5+ptr;c=f(u);}
 vec3 n=f(u+vec2(px.x,0))+f(u-vec2(px.x,0))+f(u+vec2(0,px.y))+f(u-vec2(0,px.y));
 c=clamp(c+clamp((c-n*.25)*.3,-.05,.05)*(1.-under),0.,1.);
 c*=1.-.26*smoothstep(.45,.85,length((s-.5)*vec2(1.,.8)));c+=(h(s*917.+fract(time))-.5)*.022;
 o=vec4(c*dim,1);}`;
let U={};
function setup(){const mk=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
 const g=gl.createProgram();gl.attachShader(g,mk(gl.VERTEX_SHADER,VS));gl.attachShader(g,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(g);gl.useProgram(g);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const l=gl.getAttribLocation(g,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 for(const n of['A','B','mx','time','dim','zoom','cover','ptr','px','fit'])U[n]=gl.getUniformLocation(g,n);gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);gl.uniform2f(U.px,1/(tall?640:1600),1/(tall?1000:900))}
const VA=tall?.64:16/9,TRIM=.96; // TRIM: how much of the picture's width a narrow phone shows
function size(){if(!gl)return;const r=Math.min(devicePixelRatio||1,tall?2:1.5),w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(r,1920/Math.max(w,h*VA));
 canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);gl.viewport(0,0,canvas.width,canvas.height);const a=w/h;const fit=tall?a/(VA*TRIM):1;gl.uniform1f(U.fit,Math.min(1,fit));gl.uniform2f(U.cover,...(fit<1?[TRIM,1]:a>VA?[1,VA/a]:[a/VA,1]))}
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=t=>t*t*(3-2*t);

// ---------- words ----------
const heads=$$('#track section').map(e=>{const h=e.querySelector('h1,h2,.addr');const t=h.textContent;h.setAttribute(h.matches('.addr')?'data-t':'aria-label',t);
 const cut=n=>{for(const c of[...n.childNodes])if(c.nodeType===3){const fr=document.createDocumentFragment();c.textContent.split(/( )/).forEach(w=>{if(w===' '||!w){fr.append(w);return}const s=document.createElement('span');s.className='w';s.ariaHidden='true';for(const ch of w){const i=document.createElement('i');i.textContent=ch;s.append(i)}fr.append(s)});c.replaceWith(fr)}else cut(c)};cut(h);
 return{e,a:posOf(+e.dataset.a),b:posOf(+e.dataset.b),first:e.dataset.a==='-40',ch:[...h.querySelectorAll('i')]}});
function texts(p){for(const w of heads){const q=w.first&&p>TOTAL-.4?p-TOTAL:p,a=w.first?-.4:w.a,x=(q-a)/(w.b-a);
 if(x<=0||x>=1){if(w.on!==0){w.e.style.visibility='hidden';w.on=0}continue}
 w.on=1;w.e.style.visibility='visible';const span=Math.min(.42,(w.b-a)*.32),inn=clamp((q-a)/span),out=clamp((w.b-q)/span);
 const key=Math.round(inn*150)+Math.round(out*150)*1000;if(w.k===key)continue;w.k=key;
 w.e.style.setProperty('--sub',(ease(clamp(inn*2-1))*ease(out)).toFixed(3));
 w.ch.forEach((c,k)=>{const j=k/w.ch.length,y=ease(clamp(inn*2.1-j*1.1)),z=ease(clamp(out*2.1-(1-j)*1.1));c.style.opacity=(y*z).toFixed(3);if(!calm)c.style.transform=`translateY(${((1-y)*.35-(1-z)*.35).toFixed(3)}em)`})}}

// ---------- the walk ----------
const nav=$('#rooms');ROOMS.forEach(r=>{const b=document.createElement('button');b.textContent=r[1];b.dataset.go=r[0];nav.insertBefore(b,$('#fill'));r.b=b;r.p=posOf(r[2])});
let cur=0,moved=0,idle=0,dirn=1,prev=0,mouse=[0,0],m2=[0,0],now=null,covered=false,playing=false,pf=0,rate=0;const stats=self.__walk={gaps:[],speed:0,ROOMS,END:WALKEND,TOTAL};
function goTo(p){play(false);if(Math.abs(p-cur)>1.4)cur=p+Math.sign(cur-p)*.9;scrollTo(0,scrollFor(p))}
stats.visit=id=>{const r=ROOMS.find(r=>r[0]===id);if(r)goTo(posOf(r[3]))};stats.go=f=>{const p=posOf(f);scrollTo(0,scrollFor(p));cur=p};
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();stats.visit(g.dataset.go)}});
// Play: the page scrolls itself at the film's own speed until the visitor takes over
const pb=$('#play');function play(v){if(v===playing)return;playing=v;pb.setAttribute('aria-pressed',v);pb.setAttribute('aria-label',v?'Pause':'Play the film');if(v){pf=frameAt(Math.min(cur,WALKEND));if(pf>HOLD-10)pf=0}}
pb.onclick=()=>play(!playing);for(const t of['wheel','touchstart','keydown'])addEventListener(t,e=>{if(playing&&!(e.target.closest&&e.target.closest('header,#rooms')))play(false)},{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mouse=[e.clientX/VW-.5,e.clientY/VH-.5]},{passive:true});
addEventListener('resize',()=>{if(innerWidth!==VW||!matchMedia('(pointer:coarse)').matches){const p=camera(scrollY);layout();size();if(p<WALKEND)scrollTo(0,scrollFor(p))}});
new ResizeObserver(()=>{pageH=more.offsetHeight}).observe(more);
function draw(ts){requestAnimationFrame(draw);
 const dt=Math.min(.1,(ts-prev)/1000);if(prev&&stats.gaps.length<4000)stats.gaps.push(Math.round(ts-prev));prev=ts;tick++;
 if(playing){pf+=dt*FPS;if(pf>=HOLD){play(false);pf=HOLD}scrollTo(0,scrollFor(posOf(pf)))}
 const y=scrollY;let want_=playing?posOf(pf):camera(y);
 if(want_>=TOTAL-.004&&cur>=TOTAL-.03){scrollTo(0,Math.max(0,y-scrollFor(TOTAL)));want_=0;cur=0}
 const top=WALKEND*VH,cov=y>top+VH*1.02&&y<top+pageH-VH*.02;document.body.classList.toggle('onpage',y>top+VH*.86&&y<top+pageH-VH*.1);
 if(cov){cur=WALKEND;covered=true;return}covered=false;
 const before=cur;cur+=(want_-cur)*(calm||playing?1:1-Math.exp(-dt*6));const mv=cur-before;if(Math.abs(mv)>.0004){moved=ts;dirn=Math.sign(mv)}
 stats.speed+=((Math.abs(mv)/Math.max(dt,.004))-stats.speed)*Math.min(1,dt*3);idle+=((ts-moved>600?1:0)-idle)*Math.min(1,dt*1.2);
 const p=cur;let f,dim=1;
 if(p<=WALKEND)f=frameAt(p);else{const k=(p-WALKEND)/TAIL;f=k<.68?HOLD+(NF-1-HOLD)*k/.68:0;dim=k<.68?1-ease(clamp((k-.45)/.23)):ease(clamp((k-.68)/.3))}
 if(idle>.01&&!playing&&p<=WALKEND){ // standing still: finish the move into the nearest room, then breathe a little
  let c=CLEAR[0],d=1/0;for(const s of CLEAR){const x=f<s[0]?s[0]-f:f>s[1]?f-s[1]:0;if(x<d){d=x;c=s}}
  const sway=calm?0:Math.min(4,(c[1]-c[0])/4),rest=clamp(f,c[0]+sway,c[1]-sway);f+=(rest+Math.sin(ts/1000*.7)*sway-f)*ease(idle)}
 f=clamp(f,0,NF-1.001);rate+=(Math.abs(f-(stats.f??f))/Math.max(dt,.004)-rate)*.3;stats.f=f;
 upload(f,dirn,rate);
 mode==='seek'?seek(Math.floor(f)):want(Math.floor(f),dirn,rate);
 const X=pick(f);if(X){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,X[0]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,X[1]);
  m2=m2.map((v,k)=>v+(mouse[k]-v)*Math.min(1,dt*3));gl.uniform1f(U.mx,X[2]);gl.uniform1f(U.time,ts/1000);gl.uniform1f(U.dim,dim);gl.uniform1f(U.zoom,calm?1:1.035);gl.uniform2f(U.ptr,calm?0:m2[0]*.022,calm?0:m2[1]*.022);gl.drawArrays(gl.TRIANGLES,0,3)}
 stats.lat=lat;stats.exact=pool.has(Math.floor(f));texts(p);
 let r=ROOMS[0];for(const q of ROOMS)if(p>=q.p-.02)r=q;if(p>TOTAL-.45)r=ROOMS[0];if(r!==now){now=r;ROOMS.forEach(q=>q===r?q.b.setAttribute('aria-current','true'):q.b.removeAttribute('aria-current'))}
 $('#fill').style.transform=`scaleX(${clamp(p/WALKEND).toFixed(4)})`}
const img=src=>new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function start(){history.scrollRestoration='manual';layout();await 0;
 if(!gl){document.body.classList.add('flat');stats.onready?.();return}
 setup();size();scrollTo(0,0);const bar=$('#bar'),show=x=>bar.style.transform=`scaleX(${x})`;
 const poster=async k=>{const im=await img(`p/${set}-${String(k).padStart(2,'0')}.jpg`);if(im){const t=newTex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);reels[k].post=t}};
 await poster(0);if(!self.VideoDecoder)mode='seek';
 await load(0,show);if(mode==='frames'&&reels[0].m&&!(await VideoDecoder.isConfigSupported({codec:reels[0].m.codec,description:reels[0].m.desc})).supported){mode='seek';reels[0]={post:reels[0].post};await load(0)}
 show(1);requestAnimationFrame(draw);$('#load').classList.add('ready');stats.onready?.();
 for(let k=1;k<reels.length;k++)poster(k);
 // fetch the rest, always starting with the reel the visitor needs next
 for(;;){const here=Math.floor((stats.f||0)/CHUNK),k=reels.map((c,i)=>i).filter(i=>!reels[i].m&&(reels[i].fails||0)<3).sort((a,b)=>(a<here?20+here-a:a-here)-(b<here?20+here-b:b-here))[0];if(k===undefined)break;await load(k)}
 stats.ready=true}
start();
}
