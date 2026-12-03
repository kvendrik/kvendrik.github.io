// The workshop's carving bench (ours): a small shrine of the cistern's dark sandstone ashlar with the four carved
// designs (carvings.ts) set into its walls, under a low raking sun and a brazier's warm light. While it is up, the rest
// of the scene is hidden (not unmounted, so the rooms are there again at once).
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three/webgpu";
import { abs, cameraViewMatrix, float, mix, normalize, normalWorldGeometry, positionWorld, select, smoothstep, texture, vec2, vec3, vec4 } from "three/tsl";
import { CARVINGS, carvedPanel, type CarvedPanel, type CarvingDesign, type CarvingStyle } from "./carvings";

/* eslint-disable @typescript-eslint/no-explicit-any -- TSL's node types do not model every operator. */

const ROOT = "assets/cistern";
const HALF = 5; // the shrine: 10 m square
const TALL = 4.6;
const DESIGNS: CarvingDesign[] = ["sun", "procession", "fret", "glyphs"];

// ---- shared state between the panel (buttons) and the bench (scene)
export type BenchLight = "both" | "sun" | "brazier";
export const bench = {
  light: "both" as BenchLight,
  // Line carving is the default; relief kept to compare.
  style: "line" as CarvingStyle,
  moss: { sun: 0, procession: 1, fret: 0, glyphs: 0 } as Record<CarvingDesign, number>,
  listeners: new Set<() => void>(),
  set(patch: Partial<{ light: BenchLight; style: CarvingStyle; moss: Record<CarvingDesign, number> }>) {
    Object.assign(bench, patch);
    bench.listeners.forEach((f) => f());
  }
};
function useBench() {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    bench.listeners.add(f);
    return () => void bench.listeners.delete(f);
  }, []);
  return bench;
}

// ---- where each design sits, which way it faces (n), its run along the wall (x), and how the sun rakes it
type Spot = { at: THREE.Vector3; n: THREE.Vector3; x: THREE.Vector3; yaw: number };
const SPOTS: Record<CarvingDesign, Spot> = {
  sun: { at: new THREE.Vector3(0, 2.4, -HALF), n: new THREE.Vector3(0, 0, 1), x: new THREE.Vector3(1, 0, 0), yaw: 0 },
  procession: { at: new THREE.Vector3(-HALF, 1.6, 0), n: new THREE.Vector3(1, 0, 0), x: new THREE.Vector3(0, 0, -1), yaw: Math.PI / 2 },
  fret: { at: new THREE.Vector3(0, 0.33, -HALF + 0.6), n: new THREE.Vector3(0, 0, 1), x: new THREE.Vector3(1, 0, 0), yaw: 0 },
  glyphs: { at: new THREE.Vector3(HALF, 1.8, 0), n: new THREE.Vector3(-1, 0, 0), x: new THREE.Vector3(0, 0, 1), yaw: -Math.PI / 2 }
};

// ---- the views: each design whole, and up close at a grazing angle
export type CarvingView = { id: string; label: string; note: string; position: [number, number, number]; target: [number, number, number]; fov: number; room: "carvings"; carving: CarvingDesign; close: boolean };
const v = (x: THREE.Vector3) => x.toArray() as [number, number, number];
const look = (d: CarvingDesign, back: number, side: number, up: number, tSide = 0, tUp = 0) => {
  const s = SPOTS[d];
  return {
    position: v(s.at.clone().addScaledVector(s.n, back).addScaledVector(s.x, side).add(new THREE.Vector3(0, up, 0))),
    target: v(s.at.clone().addScaledVector(s.x, tSide).add(new THREE.Vector3(0, tUp, 0)))
  };
};
export const CARVING_VIEWS: CarvingView[] = DESIGNS.flatMap((d) => {
  const whole = { sun: look(d, 4.6, 0.5, -0.65, 0, -0.1), procession: look(d, 3.2, -0.3, 0.0), fret: look(d, 2.0, 1.1, 0.95, -0.3), glyphs: look(d, 3.6, -0.6, -0.1) }[d];
  const close = { sun: look(d, 0.42, 1.0, -0.1, -0.35, -0.05), procession: look(d, 0.45, 1.25, -0.05, -0.2, -0.05), fret: look(d, 0.3, 1.0, 0.07, -0.3, 0), glyphs: look(d, 0.42, 1.1, 0.15, -0.3, 0) }[d];
  return [
    { id: `carve-${d}`, label: CARVINGS[d].label, note: CARVINGS[d].note.line, ...whole, fov: 55, room: "carvings" as const, carving: d, close: false },
    { id: `carve-${d}-close`, label: "Up close", note: CARVINGS[d].note.line, ...close, fov: 50, room: "carvings" as const, carving: d, close: true }
  ];
});

