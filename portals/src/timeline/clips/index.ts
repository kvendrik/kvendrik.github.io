// Workshop timeline: the clip registry, in the switcher's order (each clip names its group: Portals, Opening, Knife, …). A new
// animation is a file here and a line in this list (see TIMELINE.md, "How to add an animation").
import type { Clip } from "../clip";
import { cast } from "./cast";
import { close } from "./close";
import { closeOpen } from "./closeOpen";
import { introClip } from "./intro";
import { knifeAll, knifeInspect, knifePickup, knifeStow } from "./knife";

export const CLIPS: Clip[] = [close, cast, closeOpen, introClip, knifeAll, knifePickup, knifeInspect, knifeStow];
