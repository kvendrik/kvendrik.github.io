// Workshop timeline (the Animations page, workshop/animations): an animation's parts as layers on a timeline, played in the real game frame by
// frame, retimed by dragging, and copied as edits. Its own page, built on its own (ws/animations/animations.js): the game,
// on a clock the timeline drives, with no workshop sidebar. Nothing in the game or the workshop imports from here.
// The clips it offers are in clips/ (see TIMELINE.md).
import "./clock"; // first: the game must be made on its clock
import "../main";
import { mountTimeline } from "./app";
import { CLIPS } from "./clips";

mountTimeline(CLIPS);