// ---- the shrine's own stone: the same scans read the same way as the panels (world space, 3 m a repeat)
function stoneMaterial(colour: THREE.Texture, normal: THREE.Texture, rough: THREE.Texture, tint: [number, number, number], scale = 3) {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const Nw = normalize(normalWorldGeometry) as any;
  const fx = abs(Nw.x).greaterThan(0.5) as any;
  const fy = abs(Nw.y).greaterThan(0.5) as any;
  const pw = positionWorld as any;
  const suv = select(fx, pw.zy, select(fy, pw.xz, pw.xy)).div(scale) as any;
  const U = select(fx, vec3(0, 0, 1), vec3(1, 0, 0)) as any;
  const V = select(fy, vec3(0, 0, 1), vec3(0, 1, 0)) as any;
  const sn = (texture(normal, suv) as any).xyz.mul(2).sub(1) as any;
  m.normalNode = normalize((cameraViewMatrix as any).mul(vec4(normalize(Nw.add(U.mul(sn.x).add(V.mul(sn.y)))), 0)).xyz) as any;
  const blotch = smoothstep(0.25, 0.75, (texture(colour, suv.mul(0.21).add(vec2(0.31, 0.17))) as any).g) as any;
  // grime splashed up the foot of every wall
  const foot = smoothstep(0.7, 0.0, pw.y).mul(select(fy, float(0), float(1))) as any;
  const scan = (texture(colour, suv) as any).rgb.mul(vec3(...tint)).mul(mix(float(0.84), float(1.05), blotch)) as any;
  m.colorNode = mix(scan, scan.mul(vec3(0.5, 0.47, 0.42)), foot.mul(0.6)) as any;
  m.roughnessNode = (texture(rough, suv) as any).r.mul(0.5).add(0.42) as any;
  return m;
}

function load(url: string, colour: boolean) {
  const t = new THREE.TextureLoader().load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}

