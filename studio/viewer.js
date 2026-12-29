import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function release(root) {
  const materials = new Set();
  root.traverse((node) => {
    node.geometry?.dispose();
    if (node.material) [node.material].flat().forEach((m) => materials.add(m));
    node.skeleton?.dispose();
  });
  for (const material of materials) {
    for (const map of Object.values(material)) {
      if (!map?.isTexture) continue;
      map.source.data?.close?.();
      map.dispose();
    }
    material.dispose();
  }
}

export async function inspect(canvas, asset, signal) {
  const response = await fetch(asset.src, { signal });
  if (!response.ok) throw Error('Model unavailable (' + response.status + ')');
  const bytes = await response.arrayBuffer();
  const loader = new GLTFLoader();
  const { scene: model, animations } = await loader.parseAsync(
    bytes,
    new URL('.', response.url).href,
  );
  signal.addEventListener('abort', () => release(model), { once: true });
  if (signal.aborted) {
    release(model);
    return;
  }

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.01, 120);
  const orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = 0.45;
  orbit.maxDistance = 14;
  // During a pinch OrbitControls already pans with the midpoint. Projecting
  // zoom onto a moving touch point as well can fling the subject off screen.
  orbit.zoomToCursor = true;
  canvas.addEventListener('pointerdown', (event) => {
    const touch = event.pointerType === 'touch';
    orbit.zoomToCursor = !touch;
    // The longest model dimension is normalized to two units. Keep the
    // pinch's incidental pan near the model, while still allowing detail work.
    orbit.maxTargetRadius = touch ? 0.65 : Infinity;
    orbit.panSpeed = touch ? 0.4 : 1;
  }, { capture: true, signal });
  canvas.addEventListener('wheel', () => { orbit.zoomToCursor = true; }, { capture: true, passive: true, signal });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;
  const key = new T.DirectionalLight(0xffead1, 3.2);
  key.position.set(-3, 5, 3);
  const rim = new T.DirectionalLight(0xfff6eb, 4);
  rim.position.set(1, 3, -4);
  scene.add(key, rim);

  // Keep the glTF hierarchy untouched so authored animation tracks stay in local space.
  const turn = new T.Group(),
    oriented = new T.Group();
  oriented.add(model);
  if (asset.rotation) oriented.rotation.fromArray(asset.rotation);
  const box = new T.Box3().setFromObject(oriented, true);
  const size = box.getSize(new T.Vector3());
  const scale = 2 / (Math.max(size.x, size.y, size.z) || 1);
  oriented.scale.setScalar(scale);
  oriented.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);
  turn.add(oriented);
  scene.add(turn);
  size.multiplyScalar(scale);
  const floor = new T.Group();
  floor.position.y = -size.y / 2 - 0.005;
  const grid = new T.GridHelper(16, 64, 0x918a7f, 0x918a7f);
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  grid.material.depthWrite = false;
  floor.add(grid);
  const shade = document.createElement('canvas');
  shade.width = shade.height = 128;
  const ctx = shade.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#000b');
  gradient.addColorStop(1, '#0000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(Math.max(size.x, 0.6) * 1.7, Math.max(size.z, 0.55) * 1.8, 1);
  turn.add(shadow);
  shadow.position.y = floor.position.y;
  scene.add(floor);

  let triangles = 0;
  model.traverse((o) => {
    if (o.isMesh) triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
  });
  // Approximate uncompressed RGBA residency. Maps shared by meshes count once.
  const textures = new Map();
  model.traverse((node) => {
    if (!node.material) return;
    for (const mat of [node.material].flat()) {
      for (const tex of Object.values(mat)) {
        const image = tex?.isTexture && tex.image;
        if (!image?.width) continue;
        textures.set(tex.source, image.width * image.height * 4 * (tex.generateMipmaps ? 4 / 3 : 1));
      }
    }
  });
  const stats = {
    triangles: Math.round(triangles), textures: textures.size,
    textureBytes: Math.round([...textures.values()].reduce((sum, size) => sum + size, 0)),
    drawCalls: 0, renderMs: 0,
  };
  const draw = () => {
    const start = performance.now();
    renderer.render(scene, camera);
    stats.drawCalls = renderer.info.render.calls;
    stats.renderMs = performance.now() - start;
  };
  const fitDistance = () => Math.min(orbit.maxDistance,
    Math.max(size.y, Math.hypot(size.x, size.z) / camera.aspect, 1.6) * 2.45);
  function reset() {
    const [yaw, pitch] = asset.view ?? [25, 12];
    const radius = fitDistance();
    orbit.target.set(0, 0, 0);
    camera.position.setFromSphericalCoords(
      radius,
      T.MathUtils.degToRad(90 - pitch),
      T.MathUtils.degToRad(yaw),
    );
    orbit.update();
    draw();
  }
  let framed = false;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const previous = fitDistance();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!framed) {
      framed = true;
      return reset();
    }
    // Preserve the inspected angle and relative zoom through rotation and focus.
    camera.position.sub(orbit.target).multiplyScalar(fitDistance() / previous).add(orbit.target);
    orbit.update();
    draw();
  }
  orbit.addEventListener('change', draw);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const mixer = new T.AnimationMixer(model);
  const tracks = [{ label: 'Turntable', duration: 12 }];
  animations.forEach((clip, index) => {
    const actions = asset.actions?.filter((a) => a.clip === clip.name) ?? [];
    for (const action of actions.length
      ? actions
      : [{ label: clip.name || 'Clip ' + (index + 1) }]) {
      tracks.push({ ...action, clip, duration: clip.duration });
    }
  });
  let active;
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      orbit.dispose();
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      turn.remove(oriented);
      release(scene);
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    { once: true },
  );
  return {
    tracks,
    triangles, stats, canvas, draw,
    lock(on) { orbit.enabled = !on; },
    viewpoint() { return [...camera.position.toArray(), ...orbit.target.toArray()]; },
    restore(values) {
      if (!Array.isArray(values) || values.length !== 6 || !values.every(Number.isFinite)) return;
      camera.position.fromArray(values);
      orbit.target.fromArray(values, 3);
      orbit.update();
      draw();
    },
    reset,
    grid(on) {
      floor.visible = on;
      draw();
    },
    wire(on) {
      model.traverse((o) => {
        if (o.isMesh)
          [o.material].flat().forEach((m) => {
            m.wireframe = on;
          });
      });
      draw();
    },
    seek(track, time) {
      if (active !== track) {
        mixer.stopAllAction();
        turn.rotation.y = 0;
        active = track;
        if (track.clip) {
          const action = mixer.clipAction(track.clip);
          action.setLoop(T.LoopOnce, 1);
          action.clampWhenFinished = true;
          action.play();
        }
      }
      if (track.clip) {
        mixer.clipAction(track.clip).paused = false;
        mixer.setTime(time);
      } else turn.rotation.y = (2 * Math.PI * time) / track.duration;
      draw();
    },
  };
}
