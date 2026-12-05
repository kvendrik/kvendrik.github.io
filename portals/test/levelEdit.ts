// Levels, M1: the Levels page's edit path without a browser (src/levels/store.ts): add, duplicate, move, size, the
// portal flag, delete, undo and redo, the changes from the shipped level, Reset, and Export then Import giving back the
// same bytes.
// Build: npx esbuild test/levelEdit.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/levelEdit.cjs && node test/levelEdit.cjs
import { CISTERN_ROOM } from "../src/29-portal/world";
import { isBox, type BoxPiece } from "../src/ours/level";
import * as L from "../src/levels/store";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const box = (id: string) => L.piece(id) as BoxPiece;
const shipped = L.text();
const n0 = CISTERN_ROOM.boxes.length;

check(L.text() === shipped && L.changes().of.size === 0, "starts as the shipped level", `rev ${L.rev()}`);
// Export then Import, nothing changed: the same bytes, and no edit recorded
check(L.readLevel(L.text()) === null && L.text() === shipped && !L.canUndo(), "Export then Import, unchanged: the same bytes, nothing to undo");

L.S.cursor = [-3.02, 0.7, 4.47];
L.addBox();
const a = box("box-1");
check(!!a && L.S.sel[0] === "box-1" && CISTERN_ROOM.boxes.length === n0 + 1, "B adds box-1 at the cursor, snapped, picked, in the room", JSON.stringify([a?.min, a?.max]));
check(a.min[0] === -3.5 && a.min[2] === 3.95 && a.min[1] === 0.7 && a.max[1] === 1.7, "on the 5 cm grid, standing on the floor");
L.moveBy([0.25, 0, -0.5]);
check(box("box-1").min[0] === -3.25 && box("box-1").min[2] === 3.45, "moved by a snapped step");
L.setRefuse(true);
check(box("box-1").refuse === true && CISTERN_ROOM.boxes[n0].refuse === true, "portal: refuses, in the room too");
L.duplicate();
check(L.S.sel[0] === "box-2" && box("box-2").min[0] === -2.75 && box("box-2").refuse === true, "⌘D duplicates as box-2, half a metre over, picked");
L.select("box-1", true);
check(L.S.sel.length === 2, "shift adds to the pick");
L.moveBy([1, 0, 0]);
check(box("box-1").min[0] === -2.25 && box("box-2").min[0] === -1.75, "two picked move together");
L.setBox("box-2", (p) => void (p.max[0] = 0));
check(box("box-2").max[0] === 0, "sized in x");
L.select("block");
L.moveBy([0.5, 0, 0]);
L.select("floor");
L.remove();
const ch = L.changes();
check(ch.of.get("box-1") === "added" && ch.of.get("block") === "moved" && ch.removed.some((p) => p.id === "floor"), "the changes: added, moved, removed", `${ch.of.size} changed, ${ch.removed.length} removed`);
// a group is one undo step
const g = L.newGroup("drag");
L.select("block");
for (let i = 1; i <= 5; i++) L.moveBy([0.05 * i, 0, 0], g, new Map([["block", JSON.parse(JSON.stringify(box("block")))]]));
const before = L.text();
L.undo();
check(box("block").min[0] === -5.79, "a drag is one undo step", String(box("block").min[0]));
L.redo();
check(L.text() === before, "redo brings it back");
// Export then Import after edits: the same bytes
const exported = L.text();
check(L.readLevel(exported) === null && L.text() === exported, "Export then Import, edited: the same bytes");
check(L.readLevel("{") !== null && L.readLevel(JSON.stringify({ format: "portals-level", version: 9 })) !== null, "a broken or newer file is refused", String(L.readLevel(JSON.stringify({ format: "portals-level", version: 9 }))));
L.reset();
check(L.text() === shipped && CISTERN_ROOM.boxes.length === n0 && L.changes().of.size === 0, "Reset: the shipped level again");
L.undo();
check(L.text() === exported, "and undo of Reset brings the edits back");
check(L.S.level.pieces.filter(isBox).every((p) => p.min.every((v, i) => v <= p.max[i])), "no box inside out");
console.log(`\n${fails ? fails + " failed" : "all passed"}`);
process.exit(fails ? 1 : 0);
