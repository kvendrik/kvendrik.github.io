// How the game gets its models, pictures and raw files with little memory: one after the other, unwrapped while they arrive, straight on to the graphics card, and nothing stays behind.
//
//   card(r)                         once, right after r.init() (look.js does it): which packed pictures this graphics card takes
//   await picture(url,{srgb,wrap,aniso})  one picture as a texture, ready on the card with all its smaller sizes.  srgb=true for colours. wrap = THREE.RepeatWrapping (default clamp).  Same behaviour as TextureLoader (first row at the top, v up)
//   await model(url)                a .glb as GLTFLoader gives it (gltf() has the old face: gltf().loadAsync(url))
//   await sky(url)                  a seen sky (.hdr) as a small picture: {texture,gain}
//   letGo(root,keep)                the numbers of the nets leave script memory once they are on the card (keep: a test that says which mesh must stay readable)
//   fetch(url)                      works for every file of the game (.bin .glb .hdr .mp3), also packed
//
// Unpacked (while building) it loads the plain files: webp and glb, made smaller to ?tex=1024.
// Packed (tools/pack.py) the page has window.PACK: for every file what stands for it on a phone (s) and on a computer (b). Pictures for phones are XUASTC (Basis Universal): one small file becomes ASTC 6x6 on a phone, BC7 on a computer, plain RGBA on a card that has neither. Pictures for computers are webp, a quarter of that size, and the graphics card itself presses them into BC7 (press.js).
import * as THREE from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Press} from './press.js';
const q=new URLSearchParams(globalThis.location?.search||''),PACK=globalThis.PACK||null;
export const PHONE=q.has('phone')?q.get('phone')!=='0':q.has('touch')||!!globalThis.matchMedia?.('(pointer:coarse)').matches;
export const TEXMAX=q.has('tex')?+q.get('tex')||1e9:PHONE?2048:1e9;
const ROOT=new URL('..',import.meta.url).href,name=u=>{const s=new URL(u,globalThis.location?.href||ROOT).href.split(/[?#]/)[0];return s.startsWith(ROOT)?s.slice(ROOT.length):s};
const entry=u=>{const e=PACK?.files[name(u)];return e?e[PHONE?'s':'b']||e.b||e.s:null};

// ---- which pictures the card takes
let R=null,HAS={astc:false,bc:false};
export function card(r){R=r;const f=q.get('pic');HAS={astc:!!r.hasFeature?.('texture-compression-astc'),bc:!!r.hasFeature?.('texture-compression-bc')};if(f)HAS={astc:f==='astc',bc:f==='bc'};P=null;return HAS}
let P=null;const press=()=>P??=HAS.bc||HAS.astc?new Press(R,HAS.bc?'bc':'astc'):{ready:async()=>false,drop(){}};
export const loaded={files:0,bytes:0,pictures:0,card:0,ms:0}; // what has been loaded (tools/memory.mjs reads it)

// ---- a packed file arrives: head (one line of json), then its bytes as text, 13 bits in two signs out of 91 (tools/pack.py). They are turned into bytes piece by piece, straight to where they are needed; nothing is ever there twice
const A=new Uint8Array(256).fill(255);for(let c=33,i=0;c<127;c++)if(c!==34&&c!==44&&c!==92)A[c]=i++;
let busy=0;const queue=[],turn=async()=>{if(busy>=(PHONE?2:4))await new Promise(r=>queue.push(r));busy++},done=()=>{busy--;queue.shift()?.()};
const web=globalThis.fetch?.bind(globalThis),rest=()=>new Promise(r=>{const c=new MessageChannel;c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)}); // let the page breathe between two pieces of work
async function unwrap(file,place){ // place(part) says where the bytes of a part go: {buffer():Uint8Array, end()}
  await turn();try{const a=await web(new URL(file,ROOT).href);if(!a.ok)throw Error(file+' '+a.status);const read=a.body.getReader();let head=null,line=[],k=-1,at=0,to=null,part=null,acc=0,bits=0,low=-1;
    const next=()=>{part=head.parts[++k];if(part){at=0;to=place(part)}};
    for(;;){const{done:end,value:v}=await read.read();if(end)break;let i=0;
      if(!head){const n=v.indexOf(10);if(n<0){line.push(v);continue}line.push(v.subarray(0,n));const s=await new Blob(line).text();head=JSON.parse(s.slice(1).replace(/,\s*$/,''));line=null;i=n+1;next()}
      const N=v.length;while(part&&(i<N||bits>=8)){const b=to.buffer(),n=part.n,c0=at; // the inner loop knows nothing but numbers
        while(at<n){if(bits>=8){b[at++]=acc;acc>>>=8;bits-=8;continue}if(i>=N)break;const d=A[v[i++]];if(d===255)continue;if(low<0){low=d;continue}acc|=(low+d*91)<<bits;bits+=13;low=-1}
        globalThis.GOT=(globalThis.GOT||0)+at-c0;loaded.bytes+=at-c0;if(at>=n){await to.end();next()}else break}
      globalThis.onGot?.(globalThis.GOT)}
    if(part)throw Error(file+' ends too early');loaded.files++;return head}finally{done()}}
const LEAN=0x4e41454c,whole=async e=>{let out=null,at=0,head=null;const L=[];head=await unwrap(e.f,p=>plainTo(p,b=>L.push(b)));if(L.length===1)return L[0];head={parts:head.parts.map((p,i)=>({...p,n:L[i].length,z:0}))};const h=new TextEncoder().encode(JSON.stringify(head));out=new Uint8Array(8+h.length+L.reduce((a,b)=>a+b.length,0));const d=new DataView(out.buffer);d.setUint32(0,LEAN,true);d.setUint32(4,h.length,true);out.set(h,8);at=8+h.length;for(let i=0;i<L.length;i++){out.set(L[i],at);at+=L[i].length;L[i]=null}return out};
const plainTo=(part,take)=>{const b=new Uint8Array(part.n);return{buffer:()=>b,end:async()=>take(part.z?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):b)}};

// everyone may go on using fetch for the raw files of the game
if(PACK&&globalThis.window){let sfx=null;window.GOT=0;window.TOTAL=PACK.total[PHONE?'s':'b'];
  window.fetch=async(u,o)=>{const n=name(typeof u==='string'?u:u.url||String(u)),m=n.match(/^sfx\/(.+)\.mp3$/),e=entry(n);
    if(m&&PACK.sfx){sfx??=web(new URL(PACK.sfx.f,ROOT).href).then(r=>r.arrayBuffer());const p=PACK.sfx.at[m[1]];return p?new Response((await sfx).slice(p[0],p[0]+p[1])):new Response('',{status:404})}
    if(!e||e.webp)return web(u,o);if(o?.method==='HEAD')return new Response('');let b=await whole(e);if(e.glb&&!e.pics)b=await plainGlb(b);return new Response(b,{status:200,headers:{'content-length':String(b.length)}})}}

// ---- pictures: a small part of Basis Universal (tools/basis) turns them into what the card reads
let basis=null,idle=0;const need=()=>{clearTimeout(idle);return basis??=(async()=>{let w;await unwrap(PACK.basis,p=>plainTo(p,b=>{w=b}));const z=()=>0,{instance:{exports:X}}=await WebAssembly.instantiate(w,{wasi_snapshot_preview1:{fd_close:z,fd_seek:z,fd_write:z}});X._initialize();X.init();return X})()},put=()=>{clearTimeout(idle);idle=setTimeout(()=>{basis=null},4000);idle.unref?.()}; // four seconds after the last picture the unpacker and its memory go too
const ASTC={'4x4':[10,THREE.RGBA_ASTC_4x4_Format],'5x4':[28,THREE.RGBA_ASTC_5x4_Format],'5x5':[29,THREE.RGBA_ASTC_5x5_Format],'6x5':[30,THREE.RGBA_ASTC_6x5_Format],'6x6':[31,THREE.RGBA_ASTC_6x6_Format],'8x5':[32,THREE.RGBA_ASTC_8x5_Format],'8x6':[33,THREE.RGBA_ASTC_8x6_Format],'8x8':[36,THREE.RGBA_ASTC_8x8_Format]};
const WRAP={10497:THREE.RepeatWrapping,33071:THREE.ClampToEdgeWrapping,33648:THREE.MirroredRepeatWrapping};
function toCard(X,p,n,o){ // the packed picture lies in the memory of X at p
  const h=X.open_(p,n);if(!h)throw Error('picture '+(o.name||''));const I=k=>X.info(h,k),w=I(0),H=I(1),L=I(2),bl=I(3)+'x'+I(4),[f,format]=HAS.astc&&ASTC[bl]?ASTC[bl]:HAS.bc?[6,THREE.RGBA_BPTC_Format]:[13,THREE.RGBAFormat];
  const S=[],off=[];let sum=0;for(let l=0;l<L;l++){off.push(sum);S.push(X.size(h,l,f));sum+=S[l]+15&~15}const m=X.take(sum);for(let l=0;l<L;l++)if(!X.go(h,l,f,m+off[l],S[l],0,-1,-1))throw Error('picture '+(o.name||'')+' level '+l);X.close_(h);
  const view=(l,copy)=>{const v=new Uint8Array(X.memory.buffer,m+off[l],S[l]);return copy?v.slice():v},now=R&&!o.later,mips=S.map((_,l)=>({data:view(l,!now),width:Math.max(1,w>>l),height:Math.max(1,H>>l)}));
  const t=made(mips,w,H,format,f===13,o,S.reduce((a,b)=>a+b,0));X.give(m);return t}
// how a picture is looked at; then it goes to the card and script memory lets go of it
function set(t,o,small){t.name=o.name||'';t.generateMipmaps=false;t.flipY=false;t.magFilter=THREE.LinearFilter;t.minFilter=small?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
  t.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=o.aniso??8;t.wrapS=o.wrapS??o.wrap??THREE.ClampToEdgeWrapping;t.wrapT=o.wrapT??o.wrap??t.wrapS;if(o.set)o.set(t);t.needsUpdate=true}
function made(mips,w,H,format,plain,o,bytes){const t=plain?new THREE.DataTexture(mips[0].data,w,H,format):new THREE.CompressedTexture(mips,w,H,format);if(plain&&mips.length>1)t.mipmaps=mips;set(t,o,mips.length>1);t.userData.bytes=bytes;
  if(R&&!o.later){R.initTexture(t);for(const x of mips)x.data=null;if(plain)t.image={data:null,width:w,height:H}}
  loaded.pictures++;loaded.card+=bytes;return t}
// a picture that travelled as webp (press.js): decoded by the browser, pressed by the card. Cards that cannot do it get it plain, on a phone at most 512 points wide. Up to three at a time
let going=0,resting=0;const gate=[];
const imageTo=(part,o,take,fail,b=new Uint8Array(part.n))=>{return{buffer:()=>b,end:async()=>{if(going>=3)await new Promise(r=>gate.push(r));going++;const p=pressed(b,part,o).then(take,fail).finally(()=>{going--;gate.shift()?.();clearTimeout(resting);if(!going)resting=setTimeout(()=>{if(!going)P?.drop()},5000)});if(!fail)await p;await rest()}}};
async function pressed(b,part,o){const t0=performance.now(),blob=new Blob([b],{type:'image/webp'}),opt={premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:part.flip?'flipY':'from-image'};const i=await createImageBitmap(blob,opt).catch(()=>createImageBitmap(blob,{imageOrientation:opt.imageOrientation}));
  let t;const pair=!!part.pair;if(R&&!(part.alpha&&!HAS.bc)&&await press().ready()){const a=await P.go(i,{srgb:!!o.srgb,pair,levels:part.levels||0});i.close();t=made(a.mips,a.width,a.height,P.format,false,o,a.mips.reduce((s,m)=>s+m.data.length,0))}
  else{const k=Math.min(1,(PHONE?512:1024)/i.height),w=Math.round(i.width*k/(pair?2:1)),h=Math.round(i.height*k),c=document.createElement('canvas');c.width=w*(pair?2:1);c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,h);i.close();const d=g.getImageData(0,0,c.width,h).data,u=pair?new Uint8Array(w*h*4):new Uint8Array(d.buffer);
    if(pair)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y*w*2+x)*4,a=d[q]/127.5-1,e=d[q+w*4]/127.5-1,z=Math.sqrt(Math.max(0,1-a*a-e*e)),j=(y*w+x)*4;u[j]=d[q];u[j+1]=d[q+w*4];u[j+2]=(z+1)*127.5;u[j+3]=255}
    t=new THREE.DataTexture(u,w,h);set(t,o,true);t.generateMipmaps=true;t.userData.bytes=w*h*16/3;if(R&&!o.later){R.initTexture(t);t.image={data:null,width:w,height:h}}loaded.pictures++;loaded.card+=t.userData.bytes}
  loaded.ms+=performance.now()-t0;return t}
