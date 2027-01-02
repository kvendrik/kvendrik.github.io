// The wind of wind.js for shaders: the same fronts at the same moment, read from the same table.
// import {windNodes,tickWind} from './wind-tsl.js'; const W=windNodes(); W.gust(P) 0..1, W.eddy(P,k) -1..1, W.speed(P) metres a second, W.press(P) 0..~2.6 (1 = mean of a strong wind); P = place in the world (vec3 node). tickWind(t) once for every picture (ledge.js does it)
import * as THREE from 'three/webgpu';
import {texture,uniform,vec2,vec3,float,sin} from 'three/tsl';
import {table,N,LOOP,GO,TURN,base,BLOW} from './wind.js';
let W=null;
export function windNodes(){if(W)return W;
  const d=new Uint8Array(N*4);for(let i=0;i<N;i++){d[i*4]=Math.round(table.gust[i]*255);d[i*4+1]=Math.round((table.eddy[i]*.5+.5)*255);d[i*4+3]=255}
  const T=new THREE.DataTexture(d,N,1);T.wrapS=THREE.RepeatWrapping;T.minFilter=T.magFilter=THREE.LinearFilter;T.generateMipmaps=false;T.needsUpdate=true;T.name='wind';
  const u={t:uniform(0),t2:uniform(0),base:uniform(6),time:uniform(0),gusts:uniform(1),unrest:uniform(1)},cx=Math.cos(TURN),cz=Math.sin(TURN),half=.5/N;
  const late=P=>P.x.mul(-cx/GO).add(P.z.mul(-cz/GO)).add(sin(P.z.mul(.061).add(P.x.mul(.017))).mul(.55)).add(sin(P.z.mul(.17).sub(P.x.mul(.05)).add(1.3)).mul(.3)); // phase without t
  const at=x=>texture(T,vec2(x.add(half),.5)).level(0);
  W={u,dir:vec3(cx,0,cz),late,gust:P=>at(u.t.add(late(P)).div(LOOP)).r.mul(u.gusts),
    eddy:(P,k=0)=>at(u.t2.add(late(P)).mul(1+k*.13).add(P.y.mul(.35)).div(32).add(k*217/N)).g.mul(2).sub(1).mul(u.unrest)}; // for k>0 not the very same as eddy(p,t,k), only alike
  W.speed=P=>u.base.mul(W.gust(P).mul(.78).add(.74).add(W.eddy(P).mul(.13)));W.press=P=>{const s=W.speed(P).div(9.2);return s.mul(s)};return W}
export function tickWind(t){if(!W)return;W.u.time.value=t;W.u.t.value=t%LOOP;W.u.t2.value=t%(32*100);W.u.base.value=base(t);W.u.gusts.value=BLOW.gusts;W.u.unrest.value=BLOW.unrest}
