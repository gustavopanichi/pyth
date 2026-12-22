// The soundtrack: one loop, from the first touch to the end screen. "Cold Horizon", made for this game (see ASSETS.md).
// a/music.mp3 holds 32 bars at 137 beats a minute with half a second of the same music before and after, and the player loops
// between the two marks inside it, so the join is exact whatever the MP3 format pads at its ends.
const FILE='a/music.mp3',FROM=.5,TO=56.5584,KEY='keep-going-sound';
const LEVEL={title:.55,count:.8,run:.8,pause:.3,end:.4};
let on=true;try{on=localStorage.getItem(KEY)!=='off'}catch(e){}
let ctx=null,gain=null,started=false,loading=false;
const label=()=>{for(const b of document.querySelectorAll('.sndbtn')){b.classList.toggle('muted',!on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Sound on':'Sound off')}};
const level=()=>on&&!document.hidden?LEVEL[window.KG?.state]??.6:0;
const set=(fast)=>{if(gain)gain.gain.setTargetAtTime(level(),ctx.currentTime,fast?.05:.35)};
// browsers only let sound begin from a touch, a click or a key
async function begin(){if(started||loading||!on)return;loading=true;
  try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=ctx||new AC();if(ctx.state==='suspended')ctx.resume();
    const buf=await ctx.decodeAudioData(await(await fetch(FILE)).arrayBuffer());
    gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
    const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=FROM;src.loopEnd=Math.min(TO,buf.duration);src.connect(gain);src.start(0,FROM);started=true;set()}
  catch(e){console.warn('The music did not start',e)}finally{loading=false}}
const toggle=()=>{on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch(e){}label();if(on){if(!started)begin();else ctx.resume()}set(true)};
for(const e of['pointerup','keydown','touchend'])addEventListener(e,()=>{if(!started)begin();else if(on&&ctx.state==='suspended'&&!document.hidden)ctx.resume()},{passive:true});
addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat)toggle()});
document.addEventListener('visibilitychange',()=>{if(!ctx)return;set(true);if(document.hidden)setTimeout(()=>document.hidden&&ctx.suspend(),300);else if(on)ctx.resume()});
for(const b of document.querySelectorAll('.sndbtn'))b.addEventListener('click',e=>{e.stopPropagation();toggle()});
label();setInterval(set,200);
window.KGsound={toggle,get on(){return on},get started(){return started},get level(){return gain?gain.gain.value:0}};

// ---------- the sounds of the run, all made here from noise and tones: wind that rises with speed, edges cutting in a turn,
// the thump of a landing, and a whoosh as something passes. They follow the same Sound on / off as the music.
let fx=null;
function sounds(){if(fx||!ctx)return;const out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);
  const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const loop=()=>{const s=ctx.createBufferSource();s.buffer=n;s.loop=true;s.start();return s};
  const wind={f:ctx.createBiquadFilter(),g:ctx.createGain()};wind.f.type='lowpass';wind.f.frequency.value=300;wind.f.Q.value=.4;wind.g.gain.value=0;loop().connect(wind.f).connect(wind.g).connect(out);
  const edge={f:ctx.createBiquadFilter(),g:ctx.createGain()};edge.f.type='bandpass';edge.f.frequency.value=2600;edge.f.Q.value=.7;edge.g.gain.value=0;loop().connect(edge.f).connect(edge.g).connect(out);
  fx={out,n,wind,edge}}
const burst=(type,f0,f1,q,gain,len)=>{if(!fx||!on)return;const t=ctx.currentTime,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=fx.n;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+len*.25);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(fx.out);s.start(t,Math.random());s.stop(t+len+.05)};
window.KGsfx={
  land(a=1){if(!fx||!on)return;const k=Math.min(1,.35+a*.35),t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+.2);g.gain.setValueAtTime(.55*k,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g).connect(fx.out);o.start(t);o.stop(t+.3);burst('lowpass',1400,300,.5,.4*k,.32)},
  whoosh(k=1){burst('bandpass',500,2200,1.1,.3*k,.38);setTimeout(()=>burst('bandpass',2000,320,1.1,.26*k,.55),300)}};
setInterval(()=>{if(started&&!fx)sounds();if(!fx)return;const K=window.KG,g=K?.g,t=ctx.currentTime,live=on&&!document.hidden&&g&&(K.state==='run'||K.state==='title'||K.state==='end'),run=K?.state==='run',v=g?g.v||0:0,s=Math.min(1,v/45);
  fx.out.gain.setTargetAtTime(live?(run?1:.45):0,t,.15);fx.wind.g.gain.setTargetAtTime(.03+.26*s*s,t,.2);fx.wind.f.frequency.setTargetAtTime(260+1500*s,t,.2);
  const cut=g&&!g.air&&!g.dead?Math.min(1,Math.abs(g.edge||0)*1.2+(g.skid||0)*1.5)*Math.min(1,v/14):0;fx.edge.g.gain.setTargetAtTime(.2*cut,t,.06);fx.edge.f.frequency.setTargetAtTime(1900+1600*(g?.skid||0),t,.1)},50);
