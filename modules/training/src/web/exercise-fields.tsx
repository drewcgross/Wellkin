import { ControlWidth, type FieldErrors, FormField, Select } from "@wellkin/core/web";
import { useId } from "react";
import type { Kept } from "../exercise-definition.ts";
import { DistanceScale, Laterality, LoadBasis } from "../vocabulary/exercise-terms.ts";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import {
  DISTANCE_FIELD,
  inCatalogueOrder,
  LOAD_FIELD,
  PERFORMANCE_FIELDS,
} from "../vocabulary/performance-fields.ts";
import { Choice, ChoiceGroup, FieldError, TextAreaField } from "./editor-controls.tsx";
import { EquipmentRequirementField } from "./equipment-requirement-field.tsx";
import type { ExerciseDraft, MuscleRole } from "./exercise-draft.ts";
import type { Choices } from "./exercises-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

export interface ExerciseFieldsProps {
  draft: ExerciseDraft;
  onChange: (change: Partial<ExerciseDraft>) => void;
  /** By the editor's field (`checkDraft`, `failureErrors`). */
  errors: FieldErrors;
  /** What can be chosen, retired items the exercise names included (`choicesFor`). */
  choices: Choices;
  /** The code-defined items the exercise names, offered even once retired. */
  kept: Kept;
}

const DISTANCE_SCALE_TEXT: Readonly<Record<DistanceScale, TrainingText>> = {
  [DistanceScale.Short]: { key: "modules.training.distanceScale.short" },
  [DistanceScale.Long]: { key: "modules.training.distanceScale.long" },
};

/**
 * An exercise's definition as fields, in the order the user thinks of it: what it is called and
 * how it is done, what kind of exercise it is, the muscles it works, what it needs, then what is
 * recorded for it and how. Only the name is required. Shared by every editor of exercises.
 */
