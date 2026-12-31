import { SetKind } from "../../../routine/routine-document.ts";
import type { TrainingText } from "../../training-text.ts";

/** A set's number, among the warm-up sets or among the working sets. */
export interface NumberedSet {
  kind: SetKind;
  number: number;
  /** Whether it is a round of the series its exercise is in. */
  isRound?: boolean | undefined;
}

const values = ({ number }: NumberedSet) => ({ number: String(number) });

/** "Set 2", "Warm-up 1", "Round 3". */
export const setName = (set: NumberedSet): TrainingText => ({
  key: set.isRound
    ? "modules.training.routines.series.round"
    : set.kind === SetKind.WarmUp
      ? "modules.training.routines.set.warmUp"
      : "modules.training.routines.set.working",
  values: values(set),
});

/** "Recovery after set 2". */
export const recoveryAfterText = (set: NumberedSet): TrainingText => ({
  key: `modules.training.routines.editor.recoveryAfter.${set.kind}`,
  values: values(set),
});

/** "Note on the recovery after set 2". */
export const recoveryNoteText = (set: NumberedSet): TrainingText => ({
  key: `modules.training.routines.editor.recoveryNoteAfter.${set.kind}`,
  values: values(set),
});

/** "Note on set 2". */
export const noteOnText = (set: NumberedSet): TrainingText => ({
  key: `modules.training.routines.editor.noteOn.${set.kind}`,
  values: values(set),
});

/** "Actions for set 2", "Actions for round 3". */
export const actionsForText = (set: NumberedSet): TrainingText => ({
  key: `modules.training.routines.editor.actionsFor.${set.isRound ? "round" : set.kind}`,
  values: values(set),
});
