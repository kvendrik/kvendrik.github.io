// A level's sounds, voice lines and style (LEVELS.md "Styles", "Sounds", "Voice lines"): every id they name is there.
//   error: a sound's file (an emitter's `files`, a zone's `bed`) that is not a `sound:` id in the asset catalogue, or
//          one with no file; a mixer group that isn't one of the mixer's (data/mix.json); two sounds with one id; a
//          trigger's `say` (or its look's fallback's) that isn't a line of data/voice.json; a voice line whose file isn't
//          a `voice:` id with a file; a `look` value the level's style doesn't have; a style with no file
//          (data/styles/<style>.json) when the level overrides its look or has no sounds of its own
//   note:  each level's sounds and lines
// The same for the sounds a style gives a level without its own (data/styles/*.json, sound.sounds).
import fs from "node:fs";
import path from "node:path";

export default {
  id: "level-sound",
  title: "Every sound and voice line a level names exists",
  run(ctx, report) {
    const PORT = ctx.paths.PORT;
    const read = (f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(PORT, f), "utf8"));
      } catch {
        return null;
      }
    };
    const voice = read("data/voice.json")?.data?.lines;
    const mix = read("data/mix.json")?.data;
    if (!voice) report.error("no-voice-table", "data/voice.json is missing or unreadable: no line can be checked", "data/voice.json");
    const groups = new Set(Object.keys(mix ?? {}));
    const asset = (id, kind, where, what) => {
      if (typeof id !== "string" || !id.startsWith(`${kind}:`)) return report.error("not-an-id", `${what}: "${id}" isn't a ${kind}: id`, where);
      const e = ctx.registry.resolve(id);
      if (!e) return report.error("unknown-asset", `${what}: ${id} isn't in the asset catalogue`, where);
      if (e.kind !== kind) return report.error("wrong-kind", `${what}: ${id} is a ${e.kind}, not a ${kind}`, where);
      if (!e.files?.length) report.error("no-file", `${what}: ${id} has no file`, where);
    };
    // every voice line: its file
    for (const [id, l] of Object.entries(voice ?? {})) asset(l.file, "voice", "data/voice.json", `voice line ${id}`);

    const soundsOf = (list, where, who) => {
      if (list === undefined) return 0;
      if (!Array.isArray(list)) return report.error("sounds-not-a-list", `${who}: sounds is not a list`, where), 0;
      const ids = new Set();
      for (const s of list) {
        const what = `${who} sound ${s?.id ?? "?"}`;
        if (!s || typeof s.id !== "string") {
          report.error("sound-no-id", `${who}: a sound without an id`, where);
          continue;
        }
        if (ids.has(s.id)) report.error("sound-id-twice", `${who}: two sounds called ${s.id}`, where);
        ids.add(s.id);
        if (s.group !== undefined && !groups.has(s.group)) report.error("unknown-group", `${what}: mixer group "${s.group}" isn't one of the mixer's`, where);
        if (s.kind === "emitter") {
          if (!Array.isArray(s.files) || !s.files.length) report.error("emitter-no-files", `${what}: no files`, where);
          for (const f of s.files ?? []) asset(f, "sound", where, what);
          if (!s.at && !s.under?.holes?.length) report.error("emitter-nowhere", `${what}: neither a point (at) nor holes to be under`, where);
        } else if (s.kind === "zone") {
          if (s.bed !== undefined) asset(s.bed, "sound", where, what);
          if (s.min && s.max && s.min.some((v, i) => !(v < s.max[i]))) report.error("zone-box", `${what}: its box's min isn't below its max`, where);
        } else report.error("sound-kind", `${what}: kind is "emitter" or "zone"`, where);
      }
      return list.length;
    };
    // the styles
    const styles = new Map();
    const sdir = path.join(PORT, "data", "styles");
    for (const f of fs.existsSync(sdir) ? fs.readdirSync(sdir).filter((x) => x.endsWith(".json")) : []) {
      const where = `data/styles/${f}`;
      const s = read(where);
      styles.set(f.replace(/\.json$/, ""), s?.data);
      soundsOf(s?.data?.sound?.sounds, where, `style ${f.replace(/\.json$/, "")}`);
    }
    const lookPaths = (look, base, at, where, who) => {
      for (const [k, v] of Object.entries(look ?? {})) {
        if (!base || !(k in base)) report.error("look-unknown", `${who}: ${at}.${k} isn't a value of its style`, where);
        else if (v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object") lookPaths(v, base[k], `${at}.${k}`, where, who);
      }
    };

    for (const { id, file, json: L } of ctx.levels) {
      const where = path.relative(PORT, file);
      const style = L.style ?? L.room?.name;
      const S = styles.get(style);
      if (!S && (L.look || !L.sounds)) report.error("no-style", `${id}: its style "${style}" has no file (data/styles/${style}.json)`, where);
      if (S && L.look) lookPaths(L.look, S, "look", where, id);
      const n = soundsOf(L.sounds, where, id);
      let said = 0;
      const says = (a, t) => {
        if (a?.say === undefined) return;
        said++;
        if (voice && !voice[a.say]) report.error("unknown-line", `${id}: trigger ${t.id} says "${a.say}", not a line of data/voice.json`, where);
      };
      for (const t of L.triggers ?? []) {
        for (const a of t.do ?? []) says(a, t);
        for (const a of t.look?.fallback ?? []) says(a, t);
        if (t.look?.fallback && t.look.timeout === undefined) report.warn("fallback-no-timeout", `${id}: trigger ${t.id} has a fallback but no timeout: it never plays`, where);
      }
      report.info("level-sound", `${id}: ${n} sound(s)${L.sounds ? "" : ` (its style's: ${S?.sound?.sounds?.length ?? 0})`}, ${said} line(s) said, style ${style}${L.look ? " with its own look" : ""}`, where);
    }
  },
};
