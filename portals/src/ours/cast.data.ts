// Cast and close timing's table (data/cast.json; DATA.md): hands.js CAST_TIMING, seconds from the key or click. The
// gestures, the portal and the sounds read it when they play; the Animations page's Cast, Close and Close open portal
// clips write it. A field left out is one the game falls back on another for (the placed close's waits: the held close's).
import file from "../../data/cast.json";
import { defineTable } from "../shared/data/table";
import type { NumberField } from "../shared/data/schema";

const s = (label: string, help: string, optional = false): NumberField => ({ type: "number", label, help, unit: "s", min: 0, max: 4, step: 1 / 60, ...(optional ? { optional } : {}) });
export const CAST = defineTable<Record<string, number>>(
  {
    id: "cast", file: "data/cast.json", label: "Cast and close timing", page: "animations", version: 1,
    schema: {
      summonWait: s("Summon: portal opens", "Q: the portal starts to open this long after the press, so the hand moves first (portal.ts wait)"),
      summonSwell: s("Summon: sound swell", "Q: the summon sound swells to its peak as the portal is full open (sound.ts WHOOMP.summon)"),
      summonSpread: s("Summon: fingers spread", "Q: the hand is up with the fingers spread (ACTIONS.summon)"),
      summonClaw: s("Summon: clawed on", "Q: it has clawed on, into the hold"),
      summonDur: s("Summon: gesture's end", "Q: the gesture's end"),
      placePeak: s("Place: leaves the hand", "click: the portal leaves the hand as the arm thrusts (ACTIONS.place peak)"),
      placeDur: s("Place: follow-through", "click: the reach's follow-through ends"),
      closeDur: s("Close: gone", "Q, let go: the portal is gone this long after the press, on the curve in portal.ts collapse; also the close sound's swell"),
      closeFist: s("Close: fist shut", "Q, let go: the fist is shut (ACTIONS.dismiss)"),
      dismissDur: s("Close: follow-through", "Q, let go: the hand's follow-through ends; nothing waits on it"),
      closePlacedWait: s("Close placed: starts", "Q from its wall: the portal starts to shut this long after the press, so the rising hand is seen to do it"),
      closePlacedSoundWait: s("Close placed: sound", "Q from its wall: its close sound, with it"),
      // set only by the Animations page (the game falls back on another value while they are left out)
      summonHandWait: s("Summon: gesture starts", "index.tsx summon(): the gesture this long after the press", true),
      summonOpen: { type: "number", label: "Summon: opening speed", help: "index.tsx summon(): the opening spring's speed (portal.ts k 140 × its square)", unit: "×", min: 0.1, max: 10, optional: true },
      summonSoundWait: s("Summon: sound starts", "index.tsx summon(): portalSound.summon this long after the press", true),
      dismissWait: s("Close: gesture starts", "index.tsx dismiss(): the gesture this long after the press", true),
      closeWait: s("Close: starts", "index.tsx dismiss(): close() this long after the press", true),
      closeSoundWait: s("Close: sound starts", "index.tsx dismiss(): portalSound.close this long after the press", true),
      closeSwell: s("Close: sound peak", "index.tsx dismiss(): portalSound.close peaks this long after it starts (else closeDur)", true),
      dismissPlacedWait: s("Close placed: gesture starts", "index.tsx dismiss(), portals on their walls: the gesture this long after the press (else dismissWait)", true),
      closePlacedDur: s("Close placed: collapse", "index.tsx dismiss() → close(): the collapse on the wall (else closeDur)", true),
      closePlacedSwell: s("Close placed: sound peak", "index.tsx dismiss(): it peaks this long after it starts (else closeSwell)", true)
    }
  },
  file
);
