// dump.mjs in.glb out.glb : undoes meshopt and quantising, so that python can read a packed file
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const R=createRequire('/tmp/twb/package.json'),I=n=>import(pathToFileURL(R.resolve(n)).href);
const {NodeIO,VertexLayout}=await I('@gltf-transform/core'),{ALL_EXTENSIONS}=await I('@gltf-transform/extensions'),{dequantize}=await I('@gltf-transform/functions'),{MeshoptDecoder}=await I('meshoptimizer');await MeshoptDecoder.ready;
const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});const d=await io.read(process.argv[2]);await d.transform(dequantize());for(const e of d.getRoot().listExtensionsUsed())if(e.extensionName==='EXT_meshopt_compression'||e.extensionName==='KHR_mesh_quantization')e.dispose();await io.write(process.argv[3],d);
