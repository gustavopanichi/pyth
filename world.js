// Draws the slope: snow, trees, rocks, sky, tracks and powder. The art in a/ is made by the scripts in bake/.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CHUNK,clamp,mix,sst,noise,dice} from './course.js';
import {SUN,KEY,GLSL,shadowed,tex} from './light.js';
export const AHEAD=12;
const COLS=(()=>{const a=[];for(let u=-33;u<=33.01;u+=1.1)a.push(u);let u=a.at(-1),d=1.5;while(u<118){u+=d;d*=1.22;a.push(u);a.unshift(-u)}return a})(),NC=COLS.length,NR=CHUNK+1;
export const loadArt=async step=>{let n=0;const l=[['peaks','peaks.webp'],['sky','sky.jpg'],['snow','snow.jpg',{data:1,tile:1,aniso:8}],['ice','ice.jpg',{data:1,tile:1,aniso:4}],['firs','firs.webp',{aniso:4}],['rock','rock.jpg',{flip:false}],['rockN','rock_n.jpg',{data:1,flip:false}],['skier','skier.jpg',{flip:false,aniso:4}],['skierN','skier_n.jpg',{data:1,flip:false}],['puff','puff.webp'],['track','track.webp',{data:1,tile:1,aniso:8}],['skiTop','ski_top.png',{aniso:4}],['skiBase','ski_base.png',{aniso:4}]],A={},N=l.length+2,did=x=>{step(++n/N);return x};
  const glb=async f=>{const r=await fetch('a/'+f);if(!r.ok)throw Error('Could not load '+f);const s=atob((await r.json()).glb),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new GLTFLoader().parseAsync(b.buffer,'')};
  await Promise.all([...l.map(([k,f,o])=>tex(f,o).then(t=>{A[k]=did(t)})),glb('rocks.json').then(g=>{A.rocks=did(g)}),glb('skier.json').then(g=>{A.man=did(g)})]);A.peaks.generateMipmaps=A.sky.generateMipmaps=false;A.peaks.minFilter=A.sky.minFilter=T.LinearFilter;return A};
