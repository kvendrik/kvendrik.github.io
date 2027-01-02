// pack.mjs in.glb out.glb : welds, 16-bit normals/uv, meshopt. Positions stay float so that no node transform changes.
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const R=createRequire('/tmp/twb/package.json'),I=n=>import(pathToFileURL(R.resolve(n)).href);
const {NodeIO}=await I('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression}=await I('@gltf-transform/extensions'),{quantize,reorder,dedup,resample}=await I('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder}=await I('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);
await d.transform(dedup(),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({pattern:/^(NORMAL|TEXCOORD|WEIGHTS|COLOR)(_\d+)?$/,quantizeNormal:9,quantizeTexcoord:14,quantizeColor:8,quantizeWeight:16}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
await io.write(process.argv[3],d);
