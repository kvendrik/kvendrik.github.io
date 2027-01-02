// simplify.mjs in.json : {P:[...],N,U,F,n,err} -> prints the new index list (vertices stay the same). Edges and texture seams are kept
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs';
const R=createRequire('/tmp/twb/package.json');const {MeshoptSimplifier:S}=await import(pathToFileURL(R.resolve('meshoptimizer')).href);await S.ready;S.useExperimentalFeatures=true;
const j=JSON.parse(fs.readFileSync(process.argv[2])),P=new Float32Array(j.P),F=new Uint32Array(j.F),nv=P.length/3,A=new Float32Array(nv*5);for(let i=0;i<nv;i++){for(let k=0;k<3;k++)A[i*5+k]=j.N[i*3+k];A[i*5+3]=j.U[i*2];A[i*5+4]=j.U[i*2+1]}
const w=j.w||[.35,.35,.35,.6,.6];const [o,e]=S.simplifyWithAttributes(F,P,3,A,5,w,null,j.n*3,j.err||.05,j.flags||[]);console.log(JSON.stringify({F:Array.from(o),e}));
