// The game's end of the studio's live link (shared/data/studio.ts; DATA.md). Every page that runs the game imports it
// (main.tsx): the game joins as a page that owns no table, so it plays the overrides of any studio page that is open
// (the Workshop's mixer, the Animations page's timings) as they change, and never someone's unsaved tuning by itself.
// `?studio` in the address also takes the overrides kept in this browser. It says what it is showing (the level and the
// room) for later "open in" links; the Workshop and the Animations page then join as themselves.
import { studio } from "../shared/data/studio";

// (After every module has run, so every table is made; a page that joined as itself by then is left as it is.)
if (typeof window !== "undefined")
  queueMicrotask(() => {
    const q = new URLSearchParams(location.search);
    if (!studio.joined) studio.join("game", { takeStored: q.has("studio") });
    studio.announce({ level: q.get("level") ?? undefined, room: location.hash.replace(/^#/, "") || undefined, at: Date.now() });
  });
