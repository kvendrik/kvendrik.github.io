import {C} from './scene.mjs';for(const k in C.clips){const c=C.clips[k];console.log(k,c.dur.toFixed(2),JSON.stringify({...c.ex,table:undefined,contacts:undefined}).slice(0,170))}
