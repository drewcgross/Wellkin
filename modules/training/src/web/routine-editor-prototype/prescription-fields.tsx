/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). One prescription's fields, as an exercise step or a series member shows them.
import { PillToggle, Select } from "@wellkin/core/web";
import { useEditorContext } from "./context.tsx";
import { distanceUnit, estimate, paceUnit } from "./estimate.ts";
import { TextField, TimeField } from "./fields.tsx";
import type { Exercise, GoBy, Prescription, SetTarget } from "./model.ts";
import { fieldId } from "./readiness.ts";
import { t } from "./text.tsx";

export const loadUnit = (units: "metric" | "imperial") => (units === "imperial" ? "lb" : "kg");

export const TARGETS: { value: SetTarget; label: string }[] = [
  { value: "reps", label: "Reps" },
  { value: "time", label: "Time" },
  { value: "failure", label: "To failure" },
];

/** The target choice: core's select. */
export function TargetSelect({
  id,
  label = "What each set targets",
  value,
  onChange,
  fields,
}: {
  id: string;
  label?: string;
  /** The exercise's recording fields: a hold offers Time and To failure, not Reps. */
  fields: readonly string[];
  value: SetTarget;
  onChange: (value: SetTarget) => void;
}) {
  return (
    <div className="flex max-w-full shrink-0 flex-col gap-1" style={{ width: "calc(10ch + 56px)" }}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value as SetTarget)}>
        {TARGETS.filter((o) => o.value === "failure" || fields.includes(o.value)).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

/** The value fields: the target's (reps or a time), then load and RIR where the exercise has them. */
export function StrengthFields({
  owner,
  exercise,
  p,
  onChange,
  timeLabel = "Time",
}: {
  owner: string;
  exercise: Exercise;
  p: Prescription;
  onChange: (change: Partial<Prescription>) => void;
  timeLabel?: string;
}) {
  const { units } = useEditorContext();
  const kg = loadUnit(units);
  return (
    <>
      {p.target === "reps" && (
        <TextField
          id={fieldId(owner, "reps")}
          label="Reps"
          unit="reps"
          inputMode="numeric"
          value={p.reps}
          onChange={(reps) => onChange({ reps })}
        />
      )}
      {p.target === "time" && (
        <TimeField
          id={fieldId(owner, "time")}
          label={timeLabel}
          bare="seconds"
          value={p.time}
          onChange={(time) => onChange({ time })}
        />
      )}
      {exercise.fields.includes("load") && (
        <TextField
          id={fieldId(owner, "load")}
          label={`Load (${kg})`}
          unit={kg}
          inputMode="decimal"
          value={p.load}
          onChange={(load) => onChange({ load })}
        />
      )}
      {exercise.fields.includes("rir") && p.target !== "failure" && (
        <TextField
          id={fieldId(owner, "rir")}
          label="RIR"
          unit="RIR"
          inputMode="numeric"
          value={p.rir}
          onChange={(rir) => onChange({ rir })}
        />
      )}
    </>
  );
}

/**
 * Distance or duration, then pace, then the estimate. In a step the labels show; in a series
 * they are read aloud only, with the unit in them.
 */
export function CardioFields({
  owner,
  exercise,
  p,
  goBy,
  inSeries,
  onChange,
  onGoBy,
  withEstimate = true,
}: {
  owner: string;
  exercise: Exercise;
  p: Prescription;
  goBy: GoBy;
  inSeries: boolean;
  onChange: (change: Partial<Prescription>) => void;
  onGoBy: (goBy: GoBy) => void;
  /** False where the estimate sits elsewhere: a wide series member's, under its name. */
  withEstimate?: boolean;
}) {
  const { units } = useEditorContext();
  const dist = distanceUnit(exercise, units, inSeries);
  const pace = paceUnit(exercise, units);
  const chosenEmpty = goBy === "distance" ? !p.distance : !p.duration;
  const visible = !inSeries;
  return (
    <>
      {!inSeries && chosenEmpty && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm font-semibold" aria-hidden>
            Go by
          </span>
          <PillToggle
            label={t("Go by")}
            options={[
              { value: "distance", label: t("Distance") },
              { value: "duration", label: t("Duration") },
            ]}
            value={goBy}
            onChange={onGoBy}
          />
        </div>
      )}
      <div
        className={`flex flex-wrap items-center ${inSeries ? "gap-x-3 gap-y-2" : "gap-x-4 gap-y-2"}`}
      >
        {goBy === "distance" ? (
          <TextField
            id={fieldId(owner, "distance")}
            label={visible ? "Distance" : `Distance (${dist})`}
            labelHidden={!visible}
            unit={dist}
            inputMode="decimal"
            chars={3}
            value={p.distance}
            onChange={(distance) => onChange({ distance })}
          />
        ) : (
          <TimeField
            id={fieldId(owner, "duration")}
            label="Duration"
            labelHidden={!visible}
            bare={inSeries ? "split" : "minutes"}
            value={p.duration}
            onChange={(duration) => onChange({ duration })}
          />
        )}
        {exercise.fields.includes("pace") && (goBy === "distance" || !inSeries) && (
          <TimeField
            id={fieldId(owner, "pace")}
            label={visible ? "Pace" : `Pace (${pace.label})`}
            labelHidden={!visible}
            bare="minutes"
            // In a series, sized for a pace range (5:30–6:00) plus pace's 8px, as drawn.
            chars={inSeries ? 9 : 11}
            extraWidth={inSeries ? 8 : 0}
            unit={pace.label}
            value={p.pace}
            onChange={(v) => onChange({ pace: v })}
          />
        )}
      </div>
      {withEstimate && <CardioEstimate exercise={exercise} p={p} goBy={goBy} inSeries={inSeries} />}
    </>
  );
}

/** How long a cardio prescription takes, shown and read aloud; nothing when it can't be worked out. */
export function CardioEstimate({
  exercise,
  p,
  goBy,
  inSeries,
}: {
  exercise: Exercise;
  p: Prescription;
  goBy: GoBy;
  inSeries: boolean;
}) {
  const { units } = useEditorContext();
  const est = estimate(exercise, p, goBy, units, inSeries);
  return est ? (
    <p className="text-text-muted text-sm">
      <span aria-hidden>{est.text}</span>
      <span className="sr-only">{est.spoken}</span>
    </p>
  ) : null;
}
