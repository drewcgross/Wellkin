import type { StepKind } from "../../../routine/routine-document.ts";
import type { Routine } from "../routines-query.ts";

// The steps the editor holds: the stored document as the API reads it out, which it takes back.

export type DraftStep = Routine["steps"][number];
type OfKind<Step, Kind extends StepKind> = Extract<Step, { kind: Kind }>;
export type DraftExercise = OfKind<DraftStep, typeof StepKind.Exercise>;
export type DraftSeries = OfKind<DraftStep, typeof StepKind.Series>;
export type DraftSupporting = Exclude<DraftStep, DraftExercise | DraftSeries>;
export type DraftMember = DraftSeries["steps"][number];
export type DraftSeriesExercise = OfKind<DraftMember, typeof StepKind.Exercise>;
/** A rest or an instruction, which may stand between a series' exercises too. */
export type DraftBetween = Exclude<DraftMember, DraftSeriesExercise>;
/** A step, or one inside a series: each has an id of its own. */
export type DraftAny = DraftStep | DraftMember;
export type DraftSet = DraftExercise["sets"][number];
export type DraftTargets = DraftSet["targets"];
