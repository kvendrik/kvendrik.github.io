// Workshop timeline: the clips on the page, in the animation switch's order. A new one goes here (see TIMELINE.md).
import type { Clip } from "../clip";
import { close } from "./close";
import { cast } from "./cast";

export const CLIPS: Clip[] = [close, cast];
