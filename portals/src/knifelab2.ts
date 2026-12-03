// Scratch lab (not shipped): hands + knife under hall-like light, stepped by a minimal host loop.
import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
// @ts-expect-error plain JS
import { createHands } from "./ours/hands.js";
const w = window as any;
(async () => {
  const r = new THREE.WebGPURenderer({ antialias: true });
  await r.init();
  r.setSize(760, 680); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true;
  document.body.appendChild(r.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0.1, 0.08, 0.06);
  const sun = new THREE.DirectionalLight("#ffb46e", 5); sun.position.set(1, 0.5, 0.22).multiplyScalar(5);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight("#b49c84", "#8a6a50", 0.7));
  const bounce = new THREE.PointLight("#ffa860", 30, 16, 1.6); bounce.position.set(0, 2.8, -1.5); scene.add(bounce);
  const fm = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(0.3, 0.26, 0.21), roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), fm); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // floor grid for scale (10 cm)
  const grid = new THREE.GridHelper(4, 40, 0x553322, 0x553322); grid.position.y = 0.001; scene.add(grid);
  const L = new GLTFLoader();
  const [a, b, k] = await Promise.all([L.loadAsync("models/rigged_hand.gltf.json"), L.loadAsync("models/rigged_hand.gltf.json"), L.loadAsync("models/knife.gltf.json")]);
  const hands = createHands(THREE, { models: [a, b], TSL, layer: 0, knife: k });
  scene.add(hands.group); scene.add(hands.knife.object);
  hands.knife.place(new THREE.Vector3(0, 0, 0), -0.25);
  const cam = new THREE.PerspectiveCamera(70, 760 / 680, 0.05, 100);
  const base = { pos: new THREE.Vector3(0.05, 1.62, 0.8), yaw: 0, pitch: -0.7 };
  const ctx: any = { moveSpeed: 0, onGround: true, lookDelta: { x: 0, y: 0 }, holding: false, holdPoint: new THREE.Vector3(0, -0.12, -1.7), knife: undefined, pitch: 0 };
  const eul = new THREE.Euler(0, 0, 0, "YXZ");
  const frame = (dt: number) => {
    const f = new THREE.Vector3(-Math.sin(base.yaw), 0, -Math.cos(base.yaw));
    cam.position.copy(base.pos).addScaledVector(f, hands.cameraForwardOffset); cam.position.y += hands.cameraHeightOffset;
    eul.set(base.pitch + hands.cameraPitchOffset, base.yaw, 0, "YXZ"); cam.quaternion.setFromEuler(eul); cam.updateMatrixWorld();
    ctx.pitch = base.pitch;
    hands.update(dt, ctx);
    hands.group.position.copy(cam.position); hands.group.quaternion.copy(cam.quaternion); hands.group.updateMatrixWorld(true);
  };
  const step = (sec: number, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) frame(dt); };
  w.__lab = { THREE, r, scene, cam, hands, base, ctx, step, frame, render: () => { frame(0); r.render(scene, cam); } };
  w.__portalReady = true;
})();