export function ExerciseFields({ draft, onChange, errors, choices, kept }: ExerciseFieldsProps) {
  const say = useTrainingText();
  const id = useId();
  const retiredName = (item: { name: string; retired: boolean }) =>
    item.retired
      ? say({ key: "modules.training.editor.retiredOption", values: { name: item.name } })
      : item.name;
  return (
    <>
      <FormField
        label={{ key: "modules.training.editor.name" } satisfies TrainingText}
        value={draft.name}
        error={errors.name}
        autoComplete="off"
        onChange={(event) => onChange({ name: event.target.value })}
      />
      <TextAreaField
        label={say({ key: "modules.training.editor.alternateNames" })}
        hint={say({ key: "modules.training.editor.alternateNamesHint" })}
        error={errors.alternateNames}
        rows={2}
        value={draft.alternateNames}
        onChange={(alternateNames) => onChange({ alternateNames })}
      />
      <TextAreaField
        label={say({ key: "modules.training.editor.description" })}
        error={errors.description}
        value={draft.description}
        onChange={(description) => onChange({ description })}
      />
      <TextAreaField
        label={say({ key: "modules.training.editor.instructions" })}
        hint={say({ key: "modules.training.editor.instructionsHint" })}
        error={errors.instructions}
        rows={5}
        value={draft.instructions}
        onChange={(instructions) => onChange({ instructions })}
      />
      <div className="flex flex-wrap gap-4">
        <VocabularySelect
          label={say({ key: "modules.training.editor.activity" })}
          none={say({ key: "modules.training.editor.activityNone" })}
          items={choices.activityCategories}
          nameOf={retiredName}
          value={draft.activityCategoryId}
          error={errors.activityCategoryId}
          onChange={(activityCategoryId) => onChange({ activityCategoryId })}
        />
        <VocabularySelect
          label={say({ key: "modules.training.editor.family" })}
          none={say({ key: "modules.training.editor.familyNone" })}
          items={choices.families}
          nameOf={retiredName}
          value={draft.familyId}
          error={errors.familyId}
          onChange={(familyId) => onChange({ familyId })}
        />
      </div>
      <ChoiceGroup
        legend={say({ key: "modules.training.editor.muscles" })}
        hint={say({ key: "modules.training.editor.musclesHint" })}
        error={errors.muscleGroups}
        className="grid gap-x-6 gap-y-2 sm:grid-cols-2"
      >
        {MUSCLE_GROUPS.filter(
          (group) => !group.retired || kept.muscleGroups.includes(group.id),
        ).map((group) => (
          <div key={group.id} className="flex items-center justify-between gap-3">
            <label htmlFor={`${id}-${group.id}`}>{group.name}</label>
            <Select
              id={`${id}-${group.id}`}
              className="w-40"
              value={draft.muscles[group.id] ?? ""}
              onChange={(event) => {
                const { [group.id]: _, ...others } = draft.muscles;
                const role = roleOf(event.target.value);
                onChange({ muscles: role ? { ...others, [group.id]: role } : others });
              }}
            >
              <option value="">{say({ key: "modules.training.editor.muscle.none" })}</option>
              <option value="primary">
                {say({ key: "modules.training.editor.muscle.primary" })}
              </option>
              <option value="secondary">
                {say({ key: "modules.training.editor.muscle.secondary" })}
              </option>
            </Select>
          </div>
        ))}
      </ChoiceGroup>
      <EquipmentRequirementField
        draft={draft}
        equipment={choices.equipment}
        error={errors.equipmentRequirement}
        onChange={onChange}
      />
      <ChoiceGroup
        legend={say({ key: "modules.training.editor.records" })}
        hint={say({ key: "modules.training.editor.recordsHint" })}
        error={errors.performanceFields}
        className="sm:grid sm:grid-cols-2 sm:gap-x-6"
      >
        {PERFORMANCE_FIELDS.filter(
          (field) => !field.retired || kept.performanceFields.includes(field.id),
        ).map((field) => (
          <Choice
            key={field.id}
            type="checkbox"
            label={field.name}
            checked={draft.performanceFields.includes(field.id)}
            onChange={(checked) =>
              onChange({
                performanceFields: checked
                  ? inCatalogueOrder([...draft.performanceFields, field.id])
                  : draft.performanceFields.filter((other) => other !== field.id),
              })
            }
          />
        ))}
      </ChoiceGroup>
      <ChoiceGroup legend={say({ key: "modules.training.editor.movement" })}>
        {Object.values(Laterality).map((laterality) => (
          <Choice
            key={laterality}
            type="radio"
            name={`${id}-laterality`}
            label={say({ key: `modules.training.laterality.${laterality}` })}
            checked={draft.laterality === laterality}
            onChange={() => onChange({ laterality })}
          />
        ))}
      </ChoiceGroup>
      {draft.performanceFields.includes(LOAD_FIELD) && (
        <ChoiceGroup
          legend={say({ key: "modules.training.editor.loadBasis" })}
          error={errors.loadBasis}
        >
          {Object.values(LoadBasis).map((loadBasis) => (
            <Choice
              key={loadBasis}
              type="radio"
              name={`${id}-load-basis`}
              label={say({ key: `modules.training.loadBasis.${loadBasis}` })}
              checked={draft.loadBasis === loadBasis}
              onChange={() => onChange({ loadBasis })}
            />
          ))}
        </ChoiceGroup>
      )}
      {draft.performanceFields.includes(DISTANCE_FIELD) && (
        <ChoiceGroup
          legend={say({ key: "modules.training.editor.distanceScale" })}
          error={errors.distanceScale}
        >
          {Object.values(DistanceScale).map((distanceScale) => (
            <Choice
              key={distanceScale}
              type="radio"
              name={`${id}-distance-scale`}
              label={say(DISTANCE_SCALE_TEXT[distanceScale])}
              checked={draft.distanceScale === distanceScale}
              onChange={() => onChange({ distanceScale })}
            />
          ))}
        </ChoiceGroup>
      )}
    </>
  );
}

const roleOf = (value: string): MuscleRole | null =>
  value === "primary" || value === "secondary" ? value : null;

interface VocabularySelectProps {
  label: string;
  none: string;
  items: Choices["families"];
  nameOf: (item: Choices["families"][number]) => string;
  value: string;
  error: FieldErrors[string];
  onChange: (id: string) => void;
}

/** One choice from an administrator-maintained vocabulary, or none. */
function VocabularySelect({
  label,
  none,
  items,
  nameOf,
  value,
  error,
  onChange,
}: VocabularySelectProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <Select
        id={id}
        className={ControlWidth.Medium}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{none}</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {nameOf(item)}
          </option>
        ))}
      </Select>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
