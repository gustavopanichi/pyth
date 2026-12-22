// The mountain. A pure function of the seed: same seed, same slope, for everybody. No graphics in here.
// s: metres down the course. x: metres to the skier's left(-) and right(+). World: x, y up, z = -s.
import {CFG} from './config.js';
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const CHUNK=40;
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const dice=k=>{let a=(k*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const noise=(x,y,k=0)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const n=(p,q)=>hash(p+k*131,q+k*977);return mix(mix(n(i,j),n(i+1,j),a),mix(n(i,j+1),n(i+1,j+1),a),b)*2-1};
// half: half the width of the open floor. bank: how steeply the sides rise. tree, rock: how many on a square metre, at the start and at the hardest
export const ZONES={
  summit:{name:'Open summit',len:300,half:23,bank:.22,tree:[0,.0008],rock:[.0012,.0036],ice:0,pow:.35,wall:0,belt:.002},
  gully:{name:'Rock gully',len:240,half:14,bank:1.5,tree:[0,0],rock:[.0024,.0060],ice:.1,pow:0,wall:1,belt:0},
  forest:{name:'Fir forest',len:320,half:18,bank:.3,tree:[.0044,.0115],rock:[.0008,.002],ice:0,pow:.5,wall:0,belt:.045},
  ice:{name:'Blue ice',len:220,half:17,bank:.45,tree:[.0004,.002],rock:[.0012,.004],ice:1,pow:0,wall:0,belt:.02},
  drop:{name:'The drop',len:280,half:19,bank:.3,tree:[.0022,.007],rock:[.0015,.004],ice:0,pow:.4,wall:0,belt:.035}};
const ORDER=['summit','gully','forest','ice','drop'],END=30000,LEG=120,GAP=26;
export class Course{
  constructor(seed=CFG.seed){this.seed=seed;this.zones=[];this.drops=[];this.cache=new Map();this.lineCache=new Map();const r=dice(seed);let s=0,last='';
    while(s<END){let l=[...ORDER];if(s>0){do{for(let i=l.length-1;i>0;i--){const j=r()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}}while(l[0]===last)}
      for(const k of l){const z=ZONES[k];this.zones.push({k,a:s,b:s+z.len,z});if(k==='drop')this.drops.push(s+95);s+=z.len;last=k}}}
  hard(s){return sst(0,1,s/CFG.rampLength)*.75+.25*clamp(s/CFG.rampLength,0,1)}
  zi(s){let a=0,b=this.zones.length-1;while(a<b){const m=a+b+1>>1;if(this.zones[m].a<=s)a=m;else b=m-1}return a}
  // the zone at s, blended into the next one over its last metres
  zone(s){const i=this.zi(Math.max(0,s)),q=this.zones[i],n=this.zones[i+1]||q,t=sst(q.b-GAP,q.b,s),A=q.z,B=n.z,o={k:t>.5?n.k:q.k,name:(t>.5?B:A).name};for(const f of['half','bank','ice','pow','wall','belt'])o[f]=mix(A[f],B[f],t);const h=this.hard(s);for(const f of['tree','rock'])o[f]=mix(mix(...A[f],h),mix(...B[f],h),t);return o}
  mid(s){const k=sst(20,260,s);return k*(13*Math.sin(s/170)+7*Math.sin(s/73+1.3))+sst(100,420,s)*(22*Math.sin(86*Math.log(1+s/6000)+.7)+8*Math.sin(s/205+2.1))}   // one bend after another; they open out as the speed builds, so they can still be held
  // ---------- the mountain beside the run. each side either climbs away as a flank of rock (+1) or falls away into the valley (-1), changing slowly on the way down
  flank(s,side){const z={wall:(this.zone(s-70).wall+this.zone(s).wall+this.zone(s+70).wall)/3},n=noise(s/340,side*7.3+.5,11)*1.7+(side?.25:-.25)*Math.sin(s/900+1),open=1-sst(160,420,s);return clamp(mix(mix(n,-1,open*.9),1,z.wall),-1,1)}
  // ---------- the line that is always free. it swings from side to side every LEG metres, never harder than the edges hold at the speed people have there
  // what a tuck runs up to at s, and what people really ride there
  fast(s){return mix(CFG.fastStart,CFG.fastEnd,1-Math.exp(-Math.max(0,s)/CFG.fastOver))}
  speedAt(s){return this.fast(s)*.86}
  knot(i){let q=this.lineCache.get(i);if(q!==undefined)return q;if(i<=1)q=0;else{const s=i*LEG,z=this.zone(s),grip=mix(mix(CFG.gripGroomed,CFG.gripPowder,z.pow*.5),CFG.gripIce,z.ice),v=this.speedAt(s),most=2*LEG*LEG*grip*Math.max(1,v/28)*.30/(Math.PI**2*v*v),room=Math.max(2,z.half-6),p=this.knot(i-1),w=(hash(i,this.seed+5)*2-1)*room;q=clamp(p+clamp(w-p,-most,most),-room,room)}this.lineCache.set(i,q);return q}
  line(s){const f=Math.max(0,s)/LEG,i=Math.floor(f);return mix(this.knot(i),this.knot(i+1),.5-.5*Math.cos(Math.PI*(f-i)))}   // metres from mid(s)
  // ---------- height of the snow
  fall(s){const a=.25,b=.35,L=1800;return s<0?a*s:b*s-(b-a)*L*(1-Math.exp(-s/L))+(15*Math.sin(s/270+2.1)+6*Math.sin(s/118+.4))*sst(90,420,s)}
  ledge(s){let y=0;for(const d of this.drops){if(d>s+12)break;y+=s>d+30?-8:.9*sst(d-11,d,s)*(1-sst(d,d+3,s))-8*sst(d,d+17,s)}return y}
  height(x,s){const z=this.zone(s),u=x-this.mid(s),d=Math.max(0,Math.abs(u)-z.half),e=Math.max(0,d-9),f=e>0?this.flank(s,u<0?0:1):0;let y=(f>0?f*40*(1-Math.exp(-e*e/(e+14)*1.05/40)):f*70*(1-Math.exp(-e*e/(e+6)*1.8/70)))-this.fall(s)+this.ledge(s)+(q=>{const top=mix(15,8,z.wall);return top*(1-Math.exp(-q/top))})(z.bank*d*d/(d+7))+.55*noise(x/30,s/75,1)+1.5*Math.sin(s/52+.6)*sst(30,120,s)+(.95*noise(x/44,s/38,7)+.4*noise(x/15,s/19,9))*sst(40,160,s)*(1-.6*z.wall)+this.shape(u,s,z);
    const c=Math.floor(s/CHUNK);for(let i=c-1;i<=c;i++){const k=i>=0?this.kick(i):null;if(k){const t=s-k.s,l=1-sst(k.w*.6,k.w,Math.abs(x-k.x));if(t>-k.l&&t<1.6&&l>0){const q=(t+k.l)/k.l;y+=k.h*l*(t<0?q*q*(1.5-.5*q):1-sst(0,1.6,t))}}}return y}
  shape(u,s,z){const k=sst(150,420,s);if(!k)return 0;const t=u-this.line(s);return k*(Math.min(2.4,.010*t*t)*(1-.7*z.wall)+1.05*Math.sin(s/11.8+2.2*noise(u/70,s/95,13))*(1-.5*z.ice))}
  snow(x,s){const z=this.zone(s),u=Math.abs(x-this.mid(s)),n=noise(x/11,s/24,3);return{ice:z.ice*sst(-.45,-.1,n)*(1-sst(z.half-2,z.half+2,u)),pow:Math.max(z.pow*sst(.0,.4,n),sst(z.half-1,z.half+4,u)*(1-z.wall))}}
  // a kicker on the free line now and then, where the ground is even
  kick(i){this.kicks=this.kicks||new Map();let k=this.kicks.get(i);if(k!==undefined)return k;k=null;const s0=i*CHUNK,z=this.zone(s0+20),r=dice(this.seed*31+i*7793);r();if(s0>150&&z.ice<.3&&r()<(z.k==='summit'?.42:.2)&&!this.drops.some(d=>Math.abs(d-s0-20)<85)){const s=s0+12+r()*16;k={s,x:this.mid(s)+this.line(s)+(r()-.5)*1.6,l:8.5,w:3.6,h:(1+.7*r())*Math.min(1,30/this.speedAt(s))};k.dx=(this.mid(s+4)+this.line(s+4)-this.mid(s-4)-this.line(s-4))/8}this.kicks.set(i,k);return k}
  // where people come down: straight on from the lip, wider the farther they fly
  landing(x,s,r){const i=Math.floor(s/CHUNK);for(let j=i-5;j<=i;j++){const k=j>=0&&this.kick(j);if(k&&s>k.s-4&&s<k.s+20+this.speedAt(k.s)*1.9&&Math.abs(x-k.x-k.dx*(s-k.s))<4.2+.05*(s-k.s)+r)return true}return false}
  // ---------- what stands on each 40 m of the slope
  chunk(i){let q=this.cache.get(i);if(q)return q;q={i,items:[],kick:null};this.cache.set(i,q);if(this.cache.size>90)for(const k of this.cache.keys()){if(k<i-30||k>i+40)this.cache.delete(k)}
    if(i<0){return q}
    const r=dice(this.seed*7919+i*104729),s0=i*CHUNK,h=this.hard(s0),clear=mix(5.6,4.6,h),free=(x,s,m)=>q.items.every(o=>Math.hypot(o.x-x,o.s-s)>m+o.r);
    const zk=this.zone(s0+20);q.kick=this.kick(i);
    const put=(kind,u,s,o)=>{const x=this.mid(s)+u;q.items.push({kind,x,s,...o})};
    for(const kind of['rock','tree']){for(let t=0,n=0;t<1;t++){const area=CHUNK*2*(zk.half+3);n=zk[kind]*area*Math.min(1,31/this.speedAt(s0))*mix(.15,1,sst(150,1500,s0));   // about as many a second, however fast, and few at first
        n=Math.floor(n)+(r()<n%1?1:0);
        for(let j=0;j<n;j++){for(let a=0;a<8;a++){const s=s0+r()*CHUNK,z=this.zone(s),u=(r()*2-1)*(z.half+3),big=r()<.6,rad=kind==='tree'?.34+.14*r():big?.9+1*r():.4+.2*r();
            if(s<130||Math.abs(u-this.line(s))<clear+rad)continue;if(this.drops.some(d=>s>d-14&&s<d+30+this.speedAt(d)*2&&Math.abs(u-this.line(d))<9+.05*(s-d)))continue;const x=this.mid(s)+u;if(!free(x,s,kind==='tree'?2.6:3.2)||this.landing(x,s,rad))continue;
            put(kind,u,s,kind==='tree'?{r:rad,h:7+6*r(),a:r()*6.28}:{r:rad,h:big?rad*(.75+.4*r()):.3+.16*r(),big,a:r()*6.28});break}}}}
    // the belt of trees on the sides, and the walls of the gully
    {const w=30;let n=zk.belt*CHUNK*2*w;for(let j=0;j<n;j++){const s=s0+r()*CHUNK,z=this.zone(s),side=r()<.5?-1:1,u=side*(z.half+4+r()*w);if(s<40&&Math.abs(u)<26)continue;if(z.wall<.4&&free(this.mid(s)+u,s,1.7))put('tree',u,s,{r:.42,h:8+7*r(),a:r()*6.28,belt:1})}}
    for(let s=s0+2;s<s0+CHUNK;s+=4.4){const z=this.zone(s);if(z.wall>.35)for(const side of[-1,1]){const rad=2.3+1.5*r();put('rock',side*(z.half+rad*.75+.6*r()),s+r(),{r:rad,h:(2.6+4.5*r())*z.wall,big:true,wall:1,a:r()*6.28})}}
    return q}
  near(s,a=4,b=4){const l=[];for(let i=Math.floor((s-a)/CHUNK);i<=Math.floor((s+b)/CHUNK);i++)for(const o of this.chunk(i).items)if(o.s>s-a&&o.s<s+b)l.push(o);return l}
}
