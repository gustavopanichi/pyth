// What is drawn over and into the picture to make the run read like a broadcast: small instruments on the edges of the screen,
// and things that pass by (birds, a cable car) with a tag that follows each one and says what it is, how fast and how high.
import * as T from 'three';
import {clamp} from './course.js';
const PURPLE='#685BC7',INK='#16151a',WHITE='#fff';
const TOP={alt:2590,lat:46.7722,lon:9.8493};          // where the run starts: metres above the sea, and on the map
let cv,c,W=0,H=0,dpr=1,K=null,sc=null;
const pv=new T.Vector3();let shown=0;
const things=[];                                       // what the tags follow: {pos:Vector3,name,line(),r,until}

function setup(k){K=k;sc=k.scene;cv=document.createElement('canvas');cv.id='over';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';document.getElementById('c').after(cv);c=cv.getContext('2d');size();addEventListener('resize',size);birds.make();cable.make();}
function size(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
// a place in the world, on the screen: null when it is behind the lens
function at(x,y,z){pv.set(x,y,z).applyMatrix4(K.cam.matrixWorldInverse);if(pv.z>-.6)return null;const d=-pv.z;pv.applyMatrix4(K.cam.projectionMatrix);return{x:(pv.x+1)/2*W,y:(1-pv.y)/2*H,d}}
const text=(s,x,y,size=11,align='left',a=1,color=WHITE)=>{c.font=`500 ${size}px Intl,"Suisse Int'l",Helvetica,Arial,sans-serif`;c.textAlign=align;c.textBaseline='middle';try{c.letterSpacing=(size*.14).toFixed(1)+'px'}catch(e){}c.globalAlpha=a;c.fillStyle=color;c.fillText(s.toUpperCase(),x,y);c.globalAlpha=1};
const pad=(n,l)=>String(Math.max(0,Math.round(n))).padStart(l,'0');
const shade=()=>{c.shadowColor='#16151ab3';c.shadowBlur=9},plain=()=>{c.shadowBlur=0};

// ---------- instruments on the edges: height above the sea on the left, place and pitch on the right, marks in the corners
function edges(g,now,run){
  const alt=TOP.alt+(g.y-0),m=Math.max(14,W*.035),top=H*.30,bot=H*.72,per=(bot-top)/60;   // 60 m of height on the ruler
  shade();c.strokeStyle=WHITE;c.fillStyle=WHITE;c.lineWidth=1;
  if(run){c.globalAlpha=.85;c.beginPath();c.moveTo(m,top);c.lineTo(m,bot);c.stroke();
  for(let a=Math.ceil((alt-30)/5)*5;a<=alt+30;a+=5){const y=(top+bot)/2-(a-alt)*per,big=a%25===0,k=clamp(1-Math.abs(y-(top+bot)/2)/((bot-top)/2),0,1);c.globalAlpha=.4+.6*k;c.beginPath();c.moveTo(m,y);c.lineTo(m+(big?12:6),y);c.stroke();if(big)text(a.toLocaleString('en-US'),m+18,y,10,'left',.35+.65*k)}
  c.globalAlpha=1;plain();c.fillStyle=PURPLE;c.fillRect(m-3,(top+bot)/2-3,7,7);shade();
  text('Alt m',m,top-14,10,'left',1)}
  // right: where on the map, how steep, how long
  const C=K.course,pitch=Math.atan((C.height(g.x,g.s-4)-C.height(g.x,g.s+4))/8)*57.3,lat=TOP.lat-g.s/111200,lon=TOP.lon+g.x/76000,x=W-m,y=(top+bot)/2,t=g.time||0;
  c.globalAlpha=.85;c.beginPath();c.moveTo(x,y-46);c.lineTo(x,y+46);c.stroke();c.globalAlpha=1;
  const rows=[`${lat.toFixed(4)}° N`,`${lon.toFixed(4)}° E`,`Pitch ${pad(Math.abs(pitch),2)}°`,`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')} elapsed`];rows.forEach((s,i)=>text(s,x-10,y-33+i*22,10,'right',1));
  // marks in the corners of the open picture
  c.globalAlpha=.8;for(const[px,py]of[[m,H*.24],[W-m,H*.24],[m,H*.80],[W-m,H*.80]]){c.beginPath();c.moveTo(px-5,py);c.lineTo(px+5,py);c.moveTo(px,py-5);c.lineTo(px,py+5);c.stroke()}c.globalAlpha=1;plain()}

// ---------- tags that follow what passes by
function tags(dt){for(const o of things){const q=o.seen&&at(o.pos.x,o.pos.y,o.pos.z);const inside=q&&q.x>40&&q.x<W-40&&q.y>120&&q.y<H-60&&q.d<o.far;o.k=clamp((o.k||0)+(inside?dt*3:-dt*4),0,1);if(q&&o.seen&&q.d<o.near&&!o.heard){o.heard=true;window.KGsfx?.whoosh(1)}if(!o.seen||(q&&q.d>o.near*2.5))o.heard=false;if(!q||o.k<=0)continue;
    const r=clamp(o.r*H/(q.d*1.15),13,46),a=o.k;shade();c.strokeStyle=WHITE;c.lineWidth=1.25;c.globalAlpha=a;
    if(o.square){const s=r*(1.5-.5*a),l=s*.45;for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.beginPath();c.moveTo(q.x+sx*s,q.y+sy*(s-l));c.lineTo(q.x+sx*s,q.y+sy*s);c.lineTo(q.x+sx*(s-l),q.y+sy*s);c.stroke()}}
    else{c.beginPath();c.arc(q.x,q.y,r,0,7);c.stroke();c.setLineDash([1.5,4]);c.beginPath();c.arc(q.x,q.y,r*(1.9-.4*a),0,7);c.stroke();c.setLineDash([])}
    plain();c.fillStyle=PURPLE;c.fillRect(q.x-3,q.y-3,6,6);shade();
    const right=q.x>W*.62,lx=q.x+(right?-1:1)*(r*1.6+10),L=o.lines();c.globalAlpha=1;L.forEach((s,i)=>text(s,lx,q.y-(L.length-1)*8+i*16,10,right?'right':'left',a*(i?.8:1)));plain()}c.globalAlpha=1}

const town={pos:new T.Vector3(),r:60,far:1e6,near:0,square:true,seen:false,lines:()=>['Davos','1,560 m']};
// ---------- birds: a small flock that comes past now and then, flying down the valley a little slower than a fast skier
const birds={n:5,wait:9,live:0,pos:new T.Vector3(),vel:new T.Vector3(),
  make(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.16,0,0,-.16,-.62,0,0, 0,0,.16,.62,0,0,0,0,-.16],3));this.geo=g;this.mat=new T.MeshBasicMaterial({color:0x1b1c22,side:T.DoubleSide});this.list=[];
    for(let i=0;i<this.n;i++){const m=new T.Mesh(g.clone(),this.mat);m.frustumCulled=false;m.visible=false;sc.add(m);this.list.push({m,off:new T.Vector3((i-2)*1.7,(i%2)*.7-.3,Math.abs(i-2)*1.5),ph:i*1.3})}
    this.tag={pos:this.pos,r:2.4,far:150,near:16,seen:false,lines:()=>['Alpine choughs',`${Math.round(this.vel.length()*3.6)} km/h`,`${Math.round(TOP.alt+this.pos.y)} m`]};things.push(this.tag)},
  step(g,dt,now){const C=K.course;if(this.live<=0){this.tag.seen=false;for(const b of this.list)b.m.visible=false;if((this.wait-=dt)>0||g.v<8)return;
      const side=Math.random()<.5?-1:1,s=g.s+45+20*Math.random(),x=C.mid(s)+side*(26+10*Math.random());this.pos.set(x,C.height(C.mid(s),s)+9+5*Math.random(),-s);const sp=clamp(g.v*.72,11,30);this.vel.set(-side*sp*.22,0,-sp);this.live=14;this.wait=16+14*Math.random();for(const b of this.list)b.m.visible=true}
    this.live-=dt;const s=-this.pos.z,slope=(C.height(C.mid(s),s+6)-C.height(C.mid(s),s-6))/12;this.vel.y+=(slope*-this.vel.z*-1*-1-this.vel.y)*Math.min(1,dt*2);this.pos.addScaledVector(this.vel,dt);this.pos.y=Math.max(this.pos.y,C.height(this.pos.x,s)+6);
    if(s<g.s-25)this.live=0;this.tag.seen=true;const yaw=Math.atan2(this.vel.x,this.vel.z);
    for(const b of this.list){const f=Math.sin(now*9+b.ph),P=b.m.geometry.attributes.position;P.setY(2,f*.34);P.setY(4,f*.34);P.needsUpdate=true;b.m.position.copy(this.pos).add(b.off);b.m.position.y+=Math.sin(now*1.3+b.ph)*.35;b.m.rotation.set(0,yaw+Math.PI,0);b.m.updateMatrixWorld()}}};

