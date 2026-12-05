// Portal Workshop: the game itself, from the very start (the loader, "Click to play", the opening, the lure), with a
// sidebar on the right to tune it as you play and copy what you changed (ours/tuner.tsx). The other rooms are a switch
// in the sidebar (Play › Room). Its other pages, linked from the sidebar's header (ours/wsNav.tsx): the animation
// timeline (Animations: src/timeline, ws/animations/) and the model viewer (src/models, ws/models/).
// Built on the port of Codevember Day 29 "Portal" by Adam Chernick (MIT, see LICENSE-codevember.txt).
// (The earlier workshop, a bench of fixed views, is in git history: the workshop v14 commit.)
import "./main";
import { mountTuner } from "./ours/tuner";

mountTuner();
