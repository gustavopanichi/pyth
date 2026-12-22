// How the skier moves. No graphics in here, so it can be run by the thousand to test the slope.
import {CFG} from './config.js';
import {clamp,mix,sst} from './course.js';
const wrap=a=>a-2*Math.PI*Math.round(a/2/Math.PI);
export class Skier{
  constructor(course){this.course=course;this.reset()}
  reset(){Object.assign(this,{s:0,x:0,y:this.course.height(0,0),vx:0,vs:10,vy:0,theta:0,yaw:0,spin:0,turned:0,edge:0,slip:0,skid:0,air:false,airT:0,time:0,stumble:0,lastStumble:-9,dead:null,deadT:0,tuck:0,g:1,impact:0,events:[],jumpAt:-9,charge:0,ice:0,pow:0,hx:0,hs:-.25,top:0,best:0,brushed:new Set()})}
  get v(){return Math.hypot(this.vx,this.vs)}
  get dist(){return Math.max(0,this.s)}
  floor(){return Math.max(13,this.course.fast(this.s)*CFG.minShare)}
  jump(charge=0){this.jumpAt=this.time;this.charge=charge}
  trip(what){if(this.dead)return;if(this.time-this.lastStumble<3&&this.time-this.lastStumble>.25){this.fall(what);return}if(this.time-this.lastStumble<=.25)return;this.lastStumble=this.time;this.stumble=1;this.vx*=.74;this.vs*=.74;this.events.push(['stumble',what])}
  fall(what){if(this.dead)return;this.dead=what;this.best=this.s;this.deadT=0;this.events.push(['fall',what])}
  // steer -1..1, touching: a thumb is down (off: tuck)
  step(dt,{steer=0,touching=false,gas=0}={}){
    const C=this.course,c=CFG;this.time+=dt;if(this.dead){this.deadT+=dt;this.slide(dt);return}
    this.stumble=Math.max(0,this.stumble-dt);const shaky=this.stumble>0;let st=clamp(steer,-1,1);if(shaky)st=st*.5+.35*Math.sin(this.time*17)*this.stumble;
    this.edge+=(st-this.edge)*(1-Math.exp(-dt/c.edgeTime));
    const E=.35,h0=C.height(this.x,this.s),hx=(C.height(this.x+E,this.s)-C.height(this.x-E,this.s))/(2*E),hs=(C.height(this.x,this.s+E)-C.height(this.x,this.s-E))/(2*E);this.hx=hx;this.hs=hs;
    const sn=C.snow(this.x,this.s);this.ice=sn.ice;this.pow=sn.pow;const G=c.gravity;
    if(!this.air){
      const target=Math.sign(this.edge)*Math.pow(Math.abs(this.edge),1.15)*c.maxTurn*Math.PI/180;
      this.theta+=clamp((target-this.theta)*7,-c.turnRate,c.turnRate)*dt;this.yaw=this.theta;
      const S=Math.sin(this.theta),K=Math.cos(this.theta),n=1+hx*hx+hs*hs,ax=-G*hx/n,as=-G*c.pull*hs/n;
      let f=this.vx*S+this.vs*K,r=this.vx*K-this.vs*S;f+=(ax*S+as*K)*dt;r+=(ax*K-as*S)*dt;
      const v=Math.hypot(f,r)||1;this.slip=Math.atan2(r,Math.max(1,f));
      const grip=mix(mix(c.gripGroomed,c.gripPowder,sn.pow),c.gripIce,sn.ice)*(shaky?.7:1)*Math.max(1,v/28),hold=Math.min(Math.abs(r),grip*dt);this.g=hold/dt/G;r-=Math.sign(r)*hold;
      this.skid=sst(.10,.55,Math.abs(this.slip));
      this.tuck+=((gas>0||(!touching&&Math.abs(this.edge)<.12)?1:0)*(gas<0?0:1)-this.tuck)*(1-Math.exp(-dt*(gas?6:3)));
      const vt=C.fast(this.s),drag=c.pull*G*.27/(vt*vt)*(mix(c.standDrag,1,this.tuck)+c.powderDrag*sn.pow)*v*v+.3+this.skid*c.skidBrake*mix(1,.45,sn.ice)*sst(.55,1.15,v/this.floor());f-=Math.min(Math.abs(f),drag*dt)*Math.sign(f);
      // up on the keyboard: a push and a deep tuck, to about a fifth over the speed the slope gives. down: the brakes, to a crawl
      if(gas>0&&f<vt*1.22)f+=4.5*dt;else if(gas<0&&f>6)f-=Math.min(f-6,(7+.16*f)*dt);
      this.vx=f*S+r*K;this.vs=f*K-r*S;
      const lo=gas<0?5:this.floor(),w=this.v;if(w<lo&&!shaky){this.vs+=11*dt*sst(0,3,lo-w)}
      if(this.vs<3)this.vs=3;
      const vt2=hx*this.vx+hs*this.vs;
      if(this.time-this.jumpAt<.13){this.jumpAt=-9;this.air=true;this.airT=0;this.vy=Math.max(vt2,this.vy)+c.jump+c.jumpHeld*this.charge;this.events.push(['jump'])}
      else if((vt2-this.vy)/dt<-G*2.6&&this.time>.3){this.air=true;this.airT=0}   // the ground falls away faster than the legs can follow
      else this.vy=vt2;
      if(this.air){this.turned=0;this.spin=0;this.yaw=this.theta}
    }else{
      this.airT+=dt;this.vy-=G*dt;this.vx+=st*Math.max(6,this.v*.24)*dt;this.tuck+=(.55-this.tuck)*(1-Math.exp(-dt*4));this.skid=0;this.g=0;
      const want=this.airT>.28&&Math.abs(st)>.6?st*c.spinRate:0;   // a spin has to be meant: holding a normal turn over a jump does nothing
     this.spin+=(want-this.spin)*(1-Math.exp(-dt*(want?9:4)));this.yaw+=this.spin*dt;this.turned+=this.spin*dt;
      const to=Math.atan2(this.vx,this.vs),off=wrap(this.yaw-to);if(!want&&Math.abs(off)<1.25)this.yaw-=off*(1-Math.exp(-dt*6));   // a hand on the shoulder: nearly round is brought round
    }
    const s0=this.s,x0=this.x;this.s+=this.vs*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;const h=C.height(this.x,this.s),ls=this.s-s0,lx=this.x-x0,ll=ls*ls+lx*lx||1;
    if(this.air){if(this.y<=h){const vt=hx*this.vx+hs*this.vs,to=Math.atan2(this.vx,this.vs),off=Math.abs(wrap(this.yaw-to));this.impact=vt-this.vy;this.air=false;this.y=h;this.vy=vt;this.theta=this.yaw=clamp(to,-1.2,1.2);
        const T=this.airT,rounds=Math.round(Math.abs(this.turned)/(2*Math.PI));if(off>1.3)this.fall('landing');else if(off>.6)this.trip('landing');else this.events.push(['land',T,rounds]);this.spin=0}}
    else this.y=h;
    this.top=Math.max(this.top,this.v);
    for(const o of C.near(this.s,5,5)){const q=clamp(((o.x-x0)*lx+(o.s-s0)*ls)/ll,0,1),d=Math.hypot(o.x-x0-lx*q,o.s-s0-ls*q);   // measured along the whole step, so nothing is skipped at speed
      
      if(o.kind==='tree'){if(d<o.r+.28){this.fall('tree');break}if(d<o.r+.72&&!this.brushed.has(o)){this.brushed.add(o);this.trip('branch')}}
      else{const up=this.y-C.height(o.x,o.s);if(up>o.h-.12)continue;if(o.big?d<o.r*.82+.2:d<o.r+.15){if(o.big){this.fall('rock');break}if(!this.brushed.has(o)){this.brushed.add(o);this.trip('stone')}}}
      if(this.near!==o&&d<o.r+1.9&&o.kind==='tree'){this.near=o;this.events.push(['near',Math.sign(o.x-this.x)])}}
    const u=this.x-C.mid(this.s);if(Math.abs(u)>62)this.vx-=Math.sign(u)*40*dt}
  // after a fall the body slides on for a moment
  slide(dt){const C=this.course,k=Math.exp(-dt*(this.dead==='landing'?1.6:3.2));if(this.deadT<dt*1.5&&this.dead!=='landing'){this.vx*=-.2;this.vs*=-.2;this.vy=2.2}this.vx*=k;this.vs*=k;this.vy-=CFG.gravity*dt;this.s+=this.vs*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;const h=C.height(this.x,this.s);if(this.y<h){this.y=h;this.vy=0}}
}
// ---------- a skier that plays by itself: behind the title, and to prove that the slope can be skied. skill 1 never looks away
export class Pilot{
  constructor(skill=1,r=Math.random){this.k=skill;this.r=r;this.reset()}
  reset(){this.t=0;this.out=0;this.err=0;this.wait=0;this.seen=[]}
  steer(g,dt){const C=g.course,v=Math.max(8,g.v);this.t-=dt;if(this.t<=0){this.t=.4+.8*this.r();this.err=(this.r()*2-1)*(1-this.k)*7}
    const a=clamp(v*.72,9,60),s=g.s+a,to=C.mid(s)+C.line(s)+this.err,want=Math.atan2(to-g.x-g.vx*.12,a),max=CFG.maxTurn*Math.PI/180,dir=Math.atan2(g.vx,g.vs);let o=clamp((want+(want-dir)*1.1)/max,-1,1);if(g.air)o=clamp(o,-.58,.58);
    this.seen.push(o);const lag=Math.round((1-this.k)*.35/dt);while(this.seen.length>lag+1)this.seen.shift();return this.seen[0]}
}
