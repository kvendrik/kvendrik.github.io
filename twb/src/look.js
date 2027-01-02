// The one shared look. Every model, the ledge and the opening scene are lit by this file, so a glove judged in the viewer looks the same in the game.
import * as THREE from 'three/webgpu';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {float,vec2,vec3,vec4,uv,screenUV,screenCoordinate,renderOutput,rand,time,luminance,mix,min,max,uniform,texture,Fn,If,context,equirectUV,normalWorldGeometry,backgroundRotation} from 'three/tsl';
import {card,sky as smallSky,gltf as lean} from './lean.js';
import {SET} from './device.js';

// Axes: metres, x right, y up, -z is where he looks (the station). In Blender: x right, y forward, z up.
// sky = what is seen, light = what lights things (the same sky, developed so that open snow has the brightness and blue of the storyboard). Built by out/place/build/pano.py.
// The sun is still below the ridge: `sun` is only the soft glow from the front right, just enough to give hands and rifle a shadow on the snow.
export const LOOK={sky:'assets/sky/ledge_dawn.hdr',light:'assets/sky/ledge_light.hdr',skyTurn:0,skyLight:1,skySeen:1,sun:[.5,.72,-.48],sunColor:0xffe3cd,sunPower:.5,exposure:1.05,bounce:0,snow:0xe6ebf2};

const load=u=>new HDRLoader().loadAsync(new URL('../'+u,import.meta.url).href).then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;return t});
// four bytes a point instead of eight (rows turned over here, so that nobody has to do it later), with more fine steps than the file has; and once the graphics card has it, the page lets go of its own copy
const packed=t=>{const s=t.image.data,w=t.image.width,h=t.image.height,n=w*h,d=new Uint32Array(n);if(!(s instanceof Uint16Array)||s.length!==n*4||!t.flipY)return t;const f=THREE.DataUtils.fromHalfFloat,T=new Float32Array(65536);for(let i=0;i<31744;i++)T[i]=f(i);
  for(let i=0,k=0;i<n;i++,k+=4){const r=T[s[k]],g=T[s[k+1]],b=T[s[k+2]],m=Math.max(r,g,b,1e-7);let e=Math.max(-16,Math.floor(Math.log2(m)))+1;let q=2**(e-9);if(Math.floor(m/q+.5)>511){e++;q*=2}d[(h-1-Math.floor(i/w))*w+i%w]=(Math.floor(r/q+.5)|Math.floor(g/q+.5)<<9|Math.floor(b/q+.5)<<18|(e+15)<<27)>>>0}
  const o=new THREE.DataTexture(d,t.image.width,t.image.height,THREE.RGBFormat,THREE.UnsignedInt5999Type);o.flipY=false;o.minFilter=o.magFilter=THREE.LinearFilter;o.wrapS=THREE.RepeatWrapping;o.generateMipmaps=false;o.name='sky';o.needsUpdate=true;t.dispose();return o};
