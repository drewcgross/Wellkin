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
  "modules.training.routines.editor.done.fewerRounds":
    "{name} cut to {count, plural, one {# round} other {# rounds}}",
  "modules.training.routines.editor.fix.rounds": "Fix the number of rounds on {name}",
} as const;
