// pack.mjs in.glb out.glb : small numbers for normals, uv, colours, then meshopt. Places stay float, so that fall.js reads true metres.
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const R=createRequire('/tmp/twb/package.json'),I=n=>import(pathToFileURL(R.resolve(n)).href);
const {NodeIO}=await I('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression}=await I('@gltf-transform/extensions'),{quantize,reorder}=await I('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder}=await I('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);
await d.transform(reorder({encoder:MeshoptEncoder,target:'size'}),quantize({pattern:/^(NORMAL|TEXCOORD|COLOR)(_\d+)?$/,quantizeNormal:10,quantizeTexcoord:14,quantizeColor:8}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(process.argv[3],d);
