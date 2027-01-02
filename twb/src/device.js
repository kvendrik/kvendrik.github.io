// What this device can do and what happened to it the last time. One place for: page parameters, a memory that may be refused, the weight class ("level") of the picture, and the diary of a run,
// so that a page which was killed while it ran starts again lighter and at the last kept place.
//   level 0 computer, 1 phone, 2 light phone, 3 lightest. ?level=2 forces one. After a crash the next start is one level lighter; after three good runs it dares one level more again.
const inPage=typeof location!=='undefined';
// parameters come from ?a=b, and from #a=b when the page has started itself again (the part after # never leaves the browser)
export const params=new URLSearchParams(inPage?location.search:'');if(inPage)for(const[k,v]of new URLSearchParams(/=/.test(location.hash)?location.hash.slice(1):''))params.set(k,v);
const KEY='they-waved-back';let mem={};
// where storage is refused (a page inside a frame), the name of the window keeps it at least until the tab is closed: it survives a reload
const NAME=KEY+'=',named=()=>{try{return window.name.startsWith(NAME)?JSON.parse(window.name.slice(NAME.length)):null}catch{return null}};
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return named()||mem}},write=o=>{mem=o;const s=JSON.stringify(o);try{localStorage.setItem(KEY,s);return true}catch{try{if(!window.name||window.name.startsWith(NAME))window.name=NAME+s}catch{}return false}};
export const memory={get:k=>read()[k],set(k,v){const o=read();if(v===undefined)delete o[k];else o[k]=v;return write(o)},ok:()=>write(read()),clear:()=>write({})};
export const PHONE=params.has('touch')||!!globalThis.matchMedia?.('(pointer:coarse)').matches;
const LOWEST=3,base=PHONE?1:0,test=params.has('test');
// a run that was going on, in sight, and never said goodbye: the page was killed
const old=test?null:memory.get('run'),DAY=864e5;
export const lastRun=old&&Date.now()-old.seen<DAY?{...old,killed:!old.away&&!old.lost}:null;
let lv=memory.get('level');if(typeof lv!=='number'||test)lv=base;lv=Math.max(base,Math.min(LOWEST,lv));
if(lastRun?.killed){lv=Math.min(LOWEST,Math.max(lv,lastRun.level??lv)+1);memory.set('level',lv);memory.set('good',0);memory.set('killed',(memory.get('killed')||0)+1)}
lv=Math.min(LOWEST,Math.max(lv,+params.get('lv')||0));if(params.has('level'))lv=Math.max(0,Math.min(LOWEST,+params.get('level')||0)); // lv: from this page itself, level: by hand
export const level=lv;
// what a level means. dpr: points of the picture per point of the page at most, share: the smallest and largest part of that which is really drawn, first and scope: where it begins with the naked eye and through the scope (only its round picture is drawn, so it may be finer), samples: smooth edges by drawing them four times (computers),
// shade: contact shadow (points looked at, 0 = none; share of the picture), scopeShade: the same through the scope, glow: steps of the glow, shadow: size of the shadow picture
export const SET=[
  {name:'computer',dpr:1.5,share:[.6,1],first:1,scope:1,samples:4,shade:12,scopeShade:12,glow:5,shadow:2048,men:1},
  {name:'phone',dpr:2,share:[.5,1],first:.78,scope:.92,samples:0,shade:8,scopeShade:0,glow:4,shadow:1024,men:.5},
  {name:'light phone',dpr:1.5,share:[.5,1],first:.72,scope:.85,samples:0,shade:6,scopeShade:0,glow:3,shadow:1024,men:.5},
  {name:'lightest phone',dpr:1.25,share:[.5,1],first:.72,scope:.78,samples:0,shade:0,scopeShade:0,glow:0,shadow:512,men:.25}][level];
for(const k of ['samples','shade','scopeShade','glow','shadow'])if(params.has(k))SET[k]=+params.get(k);
SET.few=params.has('few')?params.get('few')!=='0':true; // one net for many parts, plain shapes for shadows, plain men for the naked eye (src/few.js)
globalThis.LEVEL=level;
// ---- the diary
let run=null,timer=0;const note=()=>{if(run&&!test)memory.set('run',run)};
export const diary={
  start(what){run={level,seen:Date.now(),stage:'load',place:null,...what};note();if(test||timer||!inPage)return;timer=setInterval(()=>{if(document.hidden)return;run.seen=Date.now();note()},5e3);
    // sent away by the person or by the phone: what happens to a page that nobody sees is not a crash
    const away=v=>{if(!run)return;run.away=v;run.seen=Date.now();note()};document.addEventListener('visibilitychange',()=>away(document.hidden));addEventListener('pagehide',()=>away(true));addEventListener('pageshow',()=>away(false));away(document.hidden)},
  at(place,more){if(!run)return;Object.assign(run,{place,seen:Date.now()},more);note()},
  get run(){return run},
  // the whole game went well on this level: remember it
  good(){if(test)return;const n=(memory.get('good')||0)+1;memory.set('good',n);if(n>=3&&level>base&&!params.has('level')){memory.set('level',level-1);memory.set('good',0)}},
  end(){run=null;clearInterval(timer);timer=0;if(!test)memory.set('run',undefined)}};
// start the page again at a kept place, lighter. Works without any memory, because everything it needs stands behind the #
export function again({place=null,lighter=true,why='',t=null}={}){if(test)return false;const lv=lighter?Math.min(LOWEST,level+1):level,tries=(+params.get('try')||0)+1;if(lighter){memory.set('level',lv);memory.set('good',0)}
  if(run){run.lost=true;run.away=false;run.seen=Date.now();run.why=why;if(place)run.place=place;note()}
  const h=new URLSearchParams;for(const k of ['meter','bot','gl','fx','touch','level'])if(params.has(k))h.set(k,params.get(k));h.set('lv',lv);h.set('try',tries);if(place)h.set('from',place);else if(t!==null)h.set('t',t);h.set('back',1);if(tries>=3)h.set('gl',1); /* three times lost: try the older way to draw */
  if(tries>6)return false;try{history.replaceState(null,'','#'+h)}catch{try{location.hash=h}catch{}}location.reload();return true}
