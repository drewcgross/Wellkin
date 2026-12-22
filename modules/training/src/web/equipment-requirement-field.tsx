import { LOCALE, type TextDescriptor } from "@wellkin/core";
import { Button, Select } from "@wellkin/core/web";
import { Plus, X } from "lucide-react";
import { useId } from "react";
import { RequirementKind } from "../vocabulary/exercise-terms.ts";
import { ChoiceGroup, Choice } from "./editor-controls.tsx";
import type { ExerciseDraft } from "./exercise-draft.ts";
import type { Choices } from "./exercises-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

type Equipment = Choices["equipment"][number];

interface EquipmentRequirementFieldProps {
  draft: Pick<ExerciseDraft, "requirement" | "needs">;
  /** What can be chosen, retired items the exercise names included (`choicesFor`). */
  equipment: readonly Equipment[];
  error: TextDescriptor | undefined;
  onChange: (change: Pick<ExerciseDraft, "requirement" | "needs">) => void;
}

const KINDS: readonly { kind: RequirementKind; label: TrainingText }[] = [
  { kind: RequirementKind.Unknown, label: { key: "modules.training.editor.equipment.unknown" } },
  { kind: RequirementKind.None, label: { key: "modules.training.editor.equipment.none" } },
  { kind: RequirementKind.Needs, label: { key: "modules.training.editor.equipment.needs" } },
];

/**
 * The equipment requirement: not specified, no equipment, or needs. Each need lists the equipment
 * any one of which meets it; every need must be met. An item already in one need isn't offered
 * for another, and a retired item stays where it is but isn't offered anew.
 */
export function EquipmentRequirementField({
  draft,
  equipment,
  error,
  onChange,
}: EquipmentRequirementFieldProps) {
  const say = useTrainingText();
  const id = useId();
  const needs = draft.needs;
  const setNeeds = (next: readonly (readonly string[])[]) =>
    onChange({ requirement: draft.requirement, needs: next });
  return (
    <ChoiceGroup legend={say({ key: "modules.training.editor.equipment" })} error={error}>
      {KINDS.map(({ kind, label }) => (
        <Choice
          key={kind}
          type="radio"
          name={`${id}-requirement`}
          label={say(label)}
          checked={draft.requirement === kind}
          onChange={() => onChange({ requirement: kind, needs })}
        />
      ))}
      {draft.requirement === RequirementKind.Needs && (
        <div className="mt-2 flex flex-col gap-3 ps-7">
          <p className="text-text-muted text-sm">
            {say({ key: "modules.training.editor.equipment.needsHint" })}
          </p>
          {needs.map((need, index) => (
            <Need
              // Needs have no ids of their own: their place is their identity.
              key={index}
              number={index + 1}
              need={need}
              offered={equipment.filter(
                (item) => !item.retired && !needs.some((other) => other.includes(item.id)),
              )}
              equipment={equipment}
              onChange={(next) => setNeeds(needs.map((other, at) => (at === index ? next : other)))}
              onRemove={
                needs.length > 1 ? () => setNeeds(needs.filter((_, at) => at !== index)) : undefined
              }
            />
          ))}
          <div>
            <Button variant="secondary" onClick={() => setNeeds([...needs, []])}>
              <Plus aria-hidden className="size-5" />
              {say({ key: "modules.training.editor.addNeed" })}
            </Button>
          </div>
        </div>
      )}
    </ChoiceGroup>
  );
}

interface NeedProps {
  number: number;
  need: readonly string[];
  /** What can be added to this need. */
  offered: readonly Equipment[];
  equipment: readonly Equipment[];
  onChange: (need: readonly string[]) => void;
  /** Absent for the only need. */
  onRemove: (() => void) | undefined;
}

/** One need: its equipment alternatives, a way to add another, and a way to remove it. */
function Need({ number, need, offered, equipment, onChange, onRemove }: NeedProps) {
  const say = useTrainingText();
  const id = useId();
  const nameOf = (item: Equipment) =>
    item.retired
      ? say({ key: "modules.training.editor.retiredOption", values: { name: item.name } })
      : item.name;
  return (
    <fieldset className="border-border flex flex-col gap-2 rounded-lg border p-3">
      <legend className="px-1 font-semibold">
        {say({
          key: "modules.training.editor.need",
          values: { number: new Intl.NumberFormat(LOCALE).format(number) },
        })}
      </legend>
      {need.length > 0 && (
        <ul className="flex flex-col gap-1">
          {need.map((itemId) => {
            const item = equipment.find(({ id: known }) => known === itemId);
            if (item === undefined) return null;
            return (
              <li key={itemId} className="flex items-center justify-between gap-2">
                <span>{nameOf(item)}</span>
                <button
                  type="button"
                  aria-label={say({
                    key: "modules.training.editor.removeEquipment",
                    values: { name: item.name },
                  })}
                  className="text-text-muted hover:bg-bg hover:text-text inline-flex size-11 items-center justify-center rounded-lg"
                  onClick={() => onChange(need.filter((other) => other !== itemId))}
                >
                  <X aria-hidden className="size-5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-add`} className="text-sm font-semibold">
          {say({ key: "modules.training.editor.addEquipment" })}
        </label>
        <Select
          id={`${id}-add`}
          className="w-80 max-w-full"
          value=""
          onChange={(event) => {
            if (event.target.value !== "") onChange([...need, event.target.value]);
          }}
        >
          <option value="">{say({ key: "modules.training.editor.chooseEquipment" })}</option>
          {offered.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </div>
      {onRemove && (
        <div>
          <Button variant="secondary" onClick={onRemove}>
            {say({ key: "modules.training.editor.removeNeed" })}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