export async function start(canvas,{gl=false,aa=true,look={}}={}){
  const L={...LOOK,...look}; if(look.sky&&!look.light)L.light=look.sky; if(look.skyLight!=null&&look.skySeen==null)L.skySeen=look.skyLight;
  // the page itself gets one finished picture: it needs neither depth nor smooth edges of its own, those belong to the picture of the scene in finish()
  if(!aa)SET.samples=0;const r=new THREE.WebGPURenderer({canvas,antialias:false,depth:false,alpha:false,forceWebGL:gl,reversedDepthBuffer:true,powerPreference:'high-performance'}); await r.init(); card(r);
  r.toneMapping=THREE.AgXToneMapping; r.toneMappingExposure=L.exposure; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFShadowMap;
  // building programs ahead of time has to know that the scene is drawn into a picture with depth, although the page has none
  {const c=r.compileAsync.bind(r);r.compileAsync=(...a)=>{const d=r.depth;r.depth=d||!!r.getRenderTarget()?.depthBuffer;try{return c(...a)}finally{r.depth=d}}}
  const scene=new THREE.Scene();
  const url=u=>new URL('../'+u,import.meta.url).href,[small,light]=await Promise.all([smallSky(url(L.sky)),L.light===L.sky?null:load(L.light)]),sky0=small?small.texture:await load(L.sky); // packed: a light picture with 8 bits times gain
  // the sky is looked up directly: three.js would turn it into a cube of 64 MB first
  const sky=light&&!small?packed(sky0):sky0;scene.environment=light||sky; scene.backgroundNode=light?texture(sky,equirectUV(backgroundRotation.mul(normalWorldGeometry).normalize())).level(0):null;{let b=light?null:sky;Object.defineProperty(scene,'background',{get:()=>b,set(v){b=v;scene.backgroundNode=null}})} /* a viewer may still set another one */ scene.environmentIntensity=L.skyLight; scene.backgroundIntensity=L.skySeen*(small?small.gain:1);
  scene.environmentRotation.y=scene.backgroundRotation.y=L.skyTurn;
  const sun=new THREE.DirectionalLight(L.sunColor,L.sunPower); sun.position.fromArray(L.sun).normalize().multiplyScalar(8); sun.castShadow=true;
  sun.shadow.mapSize.set(SET.shadow,SET.shadow); const c=sun.shadow.camera; c.left=c.bottom=-1.4; c.right=c.top=1.4; c.near=.1; c.far=20; sun.shadow.radius=6*SET.shadow/2048; sun.shadow.normalBias=.003; sun.shadow.bias=-.0002;
  scene.add(sun,sun.target);
  // light thrown back up by the snow; the light picture already has snow in its lower half, so this is only for other skies
  if(L.bounce)scene.add(new THREE.HemisphereLight(0x000000,0x9fb4cc,L.bounce));
  return {r,scene,sun,sky,L};
}
// Keep FILM, exposure and the tone curve equal to out/place/build/tone.py: the painted mountains are stored as light through its inverse.
export const FILM={saturation:1.18,contrast:.55};
const SMALL=SET.name!=='computer'; // phones: grains of snow, laces and springs throw no shadow of their own
const NEAR=7; // the layer of all things near him that throw a shadow: only they are drawn into the shadow picture, not the station and its men 280 m away
const SCOPE=9; // a picture angle below 9 degrees is a view through a scope or field glasses

// The shadow picture of the soft sun is only drawn again when something near that throws a shadow has moved more than a millimetre. Through the scope nothing near is seen: it stays as it is.
class Still{
  constructor(scene,step){Object.assign(this,{scene,step,list:[],n:-1,age:0,at:new Float32Array(0),now:[]})}
  scan(){this.list=[];this.age=0;this.n=this.scene.children.length;for(const o of this.scene.children)if(!/^(place|men|families|flakes)$/.test(o.name))o.traverse(x=>{if(x.isMesh&&x.castShadow&&!x.userData.shape){const n=x.name+' '+([].concat(x.material)[0]?.name||'');if(/shade|glass|led$/i.test(n)||SMALL&&/snow|frost|crumb|lace|spring|buckle/i.test(n))return;if(!x.userData.shaped)x.layers.enable(NEAR);/* else its plain shape is drawn: few.js */this.list.push(x)}})}
  moved(){if(this.age++>90||this.n!==this.scene.children.length)this.scan();const S=this.now;S.length=0;for(const x of this.list){let v=x.visible;for(let p=x.parent;v&&p;p=p.parent)v=p.visible;S.push(v?1:0);if(!v)continue;if(x.isSkinnedMesh)for(const b of x.skeleton.bones){const e=b.matrixWorld.elements;S.push(e[12],e[13],e[14])}else{const e=x.matrixWorld.elements;S.push(e[12],e[13],e[14],e[0]*.25,e[1]*.25,e[2]*.25,e[8]*.25,e[9]*.25,e[10]*.25);const m=x.morphTargetInfluences;if(m)for(const w of m)S.push(w*.05)}}
    // 0 nothing moved, 1 a little, 2 a jump (a cut, or something has come or gone)
    if(S.length!==this.at.length){this.at=Float32Array.from(S);return 2}let k=0;for(let i=0;i<S.length&&k<2;i++){const d=Math.abs(S[i]-this.at[i]);if(d>this.step)k=d>.12?2:1}return k}
  kept(){this.at=Float32Array.from(this.now)}
}

