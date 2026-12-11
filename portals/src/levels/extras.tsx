// Where the M5, M6 and M9 parts of the Levels page hang in its shared layout (index.tsx, view.tsx, plan.tsx, ui.tsx):
// one mount point each, so those files carry a line apiece and the parts live in their own files (paint*.ts*,
// routes.tsx, story*.ts*, play.tsx).
import "./extras.css";
import { PaintAndGhost, ToolStrip } from "./paintView";
import { R, Route3D, RouteBadge, RoutePlan, RoutesPanel, runRoutes, showRoute, stopRoutes } from "./routes";
import { paint } from "./paint";
import { setTool, T } from "./tools";
import { PlayUi, startPlay, stopPlay, usePlaying } from "./play";
import { said } from "../ours/levelStory";
import { addTrigger, lookFrom, pick, StoryIn3D, StoryOnPlan, StoryOutline, storyInspectorBody } from "./storyUi";
export { StoryOutline, storyInspectorBody };
// (Studio M5: the level's sounds, its style and the voice lines: soundUi.tsx; its two panels add themselves)
import { addSound, SoundOutline, soundInspectorBody, SoundsIn3D, SoundsOnPlan } from "./soundUi";
export { SoundOutline, soundInspectorBody };
// (the studio: the levels, the blockout tools, Play from here, the overlays, the budget: studio.tsx)
import { ArrangeRow, BudgetBar, GroupControls, HookPanels, LevelPicker, pieceMatches, planTool, playFromHere, StageLine, StudioInCanvas, StudioOnPlan, StudioStrip } from "./studio";
export { ArrangeRow, GroupControls, HookPanels, LevelPicker, pieceMatches, planTool, StageLine };
// (the solver, the recorded runs and the stage's gate: their panels hang on hooks.ts; checksUi.tsx)
import { NotPlayedBanner, SolverPlan } from "./checksUi";
// (Studio M3, models in levels: the asset drawer's panel adds itself; its drop and ghost need the canvas: assetDrawer.tsx)
import { DrawerInCanvas } from "./assetDrawer";

// Handles for scripts (tests and screenshots), beside index.tsx's __levels.
Object.assign(window as unknown as Record<string, unknown>, { __levelsExtras: { T, setTool, paint, R, runRoutes, stopRoutes, showRoute, startPlay, stopPlay, pick, addTrigger, lookFrom, said, playFromHere, addSound } });

// Over the 3D view (DOM): the tool strip; while playing, Play's own.
export function ExtrasIn3D() {
  const playing = usePlaying();
  return playing ? <PlayUi /> : (<><ToolStrip /><StudioStrip /><NotPlayedBanner /></>);
}
// Over the stage (DOM): the route checks' panel.
export function ExtrasInStage() {
  return usePlaying() ? null : <RoutesPanel />;
}
// In the 3D view's canvas, while editing: the fit ghost and paint tool, the shown route, the story's volumes and spots.
export function ExtrasInCanvas() {
  return (
    <>
      <PaintAndGhost />
      <Route3D />
      <StoryIn3D />
      <SoundsIn3D />
      <StudioInCanvas />
      <DrawerInCanvas />
    </>
  );
}
// On the plan (SVG, in the room's metres): the story (spots, views, the link, triggers), the shown route.
export function ExtrasOnPlan({ svg, span }: { svg: React.RefObject<SVGSVGElement | null>; span: number }) {
  return (
    <>
      <StoryOnPlan svg={svg} span={span} />
      <SoundsOnPlan svg={svg} span={span} />
      <RoutePlan />
      <StudioOnPlan span={span} />
      <SolverPlan />
    </>
  );
}
// In the foot line: the routes' summary.
export function ExtrasInFoot() {
  return (<><RouteBadge /><BudgetBar /></>);
}
