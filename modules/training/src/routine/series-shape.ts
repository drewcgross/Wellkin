import { ActivityKind } from "./activity-kind.ts";
import { type SeriesMember, StepKind } from "./routine-document.ts";

// What a series is called where it is shown. Worked out from what it holds, never stored
// (ROUTINE_EDITOR_DECISIONS.md, Series label).

export const SeriesShape = {
  /** Two exercises, one straight after the other. */
  Superset: "superset",
  /** Two cardio exercises taking turns, as running and walking do. */
  Intervals: "intervals",
  Series: "series",
} as const;
export type SeriesShape = (typeof SeriesShape)[keyof typeof SeriesShape];

/** The shape of a series holding `members`; `kindOf` is each exercise's activity kind, if known. */
export function seriesShapeOf(
  members: readonly SeriesMember[],
  kindOf: (exerciseId: string) => ActivityKind | null,
): SeriesShape {
  const exercises = members.filter((member) => member.kind === StepKind.Exercise);
  // A rest or an instruction between the two is no longer one straight after the other.
  if (members.length !== 2 || exercises.length !== 2) return SeriesShape.Series;
  return exercises.every(({ exerciseId }) => kindOf(exerciseId) === ActivityKind.Cardio)
    ? SeriesShape.Intervals
    : SeriesShape.Superset;
}