// ---------- a cable car that crosses high over the run every 800 m or so
const cable={at:-1,dir:1,u:0,
  make(){const steel=new T.MeshStandardMaterial({color:0x2a2b33,roughness:.6,metalness:.3}),body=new T.MeshStandardMaterial({color:0x685BC7,roughness:.45}),glass=new T.MeshStandardMaterial({color:0x16151a,roughness:.2,metalness:.4});
    const G=this.g=new T.Group();this.rope=new T.Mesh(new T.CylinderGeometry(.045,.045,1,6).rotateZ(Math.PI/2),steel);G.add(this.rope);
    this.towers=[0,1].map(()=>{const t=new T.Group(),leg=new T.Mesh(new T.CylinderGeometry(.34,.62,1,8).translate(0,.5,0),steel),arm=new T.Mesh(new T.BoxGeometry(3.2,.3,.5),steel);arm.position.y=1;t.add(leg,arm);t.userData={leg,arm};G.add(t);return t});
    const cab=this.cab=new T.Group(),box=new T.Mesh(new T.BoxGeometry(3.2,2.5,2.3),body),win=new T.Mesh(new T.BoxGeometry(3.24,.95,2.34),glass),arm=new T.Mesh(new T.CylinderGeometry(.06,.06,2.2,6),steel),grip=new T.Mesh(new T.BoxGeometry(.9,.22,.3),steel);box.position.y=-3.2;win.position.y=-2.85;arm.position.y=-1.1;cab.add(box,win,arm,grip);G.add(cab);G.traverse(o=>{o.frustumCulled=false;if(o.isMesh)o.castShadow=true});G.visible=false;sc.add(G);
    this.p=new T.Vector3();this.tag={pos:this.p,r:3.2,far:140,near:26,square:true,seen:false,lines:()=>['Cable car','18 km/h',`${Math.round(TOP.alt+this.p.y)} m`]};things.push(this.tag)},
  place(s){const C=K.course,x=C.mid(s),half=36,span=[x-half,x+half],ys=span.map(v=>C.height(v,s)),top=Math.max(C.height(x,s)+19,ys[0]+7,ys[1]+7)+3;this.s=s;this.a=new T.Vector3(span[0],top,-s);this.b=new T.Vector3(span[1],top,-s);
    this.towers.forEach((t,i)=>{t.position.set(span[i],ys[i]-1,-s);const h=top-ys[i]+1;t.userData.leg.scale.set(1,h,1);t.userData.arm.position.y=h;t.updateMatrixWorld(true)});
    this.rope.position.set(x,top,-s);this.rope.scale.set(half*2+36,1,1);this.rope.updateMatrixWorld();this.u=.1+.8*Math.random();this.dir=Math.random()<.5?-1:1;this.g.visible=true},
  step(g,dt){if(this.at<0||this.s<g.s-30||this.s>g.s+900){const s=Math.max(400,Math.ceil((g.s+260)/800)*800);if(s!==this.s)this.place(s)}
    this.u+=this.dir*dt*5/72;if(this.u>.95||this.u<.05)this.dir=this.u>.5?-1:1;this.at=1;const u=clamp(this.u,.05,.95);this.p.lerpVectors(this.a,this.b,u);this.cab.position.copy(this.p);this.cab.updateMatrixWorld(true);this.p.y-=3.2;this.tag.seen=this.s-g.s<this.tag.far+40&&this.s>g.s+6}};

export function overlay(k,dt,state,now){if(!cv)setup(k);K=k;const g=k.g,run=state==='run'||state==='count',wide=W>H*1.15;K.cam.updateMatrixWorld();
  birds.step(g,state==='run'?dt:0,now);cable.step(g,dt);
  shown+=((run||wide&&state==='end'?1:0)-shown)*Math.min(1,Math.max(dt,.016)*6);c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);if(shown<.02)return;
  cv.style.opacity=shown.toFixed(2);tags(dt);edges(g,now,run)}
