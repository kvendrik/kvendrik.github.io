// smoothstep for the graphics card. Written with the larger number first it runs backwards; some browsers refuse such a shader, so it is turned round here.
import {smoothstep as S} from 'three/tsl';
export const smoothstep=(a,b,x)=>typeof a==='number'&&typeof b==='number'&&a>b?S(b,a,x).oneMinus():S(a,b,x);