const pictureTo=(X,part,o,take)=>{const p=X.take(part.n);return{buffer:()=>new Uint8Array(X.memory.buffer,p,part.n),end:async()=>{const t0=performance.now();take(toCard(X,p,part.n,o));X.give(p);loaded.ms+=performance.now()-t0;put();await rest()}}};

const once=new Map; // the same picture is on the card only once
export function picture(url,o={}){const key=[name(url),o.srgb?1:0,o.wrap,o.wrapS,o.wrapT,o.key].join();if(!once.has(key)){const p=one(url,o);once.set(key,p);p.then(t=>t.addEventListener('dispose',()=>once.delete(key)),()=>once.delete(key))}return once.get(key)} // after dispose() ask for it again: its points are gone
async function one(url,o){const e=entry(url);
  if(e?.webp){await turn();try{const r=await web(new URL(e.f,ROOT).href);if(!r.ok)throw Error(e.f+' '+r.status);const b=new Uint8Array(await r.arrayBuffer());globalThis.GOT=(globalThis.GOT||0)+b.length;loaded.bytes+=b.length;loaded.files++;globalThis.onGot?.(globalThis.GOT);let t;await imageTo({...e.webp,n:0},{...o,name:name(url)},x=>{t=x},null,b).end();return t}finally{done()}}
  if(e){let X=null,t;if(!e.img)X=await need();await unwrap(e.f,p=>p.k==='img'?imageTo(p,{...o,name:name(url)},x=>{t=x}):pictureTo(X,p,{...o,name:name(url)},x=>{t=x}));return t}
  await turn();try{const t=await new THREE.TextureLoader().loadAsync(url);t.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=o.wrapS??o.wrap??THREE.ClampToEdgeWrapping;t.wrapT=o.wrapT??o.wrap??t.wrapS;t.anisotropy=o.aniso??8;
    const i=t.image,k=Math.min(1,(o.max||TEXMAX)/Math.max(i.width,i.height));if(k<1&&globalThis.document){const c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);t.image=c;t.needsUpdate=true}
    return t}finally{done()}}

