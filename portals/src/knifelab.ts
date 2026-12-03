// Scratch lab (not shipped): the knife alone under the hall's lights, for tuning its material.
import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
// @ts-expect-error plain JS
import { createKnife } from "./ours/knife.js";
const w = window as any;
(async () => {
  const r = new THREE.WebGPURenderer({ antialias: true });
  await r.init();
  r.setSize(900, 600); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.1; r.shadowMap.enabled = true;
  document.body.appendChild(r.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0.08, 0.06, 0.05);
  const sun = new THREE.DirectionalLight("#ffb46e", 7.5); sun.position.set(1, 0.5, 0.22).multiplyScalar(3); sun.castShadow = true; sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.012;
  sun.shadow.mapSize.setScalar(1024); const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = sc.bottom = -0.4; sc.right = sc.top = 0.4; sc.near = 0.1; sc.far = 8;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight("#b49c84", "#8a6a50", 0.5));
  const bounce = new THREE.PointLight("#ffa860", 45, 16, 1.6); bounce.position.set(0, 2.8, -0.5); scene.add(bounce);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(0.32, 0.27, 0.22), roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const g = await new GLTFLoader().loadAsync("models/knife.gltf.json");
  const k = createKnife(THREE, g, TSL, w.__opts || {});
  scene.add(k.object);
  const cam = new THREE.PerspectiveCamera(40, 1.5, 0.01, 50);
  w.__lab = { THREE, r, scene, cam, k, sun, render: () => r.render(scene, cam) };
  w.__portalReady = true;
})();
