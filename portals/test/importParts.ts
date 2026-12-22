// tools/importModel.mjs reads only the download: a .gltf (or a .glb's JSON) naming a part outside its folder ("../",
// an absolute path, another scheme) or through a symbolic link is refused before glTF Transform reads anything
// (tools/modellib.mjs partsProblem); an archive is unpacked without symbolic links (Python's zipfile). The tool: MODELS-SKILL.md §10.
// Build: npx esbuild test/importParts.ts --bundle --platform=node --format=cjs --outfile=test/importParts.cjs && node test/importParts.cjs
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync } from "child_process";
import { pathToFileURL } from "url";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const TOOLS = path.resolve(__dirname, "..", "..", "tools");

(async () => {
  const { partsProblem, linksIn } = await import(pathToFileURL(path.join(TOOLS, "modellib.mjs")).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "portals-parts-"));
  const dl = path.join(tmp, "dl");
  fs.mkdirSync(path.join(dl, "textures"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "secret.txt"), "not yours");
  fs.writeFileSync(path.join(dl, "scene.bin"), Buffer.alloc(12));
  fs.writeFileSync(path.join(dl, "textures", "a b.png"), Buffer.alloc(8));
  const gltf = (name: string, buffers: string[], images: string[] = []) => {
    const f = path.join(dl, name);
    fs.writeFileSync(f, JSON.stringify({ asset: { version: "2.0" }, buffers: buffers.map((uri) => ({ uri, byteLength: 12 })), images: images.map((uri) => ({ uri })) }));
    return f;
  };
  check(partsProblem(gltf("ok.gltf", ["scene.bin", "data:application/octet-stream;base64,AAAA"], ["textures/a%20b.png"]), dl) === null, "parts inside the folder (and data: URIs) pass");
  check(/outside/.test(partsProblem(gltf("up.gltf", ["../secret.txt"]), dl) ?? ""), "a buffer at ../ is refused");
  check(/outside/.test(partsProblem(gltf("up2.gltf", ["scene.bin"], ["textures/..%2F..%2Fsecret.txt"]), dl) ?? ""), "an image escaping through an encoded ../ is refused");
  check(/not in the download/.test(partsProblem(gltf("abs.gltf", [path.join(tmp, "secret.txt")]), dl) ?? ""), "an absolute path is refused");
  check(/not in the download/.test(partsProblem(gltf("file.gltf", ["file:///etc/hostname"]), dl) ?? ""), "another scheme is refused");
  fs.symlinkSync(path.join(tmp, "secret.txt"), path.join(dl, "link.bin"));
  check(/symbolic link/.test(partsProblem(gltf("link.gltf", ["link.bin"]), dl) ?? ""), "a part that is a symbolic link is refused");
  check(linksIn(dl).length === 1, "an archive's symbolic links are found");
  // a .glb's JSON chunk
  const j = Buffer.from(JSON.stringify({ asset: { version: "2.0" }, buffers: [{ uri: "../secret.txt", byteLength: 9 }] }).padEnd(80, " "));
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0), head.writeUInt32LE(2, 4), head.writeUInt32LE(20 + j.length, 8), head.writeUInt32LE(j.length, 12), head.writeUInt32LE(0x4e4f534a, 16);
  fs.writeFileSync(path.join(dl, "m.glb"), Buffer.concat([head, j]));
  check(/outside/.test(partsProblem(path.join(dl, "m.glb"), dl) ?? ""), "a .glb naming ../ is refused");
  // the tool itself refuses before reading (--file, --dry: nothing in the project changes)
  let out = "";
  const tt = path.join(tmp, "tt"); // (the tool's own scratch folder, left by its refusal: removed below)
  fs.mkdirSync(tt);
  try {
    execFileSync("node", [path.join(TOOLS, "importModel.mjs"), "--file", path.join(dl, "up.gltf"), "--title", "t", "--licence", "CC0-1.0", "--dry"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, TMPDIR: tt } });
  } catch (e) {
    out = String((e as { stderr?: string }).stderr);
  }
  check(/outside the download's folder: \.\.\/secret\.txt: refused/.test(out), "importModel refuses it, nothing read", out.trim());
  // Python's zipfile writes no symbolic link
  const zdir = path.join(tmp, "z");
  fs.mkdirSync(zdir);
  execFileSync("python3", ["-I", "-c", "import sys,zipfile,stat\nz=zipfile.ZipFile(sys.argv[1],'w')\ni=zipfile.ZipInfo('evil.bin')\ni.external_attr=(stat.S_IFLNK|0o777)<<16\nz.writestr(i,sys.argv[2])\nz.close()", path.join(tmp, "a.zip"), path.join(tmp, "secret.txt")], { cwd: tmp });
  execFileSync("python3", ["-I", "-c", "import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])", path.join(tmp, "a.zip"), zdir], { cwd: os.tmpdir() });
  check(!fs.lstatSync(path.join(zdir, "evil.bin")).isSymbolicLink(), "an archive's symbolic link is unpacked as a plain file");
  for (const f of [path.join(zdir, "evil.bin"), path.join(tmp, "a.zip"), path.join(dl, "m.glb"), path.join(dl, "link.bin"), path.join(dl, "textures", "a b.png"), path.join(dl, "scene.bin"), path.join(tmp, "secret.txt"), ...["ok", "up", "up2", "abs", "file", "link"].map((n) => path.join(dl, n + ".gltf"))]) fs.unlinkSync(f);
  for (const d of fs.readdirSync(tt)) fs.rmdirSync(path.join(tt, d));
  for (const d of [tt, zdir, path.join(dl, "textures"), dl, tmp]) fs.rmdirSync(d);
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
