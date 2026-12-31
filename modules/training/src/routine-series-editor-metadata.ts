import type { EntryMetadata, ParameterMetadata } from "@wellkin/core";
import type { routineSeriesEditorMessages } from "./routine-series-editor-messages.ts";

const values = (parameters: Readonly<Record<string, ParameterMetadata>>) => ({ parameters });
const named = values({
  name: {
    description: "The step that moves: an exercise, a rest or an instruction",
    sample: "Push-up",
  },
});
const moved = values({
  name: { description: "The step that moved", sample: "Push-up" },
  place: { description: "The series, with its number", sample: "#1 - Superset" },
});
const step = values({
  step: { description: "How much a press changes it, in words", sample: "15 seconds" },
});
const round = values({ number: { description: "Which round, from 1", sample: "3" } });

/** Metadata for `routineSeriesEditorMessages`. */
export const routineSeriesEditorMetadata: {
  readonly [Key in keyof typeof routineSeriesEditorMessages]?: EntryMetadata;
} = {
  "modules.training.routines.editor.lessRecovery": step,
  "modules.training.routines.editor.moreRecovery": step,
  "modules.training.routines.editor.oneRoundRun": values({
    number: { description: "Which round, from 1", sample: "3" },
    targets: { description: "What that round aims at", sample: "8 reps · 65 kg" },
  }),
  "modules.training.routines.editor.roundsRun": values({
    first: { description: "The first of the rounds that are the same", sample: "1" },
    last: { description: "The last of them", sample: "2" },
    targets: { description: "What each of them aims at", sample: "8 reps · 60 kg" },
  }),
  "modules.training.routines.editor.done.sameAsFirst": values({
    name: { description: "The round that changed", sample: "Round 3" },
  }),
  "modules.training.routines.editor.actionsFor.round": round,
  "modules.training.routines.editor.actionsFor.series": values({
    number: { description: "The series' number among the steps", sample: "2" },
  }),
  "modules.training.routines.editor.moveInto.title": named,
  "modules.training.routines.editor.moveInto.about": named,
  "modules.training.routines.editor.moveInto.aboutBetween": named,
  "modules.training.routines.editor.moveInto.new.about": named,
  "modules.training.routines.editor.moveInto.warmUps": values({
    count: { description: "How many warm-up sets it has", sample: 2 },
  }),
  "modules.training.routines.editor.moveInto.sets": values({
    count: { description: "How many of its sets the series has no round for", sample: 2 },
  }),
  "modules.training.routines.editor.moveInto.notes": values({
    count: { description: "How many notes its sets and their recovery have", sample: 2 },
  }),
  "modules.training.routines.editor.moveOut.title": values({
    name: { description: "The exercise that moves", sample: "Push-up" },
    place: { description: "The series, with its number", sample: "#1 - Superset" },
  }),
  "modules.training.routines.editor.moveOut.rounds": values({
    count: { description: "How many of its rounds there is no set for", sample: 10 },
    most: { description: "The most sets an exercise has", sample: "50" },
  }),
  "modules.training.routines.editor.done.movedInto": moved,
  "modules.training.routines.editor.done.movedOut": moved,
  "modules.training.routines.editor.done.fewerRounds": values({
    name: { description: "The series, by its shape", sample: "Superset" },
    count: { description: "How many rounds it has now", sample: 2 },
  }),
  "modules.training.routines.editor.fix.rounds": values({
    name: { description: "The series, by its shape", sample: "Superset" },
  }),
};
