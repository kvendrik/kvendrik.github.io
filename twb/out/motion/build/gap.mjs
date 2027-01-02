// where can the snow vehicle get out: heights and obstacles round it. node gap.mjs
import {P,map} from './scene.mjs';const c=P.points.cat;
for(let z=c.z-24;z<=c.z+4;z+=1){let r='';for(let x=c.x-16;x<=c.x+14;x+=.75){const f=map.floor(x,z),t=map.top(x,z);r+=t-f>1.2?'#':t-f>.4?'+':f<P.points.terrace.y-1.5?'~':f<P.points.terrace.y-.5?'-':f>P.points.terrace.y+.5?'^':'.'}console.log(z.toFixed(0).padStart(5),r)}console.log('x from',(c.x-16).toFixed(1),'step .75');
