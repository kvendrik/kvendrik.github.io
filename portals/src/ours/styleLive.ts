// Studio M5: a style tuned live (the Levels page's Style panel, or an open page's override through the studio's link,
// DATA.md): the level in the game's slot takes the style's light again at once (CISTERN_ROOM's sun colour, fill, sky,
// shafts, air, wind, exposure, from levelLive.ts LIVE.level with its `look` over the style), and whoever draws it hears
// it (`onStyle`: room.tsx sets the lights again; the Levels page builds the room again for what is in its shaders).
import { onTable } from "../shared/data/table";
import { CISTERN_ROOM } from "../29-portal/world";
import { withLight } from "./level";
import { LIVE } from "./levelLive";
import { STYLE_TABLES } from "./styles.data";

const subs = new Set<() => void>();
export const styleRev = { n: 0 };
export const onStyle = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export function relight() {
  const r = withLight(LIVE.level).room;
  const to = CISTERN_ROOM;
  if (r.sun.colour !== undefined) Object.assign(to.sun, { colour: r.sun.colour, intensity: r.sun.intensity, soft: r.sun.soft });
  if (r.fill) Object.assign(to.fill, r.fill);
  if (r.sky) Object.assign(to.sky, r.sky);
  if (r.shafts) Object.assign(to.shafts, r.shafts);
  if (r.air) Object.assign(to.air, r.air);
  if (r.wind !== undefined) to.wind = r.wind;
  if (r.exposure !== undefined) to.exposure = r.exposure;
}
for (const t of Object.values(STYLE_TABLES))
  onTable(t.id, () => {
    relight();
    styleRev.n++;
    for (const f of subs) f();
  });
