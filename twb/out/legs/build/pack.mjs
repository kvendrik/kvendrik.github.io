// quantise and compress: node pack.mjs in.glb out.glb
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs';
const T='/tmp/twb/out/legs/tmp/npm/',imp=async n=>import(pathToFileURL(createRequire(T).resolve(n)).href);
const {NodeIO}=await imp('@gltf-transform/core'),{ALL_EXTENSIONS}=await imp('@gltf-transform/extensions'),{meshopt,weld}=await imp('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder}=await imp('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeTexcoord:14,quantizeNormal:8}));await io.write(process.argv[3],d);
console.log(process.argv[3],(fs.statSync(process.argv[3]).size/1e6).toFixed(2)+' MB',d.getRoot().listNodes().map(n=>n.getName()).join(' '));
