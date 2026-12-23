/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295). Prescription controls variants A and C share: the set table, a series
// member's one prescription, a timed step's duration, recovery and step notes.
import { ActionMenu } from "@wellkin/core/web";
import { useState } from "react";
import {
  type Exercise,
  type ExerciseStep,
  FIELD_NAME,
  FIELD_ORDER,
  FIELD_SHORT,
  type NoteStep,
  type SetP,
  type Target,
  type TimedStep,
} from "./data.ts";
import {
  AddLink,
  addSet,
  loadHint,
  NoteField,
  perSideHint,
  setTarget,
  t,
  TargetField,
  unitFor,
  updateSet,
} from "./shared.tsx";

const setLabel = (sets: readonly SetP[], index: number): string => {
  const set = sets[index] as SetP;
  if (set.warmUp) return "Warm-up";
  return String(sets.slice(0, index + 1).filter((s) => !s.warmUp).length);
};

/** Every set as a row, a column per field the exercise records, in catalogue order. */
export function SetTable({
  ex,
  step,
  onChange,
}: {
  ex: Exercise;
  step: ExerciseStep;
  onChange: (step: ExerciseStep) => void;
}) {
  const fields = FIELD_ORDER.filter((f) => ex.fields.includes(f));
  const [noting, setNoting] = useState<ReadonlySet<string>>(new Set());
  const hints = [perSideHint(ex), loadHint(ex)].filter(Boolean);
  return (
    <div className="flex flex-col gap-2">
      {hints.length > 0 && <p className="text-text-muted text-sm">{hints.join(" ")}</p>}
      <table className="w-full border-separate border-spacing-x-2 border-spacing-y-1 text-left">
        <caption className="sr-only">Sets of {ex.name}</caption>
        <thead>
          <tr className="text-text-muted text-sm">
            <th scope="col" className="w-16 font-semibold">
              Set
            </th>
            {fields.map((f) => (
              <th key={f} scope="col" className="font-semibold">
                <abbr title={FIELD_NAME[f]} className="no-underline">
                  {FIELD_SHORT[f]}
                </abbr>
              </th>
            ))}
            <th scope="col" className="sr-only">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {step.sets.map((set, index) => {
            const label = setLabel(step.sets, index);
            const name = set.warmUp ? `warm-up set ${index + 1}` : `set ${label}`;
            const conflict =
              set.targets.rir &&
              (set.targets.repetitions?.kind === "failure" || set.targets.hold?.kind === "failure");
            const showNote = set.note !== "" || noting.has(set.id);
            return [
              <tr key={set.id} className={set.warmUp ? "text-text-muted" : ""}>
                <th
                  scope="row"
                  className={`text-sm ${set.warmUp ? "font-normal italic" : "font-semibold"}`}
                >
                  {label}
                </th>
                {fields.map((f) => (
                  <td key={f}>
                    <TargetField
                      field={f}
                      label={`${FIELD_NAME[f]}, ${name}`}
                      target={set.targets[f]}
                      unit={unitFor(f)}
                      width={f === "setting" ? "w-28" : "w-24"}
                      invalid={
                        conflict && f === "rir"
                          ? "To failure leaves no reps in reserve."
                          : undefined
                      }
                      onChange={(target) =>
                        onChange(updateSet(step, set.id, setTarget(set, f, target)))
                      }
                    />
                  </td>
                ))}
                <td className="w-11">
                  <ActionMenu
                    label={t(`Actions for ${name}`)}
                    items={[
                      {
                        label: t(set.warmUp ? "Make it a working set" : "Make it a warm-up set"),
                        onSelect: () => onChange(updateSet(step, set.id, { warmUp: !set.warmUp })),
                      },
                      ...(showNote
                        ? []
                        : [
                            {
                              label: t("Add a note"),
                              onSelect: () => setNoting(new Set([...noting, set.id])),
                            },
                          ]),
                      {
                        label: t("Duplicate set"),
                        onSelect: () =>
                          onChange({
                            ...step,
                            sets: step.sets.flatMap((s) =>
                              s.id === set.id ? [s, { ...s, id: `${s.id}c${Date.now()}` }] : [s],
                            ),
                          }),
                      },
                      ...(step.sets.length > 1
                        ? [
                            {
                              label: t("Remove set"),
                              destructive: true,
                              onSelect: () =>
                                onChange({
                                  ...step,
                                  sets: step.sets.filter((s) => s.id !== set.id),
                                }),
                            },
                          ]
                        : []),
                    ]}
                  />
                </td>
              </tr>,
              showNote ? (
                <tr key={`${set.id}-note`}>
                  <td />
                  <td colSpan={fields.length}>
                    <NoteField
                      label={`Note for ${name}`}
                      rows={1}
                      value={set.note}
                      autoFocus={set.note === ""}
                      onChange={(note) => onChange(updateSet(step, set.id, { note }))}
                    />
                  </td>
                  <td />
                </tr>
              ) : null,
            ];
          })}
        </tbody>
      </table>
      <AddLink onClick={() => onChange(addSet(step))}>Add a set</AddLink>
    </div>
  );
}

