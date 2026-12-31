import type { StepKind } from "../../../routine/routine-document.ts";
import type { Routine } from "../routines-query.ts";

// The steps the editor holds: the stored document as the API reads it out, which it takes back.

export type DraftStep = Routine["steps"][number];
type OfKind<Step, Kind extends StepKind> = Extract<Step, { kind: Kind }>;
export type DraftExercise = OfKind<DraftStep, typeof StepKind.Exercise>;
export type DraftSeries = OfKind<DraftStep, typeof StepKind.Series>;
export type DraftSupporting = Exclude<DraftStep, DraftExercise | DraftSeries>;
export type DraftMember = DraftSeries["steps"][number];
export type DraftSet = DraftExercise["sets"][number];
export type DraftTargets = DraftSet["targets"];
