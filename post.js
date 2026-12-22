// The picture as a lens would take it: the scene is drawn to an image first, and that image is put on screen with two things added.
// Speed: toward the edges the picture streaks outward from where the skier is heading, more the faster they go.
// Distance: what is far away goes slightly soft, as it would behind a subject in focus.
// Phones that are already short of time (the game has lowered its own sharpness) get the plain picture instead.
import * as T from 'three';
let rt=null,quad=null,cam2=null,mat=null,w=0,h=0;
function make(R){const s=R.getDrawingBufferSize(new T.Vector2());w=s.x;h=s.y;rt?.dispose();
  rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:R.capabilities.maxSamples>=4?4:0,depthBuffer:true});rt.depthTexture=new T.DepthTexture(w,h);rt.depthTexture.type=T.UnsignedIntType;
  if(!quad){cam2=new T.OrthographicCamera(-1,1,1,-1,0,1);mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tC:{value:null},tD:{value:null},uV:{value:0},uPx:{value:new T.Vector2()},uNF:{value:new T.Vector2(.15,4200)},uC:{value:new T.Vector2(.5,.45)}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D tC,tD;uniform float uV;uniform vec2 uPx,uNF,uC;varying vec2 v;
float dist(vec2 p){float z=texture2D(tD,p).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
void main(){vec2 d=v-uC;float r=length(d),far=smoothstep(230.,900.,dist(v));
 // streaks of speed, none in the middle where the skier is
 float k=uV*smoothstep(.12,.66,length(d*vec2(1.15,.85)))*.125;vec3 c=vec3(0.);for(int i=0;i<16;i++){c+=texture2D(tC,v-d*k*float(i)/15.).rgb;}c/=16.;
 // the far distance, a little soft
 if(far>.02){vec2 o=uPx*(.7+.8*far);vec3 b=(texture2D(tC,v+vec2(o.x,o.y)).rgb+texture2D(tC,v+vec2(-o.x,o.y)).rgb+texture2D(tC,v+vec2(o.x,-o.y)).rgb+texture2D(tC,v+vec2(-o.x,-o.y)).rgb)*.25;c=mix(c,b,far*.6);}
 // a lens darkens a little toward its corners
 c*=1.-.16*smoothstep(.45,.95,r);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)}
  mat.uniforms.tC.value=rt.texture;mat.uniforms.tD.value=rt.depthTexture;mat.uniforms.uPx.value.set(1/w,1/h)}
export function render(R,scene,cam,speed,plain){if(plain){R.setRenderTarget(null);R.render(scene,cam);return}
  const s=R.getDrawingBufferSize(new T.Vector2());if(!rt||s.x!==w||s.y!==h)make(R);
  mat.uniforms.uV.value=Math.min(1,Math.max(0,(speed-16)/40));mat.uniforms.uNF.value.set(cam.near,cam.far);
  R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(quad,cam2)}