/** One prescription for every round: the fields inline, labelled. */
export function MemberPrescription({
  ex,
  step,
  onChange,
}: {
  ex: Exercise;
  step: ExerciseStep;
  onChange: (step: ExerciseStep) => void;
}) {
  const set = step.sets[0] as SetP;
  const fields = FIELD_ORDER.filter((f) => ex.fields.includes(f));
  return (
    <div className="flex flex-wrap gap-3">
      {fields.map((f) => (
        <TargetField
          key={f}
          field={f}
          visibleLabel={FIELD_SHORT[f]}
          label={`${FIELD_NAME[f]}, ${ex.name}`}
          target={set.targets[f]}
          unit={unitFor(f)}
          onChange={(target) => onChange(updateSet(step, set.id, setTarget(set, f, target)))}
        />
      ))}
    </div>
  );
}

export function DurationField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Target | null;
  onChange: (value: Target | null) => void;
}) {
  return (
    <TargetField
      field="time"
      visibleLabel={label}
      label={label}
      target={value}
      width="w-32"
      onChange={onChange}
    />
  );
}

/** Recovery is offered, never added: "+ Add recovery between sets" until there is one. */
export function RecoveryField({
  between,
  value,
  onChange,
}: {
  between: "sets" | "rounds";
  value: Target | null;
  onChange: (value: Target | null) => void;
}) {
  const [open, setOpen] = useState(value !== null);
  if (!open)
    return <AddLink onClick={() => setOpen(true)}>{`Add recovery between ${between}`}</AddLink>;
  return (
    <div className="flex items-end gap-2">
      <DurationField label={`Recovery between ${between}`} value={value} onChange={onChange} />
      <button
        type="button"
        className="text-text-muted min-h-11 text-sm hover:underline"
        onClick={() => {
          onChange(null);
          setOpen(false);
        }}
      >
        Remove recovery
      </button>
    </div>
  );
}

export function StepNote({
  value,
  onChange,
  label = "Note",
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(value !== "");
  if (!open) return <AddLink onClick={() => setOpen(true)}>Add a note</AddLink>;
  return <NoteField label={label} value={value} autoFocus={value === ""} onChange={onChange} />;
}

export function TimedFields({
  step,
  onChange,
}: {
  step: TimedStep;
  onChange: (s: TimedStep) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <DurationField
        label="Duration"
        value={step.duration}
        onChange={(duration) => onChange({ ...step, duration })}
      />
      <StepNote value={step.note} onChange={(note) => onChange({ ...step, note })} />
    </div>
  );
}

export function NoteStepField({
  step,
  onChange,
}: {
  step: NoteStep;
  onChange: (s: NoteStep) => void;
}) {
  return (
    <NoteField
      label="Note"
      value={step.note}
      rows={2}
      autoFocus={step.note === ""}
      onChange={(note) => onChange({ ...step, note })}
    />
  );
}
