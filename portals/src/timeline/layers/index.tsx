// Workshop timeline: the layer kinds' rows, by kind (their models: model.ts). A new kind is a model entry and a row here.
import type { LayerDef } from "../clip";
import { AudioRow } from "./audio";
import { CurveRow } from "./curve";
import { KeysRow } from "./keys";
import { MarkerRow } from "./marker";
import type { RowProps } from "./row";
import { SpanRow } from "./span";
import { TicksRow } from "./ticks";

export const ROWS: Record<LayerDef["kind"], (p: RowProps) => JSX.Element> = { span: SpanRow, keys: KeysRow, curve: CurveRow, audio: AudioRow, marker: MarkerRow, ticks: TicksRow };
export { CurveGraph } from "./curve";
