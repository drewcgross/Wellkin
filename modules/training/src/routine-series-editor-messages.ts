import type { EntryMetadata, ParameterMetadata } from "@wellkin/core";

/** The text of the routine editor's series: its rounds, its steps and moving them in and out. */
export const routineSeriesEditorMessages = {
  "modules.training.routines.editor.addingHere": "Adding here",
  "modules.training.routines.editor.addToSeries": "Add to series",
  "modules.training.routines.editor.addRecovery": "Add recovery between rounds",
  "modules.training.routines.editor.lessRecovery": "{step} less recovery",
  "modules.training.routines.editor.moreRecovery": "{step} more recovery",
  "modules.training.routines.editor.rounds": "Rounds",
  "modules.training.routines.editor.seriesNote": "Series note",
  "modules.training.routines.editor.emptySeries":
    "No exercises in this series yet. Add one from the library, or remove the series.",
  "modules.training.routines.editor.editRounds": "Edit rounds",
  "modules.training.routines.editor.round": "Round",
  "modules.training.routines.editor.oneRoundRun": "Round {number} · {targets}",
  "modules.training.routines.editor.roundsRun": "Rounds {first}–{last} · {targets}",
  "modules.training.routines.editor.roundAim": "What each round targets",
  "modules.training.routines.editor.sameAsFirst": "Same as round 1",
  "modules.training.routines.editor.done.sameAsFirst": "{name} is the same as round 1 now",
  "modules.training.routines.editor.actionsFor.round": "Actions for round {number}",
  "modules.training.routines.editor.actionsFor.series": "Actions for series {number}",
  "modules.training.routines.editor.removeSeries": "Remove series",
  "modules.training.routines.editor.moveInto": "Move into a series",
  "modules.training.routines.editor.moveInto.title": "Move {name} into a series",
  "modules.training.routines.editor.moveInto.about":
    "Choose where {name} goes. It takes the series’ rounds.",
  "modules.training.routines.editor.moveInto.aboutBetween": "Choose where {name} goes.",
  "modules.training.routines.editor.moveInto.noExercises": "No exercises yet",
  "modules.training.routines.editor.moveInto.new": "A new series",
  "modules.training.routines.editor.moveInto.new.about": "Starts a series with {name} in it",
  "modules.training.routines.editor.moveInto.warmUps":
    "{count, plural, one {Its warm-up set is left out.} other {Its # warm-up sets are left out.}}",
  "modules.training.routines.editor.moveInto.sets":
    "{count, plural, one {Its last set is left out, as the series has fewer rounds.} other {Its last # sets are left out, as the series has fewer rounds.}}",
  "modules.training.routines.editor.moveInto.notes":
    "{count, plural, one {A note on its sets or their recovery is left out.} other {# notes on its sets or their recovery are left out.}}",
  "modules.training.routines.editor.moveInto.move": "Move",
  "modules.training.routines.editor.moveOut": "Move out of series",
  "modules.training.routines.editor.moveOut.title": "Move {name} out of {place}?",
  "modules.training.routines.editor.moveOut.rounds":
    "{count, plural, one {Its last round is left out, as an exercise has at most {most} sets.} other {Its last # rounds are left out, as an exercise has at most {most} sets.}}",
  "modules.training.routines.editor.done.movedInto": "{name} moved into {place}",
  "modules.training.routines.editor.done.movedOut": "{name} moved out of {place}",
  "modules.training.routines.editor.fix.rounds": "Fix the number of rounds on {name}",
} as const;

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
  "modules.training.routines.editor.fix.rounds": values({
    name: { description: "The series, by its shape", sample: "Superset" },
  }),
};
