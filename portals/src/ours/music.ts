// The game's music (audio.js, its own audio context): one instance, shared by the game (main.tsx) and the workshop's
// tuning sidebar (tuner.tsx). Its level is 0.4 at 100% on the mixer (mix.ts "music"); it steps back under a voice line
// (duck) and comes back after. The workshop can pick the piece and the level of each layer.
import { mix, mixFactor } from "./mix";
import { duck } from "./moments";
import { MUSIC } from "./music.data";
import { onTable } from "../shared/data/table";
// @ts-expect-error plain JS module
import { Ambience, LAYERS, PIECES } from "./audio.js";

export const MUSIC_LEVEL = 0.4;
// The piece and the layers' levels are a data file (data/music.json; music.data.ts; DATA.md): the workshop's Music
// section edits them through the studio's override layer, and the music follows (below).
export const DEFAULT_PIECE = MUSIC.bundled.piece;
export const MUSIC_PIECES = PIECES as { id: string; name: string; note?: string }[];
export const MUSIC_LAYERS = LAYERS as string[];

export const ambience = new Ambience({ volume: MUSIC_LEVEL * mixFactor("music"), piece: MUSIC.live.piece }) as {
  volume: number;
  piece: string;
  ctx: AudioContext | null;
  start(): void;
  stop(): void;
  setPiece(id: string): void;
  setBus(name: string, v: number): void;
  setLayer(name: string, v: number): void;
  muffle(seconds: number): void;
  toggleMute(): boolean;
};

let ducked = 1;
const musicLevel = () => {
  const v = MUSIC_LEVEL * ducked * mixFactor("music");
  ambience.volume = v; // read as it starts, if it hasn't yet
  ambience.setBus("master", v);
};
mix.subscribe(musicLevel);
duck.set = (level, seconds) => {
  ducked = level;
  musicLevel();
  window.setTimeout(() => {
    ducked = 1;
    musicLevel();
  }, seconds * 1000);
};

// The layers' levels (1 = as written: the table's live values), so they survive the music being started after they are set.
const layers = MUSIC.live.layers;
export const musicLayers = {
  get: (name: string) => layers[name] ?? 1,
  set(name: string, v: number) {
    layers[name] = v;
    if (ambience.ctx) ambience.setLayer(name, v);
  },
  // after the music (re)starts, or the piece changes (each piece builds its own layer gains)
  apply() {
    if (!ambience.ctx) return;
    for (const [k, v] of Object.entries(layers)) ambience.setLayer(k, v);
  }
};

// The table changed (the workshop, an override from another page): the piece (crossfading) and the layers follow.
onTable("music", () => {
  const live = MUSIC.live;
  if (ambience.piece !== live.piece) {
    ambience.setPiece(live.piece);
    window.setTimeout(() => musicLayers.apply(), 50);
  }
  for (const [k, v] of Object.entries(live.layers)) if (ambience.ctx) ambience.setLayer(k, v);
});
