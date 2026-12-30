{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],W=self.__walk;
// ---------- music: quiet, and a little softer still when you stand still ----------
const au=$('#music'),btn=$('#sound');let cx,gain,low,on=false;
const LEVEL=.22;
function wire(){if(cx)return;const C=self.AudioContext||self.webkitAudioContext;if(!C)return;cx=new C;const s=cx.createMediaElementSource(au);low=cx.createBiquadFilter();low.type='lowpass';low.frequency.value=1800;low.Q.value=.3;gain=cx.createGain();gain.gain.value=0;s.connect(low).connect(gain).connect(cx.destination)}
function music(v){let ok;on=v;btn.setAttribute('aria-pressed',v);btn.setAttribute('aria-label',v?'Turn music off':'Turn music on');
 if(v){wire();cx&&cx.resume();if(!cx)au.volume=LEVEL;ok=au.play().then(()=>true,()=>{on=false;btn.setAttribute('aria-pressed','false');return false});if(gain){gain.gain.cancelScheduledValues(cx.currentTime);gain.gain.setTargetAtTime(LEVEL,cx.currentTime,1.6)}}
 else{if(gain)gain.gain.setTargetAtTime(0,cx.currentTime,.35);setTimeout(()=>{if(!on)au.pause()},cx?1500:0)}return ok}
setInterval(()=>{if(on&&low&&!document.hidden){const v=Math.min(1,(W.speed||0)/1.6);low.frequency.setTargetAtTime(1800+4200*v,cx.currentTime,.6);gain.gain.setTargetAtTime(LEVEL*(.8+.2*v),cx.currentTime,.8)}},250);
document.addEventListener('visibilitychange',()=>{if(!on)return;document.hidden?au.pause():au.play().catch(()=>{})});
btn.onclick=()=>music(!on);
// No question at the door: the film opens by itself, and the music comes in softly with the visitor's first tap or key.
const EV=['click','touchend','keydown'];let wantIt=true;
const first=e=>{if(!wantIt||e.target.closest?.('#sound'))return;music(true).then(ok=>{if(ok)done()})},done=()=>{wantIt=false;for(const t of EV)removeEventListener(t,first)};
for(const t of EV)addEventListener(t,first,{passive:true});btn.addEventListener('click',done);
document.body.classList.add('gated');
W.onready=()=>{$('#load').classList.add('done');document.body.classList.remove('gated');$('#load').inert=true};

// ---------- the balcony, from day to night: the film's own 24 frames under one finger ----------
const tall=document.body.classList.contains('tall'),cv=$('#dusk'),cc=cv.getContext('2d'),hr=$('#hour'),fr=[];let shown=0,goal=0,run=false,seen=false,touched=false;
const pic=k=>{const g=Math.round(k);for(let d=0;d<24;d++){if(fr[g-d]?.ok)return fr[g-d];if(fr[g+d]?.ok)return fr[g+d]}};
function paint(){const w=cv.clientWidth,h=cv.clientHeight,r=Math.min(devicePixelRatio||1,1.5);if(cv.width!==Math.round(w*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
 const put=(im,al)=>{if(!im)return;const k=Math.max(cv.width/im.width,cv.height/im.height);cc.globalAlpha=al;cc.drawImage(im,(cv.width-im.width*k)/2,(cv.height-im.height*k)/2,im.width*k,im.height*k)};
 const a=Math.floor(shown);put(fr[a]?.ok?fr[a]:pic(a),1);if(shown-a>.02&&fr[a+1]?.ok)put(fr[a+1],shown-a)}
function tickNight(){shown+=(goal-shown)*.14;paint();if(Math.abs(goal-shown)>.01&&seen)requestAnimationFrame(tickNight);else run=false}
function turn(v){goal=v*23;hr.setAttribute('aria-valuetext',v<.35?'Afternoon':v<.65?'Dusk':'Night');if(!run){run=true;requestAnimationFrame(tickNight)}}
hr.oninput=()=>{touched=true;turn(hr.value/1000)};
new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();for(let k=0;k<24;k++){const i=new Image;i.onload=()=>{i.ok=true;if(!run)paint()};i.src=`i/n-${tall?'m':'d'}${String(k).padStart(2,'0')}.jpg`;fr[k]=i}},{rootMargin:'150%'}).observe(cv);
// once, when it first comes into view, evening falls by itself to show what the slider does
new IntersectionObserver(e=>{seen=e[0].intersectionRatio>.05;if(e[0].intersectionRatio>.6&&!touched){touched=true;let t0;const f=t=>{t0??=t;const x=Math.min(1,(t-t0)/2600),y=x*x*(3-2*x)*.62;hr.value=y*1000;turn(y);if(x<1)requestAnimationFrame(f)};requestAnimationFrame(f)}},{threshold:[0,.05,.6,.7]}).observe(cv);
addEventListener('resize',paint);

// ---------- viewing form: a sample, so nothing is sent ----------
const days=$('#days');for(let k=1,n=0;n<6;k++){const d=new Date;d.setDate(d.getDate()+k);if(d.getDay()===0)continue;const l=document.createElement('label');l.innerHTML=`<input type="radio" name="day" ${n?'':'checked'}><span><b>${d.toLocaleDateString('en-US',{weekday:'short'})}</b>${d.toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span>`;l.firstChild.value=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});days.append(l);n++}
$('#form').onsubmit=e=>{e.preventDefault();const f=e.target,n=$('#note');for(const k of['name','reach']){const i=f[k],bad=!i.value.trim();i.setAttribute('aria-invalid',bad);if(bad){n.textContent=k==='name'?'Please add your name.':'Please add an email or phone number, so we can confirm.';i.focus();return}}
 n.textContent=`${f.day.value}, ${f.time.value.toLowerCase()}. On a real site this request would now reach the agent. This is a sample, so nothing was sent.`};

// things on the page arrive once, softly
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver'in self){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});$$('.facts h2,.facts p,.rooms li').forEach(e=>{e.classList.add('rise');io.observe(e)})}
}
