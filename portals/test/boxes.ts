import { CISTERN_ROOM } from "../src/29-portal/world";
const ids = process.argv.slice(2).map(Number);
CISTERN_ROOM.boxes.forEach((b, i) => { if (!ids.length || ids.includes(i)) console.log(i, b.kind, b.refuse ? "refuse" : "", b.min.toArray().map((v) => +v.toFixed(2)), b.max.toArray().map((v) => +v.toFixed(2))); });
