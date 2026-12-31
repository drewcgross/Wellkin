import { UnitPosition } from "@wellkin/core/web";
import { distanceDisplay } from "../../../routine/distance-display.ts";
import type { TargetField } from "../../../routine/targets.ts";
import { useTrainingText } from "../../training-text.ts";
import { EstimateLine } from "../step-parts.tsx";
import { loadDisplay } from "../target-text.ts";
import type { DraftExercise, DraftSet } from "./draft-steps.ts";
import { contextOf, useEditor } from "./editor-context.ts";
import { shownFields, TARGET_LABEL, TargetFieldControl } from "./target-fields.tsx";
import { targetFieldName } from "./unusable-text.ts";

// What the sets of a step aim at while they are the same, edited together: a series exercise's
// rounds too. `set` is the first, which stands for them all.

/** A field for each target, with its unit beside it; `labelled`, each under its label too. */
export function SharedTargets({
  step,
  set,
  labelled = false,
}: {
  step: DraftExercise;
  set: DraftSet;
  labelled?: boolean;
}) {
  const say = useTrainingText();
  const editor = useEditor();
  const context = contextOf(editor, step);
  const unit = loadDisplay(context.unitSystem).symbol;
  const units: Partial<Record<TargetField, string>> = {
    repetitions: say({ key: "modules.training.routines.editor.repsUnit" }),
    distance: distanceDisplay(context, context).symbol,
    load: unit,
    assistance: say({ key: "modules.training.routines.editor.assistanceUnit", values: { unit } }),
    setting: say({ key: "modules.training.routines.editor.settingUnit" }),
    "reps-in-reserve": say({ key: "modules.training.routines.column.reps-in-reserve" }),
  };
  /** Under a label, only what the label doesn't say already. */
  const underLabel = (field: TargetField) =>
    field === "setting" ? undefined : field === "assistance" ? unit : units[field];
  return shownFields(editor, step, set).map((field) => (
    <TargetFieldControl
      key={field}
      step={step}
      set={set}
      every
      field={field}
      label={
        field === "hold"
          ? { key: "modules.training.routines.editor.timePerSet" }
          : TARGET_LABEL[field]
      }
      labelHidden={!labelled}
      className={labelled ? "[&_label]:text-sm" : undefined}
      chars="value"
      unit={labelled ? underLabel(field) : units[field]}
      unitPosition={UnitPosition.Outside}
      unitInLabel={UNIT_IN_LABEL.includes(field)}
    />
  ));
}

/** The estimate those targets give, but not from a value being put right: it would be wrong. */
export function SharedEstimate({
  step,
  set,
  tone,
}: {
  step: DraftExercise;
  set: DraftSet;
  tone: "muted" | "brand";
}) {
  const editor = useEditor();
  const isEstimable = ESTIMATED_FROM.every((field) => {
    const target = targetFieldName(set.id, field);
    return editor.draft.unusable[target] === undefined && !editor.broken.has(target);
  });
  if (!isEstimable) return null;
  return <EstimateLine targets={set.targets} context={contextOf(editor, step)} tone={tone} />;
}

const ESTIMATED_FROM: readonly TargetField[] = ["distance", "duration", "pace"];

/** The targets whose label doesn't say what their numbers count. */
const UNIT_IN_LABEL: readonly TargetField[] = ["distance", "load", "pace"];