export class World{
  constructor(scene,course,A){this.scene=scene;this.course=course;this.A=A;this.slots=[];
    // the sun that throws shadows. seen from the sun the ground is steeply foreshortened, so one map reaches far down the hill
    const s=this.sun=new T.DirectionalLight(new T.Color(1,.92,.8),4.8);s.castShadow=true;s.shadow.mapSize.set(2048,1536);const c=s.shadow.camera;c.left=-36;c.right=36;c.top=27;c.bottom=-22;c.near=1;c.far=330;s.shadow.bias=-.0009;s.shadow.normalBias=.04;s.shadow.radius=1.6;
    const k=new T.DirectionalLight(new T.Color(.72,.82,1),1.3);k.position.copy(KEY).multiplyScalar(50);scene.add(s,s.target,k,k.target,new T.HemisphereLight(new T.Color(.34,.5,.92),new T.Color(.7,.76,.9),2.5));this.key=k;
    this.snow=shadowed({uS:{value:A.snow},uI:{value:A.ice},uV:{value:0},uT:{value:0},uD:{value:null},uDc:{value:new T.Vector2(1e6,1e6)}},`
attribute vec2 kind;attribute float off;varying vec3 vW,vN;varying vec2 vK;varying float vO;
void main(){vec3 transformed=position;vec3 objectNormal=normal;vec3 transformedNormal=normalMatrix*normal;vec4 mvPosition=viewMatrix*modelMatrix*vec4(position,1.);vec4 worldPosition=modelMatrix*vec4(position,1.);
#include <shadowmap_vertex>
vW=worldPosition.xyz;vN=normal;vK=kind;vO=off;gl_Position=projectionMatrix*mvPosition;}`,`
uniform sampler2D uS,uI,uD;uniform float uV,uT;uniform vec2 uDc;varying vec3 vW,vN;varying vec2 vK;varying float vO;
float cutH(vec2 q){vec4 t=texture2D(uD,q/64.);return t.g*.07*(1.-t.r)-t.r*.24;}
void main(){vec3 V=cameraPosition-vW;float d=length(V);V/=d;vec2 p=mod(vW.xz,1024.);
 float ice=vK.x,pow_=vK.y,a=1.-smoothstep(10.,95.,d),b=1.-smoothstep(60.,300.,d);
 vec4 s1=texture2D(uS,p/vec2(5.2,4.1)),s2=texture2D(uS,p.yx/vec2(23.,31.)+.37),s3=texture2D(uS,p/vec2(1.31,1.13)+.11);
 // at speed the eye can't hold the grain: it runs into streaks along the way, as it would on film
 vec4 k1=texture2D(uS,p/vec2(3.1,46.));float rush=uV*(1.-smoothstep(5.,60.,d)*.6);vec2 n1=mix(s1.rg*2.-1.,(k1.rg*2.-1.)*vec2(.55,.05),rush),n2=s2.gr*2.-1.,n3=(s3.rg*2.-1.)*(1.-rush);float soft=mix(1.,.4,pow_);
 vec2 n=(n1*.46*(a*.8+.12)*soft+n2*.70*(b*.8+.2)+n3*.32*a*a)*(1.-.86*ice);float pack=fbm3(p/vec2(8.,27.));
 vec2 dq=abs(vW.xz-uDc);float cutm=1.-smoothstep(27.,31.,max(dq.x,dq.y)),ch=0.,cshade=1.;vec2 cg=vec2(0.);
 if(cutm>.01){float e=.11;ch=cutH(vW.xz);cg=vec2(cutH(vW.xz+vec2(e,0.))-cutH(vW.xz-vec2(e,0.)),cutH(vW.xz+vec2(0.,e))-cutH(vW.xz-vec2(0.,e)))/(2.*e)*cutm;
  vec2 L=normalize(SUN.xz);float up1=cutH(vW.xz+L*.16)-ch,up2=cutH(vW.xz+L*.40)-ch;cshade=1.-cutm*.78*max(smoothstep(.015,.10,up1),smoothstep(.05,.20,up2));ch*=cutm;}
 vec3 N=normalize(normalize(vN)+vec3(n.x,0.,n.y)*(1.-.7*smoothstep(0.,.06,-ch))+vec3(-cg.x,0.,-cg.y)*1.15);
 float sh=mix(getShadowMask(),1.,smoothstep(150.,190.,-(viewMatrix*vec4(vW,1.)).z))*cshade;
 float nl=dot(N,SUN),wrap=max(0.,(nl+.10)/1.10),flat_=max(dot(normalize(vN),SUN),0.);
 float hgt=mix(s1.b,k1.b,rush)*.35+s2.b*.65,ao=(.78+.38*hgt)*(1.-.34*smoothstep(0.,.2,-ch));
 vec3 alb=mix(vec3(.90,.915,.95),vec3(.95,.955,.975),pow_)*(.90+.16*pack);
 // light that has been inside the snow comes back blue in the shade and warm at the edge of the sun
 vec3 lit=SUNC*(wrap*.97+.02)*sh,amb=SKYC*ao*(.72+.20*N.y)*.93+vec3(.034,.026,.028);
 vec3 c=alb*(lit+amb+KEYC*max(dot(N,KEY),0.)*.16);
 vec3 H=normalize(SUN+V);float fr=pow(1.-max(dot(N,V),0.),5.);
 c+=SUNC*sh*(pow(max(dot(N,H),0.),34.)*(.14+.30*pack)+fr*.07);
 // single crystals that catch the sun
 if(d<48.){vec2 g=p*vec2(34.,26.),id=floor(g);float r=h21(id),q=length(fract(g)-.5);float tw=fract(r*7.+dot(V.xz,vec2(9.,7.))*1.6);c+=SUNC*sh*step(.935,r)*smoothstep(.36,.08,q)*smoothstep(.70,1.,tw)*2.6*(1.-smoothstep(10.,48.,d));}
 // snow on the move: ribbons of it streaming low across the slope in the wind
 {float rb=fbm3(p/vec2(3.,24.)+vec2(uT*.55,uT*.16)),w=smoothstep(.56,.82,rb)*smoothstep(5.,18.,d)*(1.-smoothstep(80.,190.,d))*(1.-ice);c=mix(c,c*.45+(SUNC*sh*.42+SKYC*.75),w*.5);}
 if(ice>.01){float i1=texture2D(uI,p/vec2(7.,9.)).r,i2=texture2D(uI,p/vec2(7.,9.)+V.xz*.05/(V.y+.2)+.02).r;vec3 deep=mix(vec3(.055,.21,.27),vec3(.42,.66,.72),clamp(i1*.55+i2*.75-.08,0.,1.));vec3 R=reflect(-V,N);float F=.05+.75*pow(1.-max(dot(N,V),0.),4.);
  vec3 ic=deep*(SUNC*(flat_*1.4+.12)*sh+SKYC*1.15)+vec3(.55,.52,.50)*F*.75+SUNC*sh*(pow(max(dot(R,SUN),0.),140.)*2.6+pow(max(dot(R,SUN),0.),14.)*.30);float m=smoothstep(.25,.62,ice+(s2.b-.5)*.7+(s1.b-.5)*.25);c=mix(c,ic,m);}
 if(d<170.){float s=-vW.z,cut=0.,rim=0.;for(int i=0;i<6;i++){float fi=float(i),L=34.+fi*11.,A=4.5+2.5*sin(fi*2.3),ph=fi*1.9,cx=(fi-2.5)*4.4+A*.8*sin(s/L+ph)+1.8*sin(s/(L*.37)+ph*2.),dx=vO-cx,turn=abs(cos(s/L+ph))*A/L,live=smoothstep(.22,.46,n21(vec2(s/170.+fi*.31,fi*3.7)));
   float w=.10+.12*abs(sin(s/L+ph)),g1=abs(abs(dx)-.17),gr=(1.-smoothstep(w*.55,w,g1))*live;cut=max(cut,gr);rim=max(rim,(smoothstep(w,w*1.5,g1)-smoothstep(w*1.5,w*2.6,g1))*live);}
  float fd=(1.-smoothstep(70.,170.,d))*(1.-ice)*smoothstep(-40.,-90.,vW.z);c=mix(c,c*vec3(.50,.61,.86),cut*.92*fd*(.65+.35*sh))+SUNC*sh*rim*.09*fd;}
 c=film(c*.84);gl_FragColor=vec4(veil(c,vW,cameraPosition),1.);
#include <colorspace_fragment>
}`);
    const idx=[];for(let j=0;j<NR-1;j++)for(let i=0;i<NC-1;i++){const a=j*NC+i,b=a+1,c=a+NC,d=c+1;idx.push(a,b,c,b,d,c)}
    for(let i=0;i<AHEAD+2;i++){const g=new T.BufferGeometry();for(const n of['position','normal'])g.setAttribute(n,new T.BufferAttribute(new Float32Array(NC*NR*3),3));g.setAttribute('kind',new T.BufferAttribute(new Float32Array(NC*NR*2),2));{const o=new Float32Array(NC*NR);for(let j=0;j<NR;j++)for(let c=0;c<NC;c++)o[j*NC+c]=COLS[c];g.setAttribute('off',new T.BufferAttribute(o,1))}g.setIndex(idx);const m=new T.Mesh(g,this.snow);m.castShadow=m.receiveShadow=true;scene.add(m);this.slots.push({i:null,m,trees:[],rocks:[],poles:[]})}
    this.H=new Float32Array((NC+2)*(NR+2));this.makeRocks();this.makeTrees();
    const pm=new T.MeshStandardMaterial({color:0x685BC7,roughness:.5}),pg=new T.CylinderGeometry(.028,.028,1.5,8).translate(0,.75,0);this.poles=new T.InstancedMesh(pg,pm,64);this.poles.frustumCulled=false;this.poles.castShadow=true;scene.add(this.poles);
    this.backdrop();this.ranges();this.deform();this.snow.uniforms.uD.value=this.df.rt.texture;this.tracks();this.particles()}
  // ---------- rocks: five shapes, their colour, shade and fine relief baked from far heavier ones
  makeRocks(){const A=this.A,g=[];A.rocks.scene.traverse(o=>{if(o.isMesh)g.push(o)});g.sort((a,b)=>a.name<b.name?-1:1);
    const m=shadowed({uC:{value:A.rock},uN:{value:A.rockN}},`
varying vec3 vW;varying vec2 vU;varying mat3 vM;
void main(){vec3 transformed=position;mat3 im=mat3(instanceMatrix);vec3 sc=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));vM=mat3(im[0]/sc.x,im[1]/sc.y,im[2]/sc.z);vec3 transformedNormal=normalMatrix*normalize(vM*normal);vec4 worldPosition=instanceMatrix*vec4(position,1.);vec4 mvPosition=viewMatrix*worldPosition;
#include <shadowmap_vertex>
vW=worldPosition.xyz;vU=uv;gl_Position=projectionMatrix*mvPosition;}`,`
uniform sampler2D uC,uN;varying vec3 vW;varying vec2 vU;varying mat3 vM;
void main(){vec3 alb=texture2D(uC,vU).rgb,q=texture2D(uN,vU).rgb*2.-1.;vec3 N=normalize(vM*vec3(q.x,q.z,-q.y));alb=mix(alb,dot(alb,vec3(.33))*vec3(1.25,1.32,1.85),.65);alb=mix(alb,vec3(.95,.96,.99),smoothstep(.28,.56,N.y+.25*(h21(floor(vW.xz*3.))-.5))*.95);float d=length(vW-cameraPosition);float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(d<4.2&&smoothstep(2.4,4.2,d)<n+.004)discard;
 float sh=mix(getShadowMask(),1.,smoothstep(150.,190.,-(viewMatrix*vec4(vW,1.)).z)),white=smoothstep(.45,.75,min(alb.r,alb.b));
 vec3 c=alb*(SUNC*max(dot(N,SUN)*mix(1.75,1.2,white)+white*.04,0.)*sh+SKYC*(.52+.36*N.y)+KEYC*max(dot(N,KEY),0.)*mix(2.1,.55,white)+vec3(.06,.055,.06)*(1.-N.y));
 vec3 V=normalize(cameraPosition-vW);c+=SUNC*sh*pow(1.-max(dot(N,V),0.),4.)*.14*max(dot(-V,SUN),0.);
 c=film(c*1.05);gl_FragColor=vec4(veil(c,vW,cameraPosition),1.);
#include <colorspace_fragment>
}`);this.rockM=g.map(q=>{const o=new T.InstancedMesh(q.geometry,m,460);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.count=0;this.scene.add(o);return o})}
  // ---------- firs: pictures of full trees, taken under this very light, that turn to the camera
  makeTrees(){const M=this.TM=3400,g=this.tg=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));g.setIndex([0,1,2,1,3,2]);g.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(M*4),4).setUsage(T.DynamicDrawUsage));g.setAttribute('look',new T.InstancedBufferAttribute(new Float32Array(M*3),3).setUsage(T.DynamicDrawUsage));g.instanceCount=0;
    const V=`attribute vec4 at;attribute vec3 look;varying vec2 vU;varying vec3 vW;varying float vS;
vec3 place(vec2 f){vec3 r=vec3(f.y,0.,-f.x);float h=at.w*9.5/9.;return at.xyz+r*position.x*h*.5+vec3(0.,(position.y-.0263)*h,0.);}
void uvs(){float x=position.x+.5;if(look.y>.5)x=1.-x;vU=vec2((look.x+.004+x*.992)/6.,position.y);vS=look.z;}
`,m=new T.ShaderMaterial({uniforms:{uC:{value:this.A.firs}},side:T.DoubleSide,alphaToCoverage:true,vertexShader:V+'void main(){uvs();vW=place(normalize(cameraPosition.xz-at.xz));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',fragmentShader:GLSL+`uniform sampler2D uC;varying vec2 vU;varying vec3 vW;varying float vS;
void main(){vec4 t=texture2D(uC,vU);float d=length(vW-cameraPosition);float a=clamp((t.a-.42)/max(fwidth(t.a),.06)+.5,0.,1.);a*=smoothstep(3.4,6.4,d);if(a<.03)discard;
 vec3 c=t.rgb*vS;vec3 v=normalize(vW-cameraPosition);c+=vec3(.55,.36,.18)*pow(max(dot(v,SUN),0.),10.)*(1.-t.a*.55)*.34;c=mix(c,c*c*1.25,.38);c=mix(c,c*vec3(1.10,1.02,.92),smoothstep(.2,1.,vU.y));
 gl_FragColor=vec4(veil(c,vW,cameraPosition),a);
#include <colorspace_fragment>
}`});
    const o=this.trees=new T.Mesh(g,m);o.frustumCulled=false;o.castShadow=true;o.renderOrder=1;
    o.customDepthMaterial=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uC:{value:this.A.firs}},vertexShader:V+`void main(){uvs();vW=place(normalize(vec2(${SUN.x.toFixed(4)},${SUN.z.toFixed(4)})));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fragmentShader:'uniform sampler2D uC;varying vec2 vU;void main(){if(texture2D(uC,vU).a<.45)discard;gl_FragColor=vec4(1.);}'});this.scene.add(o)}
  reset(){this.job=null;if(this.df)this.df.fresh=true;for(const q of this.slots)q.i=null;this.tr.n=0;this.tr.geo.setDrawRange(0,0);this.tr.last=null;this.tr.cut=true;this.pl.fill(0)}
  // builds what is missing, nearest first. in play only for a couple of milliseconds a picture, so that no picture waits for the mountain
  fill(s,all=false){const a=Math.max(-1,Math.floor((s-18)/CHUNK)),b=a+AHEAD+1,t0=performance.now();let done=0;for(;;){if(!this.job){let i=a;while(i<=b&&this.slots.some(q=>q.i===i))i++;if(i>b)break;const q=this.slots.find(q=>q.i===null||q.i<a||q.i>b);if(!q)break;q.i=null;this.job=this.build(q,i)}
      while(!this.job.next().done)if(!all&&performance.now()-t0>1.6)return done&&this.stand();this.job=null;done++;if(!all)break}if(done)this.stand()}
  *build(q,i){const C=this.course,s0=i*CHUNK,g=q.m.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,K=g.attributes.kind.array,H=this.H,W=NC+2,X=(j,c)=>C.mid(s0+j)+(c<0?COLS[0]-4:c>=NC?COLS[NC-1]+4:COLS[c]);
    for(let j=-1;j<=NR;j++)for(let c=-1;c<=NC;c++){H[(j+1)*W+c+1]=C.height(X(j,c),s0+j);if(c===NC&&j%3===2)yield}
    for(let j=0;j<NR;j++)for(let c=0;c<NC;c++){const o=(j*NC+c)*3,x=X(j,c),s=s0+j,y=H[(j+1)*W+c+1];P[o]=x;P[o+1]=y;P[o+2]=-s;
      const hx=(H[(j+1)*W+c+2]-H[(j+1)*W+c])/(X(j,c+1)-X(j,c-1)),sh=(X(j+1,c)-X(j-1,c))/2,hs=(H[(j+2)*W+c+1]-H[j*W+c+1])/2-hx*sh,l=Math.hypot(hx,1,hs);N[o]=-hx/l;N[o+1]=1/l;N[o+2]=hs/l;const w=C.snow(x,s);K[(j*NC+c)*2]=w.ice;K[(j*NC+c)*2+1]=w.pow;if(c===NC-1&&j%6===5)yield}
    yield
    for(const n of['position','normal','kind'])g.attributes[n].needsUpdate=true;g.computeBoundingSphere();
    const r=dice(i*31+5);q.trees=[];q.rocks=[];for(const o of C.chunk(i).items){const y=C.height(o.x,o.s);if(o.kind==='tree')q.trees.push([o.x,y-.12,-o.s,o.h*1.08,(o.a*97|0)%6,o.a>3.14?1:0,.86+.24*((o.a*13)%1)]);else q.rocks.push(o.wall?3+(o.a>3.14?1:0):(o.a*7|0)%3,o.x,y-(o.big?.14*o.r:.03),-o.s,o.r*1.06,o.h*1.05,o.a)}
    // only to look at: crags that stand behind the walls of the gully, a boulder here and there on the banks, more forest in the distance
    for(let s=s0+3;s<s0+CHUNK;s+=9+4*r()){const z=C.zone(s);for(const a of[-1,1]){const u=a*(z.half+7+5*r()),R=4.2+3.4*r();if(z.wall>.5)q.rocks.push(3+(r()<.5?1:0),C.mid(s)+u,C.height(C.mid(s)+u,s)-1.6,-s,R,R*(1.5+.9*r()),r()*6.28);else if(r()<.16&&z.belt<.03&&s>30){const w=a*(z.half+12+16*r()),k=1.6+2.8*r();q.rocks.push(r()*5|0,C.mid(s)+w,C.height(C.mid(s)+w,s)-k*.25,-s,k,k*(.8+.5*r()),r()*6.28)}}}
    // the mountain beside the run: bands of cliff where a flank climbs, a lone tower now and then on the lip where it falls away
    for(let s=s0+2;s<s0+CHUNK;s+=13+5*r())for(const a of[-1,1]){const z=C.zone(s),f=C.flank(s,a<0?0:1);if(s<30)continue;
      if(f>.1){for(let n=r()<.5?1:0;n<2;n++){const u=a*(z.half+24+(n?24+20*r():6+12*r())),R=(n?11:8)+8*r()*f,x=C.mid(s)+u;q.rocks.push(3+(r()<.5?1:0),x,C.height(x,s)-R*.45,-s,R,R*(1.5+1.3*r()),r()*6.28)}}
      else if(f<-.5&&z.wall<.3&&r()<.18){const u=a*(z.half+14+10*r()),R=4+6*r(),x=C.mid(s)+u;q.rocks.push(3+(r()<.5?1:0),x,C.height(x,s)-R*.5,-s,R,R*(2+1.6*r()),r()*6.28)}}
    for(let k=0;k<26;k++){const s=s0+r()*CHUNK,z=C.zone(s);if(r()>z.belt*22+.10||s<60)continue;const a=r()<.5?-1:1,u=a*(z.half+30+22*r());q.trees.push([C.mid(s)+u,C.height(C.mid(s)+u,s)-.2,-s,8+7*r(),r()*6|0,r()<.5?1:0,.85+.2*r()])}
    yield;q.poles=[];const k=C.chunk(i).kick;if(k)for(const a of[-1,1])q.poles.push([k.x+a*(k.w+.2),k.s-.4]);for(const d of C.drops)if(d>=s0&&d<s0+CHUNK)for(const a of[-9,-6,6,9])q.poles.push([C.mid(d)+C.line(d)+a,d-1]);q.i=i}
  // hands everything that stands on the slope to the graphics card
  stand(){const D=this.D||(this.D=new T.Object3D()),n=this.rockM.map(()=>0),A=this.tg.attributes.at,L=this.tg.attributes.look;let t=0,c=0;const S=this.slots.filter(q=>q.i!==null).sort((a,b)=>a.i-b.i);
    for(const q of S){for(const[x,y,z,h,v,f,k]of q.trees){if(t>=this.TM)break;A.array.set([x,y,z,h],t*4);L.array.set([v,f,k],t*3);t++}
      for(let i=0;i<q.rocks.length;i+=7){const[k,x,y,z,r,h,a]=q.rocks.slice(i,i+7),m=this.rockM[k];if(n[k]>=460)continue;D.position.set(x,y,z);D.rotation.set(0,a,0);D.scale.set(r,h,r);D.updateMatrix();m.setMatrixAt(n[k]++,D.matrix)}
      for(const[x,z]of q.poles){if(c>=64)break;D.position.set(x,this.course.height(x,z)-.1,-z);D.rotation.set(0,0,0);D.scale.setScalar(1);D.updateMatrix();this.poles.setMatrixAt(c++,D.matrix)}}
    this.tg.instanceCount=t;A.needsUpdate=L.needsUpdate=true;this.rockM.forEach((m,i)=>{m.count=n[i];m.instanceMatrix.needsUpdate=true});this.poles.count=c;this.poles.instanceMatrix.needsUpdate=true}
  // ---------- the painted mountains and sky, and the glow of the sun over whatever stands before it
  backdrop(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{uP:{value:this.A.peaks},uK:{value:this.A.sky}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:GLSL+`varying vec3 d;uniform sampler2D uP,uK;void main(){vec3 n=normalize(d);float az=atan(n.x,-n.z)*57.29578,el=asin(clamp(n.y,-1.,1.))*57.29578;vec3 k=texture2D(uK,vec2((az+180.)/360.,(el+10.)/100.)).rgb;vec4 P=texture2D(uP,vec2((az+100.)/200.,clamp((el+16.)/40.,.002,.998)));vec3 p=P.rgb;
 float e=clamp(el/90.,0.,1.);vec3 blue=mix(vec3(.46,.66,.96),vec3(.07,.24,.70),pow(e,.42));float sun=max(dot(n,SUN),0.);blue+=vec3(.30,.26,.18)*pow(sun,6.)+vec3(.5,.46,.38)*pow(sun,60.)+vec3(1.4,1.3,1.1)*smoothstep(.99950,.99985,sun);float wisp=smoothstep(.76,.93,dot(k,vec3(.3,.55,.15)))*smoothstep(2.,16.,el);vec3 c=mix(blue,vec3(1.),wisp*.7);
 float pl=dot(p,vec3(.3,.55,.15));p=clamp(mix(vec3(pl),p,1.25),0.,1.);p=mix(p,p*p*(3.-2.*p),.6)*vec3(.92,.98,1.08);p=mix(p,vec3(pl)*vec3(.96,.99,1.04),smoothstep(.58,.82,pl));{float L=dot(p,vec3(.3,.55,.15));vec3 sn=mix(mix(vec3(.50,.54,.80),vec3(.78,.80,.96),smoothstep(.06,.26,L)),vec3(.99,.99,1.),smoothstep(.22,.50,L));p=mix(p,sn,.92);}float m=P.a*smoothstep(24.,22.,el)*smoothstep(100.,90.,abs(az));c=mix(c,p,m);if(el<-.2)c=mix(c,sea(n,cameraPosition),smoothstep(-.2,-1.6,el));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});this.dome=new T.Mesh(new T.SphereGeometry(900,48,32),m);this.dome.renderOrder=-10;this.dome.frustumCulled=false;this.scene.add(this.dome);
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);for(const[a,b]of[[0,.95],[.05,.62],[.14,.34],[.32,.15],[.6,.045],[1,0]])g.addColorStop(a,`rgba(255,242,222,${b})`);x.fillStyle=g;x.fillRect(0,0,256,256);
    this.glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true,opacity:.6,fog:false}));this.glow.scale.setScalar(560);this.glow.renderOrder=20;this.scene.add(this.glow)}
  // ---------- mountains in the middle distance: real shapes that stand in the sea of cloud beside the way down, rise out of it as they come near, and slide past
  ranges(){const m=new T.ShaderMaterial({transparent:true,uniforms:{uY:{value:0}},vertexShader:'attribute float ao;varying vec3 vW,vN;varying float vA;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vA=ao;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',fragmentShader:GLSL+`uniform float uY;varying vec3 vW,vN;varying float vA;
void main(){vec3 N=normalize(vN);float n=fbm3(vW.xz/34.),band=n21(vec2(vW.y/7.+n*2.,vW.x/90.));float fine=n21(vW.xz/5.)+.5*n21(vW.xz/1.7);float snow=smoothstep(.40,.60,N.y+.24*(n-.5)+.10*(fine-.75)+.16*(1.-vA));N=normalize(N+vec3(n-.5,0.,band-.5)*.7*(1.-snow)+vec3(fine-.75,0.,fine-.75)*.25);
 vec3 alb=mix(mix(vec3(.30,.33,.52),vec3(.52,.54,.74),band*(.6+.4*fine)),vec3(.96,.96,1.),snow);float occ=smoothstep(.25,1.05,vA);vec3 c=alb*(SUNC*max(dot(N,SUN)+.02,0.)*1.15*mix(.45,1.,occ)+SKYC*(.42+.36*N.y)*mix(.5,1.,occ)+KEYC*max(dot(N,KEY),0.)*.4);c=film(c*1.0);
 vec3 d=vW-cameraPosition;c=mix(c,air(d),(1.-exp(-length(d)/3400.))*.7);gl_FragColor=vec4(c,smoothstep(uY-20.,uY+80.,vW.y));
#include <colorspace_fragment>
}`});this.rg=[];for(let i=0;i<6;i++){const o=new T.Mesh(new T.PlaneGeometry(760,760,84,84).rotateX(-Math.PI/2),m);o.geometry.setAttribute('ao',new T.BufferAttribute(new Float32Array(85*85).fill(1),1));o.frustumCulled=false;o.renderOrder=-5;this.scene.add(o);this.rg.push({o,k:null})}this.rgm=m}
  range(q,k){const C=this.course,r=dice(k*977+C.seed),P=q.o.geometry.attributes.position,H=520+380*r(),a=r()*6.28,ca=Math.cos(a),sa=Math.sin(a),long=.55+.35*r();
    for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),u=(x*ca+z*sa)*long,v=-x*sa+z*ca,d=Math.hypot(u,v)/380,rd=(f,q)=>{const n=1-Math.abs(noise(x/f+k*3.1,z/f+k*1.7,q));return n*n},ridge=rd(240,21),crag=rd(92,22),fine=rd(36,23),gul=rd(17,24);P.setY(i,H*Math.pow(Math.max(0,1-d),1.3)*(.30+.62*ridge+.30*crag*(.4+.6*ridge)+.13*fine+.05*gul)-60*d)}
    {const n=Math.round(Math.sqrt(P.count)),A=q.o.geometry.attributes.ao,Y=(i,j)=>P.getY(clamp(j,0,n-1)*n+clamp(i,0,n-1)),cell=760/(n-1);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const h=Y(i,j),near=(Y(i-1,j)+Y(i+1,j)+Y(i,j-1)+Y(i,j+1))/4,wide=(Y(i-3,j)+Y(i+3,j)+Y(i,j-3)+Y(i,j+3))/4;A.setX(j*n+i,clamp(1-((near-h)/cell*2.2+(wide-h)/(cell*3)*1.6),.25,1.25))}A.needsUpdate=true}
    P.needsUpdate=true;q.o.geometry.computeVertexNormals();const s=k*400+260,side=(k&1?1:-1)*(r()<.2?-1:1);q.o.position.set(C.mid(s)+side*(430+260*r()),-C.fall(s)-250,-s);q.o.updateMatrixWorld();q.o.visible=k>=2;q.k=k}
  // ---------- snow that is really cut: around the skier the depth of every track is kept in a map of its own (64 m square, 6 cm a
  // point, wrapping round as the skier moves on), each ski pressing its stroke into it, and the snow is lit from that depth:
  // a trench with walls, a bank thrown up beside it, shadow inside it from the low sun.
  deform(){const N=1024,S=64,rt=new T.WebGLRenderTarget(N,N,{depthBuffer:false});rt.texture.wrapS=rt.texture.wrapT=T.RepeatWrapping;rt.texture.minFilter=rt.texture.magFilter=T.LinearFilter;rt.texture.generateMipmaps=false;
    const g=new T.PlaneGeometry(2,2),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),
      stroke=()=>new T.ShaderMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{a:{value:new T.Vector2()},b:{value:new T.Vector2()},w:{value:.01},k:{value:1}},
        vertexShader:'uniform vec2 a,b;uniform float w;varying vec2 v;void main(){vec2 d=b-a;float l=max(length(d),1e-5);d/=l;vec2 n=vec2(-d.y,d.x),q=mix(a,b,position.y*.5+.5)+d*position.y*w*.5+n*position.x*w;v=position.xy;gl_Position=vec4(q*2.-1.,0.,1.);}',
        fragmentShader:'uniform float k;varying vec2 v;void main(){float u=abs(v.x),cut=1.-smoothstep(.34,.52,u),bank=smoothstep(.46,.64,u)*(1.-smoothstep(.72,1.,u));gl_FragColor=vec4(cut*k,bank*k,0.,1.);}'}),
      wipe=()=>new T.ShaderMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{r:{value:new T.Vector4()}},vertexShader:'uniform vec4 r;void main(){vec2 q=mix(r.xy,r.zw,position.xy*.5+.5);gl_Position=vec4(q*2.-1.,0.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'});
    const mk=(m,o)=>{const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=o;q.visible=false;scene.add(q);return q};
    this.df={N,S,rt,scene,cam,strokes:[...Array(8)].map(()=>mk(stroke(),1)),wipes:[...Array(8)].map(()=>mk(wipe(),0)),c:null,last:[null,null],fresh:true}}
  carve(g,view){const R=window.KG&&window.KG.R,D=this.df;if(!R)return;const S=D.S,cx=g.x,cz=-g.s+S*.26;let si=0,wi=0;for(const q of D.strokes)q.visible=false;for(const q of D.wipes)q.visible=false;
    const rect=(x0,y0,x1,y1)=>{for(const ox of[0,-1])for(const oy of[0,-1]){if(wi>=D.wipes.length)return;const q=D.wipes[wi++];q.material.uniforms.r.value.set(x0+ox,y0+oy,x1+ox,y1+oy);q.visible=true}};
    let all=D.fresh||!D.c||Math.abs(cx-D.c.x)>S/3||Math.abs(cz-D.c.y)>S/3;
    if(all){rect(0,0,2,2);D.last=[null,null];D.fresh=false}else{   // what comes into the map's reach on the side we are heading is wiped clean: it last held snow from 64 m away
      for(const ax of['x','y']){const a=D.c[ax],b=ax==='x'?cx:cz;if(a===b)continue;const lo=(b>a?a+S/2:b-S/2)/S,hi=(b>a?b+S/2:a-S/2)/S,f=lo-Math.floor(lo);ax==='x'?rect(f,0,f+hi-lo,2):rect(0,f,2,f+hi-lo)}}
    D.c={x:cx,y:cz};this.snow.uniforms.uDc.value.set(cx,cz);
    const f=new T.Vector3(),on=!g.air&&!g.dead,w=(.17+.32*g.skid+.08*g.pow+.22*Math.min(1,Math.abs(g.edge)*1.5))*(1+.15*Math.sin(g.s*1.7)),k=Math.min(1,.55+.25*g.pow+.3*Math.min(1,Math.abs(g.edge)*1.5)+.3*g.skid)*(1-.8*g.ice);
    for(let i=0;i<2;i++){view.foot(i,f);const p={x:f.x-Math.sin(g.theta)*.5,y:f.z+Math.cos(g.theta)*.5},l=D.last[i];D.last[i]=on?p:null;if(!on||!l||Math.hypot(p.x-l.x,p.y-l.y)>3)continue;
      const ax=l.x/S,ay=l.y/S,bx=p.x/S,by=p.y/S,fx=Math.floor(ax),fy=Math.floor(ay),m=w/S*1.5,ux=[0],uy=[0];if(Math.min(ax,bx)-fx<m)ux.push(1);if(Math.max(ax,bx)-fx>1-m)ux.push(-1);if(Math.min(ay,by)-fy<m)uy.push(1);if(Math.max(ay,by)-fy>1-m)uy.push(-1);
      for(const ox of ux)for(const oy of uy){if(si>=D.strokes.length)break;const q=D.strokes[si++],U=q.material.uniforms;U.a.value.set(ax-fx+ox,ay-fy+oy);U.b.value.set(bx-fx+ox,by-fy+oy);U.w.value=w/S;U.k.value=k;q.visible=true}}
    if(!si&&!wi)return;const t=R.getRenderTarget(),ac=R.autoClear;R.autoClear=false;R.setRenderTarget(D.rt);R.render(D.scene,D.cam);R.setRenderTarget(t);R.autoClear=ac}
  // ---------- two trenches in the snow
  tracks(){const M=760,g=new T.BufferGeometry(),I=[];this.tr={M,geo:g,P:new Float32Array(M*12),U:new Float32Array(M*8),D:new Float32Array(M*8),n:0,last:null,cut:true};for(let i=0;i<M-1;i++)for(const k of[0,2]){const a=i*4+k;I.push(a,a+1,a+4,a+1,a+5,a+4)}for(const[k,a,n]of[['position','P',3],['uv','U',2],['along','D',2]])g.setAttribute(k,new T.BufferAttribute(this.tr[a],n).setUsage(T.DynamicDrawUsage));g.setIndex(I);g.setDrawRange(0,0);
    const m=shadowed({uT:{value:this.A.track}},`attribute vec2 along;varying vec3 vW;varying vec2 vU,vA;
void main(){vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);vec4 worldPosition=vec4(position,1.);vec4 mvPosition=viewMatrix*worldPosition;
#include <shadowmap_vertex>
vW=position;vU=uv;vA=along;gl_Position=projectionMatrix*mvPosition;}`,`uniform sampler2D uT;varying vec3 vW;varying vec2 vU,vA;
void main(){vec4 t=texture2D(uT,vU);vec2 q=t.rg*2.-1.;vec2 f=normalize(vA),r=vec2(-f.y,f.x);vec3 N=normalize(vec3(r.x*q.x+f.x*q.y,.36,r.y*q.x+f.y*q.y)+vec3(0.,0.,-.12));float sh=getShadowMask(),deep=1.-t.b;
 vec3 c=vec3(.90,.915,.95)*(SUNC*max(dot(N,SUN)+.08,0.)*.88*sh*(1.-.92*smoothstep(.34,.92,deep))+SKYC*(.82-.52*smoothstep(.26,1.,deep))+KEYC*max(dot(N,KEY),0.)*.14);c=film(c);float d=length(vW-cameraPosition);float e=abs(vU.x-.5)*2.,rag=n21(vW.xz*4.)*.55+n21(vW.xz*15.)*.3;gl_FragColor=vec4(veil(c,vW,cameraPosition),t.a*.95*(1.-smoothstep(.42+.42*rag,.70+.42*rag,e))*(.72+.28*n21(vW.xz*1.3))*(1.-smoothstep(70.,190.,d))*smoothstep(30.,40.,d));
#include <colorspace_fragment>
}`,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide});
    const o=new T.Mesh(g,m);o.receiveShadow=true;o.frustumCulled=false;o.renderOrder=2;this.scene.add(o)}
  track(g,view){this.carve(g,view);const t=this.tr;if(g.air||g.dead){t.cut=true;return}if(t.last!==null&&g.s-t.last<.40)return;t.last=g.s;if(t.n>=t.M-2){t.P.copyWithin(0,12*150);t.U.copyWithin(0,8*150);t.D.copyWithin(0,8*150);t.n-=150}
    const C=this.course,w=(.14+.26*g.skid+.08*g.pow+.13*Math.min(1,Math.abs(g.edge)*1.6))*(1.25+.22*Math.sin(g.s*1.7)*Math.sin(g.s*.53)),rx=Math.cos(g.theta),rz=Math.sin(g.theta),f=new T.Vector3();if(t.cut&&t.n>0){const o=t.n;t.P.fill(NaN,o*12,o*12+12);t.n++}t.cut=false;const o=t.n;
    for(let i=0;i<2;i++){view.foot(i,f);for(let k=0;k<2;k++){const x=f.x-Math.sin(g.theta)*.82+(k?w:-w)*rx,z=f.z+Math.cos(g.theta)*.82+(k?w:-w)*rz,a=o*4+i*2+k;t.P[a*3]=x;t.P[a*3+1]=C.height(x,-z)+.012;t.P[a*3+2]=z;t.U[a*2]=k;t.U[a*2+1]=g.s/2.6%64+i*.37;t.D[a*2]=Math.sin(g.theta);t.D[a*2+1]=-Math.cos(g.theta)}}
    t.n++;for(const k of['position','uv','along'])t.geo.attributes[k].needsUpdate=true;t.geo.setDrawRange(0,Math.max(0,(t.n-1)*12))}
  // ---------- snow in the air: soft torn clouds, and single grains
  particles(){const M=this.pm=760,g=new T.BufferGeometry();this.pp=new Float32Array(M*3).fill(-999);this.pa=new Float32Array(M*4);this.pv=new Float32Array(M*3);this.pl=new Float32Array(M);this.pt=new Float32Array(M);this.pi=0;g.setAttribute('position',new T.BufferAttribute(this.pp,3).setUsage(T.DynamicDrawUsage));g.setAttribute('a',new T.BufferAttribute(this.pa,4).setUsage(T.DynamicDrawUsage));
    this.pmat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:{value:1},most:{value:200},uP:{value:this.A.puff}},vertexShader:'attribute vec4 a;varying vec4 v;varying vec3 vW;uniform float px,most;void main(){vec4 p=viewMatrix*vec4(position,1.);vW=position;v=a;v.y*=smoothstep(1.4,4.2,-p.z);gl_PointSize=min(most,a.x*px/max(.6,-p.z));gl_Position=projectionMatrix*p;}',fragmentShader:GLSL+`uniform sampler2D uP;varying vec4 v;varying vec3 vW;void main(){vec2 q=gl_PointCoord-.5;vec3 c;float k;if(v.w<0.){k=smoothstep(.5,.15,length(q))*v.y;c=vec3(1.15,1.05,.95);}else{float s=sin(v.z),o=cos(v.z);q=mat2(o,s,-s,o)*q*.94+.5;vec2 cell=vec2(mod(v.w,2.),floor(v.w/2.));vec4 t=texture2D(uP,(q+cell)*.5);k=t.a*v.y;vec3 d=normalize(vW-cameraPosition);float f=pow(max(dot(d,SUN),0.),3.);c=mix(vec3(.50,.58,.78),vec3(1.02,.93,.86),clamp(t.r*1.25-.35+f*.55,0.,1.))+vec3(.35,.2,.06)*f;}
 if(k<.008)discard;gl_FragColor=vec4(veil(c,vW,cameraPosition),k);
#include <colorspace_fragment>
}`});const m=this.pts=new T.Points(g,this.pmat);m.frustumCulled=false;m.renderOrder=5;this.scene.add(m);
    // flakes that drift through the light all the time
    const F=240,fg=new T.BufferGeometry(),fp=new Float32Array(F*3);for(let i=0;i<F*3;i++)fp[i]=Math.random()*30;fg.setAttribute('position',new T.BufferAttribute(fp,3));this.fmat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},px:{value:1}},vertexShader:'uniform float t,px;varying float o;void main(){vec3 c=cameraPosition;vec3 p=position+vec3(sin(t*.7+position.y)*.6+t*.9,-t*.8,0.);p=c+mod(p-c,30.)-15.;vec4 q=viewMatrix*vec4(p,1.);o=smoothstep(1.,3.,-q.z)*smoothstep(15.,9.,-q.z);gl_PointSize=clamp(.035*px/max(.5,-q.z),1.,9.);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float o;void main(){float k=smoothstep(.5,.1,length(gl_PointCoord-.5))*o*.75;gl_FragColor=vec4(1.,.95,.88,k);}'});const f=new T.Points(fg,this.fmat);f.frustumCulled=false;f.renderOrder=6;this.scene.add(f);
    const W=this.WN=110,wg=new T.BufferGeometry();this.wp=new Float32Array(W*6);this.wa=new Float32Array(W*2);this.wb=new Float32Array(W*3).fill(99);wg.setAttribute('position',new T.BufferAttribute(this.wp,3).setUsage(T.DynamicDrawUsage));wg.setAttribute('o',new T.BufferAttribute(this.wa,1).setUsage(T.DynamicDrawUsage));this.wind=new T.LineSegments(wg,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute float o;varying float q;void main(){q=o;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float q;void main(){gl_FragColor=vec4(1.,.97,.93,q);}'}));this.wind.frustumCulled=false;this.wind.renderOrder=7;this.scene.add(this.wind)}
  puff(x,y,z,vx,vy,vz,size,life,o=.5,grain=false){const i=this.pi=(this.pi+1)%this.pm;this.pp.set([x,y,z],i*3);this.pv.set([vx,vy,vz],i*3);this.pl[i]=life;this.pt[i]=life;this.pa.set([size,0,Math.random()*6.28,grain?-1:Math.random()*4|0],i*4);this.po=this.po||new Float32Array(this.pm);this.po[i]=o}
  spray(g,view,dt){if(!g.air&&!g.dead){const k=clamp(g.skid*1.35+Math.max(0,g.g-.5)*.42+g.pow*.26+.05,0,1.7)*clamp(g.v/16,0,1.7)*(1-.6*g.ice);this.em=(this.em||0)+k*150*dt;const f=new T.Vector3(),side=Math.sign(g.slip)||1,S=Math.sin(g.theta),K=Math.cos(g.theta);while(this.em>1){this.em--;view.foot(Math.random()<.68?(side>0?1:0):(side>0?0:1),f);const a=Math.random(),b=(Math.random()-.25)*.9,p=side*(1.2+3.6*a)*(.35+g.skid),gr=Math.random()<.42;this.puff(f.x+S*b,f.y+.05,f.z-K*b,g.vx*.60+K*p+(Math.random()-.5),(gr?1.6:.8)+2.6*a*(.45+g.skid),-g.vs*.60+S*p+(Math.random()-.5),gr?.03+.04*Math.random():.5+.75*Math.random(),gr?.6+.5*Math.random():1+1.2*Math.random(),gr?1:.16+.46*Math.min(1,k)*g.skid+.10*Math.min(1,k),gr)}}
    for(let i=0;i<this.pm;i++){if(this.pl[i]<=0){this.pa[i*4+1]=0;continue}this.pl[i]-=dt;const j=i*3,gr=this.pa[i*4+3]<0,q=Math.exp(-dt*(gr?.7:2.1));this.pv[j]*=q;this.pv[j+1]=this.pv[j+1]*q-(gr?8:2.4)*dt;this.pv[j+2]*=q;for(let k=0;k<3;k++)this.pp[j+k]+=this.pv[j+k]*dt;const u=this.pl[i]/this.pt[i];if(!gr){this.pa[i*4]+=dt*1.5;this.pa[i*4+2]+=dt*.4}this.pa[i*4+1]=this.po[i]*Math.min(1,(1-u)*9+.15)*Math.pow(Math.max(0,u),gr?.5:1.2)}
    this.pts.geometry.attributes.position.needsUpdate=this.pts.geometry.attributes.a.needsUpdate=true}
  burst(g,n,p=1){for(let i=0;i<n;i++){const a=Math.random()*6.28,r=Math.random()*3.6*p,gr=i%3===0;this.puff(g.x+(Math.random()-.5)*.8,g.y+.15,-g.s,Math.cos(a)*r+g.vx*.4,.8+3*Math.random()*p,Math.sin(a)*r-g.vs*.4,gr?.05:.6+.9*Math.random(),.7+.9*Math.random(),gr?1:.5,gr)}}
  // thin lines of blown snow that rush past the camera, longer the faster it goes
  rush(g,cam,dt){const n=this.WN,v=g.v,k=clamp((v-24)/45,0,1),P=this.wp,A=this.wa,B=this.wb,f=[g.vx,g.vy,-g.vs],len=.010+.022*k;this.wind.visible=k>.02&&!g.dead;this.snow.uniforms.uV.value=clamp((v-14)/34,0,1)*.92;if(!this.wind.visible)return;for(let i=0;i<n;i++){const o=i*3;for(let j=0;j<3;j++)B[o+j]-=f[j]*dt*.9;if(B[o+2]>3||Math.abs(B[o])>16||Math.abs(B[o+1])>14){const a=Math.random()*6.28,r=2.6+8*Math.random();B[o]=Math.cos(a)*r;B[o+1]=Math.sin(a)*r*.8-.03*f[1];B[o+2]=-22-26*Math.random();B[o+1]+=f[1]/f[2]*B[o+2]*-1*0}
      const x=cam.position.x+B[o],y=cam.position.y+B[o+1],z=cam.position.z+B[o+2];P.set([x,y,z,x+f[0]*len,y+f[1]*len,z+f[2]*len],i*6);const q=k*.34*clamp((3-B[o+2])/3-.6,0,1)*clamp((44+B[o+2])/18,0,1);A[i*2]=0;A[i*2+1]=q}this.wind.geometry.attributes.position.needsUpdate=this.wind.geometry.attributes.o.needsUpdate=true}
  size(h){this.pmat.uniforms.px.value=h*.75;this.pmat.uniforms.most.value=h*.17;this.fmat.uniforms.px.value=h*.75}
  follow(cam,g,t){this.dome.position.copy(cam.position);this.snow.uniforms.uT.value=t%4096;this.rgm.uniforms.uY.value=cam.position.y-190;{const k0=Math.floor((g.s-400)/400);for(let j=0;j<6;j++){const k=k0+j,q=this.rg[((k%6)+6)%6];if(q.k!==k)this.range(q,k)}}this.glow.position.copy(cam.position).addScaledVector(SUN,700);const s=g.s+40;this.fmat.uniforms.t.value=t%900;
    // moves in whole texels of its own map, or the edges of all shadows would crawl
    const c=this.sun.target.position.set(g.x*.7+this.course.mid(s)*.3,this.course.height(this.course.mid(s),s)*.5+g.y*.5,-s),X=new T.Vector3(0,1,0).cross(SUN).normalize(),Y=SUN.clone().cross(X),u=72/2048,v=49/1536,a=c.dot(X),b=c.dot(Y);c.addScaledVector(X,Math.round(a/u)*u-a).addScaledVector(Y,Math.round(b/v)*v-b);this.sun.position.copy(c).addScaledVector(SUN,150);this.sun.target.updateMatrixWorld();this.key.target.position.copy(c);this.key.position.copy(c).addScaledVector(KEY,50);this.key.target.updateMatrixWorld()}
}
