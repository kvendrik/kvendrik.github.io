// One "page" for test/sync.ts: the data tables and the studio's override layer, bundled once per page so each has its
// own module state (as two tabs do). Not run by itself.
import "../src/shared/data/registry";
import { tableById } from "../src/shared/data/table";
import { peers, studio } from "../src/shared/data/studio";
export { peers, studio, tableById };
export { takeOldSettings } from "../src/ours/oldSettings";