export function CarvingBench({ design }: { design: CarvingDesign }) {
  const scene = useThree((s) => s.scene);
  const b = useBench();
  const parts = useMemo(() => {
    const group = new THREE.Group();
    group.name = "carving-bench";
    const tex = {
      wall: load(`${ROOT}/large_sandstone_blocks_diff_2k.jpg`, true),
      wallN: load(`${ROOT}/large_sandstone_blocks_nor_gl_2k.jpg`, false),
      wallR: load(`${ROOT}/large_sandstone_blocks_rough_2k.jpg`, false),
      pale: load(`${ROOT}/large_sandstone_blocks_01_diff_2k.jpg`, true),
      paleN: load(`${ROOT}/large_sandstone_blocks_01_nor_gl_2k.jpg`, false),
      paleR: load(`${ROOT}/large_sandstone_blocks_01_rough_2k.jpg`, false)
    };
    const stone = { colour: tex.wall, normal: tex.wallN, rough: tex.wallR };
    const pale = { colour: tex.pale, normal: tex.paleN, rough: tex.paleR };
    const wallMat = stoneMaterial(tex.wall, tex.wallN, tex.wallR, [0.92, 0.95, 0.93]);
    const paleMat = stoneMaterial(tex.pale, tex.paleN, tex.paleR, [0.8, 0.79, 0.74]);
    const geometries: THREE.BufferGeometry[] = [];
    const add = (g: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number], ry = 0, rx = 0) => {
      geometries.push(g);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(...at);
      mesh.rotation.set(rx, ry, 0);
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    // walls, floor, a ceiling (none of them casts: the sun comes in over them, as through an opening)
    add(new THREE.PlaneGeometry(HALF * 2, TALL), wallMat, [0, TALL / 2, -HALF]);
    add(new THREE.PlaneGeometry(HALF * 2, TALL), wallMat, [-HALF, TALL / 2, 0], Math.PI / 2);
    add(new THREE.PlaneGeometry(HALF * 2, TALL), wallMat, [HALF, TALL / 2, 0], -Math.PI / 2);
    add(new THREE.PlaneGeometry(HALF * 2, TALL), wallMat, [0, TALL / 2, HALF], Math.PI);
    add(new THREE.PlaneGeometry(HALF * 2, HALF * 2), paleMat, [0, 0, 0], 0, -Math.PI / 2);
    add(new THREE.PlaneGeometry(HALF * 2, HALF * 2), wallMat, [0, TALL, 0], 0, Math.PI / 2);
    // a ledge of pale stone under the disc, the frieze on its face
    const ledge = add(new THREE.BoxGeometry(4.4, 0.66, 0.6), paleMat, [0, 0.33, -HALF + 0.3]);
    ledge.castShadow = true;
    // the brazier: a stone bowl on the floor, embers in it
    const bowl = new THREE.LatheGeometry([new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.16, 0.0), new THREE.Vector2(0.12, 0.3), new THREE.Vector2(0.18, 0.42), new THREE.Vector2(0.3, 0.6), new THREE.Vector2(0.28, 0.62), new THREE.Vector2(0.0, 0.5)], 32);
    const brazier = new THREE.Group();
    const bowlMesh = new THREE.Mesh(bowl, paleMat);
    bowlMesh.castShadow = false;
    bowlMesh.receiveShadow = true;
    geometries.push(bowl);
    const coals = new THREE.CircleGeometry(0.2, 24);
    geometries.push(coals);
    const glow = new THREE.MeshBasicNodeMaterial();
    glow.colorNode = vec3(1.6, 0.42, 0.08);
    const coalMesh = new THREE.Mesh(coals, glow);
    coalMesh.rotation.x = -Math.PI / 2;
    coalMesh.position.y = 0.57;
    brazier.add(bowlMesh, coalMesh);
    group.add(brazier);

    const sun = new THREE.DirectionalLight("#ffcf96", 6);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    sun.shadow.bias = -0.0016;
    sun.shadow.normalBias = 0.025;
    sun.shadow.autoUpdate = false;
    const fire = new THREE.PointLight("#ff9a4c", 10, 9, 1.8);
    fire.castShadow = true;
    fire.shadow.mapSize.setScalar(1024);
    fire.shadow.bias = -0.002;
    fire.shadow.normalBias = 0.02;
    fire.shadow.autoUpdate = false;
    const fill = new THREE.HemisphereLight("#6f8c90", "#3a3226", 0.35);
    group.add(sun, sun.target, fire, fill);
    return { group, stone, pale, geometries, materials: [wallMat, paleMat, glow], textures: Object.values(tex), sun, fire, fill, brazier };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once a visit
  }, []);

  // everything else in the scene stood down while the bench is up
  useEffect(() => {
    scene.add(parts.group);
    const hidden = new Set<THREE.Object3D>();
    const hide = () => {
      for (const c of scene.children) if (c !== parts.group && c.visible && !(c as THREE.Camera).isCamera) (c.visible = false), hidden.add(c);
    };
    hide();
    const id = window.setInterval(hide, 250);
    (window as unknown as { __carvings: unknown }).__carvings = parts;
    return () => {
      window.clearInterval(id);
      hidden.forEach((c) => (c.visible = true));
      scene.remove(parts.group);
      parts.geometries.forEach((g) => g.dispose());
      parts.materials.forEach((m) => m.dispose());
      parts.textures.forEach((t) => t.dispose());
    };
  }, [scene, parts]);

  const state = useMemo(() => ({ frames: 0, key: "" }), []);
  // the carvings, in the style chosen (made again when it changes)
  const carvings = useRef<Record<CarvingDesign, CarvedPanel[]> | null>(null);
  useEffect(() => {
    const stone = parts.stone;
    const proud = 0.002;
    const byDesign = { sun: [], procession: [], fret: [], glyphs: [] } as Record<CarvingDesign, CarvedPanel[]>;
    const style = b.style;
    const place = (d: CarvingDesign, p: CarvedPanel, at: THREE.Vector3, yaw: number) => {
      p.mesh.position.copy(at);
      p.mesh.rotation.y = yaw;
      parts.group.add(p.mesh);
      byDesign[d].push(p);
    };
    const S = SPOTS;
    const at = (d: CarvingDesign) => S[d].at.clone().addScaledVector(S[d].n, proud);
    place("sun", carvedPanel({ design: "sun", style, stone, moss: b.moss.sun }), at("sun"), S.sun.yaw);
    place("procession", carvedPanel({ design: "procession", style, stone, moss: b.moss.procession }), at("procession"), S.procession.yaw);
    place("glyphs", carvedPanel({ design: "glyphs", style, stone, width: 3.6, height: 2.4, moss: b.moss.glyphs }), at("glyphs"), S.glyphs.yaw);
    // on the ledge: the ledge's own pale stone
    place("fret", carvedPanel({ design: "fret", style, stone: parts.pale, tint: [0.8, 0.79, 0.74], width: 4.4, height: 0.4, moss: b.moss.fret }), at("fret"), 0);
    // and the frieze along the tops of three walls
    for (const [p, yaw] of [
      [new THREE.Vector3(0, 4.05, -HALF + proud), 0],
      [new THREE.Vector3(-HALF + proud, 4.05, 0), Math.PI / 2],
      [new THREE.Vector3(HALF - proud, 4.05, 0), -Math.PI / 2]
    ] as [THREE.Vector3, number][])
      place("fret", carvedPanel({ design: "fret", style, stone, width: HALF * 2 - 0.01, height: 0.4, density: 110, moss: b.moss.fret }), p, yaw);
    carvings.current = byDesign;
    (window as unknown as { __carvingPanels: unknown }).__carvingPanels = byDesign;
    state.frames = 0;
    state.key = "";
    return () => {
      for (const d of DESIGNS)
        for (const p of byDesign[d]) {
          p.mesh.removeFromParent();
          p.dispose();
        }
      carvings.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moss is set live in the frame loop
  }, [parts, b.style]);

  // light the design in view: the sun low across its face from one side, the brazier on the floor off the other
  useEffect(() => {
    const s = SPOTS[design];
    const toSun = s.x.clone().multiplyScalar(-0.9).add(new THREE.Vector3(0, 0.36, 0)).addScaledVector(s.n, 0.2).normalize();
    const centre = s.at.clone();
    parts.sun.position.copy(centre).addScaledVector(toSun, 14);
    parts.sun.target.position.copy(centre);
    parts.sun.updateMatrixWorld();
    parts.sun.target.updateMatrixWorld();
    const cam = parts.sun.shadow.camera as THREE.OrthographicCamera;
    const reach = design === "glyphs" || design === "procession" ? 2.3 : design === "fret" ? 2.4 : 1.6;
    cam.left = cam.bottom = -reach;
    cam.right = cam.top = reach;
    cam.near = 4;
    cam.far = 26;
    cam.updateProjectionMatrix();
    const fireAt = s.at.clone().addScaledVector(s.n, design === "fret" ? 1.3 : 1.15).addScaledVector(s.x, design === "fret" ? 2.9 : 1.25);
    fireAt.y = 0;
    if (design === "fret") fireAt.z = Math.max(fireAt.z, -HALF + 1.4);
    parts.brazier.position.copy(fireAt);
    parts.fire.position.copy(fireAt).add(new THREE.Vector3(0, 1.15, 0));
    state.frames = 0;
  }, [design, parts, state]);

  useFrame(() => {
    const key = `${b.light}|${DESIGNS.map((d) => b.moss[d]).join(",")}`;
    if (key !== state.key && carvings.current) {
      state.key = key;
      for (const d of DESIGNS) for (const p of carvings.current?.[d] ?? []) p.uniforms.moss.value = b.moss[d];
    }
    const t = performance.now() / 1000;
    const flicker = 0.8 + 0.12 * Math.sin(t * 2.1) + 0.05 * Math.sin(t * 7.3 + 1.3) + 0.03 * Math.sin(t * 13.1 + 0.4);
    parts.sun.intensity = b.light === "brazier" ? 0 : 8;
    parts.fire.intensity = b.light === "sun" ? 0 : 10 * flicker;
    parts.brazier.visible = b.light !== "sun";
    parts.fill.intensity = b.light === "brazier" ? 0.08 : 0.2;
    // the shadows: drawn again for a while after a change (the maps arrive late and move the surface), then now and then
    state.frames++;
    if ((state.frames < 200 && state.frames % 8 === 1) || state.frames % 60 === 0) {
      parts.sun.shadow.needsUpdate = true;
      parts.fire.shadow.needsUpdate = true;
    }
  });
  return null;
}

