// Studio data (DATA.md): every table, for the tools and tests that need them all (tools/applyData.ts, test/data.ts, the
// check). The game imports only the ones it reads, through the modules next to the code that reads them; a new table is a
// line here too.
import { MIX } from "../../ours/mix.data";
import { MUSIC } from "../../ours/music.data";
import { BODY } from "../../ours/bodyFeel.data";
import { CHOICES } from "../../ours/choices.data";
import { CAST } from "../../ours/cast.data";
import { INTRO_TABLE } from "../../ours/intro.data";
import { WHAT_IS_TABLE } from "../../ours/whatIs.data";
import { KNIFE } from "../../ours/knife.data";
import { STYLE_TABLES } from "../../ours/styles.data";
import { VOICE_TABLE } from "../../ours/voice.data";
import type { Table } from "./table";

export const ALL_TABLES: Table[] = [MIX, MUSIC, BODY, CHOICES, CAST, INTRO_TABLE, WHAT_IS_TABLE, KNIFE, ...Object.values(STYLE_TABLES), VOICE_TABLE] as Table[];
