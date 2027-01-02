import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const R=createRequire(import.meta.url),I=n=>import(pathToFileURL(R.resolve(n)).href);
export const core=await I('@gltf-transform/core'),ext=await I('@gltf-transform/extensions'),fn=await I('@gltf-transform/functions'),{MeshoptDecoder,MeshoptEncoder}=await I('meshoptimizer');export const sharp=(await I('sharp')).default;
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
export const io=new core.NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