// ---- the workshop's section: its contents (the workshop wraps them in its own <Section>)
export const CARVINGS_TITLE = "Carvings (for the cistern)";
export function CarvingsSection({ view, setView }: { view: { id: string }; setView: (v: CarvingView) => void }) {
  const b = useBench();
  const current = CARVING_VIEWS.find((x) => x.id === view.id);
  const design = current?.carving;
  return (
    <>
      <div className="ws-chips">
        {CARVING_VIEWS.filter((x) => !x.close).map((x) => (
          <button key={x.id} aria-pressed={design === x.carving} onClick={() => setView(x)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="ws-chips" style={{ marginTop: 8 }}>
        {(
          [
            ["line", "Line carving"],
            ["relief", "Relief"]
          ] as [CarvingStyle, string][]
        ).map(([k, label]) => (
          <button key={k} aria-pressed={b.style === k} onClick={() => bench.set({ style: k })}>
            {label}
          </button>
        ))}
      </div>
      <div className="ws-row" style={{ marginTop: 8 }}>
        <button
          aria-pressed={!!current?.close}
          disabled={!design}
          onClick={() => {
            if (!design) return;
            const next = CARVING_VIEWS.find((x) => x.carving === design && x.close === !current?.close);
            if (next) setView(next);
          }}
        >
          Up close, grazing
        </button>
        <button
          aria-pressed={!!design && b.moss[design] > 0}
          disabled={!design}
          onClick={() => design && bench.set({ moss: { ...b.moss, [design]: b.moss[design] > 0 ? 0 : 1 } })}
        >
          Moss
        </button>
      </div>
      <div className="ws-chips" style={{ marginTop: 8 }}>
        {(
          [
            ["both", "Sun and brazier"],
            ["sun", "Sun only"],
            ["brazier", "Brazier only"]
          ] as [BenchLight, string][]
        ).map(([k, label]) => (
          <button key={k} aria-pressed={b.light === k} disabled={!design} onClick={() => bench.set({ light: k })}>
            {label}
          </button>
        ))}
      </div>
      <p className="ws-note">{design ? CARVINGS[design].note[b.style] : "Four carvings, drawn from code after Maya and Mexica carving, cut into the cistern's own sandstone: as lines incised in the wall (the default) or in relief. Pick one to see it under a low raking sun and a brazier."}</p>
      <p className="ws-note">Our designs (CC0), after the Sun Stone, Yaxchilan's lintels and Mitla's frets; the stone is Poly Haven's large_sandstone_blocks (CC0). For the level: carvedPanel() in src/ours/carvings.ts.</p>
    </>
  );
}
