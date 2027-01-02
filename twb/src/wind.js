// The wind. One field for everything that moves in it: flag, coats, snow, smoke, ropes, canvas, sound. Plain numbers, no page; the same field for shaders is in wind-tsl.js.
// Gusts are fronts that travel over the land with the wind at GO metres a second: what is at the station now is at the ledge about four seconds later. A pure function of place and time.
export const AIR={at:null}; // the game sets AIR.at=(t)=>0..2: how strong the wind is, 2 = flag straight out, 1 = half down (src/play.js)
// the wind in three numbers, 1 = as made: how hard it blows on average, how much the fronts add, how restless it is. Only what you see and hear: the drift of the bullet follows the level in play.js. The Studio turns them while the game runs
export const BLOW={strength:1,gusts:1,unrest:1};
export const BLOWS={strength:[0,2,.01],gusts:[0,2,.01],unrest:[0,3,.01]}; // from, to, step
export const GO=13,TURN=.21,LOOP=128,N=1024;           // speed of the fronts; angle by which the wind comes towards him; seconds after which the fronts repeat; samples in the table
const CX=Math.cos(TURN),CZ=Math.sin(TURN);
const R=(n,k=0)=>{const s=Math.sin(n*127.1+k*311.7+13.7)*43758.5453;return s-Math.floor(s)};
// table: gust 0..1 (fast rise, slow and ragged fall) and eddy -1..1 (fine unrest), both repeat without a seam
export const table=(()=>{
  const G=new Float32Array(N),E=new Float32Array(N);
  // [arrives at the ledge, strength, rise, fall]: chosen for what is in the picture of the opening (WINDNEAR); the station gets the same front about 4.6 s earlier; after 128 s they repeat
  const fronts=[[.6,.5,.5,2.2],[5.2,.55,.5,2.2],[9.1,1,.55,2.8],[14.2,.5,.6,2.2],[18.9,.6,.45,1.8],[24,.7,.6,2.4],[30.6,1,.6,3],[37.2,.45,.5,2],[41,.5,.5,2.2],[45.9,1,.6,3.4],[52.6,.5,.5,2.4],[56.9,.9,.5,3],[64.3,.55,.6,2.4],[71.3,1,.6,3],[78,.5,.5,2.2],[83.2,.75,.5,2.6],[89.6,.5,.6,2.4],[95.6,.9,.6,3.2],[101.6,.55,.5,2.2],[108.9,.6,.5,2.4],[115.2,1,.45,3.2],[120.9,.9,.6,2.6],[125.5,.4,.5,2]].map(f=>[f[0]+.29,...f.slice(1)]);
  for(let k=0;k<N;k++){const q=k/N*LOOP;let g=0;for(const[t0,a,up,down]of fronts)for(const o of[0,-LOOP]){const d=q-t0-o;if(d>0&&d<22){const r=Math.min(1,d/up),s=r*r*(3-2*r);g=Math.max(g,a*s*Math.exp(-Math.pow(d/down,1.35)*.8)*(1-.22*Math.sin(d*3.1+t0)*Math.min(1,d)))}}G[k]=Math.min(1,g)}
  let m=0;for(let k=0;k<N;k++){let e=0;for(let h=3;h<150;h++)e+=Math.pow(h,-.83)*Math.cos(2*Math.PI*(h*k/N+R(h,7)))*(h<8?.5:1);E[k]=e;m=Math.max(m,Math.abs(e))}for(let k=0;k<N;k++)E[k]/=m;
  return{gust:G,eddy:E,fronts}})();
