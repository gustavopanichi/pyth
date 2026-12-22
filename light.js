// One light for everything. Clear, cold air high on the mountain: a white sun, deep blue shade, and far off a bright mist the slope runs down into.
import * as T from 'three';
const r=Math.PI/180,dir=(a,e)=>new T.Vector3(Math.sin(a*r)*Math.cos(e*r),Math.sin(e*r),-Math.cos(a*r)*Math.cos(e*r));
export const SUN=dir(22.8,18.6),KEY=dir(-66,24);
export const GLSL=`
const vec3 SUN=vec3(${SUN.toArray().map(x=>x.toFixed(5))}),KEY=vec3(${KEY.toArray().map(x=>x.toFixed(5))});
const vec3 SUNC=vec3(1.46,1.31,1.10),SKYC=vec3(.20,.33,.66),KEYC=vec3(.34,.38,.50);
vec3 film(vec3 x){x=clamp(x*(1.+x/2.9)/(1.+x)*1.34,0.,1.);return mix(x,x*x*(3.-2.*x),.38);}
// the colour of the air in a direction: gold toward the sun, blue away from it
vec3 air(vec3 d){vec2 h=normalize(d.xz),q=normalize(SUN.xz);float s=max(dot(h,q),0.);return mix(vec3(.74,.84,.97),vec3(.93,.95,.99),smoothstep(-.2,.95,s))+vec3(.10,.08,.04)*pow(s,10.);}
vec3 veil(vec3 c,vec3 w,vec3 eye){vec3 d=w-eye;float l=length(d);float f=(1.-exp(-pow(l/620.,2.2)))*.55;f=max(f,smoothstep(300.,450.,l));return mix(c,air(d),f);}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n21(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s/.875;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n21(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
// a sea of cloud filling the valley below: soft billows lit by the sun, blue in their hollows, thinning to haze at the horizon
vec3 sea(vec3 n,vec3 eye){float az=atan(n.x,-n.z)*57.29578+mod(eye.x,4000.)*.004,el=asin(clamp(n.y,-1.,1.))*57.29578,v=clamp((-el-.2)/6.5,0.,1.6);vec2 P=vec2(az*.5,14./(v+.18));
 float b=fbm(P/6.),b2=fbm(P/6.+vec2(.35,-.5)),puff=smoothstep(.30,.72,b),lit=clamp((b-b2)*3.+.55,0.,1.);
 vec3 c=mix(vec3(.62,.72,.90),vec3(.98,.98,1.),puff*(.55+.45*lit));c=mix(c,vec3(.90,.93,.99),1.-smoothstep(0.,.22,v));return c;}
`;
const SV=`#include <common>
#include <shadowmap_pars_vertex>
`,SF=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`;
export const shadowed=(uniforms,vertexShader,fragmentShader,more={})=>new T.ShaderMaterial({lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms},vertexShader:SV+vertexShader,fragmentShader:SF+GLSL+fragmentShader,...more});
const loader=new T.TextureLoader();
export const tex=(f,o={})=>new Promise((ok,no)=>loader.load('a/'+f,t=>{t.colorSpace=o.data?T.NoColorSpace:T.SRGBColorSpace;if(o.tile)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=o.aniso||1;t.flipY=o.flip??true;ok(t)},undefined,()=>no(Error('Could not load '+f))));
