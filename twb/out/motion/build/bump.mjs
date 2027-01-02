import {map} from './scene.mjs';
const [cx,cz]=process.argv.slice(2).map(Number);for(let z=cz-.7;z<=cz+.71;z+=.1)console.log(z.toFixed(2),Array.from({length:17},(_,i)=>{const x=cx-.8+i*.1;return ((map.boot(x,z)+61)*100).toFixed(0).padStart(4)}).join(' '));
