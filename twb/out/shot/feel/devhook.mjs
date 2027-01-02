// tries the files of out/shot/dev in the place of src/: node --import ./out/motion/build/hook.mjs --import ./out/shot/devhook.mjs tools/play-test.mjs
import {register} from 'node:module';register('data:text/javascript,'+encodeURIComponent(`
import fs from 'node:fs';const D=${JSON.stringify(new URL('./dev/',import.meta.url).href)},S=${JSON.stringify(new URL('../../../src/',import.meta.url).href)};
export async function resolve(s,c,n){if(c.parentURL?.startsWith(D)&&s.startsWith('./'))c={...c,parentURL:S+c.parentURL.slice(D.length)};const u=s.startsWith('.')&&c.parentURL?new URL(s,c.parentURL).href:null;if(u?.startsWith(S)){const f=D+u.slice(S.length);if(fs.existsSync(new URL(f)))return{url:f,shortCircuit:true}}return n(s,c)}`));