// ---- models
const loader=()=>{const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);return l};
const bare=g=>{const p=g.parser;if(p){p.cache?.removeAll();for(const e of Object.values(p.extensions||{}))if(e?.body)e.body=null;p.associations?.clear();delete g.parser}return g}; // the loader itself keeps the whole file otherwise
export async function model(url){const e=entry(url);
  if(!e){const g=await loader().loadAsync(url);await shrink(g.scene);return bare(g)}
  return build(e.pics||0,place=>unwrap(e.f,place),e.ktx??e.pics)}
async function build(pics,feed,ktx=pics){
  const l=loader(),wait=new Map,need_=ktx?need():null,X=ktx?await need_:null;for(let i=0;i<pics;i++){let ok,no;const p=new Promise((a,b)=>{ok=a;no=b});p.catch(()=>{});wait.set(i,{p,ok,no})}
  l.register(parser=>({name:'LEAN_picture',loadTexture:i=>{const d=parser.json.textures[i];if(d.extras?.lean==null)return null;return wait.get(d.extras.lean).p.then(t=>{parser.associations.set(t,{textures:i});return t})}}));
  let g=null,k=0;try{await feed(part=>part.k==='net'?plainTo(part,b=>{g=l.parseAsync(b.buffer,'');g.catch(()=>{})}):(i=>{const o={name:part.name,srgb:part.srgb,wrapS:WRAP[part.wrap?.[0]]??THREE.RepeatWrapping,wrapT:WRAP[part.wrap?.[1]]??THREE.RepeatWrapping,later:part.later},ok=t=>wait.get(i).ok(t);return part.k==='img'?imageTo(part,o,ok,x=>wait.get(i).no(x)):pictureTo(X,part,o,ok)})(k++))}catch(x){for(const w of wait.values())w.no(x);throw x}
  const G=await g;await shrink(G.scene);return bare(G)}
