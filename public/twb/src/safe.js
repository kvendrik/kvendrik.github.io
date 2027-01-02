import{smoothstep as s}from"three/tsl";const p=(o,t,e)=>typeof o=="number"&&typeof t=="number"&&o>t?s(t,o,e).oneMinus():s(o,t,e);export{p as smoothstep};
