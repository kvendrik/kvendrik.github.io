// Pictures travel as webp (a fifth of the size of anything a graphics card can read) and are pressed into the card's own small form (4x4 points in 16 bytes: ASTC on phones, BC7 on computers) by the card itself, while the game loads.
//   const P=new Press(r,'bc'|'astc');   await P.ready() -> does it work here? (presses a small test picture, draws it and compares)
//   await P.go(bitmap,{srgb,pair}) -> {mips:[{data,width,height}...],width,height}      pair: a grey picture twice as wide, left half x, right half y of a normal map; z is worked out
// How: one draw into a plain picture whose points are the bytes of the blocks (four points = one block), all smaller sizes below each other, read back once. Nothing unusual is asked of the card.
// A block here is two colours and, for each of its 16 points, how far it lies between them (BC7 mode 6: 16 steps; ASTC: 8 steps). The line between the two colours follows the colours of the block (principal axis, then one step of least squares).
import * as THREE from 'three/webgpu';
import {Fn,If,texture,uniform,screenCoordinate,uv,vec2,vec3,vec4,float,int,uint,select,max,min} from 'three/tsl';
const LEVELS=12;
export class Press{
  constructor(r,kind){this.r=r;this.kind=kind;this.M=new Map;this.flip=null}
  get format(){return this.kind==='bc'?THREE.RGBA_BPTC_Format:THREE.RGBA_ASTC_4x4_Format}
  ready(){return this.ok??=this.test().catch(e=>{console.warn('press: '+e.message);return false})}
  quad(srgb,pair){const key=(srgb?1:0)+(pair?2:0);if(this.M.has(key))return this.M.get(key);const bc=this.kind==='bc',dummy=new THREE.DataTexture(new Uint8Array(4),1,1);dummy.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;dummy.generateMipmaps=true;dummy.minFilter=THREE.LinearMipmapLinearFilter;dummy.magFilter=THREE.LinearFilter;dummy.needsUpdate=true;
    const src=texture(dummy),size=uniform(new THREE.Vector2(4,4)),rows=uniform(1),turn=uniform(0);
    const node=Fn(()=>{
      // which block of which size, and which quarter of it
      const X=uv().x.mul(size.x).floor().toVar(),Y0=uv().y.mul(rows).floor(),y=turn.greaterThan(.5).select(rows.sub(1).sub(Y0),Y0).toVar(),lv=float(0).toVar(),open=float(1).toVar();
      for(let k=0;k<LEVELS-1;k++){const h=max(size.y.div(2**k).floor(),1).add(3).div(4).floor();If(open.greaterThan(.5).and(y.greaterThanEqual(h)),()=>{y.subAssign(h);lv.addAssign(1)}).Else(()=>{open.assign(0)})}
      const scale=lv.exp2(),wh=max(size.div(scale).floor(),vec2(1)).toVar(),quarter=X.mod(4).toVar(),base=vec2(X.div(4).floor(),y).mul(4).toVar();
      const C=[];for(let i=0;i<16;i++){const q=min(base.add(vec2(i%4+.5,(i>>2)+.5)),wh.sub(.5)).div(wh);
        if(pair){const a=src.sample(vec2(q.x.mul(.5),q.y)).level(lv).r.mul(2).sub(1),b=src.sample(vec2(q.x.mul(.5).add(.5),q.y)).level(lv).r.mul(2).sub(1),z=float(1).sub(a.mul(a)).sub(b.mul(b)).max(0).sqrt(),n=vec3(a,b,z).normalize();C.push(vec4(n.mul(.5).add(.5),1).toVar())}
        else{const t=src.sample(q).level(lv);C.push((srgb?vec4(select(t.rgb.lessThanEqual(.0031308),t.rgb.mul(12.92),t.rgb.max(1e-6).pow(vec3(1/2.4)).mul(1.055).sub(.055)),t.a):t).toVar())}}
      const sum=C.reduce((a,b)=>a.add(b)),mean=sum.div(16).toVar(),D=C.map(c=>c.sub(mean).toVar());
      // the axis along which the colours of the block lie
      let ax=vec4(.577,.577,.577,bc?.2:0).toVar();for(let k=0;k<4;k++){let v=vec4(0).toVar();for(const d of D)v.addAssign(d.mul(d.dot(ax)));const l=v.length();ax.assign(select(l.greaterThan(1e-7),v.div(l.max(1e-7)),vec4(.577,.577,.577,0)))}
      If(ax.x.add(ax.y).add(ax.z).lessThan(0),()=>{ax.assign(ax.negate())});
      const lo=float(9).toVar(),hi=float(-9).toVar();for(const d of D){const t=d.dot(ax);lo.assign(min(lo,t));hi.assign(max(hi,t))}
      const a=mean.add(ax.mul(lo)).clamp(0,1).toVar(),b=mean.add(ax.mul(hi)).clamp(0,1).toVar(),steps=bc?15:7;
      const at=(c)=>{const d=b.sub(a);return c.sub(a).dot(d).div(d.dot(d).max(1e-9)).clamp(0,1).mul(steps).add(.5).floor()};
      // least squares: the two colours that fit best to these steps
      {const aa=float(0).toVar(),ab=float(0).toVar(),bb=float(0).toVar(),ca=vec4(0).toVar(),cb=vec4(0).toVar();for(const c of C){const w=at(c).div(steps).toVar(),u=float(1).sub(w).toVar();aa.addAssign(u.mul(u));ab.addAssign(u.mul(w));bb.addAssign(w.mul(w));ca.addAssign(c.mul(u));cb.addAssign(c.mul(w))}
        const det=aa.mul(bb).sub(ab.mul(ab)).toVar();If(det.greaterThan(.05),()=>{a.assign(ca.mul(bb).sub(cb.mul(ab)).div(det).clamp(0,1));b.assign(cb.mul(aa).sub(ca.mul(ab)).div(det).clamp(0,1))})}
      const U=Array.from({length:4},()=>uint(0).toVar()),put=(v,pos,bits)=>{ // v (uint, clean) at a place in the 128 bits
        const k=pos>>5,s=pos&31;U[k].bitOrAssign(s?v.shiftLeft(uint(s)):v);if(s+bits>32)U[k+1].bitOrAssign(v.shiftRight(uint(32-s)))},W=[];
      if(bc){const pa=uint(select(a.a.lessThan(.002),0,1)).toVar(),pb=uint(select(b.a.lessThan(.002),0,1)).toVar(),q7=(c,p)=>c.mul(255).sub(float(p)).mul(.5).add(.5).floor().clamp(0,127).toVar(),A=q7(a,pa),B=q7(b,pb);a.assign(A.mul(2).add(float(pa)).div(255));b.assign(B.mul(2).add(float(pb)).div(255));
        for(const c of C)W.push(at(c).toVar());const sw=W[0].greaterThan(7.5).toVar(),f=(x,y)=>uint(select(sw,y,x));
        put(uint(64),0,7);['x','y','z','w'].forEach((k,i)=>{put(f(A[k],B[k]),7+i*14,7);put(f(B[k],A[k]),14+i*14,7)});put(select(sw,pb,pa),63,1);put(select(sw,pa,pb),64,1);
        W.forEach((w,i)=>put(uint(select(sw,float(15).sub(w),w)),i?64+i*4:65,i?4:3))}
      else{const A=a.mul(255).add(.5).floor().toVar(),B=b.mul(255).add(.5).floor().toVar(),sw=B.x.add(B.y).add(B.z).lessThan(A.x.add(A.y).add(A.z)).toVar();a.assign(A.div(255));b.assign(B.div(255));const f=(x,y)=>uint(select(sw,y,x));
        for(const c of C)W.push(at(c).toVar());put(uint(0x53|8<<13),0,17);['x','y','z'].forEach((k,i)=>{put(f(A[k],B[k]),17+i*16,8);put(f(B[k],A[k]),25+i*16,8)});
        W.forEach((w,i)=>{const v=uint(select(sw,float(7).sub(w),w)).toVar(),r=v.bitAnd(uint(1)).shiftLeft(uint(2)).bitOr(v.bitAnd(uint(2))).bitOr(v.shiftRight(uint(2)).bitAnd(uint(1))).toVar();put(r,125-3*i,3)})}
      const u=uint(0).toVar();u.assign(select(quarter.lessThan(.5),U[0],select(quarter.lessThan(1.5),U[1],select(quarter.lessThan(2.5),U[2],U[3]))));
      const byte=s=>float(u.shiftRight(uint(s)).bitAnd(uint(255)));return vec4(byte(0),byte(8),byte(16),byte(24)).div(255)})();
    const m=new THREE.NodeMaterial();m.name='press '+this.kind+key;m.fragmentNode=node;m.depthTest=m.depthWrite=false;m.blending=THREE.NoBlending;const q=new THREE.QuadMesh(m);q.name=m.name;const o={q,src,size,rows,turn};this.M.set(key,o);return o}
  // draws one list of blocks and reads it back. image: anything a texture takes
  async go(image,{srgb=false,pair=false,data=null,levels=0}={}){const r=this.r,iw=image.width,h=image.height,w=pair?iw/2:iw;if(w%4||h%4)throw Error(w+' x '+h);if(this.flip===null)await this.way();
    const t=data?new THREE.DataTexture(data,iw,h):new THREE.Texture(image);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=false;t.premultiplyAlpha=false;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=1;t.needsUpdate=true;
    const L=Math.min(LEVELS,levels||1e9,Math.floor(Math.log2(Math.max(w,h)))+1),H=[];for(let l=0;l<L;l++)H.push(Math.ceil(Math.max(1,h>>l)/4));const R=H.reduce((a,b)=>a+b),o=this.quad(srgb,pair),rt=new THREE.RenderTarget(w,R,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,type:THREE.UnsignedByteType,format:THREE.RGBAFormat});rt.texture.colorSpace=THREE.NoColorSpace;
    // in stripes, each its own piece of work for the card: one big one could hold up everything else on a slow card, and a system that waits too long takes the card away
    const S=Math.ceil(w*R/5e5),n=Math.ceil(R/S);for(let y=0;y<R;y+=n){o.src.value=t;o.size.value.set(w,h);o.rows.value=R;o.turn.value=this.flip?1:0;rt.scissorTest=S>1;rt.scissor.set(0,y,w,Math.min(n,R-y));this.draw(rt,o.q,y===0);if(S>1)await this.rest()}
    const b=await this.read(rt,w,R);rt.dispose();t.dispose();
    const mips=[];let at=0;for(let l=0;l<L;l++){const mw=Math.max(1,w>>l),mh=Math.max(1,h>>l),bw=Math.ceil(mw/4)*16,d=new Uint8Array(bw*H[l]);for(let y=0;y<H[l];y++)d.set(b.subarray((at+y)*w*4,(at+y)*w*4+bw),y*bw);at+=H[l];mips.push({data:d,width:mw,height:mh})}
    return{mips,width:w,height:h}}
  async rest(){const d=this.r.backend.device;if(d)await d.queue.onSubmittedWorkDone();else await new Promise(f=>setTimeout(f,0))}
  draw(rt,q,clear=true){const r=this.r,old=r.getRenderTarget(),tm=r.toneMapping,ac=r.autoClear;r.autoClear=clear;r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(rt);q.render(r);r.setRenderTarget(old);r.toneMapping=tm;r.autoClear=ac}
  async read(rt,w,h){const b=await this.r.readRenderTargetPixelsAsync(rt,0,0,w,h),row=w*4;if(b.length===row*h)return b;const pad=Math.ceil(row/256)*256,o=new Uint8Array(row*h);for(let y=0;y<h;y++)o.set(b.subarray(y*pad,y*pad+row),y*row);return o}
  // is the first line that is read back the one with the smallest uv().y?
  async way(){const m=new THREE.NodeMaterial();m.fragmentNode=vec4(uv().y,0,0,1);m.depthTest=m.depthWrite=false;const q=new THREE.QuadMesh(m),rt=new THREE.RenderTarget(4,4,{depthBuffer:false,type:THREE.UnsignedByteType,format:THREE.RGBAFormat});rt.texture.colorSpace=THREE.NoColorSpace;this.draw(rt,q);const b=await this.read(rt,4,4);rt.dispose();m.dispose();if(b[0]===b[3*16])throw Error('no gradient');this.flip=b[0]>b[3*16]}
  // the whole way once with a small picture: is what one sees what went in?
  async test(){const n=16,src=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(x&3)*7+(y&3)*3,i=x>>2,j=y>>2;src.set([30+i*40+k,190-j*30+k,40+(i+j)*20+k,255],(y*n+x)*4)};const a=await this.go({width:n,height:n},{data:src}),t=new THREE.CompressedTexture(a.mips,n,n,this.format);t.colorSpace=THREE.NoColorSpace;t.minFilter=THREE.NearestFilter;t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.flipY=false;t.needsUpdate=true;
    const m=new THREE.NodeMaterial();m.fragmentNode=vec4(texture(t,this.flip?vec2(uv().x,uv().y.oneMinus()):uv()).level(0).rgb,1);m.depthTest=m.depthWrite=false;const rt=new THREE.RenderTarget(n,n,{depthBuffer:false,type:THREE.UnsignedByteType,format:THREE.RGBAFormat});rt.texture.colorSpace=THREE.NoColorSpace;this.draw(rt,new THREE.QuadMesh(m));const b=await this.read(rt,n,n);let worst=0,sum=0;for(let i=0;i<n*n*4;i++){const d=Math.abs(b[i]-src[i]);worst=Math.max(worst,d);sum+=d}
    rt.dispose();t.dispose();m.dispose();this.error=[worst,sum/(n*n*4)];if(worst>8)throw Error('does not work here ('+worst+')');return true}
  drop(){for(const o of this.M.values()){o.src.value.dispose?.();o.q.material.dispose()}this.M.clear()}
}