// a file that was fetched as raw bytes, plain .glb or packed with its pictures ('LEAN', length, table, parts one after the other)
async function parse(buf,path=''){const b=new Uint8Array(buf),d=new DataView(buf);if(d.getUint32(0,true)!==LEAN)return bare(await loader().parseAsync(buf,path));const n=d.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(b.subarray(8,8+n)));let at=8+n;
  return build(head.parts.length-1,async place=>{for(const p of head.parts){const to=place(p);to.buffer().set(b.subarray(at,at+=p.n));await to.end()}},head.parts.some(p=>p.k==='pic'))}
export const gltf=()=>({loadAsync:model,parseAsync:parse});
// a packed .glb as the plain one, for a reader that goes through the bytes itself (men.js: clips)
async function plainGlb(b){const d=new DataView(b.buffer,b.byteOffset),n=d.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(b.subarray(20,20+n))),B=b.subarray(28+n),K='EXT_meshopt_compression';if(!J.extensionsUsed?.includes(K))return b;await MeshoptDecoder.ready;
  let s=0;const at=J.bufferViews.map(v=>{const a=s;s+=v.byteLength+3&~3;return a}),o=new Uint8Array(s);J.bufferViews.forEach((v,i)=>{const x=v.extensions?.[K];if(x){MeshoptDecoder.decodeGltfBuffer(o.subarray(at[i],at[i]+x.count*x.byteStride),x.count,x.byteStride,B.subarray(x.byteOffset,x.byteOffset+x.byteLength),x.mode,x.filter)}else o.set(B.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),at[i]);J.bufferViews[i]={buffer:0,byteOffset:at[i],byteLength:v.byteLength}});
  J.buffers=[{byteLength:s}];delete J.extensionsUsed;delete J.extensionsRequired;let j=new TextEncoder().encode(JSON.stringify(J));const p=j.length+3&~3,out=new Uint8Array(28+p+s).fill(32,20,20+p),v=new DataView(out.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);v.setUint32(12,p,true);v.setUint32(16,0x4e4f534a,true);out.set(j,20);v.setUint32(20+p,s,true);v.setUint32(24+p,0x4e4942,true);out.set(o,28+p);return out}

