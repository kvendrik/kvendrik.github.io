// lets node run src/men.js without a browser: three from vendor/, addons too
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import path from 'node:path';
const V=path.resolve(import.meta.dirname,'../../../vendor/package'),M={'three':'build/three.webgpu.js','three/webgpu':'build/three.webgpu.js','three/tsl':'build/three.tsl.js'};
globalThis.self??=globalThis;
registerHooks({resolve(s,c,n){if(M[s])return{url:pathToFileURL(path.join(V,M[s])).href,shortCircuit:true,format:'module'};if(s.startsWith('three/addons/'))return{url:pathToFileURL(path.join(V,'examples/jsm',s.slice(13))).href,shortCircuit:true,format:'module'};const r=n(s,c);return r.url?.endsWith('.js')&&/\/(open|twb)\//.test(r.url)?{...r,format:'module'}:r}});