const read=(A,x)=>{x=((x%N)+N)%N;const i=Math.floor(x),f=x-i;return A[i]*(1-f)+A[(i+1)%N]*f};
// when the air that is here now was at the origin: the line of a front is not straight
export const phase=(x,z,t)=>t-(x*CX+z*CZ)/GO+.55*Math.sin(z*.061+x*.017)+.3*Math.sin(z*.17-x*.05+1.3);
export const gustAt=(x,z,t)=>BLOW.gusts*read(table.gust,phase(x,z,t)*N/LOOP);
export const gust=(p,t)=>gustAt(p.x??0,p.z??0,t);
// fine unrest -1..1; k chooses another, independent one
export const eddy=(p,t,k=0)=>BLOW.unrest*read(table.eddy,(phase(p.x??0,p.z??0,t)*(1+k*.13)+(p.y??0)*.35)*N/32+k*217);
// the mean speed, metres a second: 3.8 = flag half down, 9.2 = flag straight out
export const base=t=>{const L=AIR.at?AIR.at(t):null;return BLOW.strength*(L===null?6+3.2*Math.min(1,Math.max(0,(t-112)/5.5))/* the opening: it swells before the mission begins, as the sound does */:L<1?1.2+2.6*L:3.8+5.4*(L-1))};
// lee: things that break the wind. {x,z,r(half width),y(top),k(how much, 0..1)}; behind them (down the wind, up to 7 widths) it is weaker and swirls
export const LEE=[ // (PLACE) true places and sizes, measured on the nets: middle x, z, half width across the wind, top, share, ground beneath
  [-38.7,-283,9,-59.3,.55,-80],[-29.6,-265,4,-71.8,.35,-79.1],[-20,-292,7,-69.4,.5,-79.1],[-2.1,-299.5,5,-73.6,.6,-79.1],[8,-281,2.6,-74.7,.6,-79.1],[-44.8,-253.5,1.6,-74.2,.4,-78.2],[-56.8,-236.8,2.2,-78,.6,-80.4],[-66,-248.2,2.4,-75.4,.6,-79.4], // hall, house with the door, rear house, hut, snow cat, hanging car, wreck, rocks by the sign
  [-73.8,-260,1.3,-77.8,.6,-79.3],[-73,-257.4,1.3,-77.8,.6,-79.2],[-71.5,-267,1.3,-78.1,.6,-79.2],[-72,-253,1.3,-77.8,.6,-79],[-15,-263.8,.9,-78,.55,-79.1],[-11,-243,1.5,-77.8,.6,-79.1],[-10.5,-286.5,1.3,-77.7,.55,-79.1],[-20.5,-247.8,1.2,-77.8,.5,-79.1],[-17,-243.2,1.2,-77.8,.5,-79.1],[-13.5,-238.6,1.2,-77.8,.5,-79.1], // sandbags, crates, low wall of the terrace
  [5.9,-3.4,1.4,1.2,.6,.4],[6.4,.9,.8,2.3,.6,1.5],[-5,.45,.45,.75,.55,.33],[-5.4,-1.8,.3,.05,.5,-.15],[-3.2,-1,.3,.06,.5,-.17],[2.6,-3.9,.6,0,.4,-.3] // the rocks on his ledge
].map(([x,z,r,y,k,b])=>({x,z,r,y,k,b}));
const lee=(x,y,z)=>{let s=0;for(const b of LEE){const H=b.y-(b.b||0),Y=y-(b.b||0);/* heights over its own ground */if(Y>H*1.25)continue;const dx=x-b.x,dz=z-b.z,a=dx*CX+dz*CZ,c=-dx*CZ+dz*CX;if(a<-b.r||a>b.r*7||Math.abs(c)>b.r*1.5)continue;const k=b.k*(1-Math.max(0,a-b.r)/(b.r*6))*(1-Math.pow(Math.abs(c)/(b.r*1.5),3))*(Y>H?1-(Y/H-1)/.25:1);if(k>s)s=k}return s};
const put=(p,t,out,k,l)=>{const x=p.x??0,y=p.y??0,z=p.z??0,e=eddy(p,t),e2=eddy(p,t,1),a=.13*Math.sin(t*.23-x*.01)+.06*Math.sin(t*.61+z*.02)+e2*(.10+.7*l),v=k*(1-.75*l),X=CX*Math.cos(a)-CZ*Math.sin(a),Z=CZ*Math.cos(a)+CX*Math.sin(a);
  const o=v*X-l*k*.35*Math.max(0,e2),w=v*(.05*e+.05*e2)+l*k*.18*e;if(out.set)return out.set(o,w,v*Z);out.x=o;out.y=w;out.z=v*Z;return out};
// metres a second at a place (anything with x,y,z) and time
export function wind(p,t,out={x:0,y:0,z:0}){const e=eddy(p,t),l=lee(p.x??0,p.y??0,p.z??0);return put(p,t,out,base(t)*(.74+.78*gust(p,t)+.13*e),l)}
// the same, but steadier, as at the top of a pole: the flag is what the player reads the wind from, so gusts lift it by a little only
export function aloft(p,t,out={x:0,y:0,z:0}){const b=base(t),k=.05+.013*b;/* in a weak wind the same gust lifts a hanging cloth much more than a flying one */return put(p,t,out,b*(1.01-.3*k+k*gust(p,t)+.03*eddy(p,t)),0)}
// how hard the air presses (square of the speed), 1 = the mean of a strong wind: use it for cloth and ropes
export const press=(p,t)=>{const k=base(t)*(.74+.78*gust(p,t)+.13*eddy(p,t))/9.2;return k*k};
// a thing that hangs or bends and lags behind the wind: natural frequency f (swings a second), damping z (.05 loose sign .. .6 cloth), pushed by press(). Kept as a small simulation that starts again by itself when time jumps
export const lag=(p,{f=1,z=.2,k=0}={})=>{const w=2*Math.PI*f;let T=null,x=0,v=0;return t=>{let d=T===null?-1:t-T;if(d<0||d>.6){T=t-3;x=press(p,T);v=0;d=3}if(d===0)return x;const n=Math.max(1,Math.ceil(d/Math.min(.02,.25/f))),h=d/n;for(let i=0;i<n;i++){const s=T+h*(i+1),F=press(p,s)+k*eddy(p,s,2)*.4;v+=(w*w*(F-x)-2*z*w*v)*h;x+=v*h}T=t;return x}};