// ---- the sky that is seen: as a picture with 8 bits, times gain (nothing in it is brighter than gain, but for a few points)
export async function sky(url){const e=entry(url);if(!e)return null;const t=await picture(url,{srgb:true,wrapS:THREE.RepeatWrapping,wrapT:THREE.ClampToEdgeWrapping,aniso:1,set:t=>{t.mapping=THREE.EquirectangularReflectionMapping}});return{texture:t,gain:e.gain||1}}

// ---- nets leave script memory when they are on the card. Not for nets that somebody still reads or changes
export function letGo(root,keep=null){if(!R)return 0;let n=0;const seen=new Set,b=R.backend;root.traverse(o=>{if(!o.isMesh||keep?.(o))return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();
  for(const a of [...Object.values(g.attributes),g.index]){const c=a?.isInterleavedBufferAttribute?a.data:a;if(!c||seen.has(c)||!c.array?.length||c.usage===THREE.DynamicDrawUsage)continue;const d=b.has?.(c)?b.get(c):null;if(!(d?.buffer||d?.bufferGPU))continue;seen.add(c);n+=c.array.byteLength;c.array=new c.array.constructor(0)}});return n}

// ---- unpacked only: pictures wider or higher than max are made smaller, and the big original is let go
export async function shrink(root,max=TEXMAX){
  if(max>=1e9)return;const T=new Map;root.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k in m){const t=m[k];if(t?.isTexture&&t.image)T.set(t.image,[...(T.get(t.image)||[]),t])}});
  for(const[i,ts]of T){let w=i.width,h=i.height;if(!(Math.max(w,h)>max)||!(i instanceof ImageBitmap))continue;while(Math.max(w,h)>max){w>>=1;h>>=1}
    const b=await createImageBitmap(i,{resizeWidth:w,resizeHeight:h,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});const S=new Set(ts.map(t=>t.source));for(const s of S){s.data=b;s.needsUpdate=true}for(const t of ts)t.needsUpdate=true;i.close()}
}
