// The one shared look. Every model, the ledge and the opening scene are lit by this file, so a glove judged in the viewer looks the same in the game.
import * as THREE from 'three/webgpu';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {pass,mrt,output,normalView,float,vec3,vec4,screenUV,renderOutput,rand,time,luminance,mix,min,max,step} from 'three/tsl';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

// Axes: metres, x right, y up, -z is where he looks (the station). In Blender: x right, y forward, z up.
// sky = what is seen, light = what lights things (the same sky, developed so that open snow has the brightness and blue of the storyboard). Built by out/place/build/pano.py.
// The sun is still below the ridge: `sun` is only the soft glow from the front right, just enough to give hands and rifle a shadow on the snow.
export const LOOK={sky:'assets/sky/ledge_dawn.hdr',light:'assets/sky/ledge_light.hdr',skyTurn:0,skyLight:1,skySeen:1,sun:[.5,.72,-.48],sunColor:0xffe3cd,sunPower:.5,exposure:1.05,bounce:0,snow:0xe6ebf2};

const load=u=>new HDRLoader().loadAsync(new URL('../'+u,import.meta.url).href).then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;return t});
export async function start(canvas,{gl=false,aa=true,look={}}={}){
  const L={...LOOK,...look}; if(look.sky&&!look.light)L.light=look.sky; if(look.skyLight!=null&&look.skySeen==null)L.skySeen=look.skyLight;
  const r=new THREE.WebGPURenderer({canvas,antialias:aa,forceWebGL:gl,reversedDepthBuffer:true,powerPreference:'high-performance'}); await r.init();
  r.toneMapping=THREE.AgXToneMapping; r.toneMappingExposure=L.exposure; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene();
  const [sky,light]=await Promise.all([load(L.sky),L.light===L.sky?null:load(L.light)]);
  scene.environment=light||sky; scene.background=sky; scene.environmentIntensity=L.skyLight; scene.backgroundIntensity=L.skySeen;
  scene.environmentRotation.y=scene.backgroundRotation.y=L.skyTurn;
  const sun=new THREE.DirectionalLight(L.sunColor,L.sunPower); sun.position.fromArray(L.sun).normalize().multiplyScalar(8); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); const c=sun.shadow.camera; c.left=c.bottom=-1.4; c.right=c.top=1.4; c.near=.1; c.far=20; sun.shadow.radius=6; sun.shadow.normalBias=.003; sun.shadow.bias=-.0002;
  scene.add(sun,sun.target);
  // light thrown back up by the snow; the light picture already has snow in its lower half, so this is only for other skies
  if(L.bounce)scene.add(new THREE.HemisphereLight(0x000000,0x9fb4cc,L.bounce));
  return {r,scene,sun,sky,L};
}
// Keep FILM, exposure and the tone curve equal to out/place/build/tone.py: the painted mountains are stored as light through its inverse.
export const FILM={saturation:1.18,contrast:.55};
// picture finishing: contact shadow, a little glow, film grain and lens falloff
export function finish(r,scene,camera,{aoRadius=.05,aoScope=.5,grain=.035,vignette=.35,glow=.12,parts='ao,bloom'}={}){
  const has=k=>parts.includes(k);
  const post=new THREE.RenderPipeline(r); const p=pass(scene,camera); if(has('ao')){const m=mrt({output,normal:vec4(normalView,step(.9,output.a))});m.setBlendMode('normal',new THREE.BlendMode(THREE.MaterialBlending));p.setMRT(m);scene.traverse(o=>{for(const k of [].concat(o.material||[]))if(k.userData?.contact)k.mrtNode=mrt({normal:vec4(normalView,k.userData.contact)})})} // a material can say how much contact shadow it takes (userData.contact, 0..1). smoke, snow veils and glows must not overwrite the normals that the contact shadow reads
  const col=p.getTextureNode('output'); let lit=vec4(min(max(col.rgb,vec3(0)),vec3(24)),col.a); // one broken or far too bright pixel must never flood the glow
  if(has('ao')){const g=ao(p.getTextureNode('depth'),p.getTextureNode('normal'),camera); g.radius.value=aoRadius; g.resolutionScale=1; const draw=post.render.bind(post); post.render=()=>{g.radius.value=camera.fov<9?aoScope:aoRadius;draw()}; /* through a scope things are metres big, not hand-sized: contact shadow reaches half a metre there */ lit=vec4(lit.rgb.mul(mix(float(1),g.getTextureNode().r,p.getTextureNode('normal').a.clamp(0,1))),lit.a)}
  if(has('bloom'))lit=lit.add(bloom(vec4(min(max(col.rgb,vec3(0)),vec3(24)),1),glow,.6,4));
  const out=renderOutput(lit); const film=x=>{const l=luminance(x),y=mix(vec3(l),x,FILM.saturation).max(0).min(1);return mix(y,y.mul(y).mul(float(3).sub(y.mul(2))),FILM.contrast)}; const d=screenUV.sub(.5).length(); const n=rand(screenUV.add(time.fract())).sub(.5).mul(grain);
  post.outputColorTransform=false; if(has('plain')){post.outputNode=has('tone')?out:col;return post}
  post.outputNode=vec4(film(out.rgb).mul(float(1).sub(d.mul(d).mul(vignette))).add(n.mul(float(1).sub(luminance(out.rgb)))),1);
  return post;
}
export const gltf=()=>{const l=new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); return l};
