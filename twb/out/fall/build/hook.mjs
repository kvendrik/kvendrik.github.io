// lets node find three.js where the browser finds it
import {registerHooks} from 'node:module';
const V=new URL('../../../vendor/package/',import.meta.url).href;
registerHooks({resolve(s,c,n){if(s==='three'||s==='three/webgpu')return{url:V+'build/three.webgpu.js',shortCircuit:true,format:'module'};if(s==='three/tsl')return{url:V+'build/three.tsl.js',shortCircuit:true,format:'module'};if(s.startsWith('three/addons/'))return{url:V+'examples/jsm/'+s.slice(13),shortCircuit:true,format:'module'};return n(s,c)}});
globalThis.self??=globalThis;
