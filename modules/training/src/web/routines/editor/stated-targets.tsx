import { type TargetField, PACE_TARGET } from "../../../routine/targets.ts";
import { performanceFieldOf } from "../../../vocabulary/performance-fields.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { targetCell, type TargetContext, targetsText } from "../target-text.ts";
import type { DraftTargets } from "./draft-steps.ts";
import type { StatedValues } from "./step-exercise.ts";

/** The targets whose number alone reads beside their name. */
const BARE: readonly TargetField[] = ["repetitions", "reps-in-reserve"];

const valueText = (targets: DraftTargets, field: TargetField, context: TargetContext) =>
  BARE.includes(field)
    ? targetCell(targets, field, context)
    : field === "assistance"
      ? // As a load reads: its own line says what it is.
        targetsText({ load: targets.assistance }, context)
      : targetsText({ [field]: targets[field] }, context);

/** Targets a step states, a field to a line: "Load: 16 kg, 20 kg". */
export function StatedTargets({
  targets,
  context,
}: {
  targets: readonly StatedValues[];
  context: TargetContext;
}) {
  const say = useTrainingText();
  return (
    <ul className="list-disc ps-5">
      {targets.map(({ field, values }) => (
        <li key={field} className="[overflow-wrap:anywhere]">
          {say({
            key: "modules.training.routines.libraryChange.targets",
            values: {
              field:
                field === PACE_TARGET
                  ? say({ key: "modules.training.routines.column.pace" } satisfies TrainingText)
                  : (performanceFieldOf(field)?.name ?? field),
              values: [
                ...new Set(
                  values.map((value) =>
                    typeof value === "string" ? value : valueText(value, field, context),
                  ),
                ),
              ].join(", "),
            },
          })}
        </li>
      ))}
    </ul>
  );
}