// Picture finishing: contact shadow, a little glow, clean edges, film, grain and lens falloff.
//   const post=finish(r,scene,camera);  post.render()   post.share=.8: how much of the picture (width and height) is really drawn, the last step brings it up to the full size
// 1 the scene (one picture of light, 8 bytes a point; its fourth channel says where contact shadow is NOT wanted)   2 contact shadow at half size, from the depth alone   3 glow in four small steps
// 4 one last step at full size: clean edges, sharper when drawn small, contact shadow, glow, tone curve, film
export function finish(r,scene,camera,{aoRadius=.05,aoScope=.5,grain=.035,vignette=.35,glow=.12,parts='ao,bloom'}={}){
  const has=k=>parts.includes(k),K=SET,HF=THREE.HalfFloatType,plain=has('plain');
  const shade=has('ao')&&!plain?Math.max(K.shade,K.scopeShade):0,glows=has('bloom')&&!plain?K.glow:0,edges=!K.samples&&!has('raw');
  // what a material says about contact shadow (userData.contact, 0..1 or a node) goes into the fourth channel, turned round: smoke, dust and glass drawn over a thing then take its contact shadow away by themselves
  r.contextNode=context({getOutput:(n,b)=>{const m=b.material;if(!m||m.transparent)return n;const c=m.name==='Background.material'?float(0):m.userData?.contact;return vec4(n.rgb,c===undefined?0:float(1).sub(c).clamp(0,1))}});
  const T=(name,o)=>{const t=new THREE.RenderTarget(4,4,{type:HF,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,...o});t.texture.name=name;return t};
  const main=T('scene',{depthBuffer:true,samples:K.samples});{const d=main.depthTexture=new THREE.DepthTexture(4,4);d.name='scene depth';if(r.reversedDepthBuffer)d.type=THREE.FloatType;main.storeMultisampledColorBuffer=false}
  const Q=(name,node)=>{const m=new THREE.NodeMaterial();m.name=name;m.fragmentNode=node;m.depthTest=m.depthWrite=false;const q=new THREE.QuadMesh(m);q.name=name;return q};
  const px=uniform(new THREE.Vector2(1,1)),col=texture(main.texture),clean=c=>min(max(c,vec3(0)),vec3(24)); // one broken or far too bright pixel must never flood the glow

  // ---- 2 contact shadow
  let A=null,B=null,qA=null,qB=null;const lin=uniform(new THREE.Vector2()),tan=uniform(new THREE.Vector2()),R=uniform(aoRadius),apx=uniform(new THREE.Vector2(1,1)),amount=uniform(1);
  if(shade){A=T('contact raw',{format:THREE.RGFormat});B=T('contact',{format:THREE.RGFormat});
    const dT=texture(main.depthTexture),zOf=u=>lin.x.div(dT.sample(u).r.sub(lin.y)),pos=(u,z)=>vec3(u.x.mul(2).sub(1).mul(tan.x),float(1).sub(u.y.mul(2)).mul(tan.y),-1).mul(z);
    qA=Q('contact shadow',Fn(()=>{const u=uv().toVar(),z=zOf(u).toVar(),out=vec2(1,z.min(6e4)).toVar();
      If(col.sample(u).a.lessThan(.97).and(z.lessThan(900)).and(z.greaterThan(0)),()=>{const P=pos(u,z).toVar(),ex=vec2(px.x,0),ey=vec2(0,px.y);
        // which way the surface looks: from the nearer neighbour on each side, so that an outline does not bend it
        const side=(e)=>{const a=pos(u.add(e),zOf(u.add(e))).sub(P).toVar(),b=P.sub(pos(u.sub(e),zOf(u.sub(e)))).toVar();return a.z.abs().lessThan(b.z.abs()).select(a,b)};const N=side(ey).cross(side(ex)).normalize().toVar();
        // nine turns of one star of points, one for each pixel of a 3x3 block; the smoothing takes exactly such a block together
        const c=screenCoordinate.xy.floor().mod(3).toVar(),k=c.x.add(c.y.mul(3)).mul(4).mod(9),turn=k.mul(2*Math.PI/9).toVar(),cs=turn.cos().toVar(),sn=turn.sin().toVar(),n=shade,r2=R.mul(R),reach=R.div(z.mul(2)).min(tan.y.mul(.16)).toVar(),grow=k.add(.5).div(9).toVar(),sum=float(0).toVar();
        for(let i=0;i<n;i++){const a=i*2.39996,q=float(i).add(grow).div(n).sqrt(),x=Math.cos(a),y=Math.sin(a),o=vec2(cs.mul(x).sub(sn.mul(y)).div(tan.x),cs.mul(y).add(sn.mul(x)).div(tan.y)).mul(reach).mul(q),w=u.add(o),v=pos(w,zOf(w)).sub(P).toVar(),vv=v.dot(v).toVar(),f=r2.sub(vv).max(0).div(r2);sum.addAssign(f.mul(f).mul(max(v.dot(N).sub(z.mul(.0012)),0)).div(vv.add(r2.mul(.004))))}
        out.x.assign(float(1).sub(sum.mul(R).mul(1.05/n)).clamp(0,1).pow(1.35))});return vec4(out,0,1)})());
    const tA=texture(A.texture);qB=Q('contact shadow, smooth',Fn(()=>{const u=uv(),m=tA.sample(u).rg.toVar(),lim=R.mul(.30).add(m.y.mul(.008)),s=m.x.toVar(),w=float(1).toVar();for(const x of [-1,0,1])for(const y of [-1,0,1])if(x||y){const t=tA.sample(u.add(apx.mul(vec2(x,y)))).rg.toVar(),k=float(1).sub(t.y.sub(m.y).abs().div(lim)).max(0).toVar();s.addAssign(t.x.mul(k));w.addAssign(k)}return vec4(s.div(w),m.y,0,1)})())}

  // ---- 3 glow: what is brighter than 4 (ember, flame, sparks), at a quarter, a sixteenth and a sixty-fourth of the size, put together in one more step
  let G=[],qG=[],gpx=[];
  if(glows){const n=glows>3?3:2;for(let i=0;i<n;i++){G.push(T('glow '+i));gpx.push(uniform(new THREE.Vector2(1,1)))}const H=T('glow'),four=(t,p,o,f)=>Fn(()=>{const u=uv(),s=vec3(0).toVar();let W=0;for(const x of o)for(const y of o){const w=Math.exp(-(x*x+y*y)/f);W+=w;s.addAssign(t(u.add(p.mul(vec2(x,y)))).mul(w))}return vec4(s.div(W),1)})();
    const bright=u=>{const c=clean(col.sample(u).rgb),l=luminance(c);return c.mul(l.sub(4).mul(100).clamp(0,1))};qG.push([G[0],Q('glow, bright',four(bright,px,[-1,1],9))]);
    for(let i=1;i<n;i++){const t=texture(G[i-1].texture);qG.push([G[i],Q('glow, small '+i,four(u=>t.sample(u).rgb,gpx[i-1],[-3,-1,1,3],9))])}
    const wide=[1,1,2.2],part=[.78,.86,1.36];qG.push([H,Q('glow, together',Fn(()=>{const u=uv(),s=vec3(0).toVar();for(let i=0;i<n;i++){const t=texture(G[i].texture);let W=0;const o=[];for(const x of [-1,0,1])for(const y of [-1,0,1]){const w=(x?1:2)*(y?1:2);W+=w;o.push([x,y,w])}for(const[x,y,w]of o)s.addAssign(t.sample(u.add(gpx[i].mul(vec2(x,y).mul(wide[i])))).rgb.mul(w/W*part[i]*(n===2&&i?1.8:1)))}return vec4(s.mul(glow),1)})())]);G.push(H)}

  // ---- what he sees round the scope while he works the bolt (behind.js): drawn before the scene into the same big picture, then kept small and a little out of focus
  const N=T('behind'),nAsp=uniform(16/9),nBlur=uniform(.002),nAmt=uniform(0),nHole=uniform(.93),LOW=.72,nIn=o=>{const y=o.y.sub(.5).mul(LOW).add(.5),e=px.y;return vec2(o.x,y.clamp(e.add(.5-LOW/2),e.negate().add(.5+LOW/2)))},qN=Q('behind the rifle',Fn(()=>{const u=uv(),s=clean(col.sample(nIn(u)).rgb).toVar();for(let i=1;i<14;i++){const a=i*2.39996,q=Math.sqrt(i/13.5);s.addAssign(clean(col.sample(nIn(u.add(vec2(float(Math.cos(a)*q).div(nAsp),Math.sin(a)*q).mul(nBlur)))).rgb).min(6))}return vec4(s.div(14),1)})());
  // ---- 4 the last step
  const post=new THREE.RenderPipeline(r),sharp=uniform(0),wide=uniform(1);post.outputColorTransform=false;
  const lit=Fn(()=>{const u=vec2(uv().x.sub(.5).mul(wide).add(.5),uv().y).toVar(),light=vec3(0).toVar();If(u.x.sub(.5).abs().lessThan(.5),()=>{const m=col.sample(u).toVar(),c=clean(m.rgb).toVar();
    if(edges){ // clean edges in the way of FXAA, on light squeezed to 0..1 so that a bright sky does not eat a thin dark line; the same four corners sharpen a picture that was drawn small
      const sq=x=>{const y=clean(x);return y.div(luminance(y).add(1))},back=x=>x.div(float(1).sub(luminance(x)).max(.02)),L=x=>luminance(x).sqrt(),at=o=>sq(col.sample(u.add(o)).rgb);
      const h=px.mul(.5),a=at(h.mul(vec2(-1,-1))).toVar(),b=at(h.mul(vec2(1,-1))).toVar(),d=at(h.mul(vec2(-1,1))).toVar(),e=at(h).toVar(),M=sq(m.rgb).toVar(),la=L(a).toVar(),lb=L(b).toVar(),ld=L(d).toVar(),le=L(e).toVar(),lm=L(M).toVar();
      const lo=min(lm,min(min(la,lb),min(ld,le))).toVar(),hi=max(lm,max(max(la,lb),max(ld,le))).toVar(),range=hi.sub(lo).toVar(),o=M.toVar();
      If(range.greaterThan(max(float(.018),hi.mul(.09))),()=>{const dir=vec2(ld.add(le).sub(la).sub(lb),la.add(ld).sub(lb).sub(le)).toVar(),red=la.add(lb).add(ld).add(le).mul(.25/8).max(1/128),k=float(1).div(min(dir.x.abs(),dir.y.abs()).add(red));dir.assign(dir.mul(k).clamp(-8,8).mul(px));
        const A2=at(dir.mul(-1/6)).add(at(dir.mul(1/6))).mul(.5).toVar(),B2=A2.mul(.5).add(at(dir.mul(-.5)).add(at(dir.mul(.5))).mul(.25)).toVar(),lB=L(B2).toVar();o.assign(lB.lessThan(lo).or(lB.greaterThan(hi)).select(A2,B2))})
      .Else(()=>{const v=a.add(b).add(d).add(e).mul(.25);o.assign(o.add(o.sub(v).mul(sharp)).max(0))});c.assign(back(o))}
    if(shade){const raw=mix(float(1),texture(B.texture).sample(u).r,float(1).sub(m.a).clamp(0,1).mul(amount)).toVar();
      // light goes on bouncing between pale things: their contact shadow is lighter and keeps their colour (after Jimenez et al. 2016), so snow turns blue instead of black
      const q=c.mul(1.7).clamp(.04,.92),w=raw.mul(q.mul(2.0404).sub(.3324)).add(q.mul(-4.7951).add(.6417)).mul(raw).add(q.mul(2.7552).add(.6903)).mul(raw);c.assign(c.mul(max(vec3(raw),w).min(1)))}
    if(glows)c.addAssign(texture(G.at(-1).texture).sample(u).rgb);light.assign(c)});
    If(nAmt.greaterThan(0),()=>{const o=uv().sub(.5).mul(2).mul(vec2(nAsp,1)).length();light.addAssign(texture(N.texture).sample(uv()).rgb.mul(nAmt).mul(o.sub(nHole.mul(.985)).div(nHole.mul(.035)).clamp(0,1)))});return vec4(light,1)})();
  const film=x=>{const l=luminance(x),y=mix(vec3(l),x,FILM.saturation).max(0).min(1);return mix(y,y.mul(y).mul(float(3).sub(y.mul(2))),FILM.contrast)};
  if(plain)post.outputNode=has('tone')?renderOutput(vec4(col.rgb,1)):vec4(col.rgb,1);else{const out=renderOutput(lit).toVar(),d=screenUV.sub(.5).length(),n=rand(screenUV.add(time.fract())).sub(.5).mul(grain);post.outputNode=vec4(film(out.rgb).mul(float(1).sub(d.mul(d).mul(vignette))).add(n.mul(float(1).sub(luminance(out.rgb)))),1)}

  // ---- drawing
  let sun=null;scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow&&!sun)sun=o});const still=new Still(scene,K.samples?.0004:.0011),size=new THREE.Vector2(),last=post.render.bind(post);if(sun){sun.shadow.autoUpdate=false;sun.shadow.camera.layers.set(NEAR)}let share=1,warm=3,W=0,H=0,part=1,tube=null;
  // part: through the scope everything outside the round picture is black (scope-lines.js: beyond .965 of half the height), so only the middle of the scene is drawn: less than half the points
  const fit=()=>{r.getDrawingBufferSize(size);const full=size.x*share,w=part<1?2*Math.ceil(full*part/2):Math.max(8,Math.round(full)),h=Math.max(8,Math.round(size.y*share));wide.value=part<1?full/w:1;if(w===W&&h===H&&fit.x===size.x&&fit.y===size.y)return;W=w;H=h;fit.x=size.x;fit.y=size.y;main.setSize(w,h);px.value.set(1/w,1/h);sharp.value=share<.98?.55:.18;
    if(shade){const a=Math.ceil(w/2),b=Math.ceil(h/2);A.setSize(a,b);B.setSize(a,b);apx.value.set(1/a,1/b)}
    if(glows)G.forEach((t,i)=>{const k=i===G.length-1?4:4**(i+1),a=Math.max(4,Math.round(size.x*part/k)),b=Math.max(3,Math.round(size.y/k));t.setSize(a,b);if(i<G.length-1)gpx[i].value.set(1/a,1/b)})};
  const camera_=()=>{const n=camera.near,f=camera.far;if(r.reversedDepthBuffer)lin.value.set(n*f/(f-n),-n/(f-n));else lin.value.set(-n*f/(f-n),f/(f-n));tan.value.y=Math.tan(camera.fov*Math.PI/360)/(camera.zoom||1);tan.value.x=tan.value.y*camera.aspect/wide.value};
  const into=(t,q)=>{r.setRenderTarget(t);q.render(r)};
  const round=scoped=>{const b=scene.userData.behind,on=!!b&&scoped&&(b.on||(b.warm=(b.warm??2)-1)>=0);nAmt.value=on&&b.on?b.amount:0;if(!on)return;const c=b.camera,h=Math.max(8,Math.min(720,Math.round(size.y*share*.75)));N.setSize(Math.round(h*camera.aspect),h);nAsp.value=camera.aspect;nBlur.value=b.blur;nHole.value=b.hole;c.aspect=camera.aspect;c.updateProjectionMatrix();c.updateMatrixWorld();
    const old=r.getRenderTarget(),tm=r.toneMapping;b.before();if(sun){const m=still.moved();if(m){still.kept();sun.shadow.needsUpdate=true}}/* only the middle 72 % of the height: what lies beside the scope is soft anyway, and a shot must not cost pictures a second */const vh=Math.ceil(H*LOW),vy=(H-vh)/2;main.viewport.set(0,vy,W,vh);main.scissor.set(0,vy,W,vh);main.scissorTest=true;r.setRenderTarget(main);r.render(scene,c);main.scissorTest=false;main.viewport.set(0,0,W,H);main.scissor.set(0,0,W,H);b.after();r.toneMapping=THREE.NoToneMapping;into(N,qN);r.toneMapping=tm;r.setRenderTarget(old)};
  post.render=()=>{const scoped=camera.fov<SCOPE;if(scoped&&!tube?.parent)tube=scene.getObjectByName('scopeLines');part=scoped&&tube?.visible?Math.min(1,.972/camera.aspect):1;fit();R.value=scoped?aoScope:aoRadius; /* through a scope things are metres big, not hand-sized: contact shadow reaches half a metre there */
    // on phones shadow and contact picture (contact.js) take turns while things move: one of the two is new in every picture, the other one picture old
    const turn=scene.userData.turn=(scene.userData.turn||0)+1;if(sun){const m=warm>0?2:scoped?0:still.moved();if(m===2||m&&(!SMALL||turn&1)){still.kept();sun.shadow.needsUpdate=true}}if(warm)warm--;
    round(scoped);const old=r.getRenderTarget();r.setRenderTarget(main);if(part<1){const f=W*wide.value;camera.setViewOffset(f,H,(f-W)/2,0,W,H);r.render(scene,camera);camera.clearViewOffset()}else r.render(scene,camera);
    const tm=r.toneMapping;r.toneMapping=THREE.NoToneMapping;camera_();const on=shade&&(scoped?K.scopeShade:K.shade)>0;amount.value=on?1:0;if(on){into(A,qA);into(B,qB)}
    for(const[t,q]of qG)into(t,q);r.toneMapping=tm;r.setRenderTarget(old);last()};
  Object.defineProperty(post,'share',{get:()=>share,set:v=>{share=v}});post.size=()=>[W,H];post.redraw=()=>{warm=Math.max(warm,2)};post.targets=()=>[main,A,B,N,...G].filter(Boolean);
  // builds every program before it is needed, also of what is hidden now (or only of `root`, something that has just been loaded). onStep(0..1)
  post.prepare=async(root=scene,onStep=null)=>{fit();const hid=[],cull=[];root.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}if(o.frustumCulled){cull.push(o);o.frustumCulled=false}});const old=r.getRenderTarget();r.setRenderTarget(main);let p;
    try{p=r.compileAsync(root,camera,root===scene?null:scene,e=>onStep?.(e.loaded/Math.max(1,e.total)))}finally{r.setRenderTarget(old);for(const o of hid)o.visible=false;for(const o of cull)o.frustumCulled=true}await p};
  return post;
}
// gltf().loadAsync(url): plain while building, packed in the game (lean.js)
export const gltf=()=>{const l=lean(),fix=g=>{g.scene.traverse(single);return g};return{loadAsync:async(...a)=>fix(await l.loadAsync(...a)),parseAsync:async(...a)=>fix(await l.parseAsync(...a))}};
// WebGPU cannot read a list of single bytes for each corner (the shade of the lighter): such lists become plain numbers
const single=o=>{const g=o.geometry;if(g)for(const k in g.attributes){const a=g.attributes[k];if(a.itemSize!==1||/Float32|^Int32|Uint32/.test(a.array.constructor.name))continue;const v=new Float32Array(a.count);for(let i=0;i<a.count;i++)v[i]=a.getX(i);g.setAttribute(k,new THREE.BufferAttribute(v,1))}};
