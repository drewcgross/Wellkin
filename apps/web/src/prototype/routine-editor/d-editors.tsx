/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant D's in-place editors: a compact set table, a series member's one
// prescription inline, a timed step's duration, notes behind "Note", and the series' timeline,
// drawn only when every activity in a round has a known fixed duration.
import { ActionMenu } from "@wellkin/core/web";
import { useState } from "react";
import {
  clock,
  type Exercise,
  type ExerciseStep,
  exercise,
  FIELD_NAME,
  FIELD_ORDER,
  FIELD_SHORT,
  newId,
  type SeriesStep,
  type SetP,
  type Target,
} from "./data.ts";
import {
  addSet,
  loadHint,
  perSideHint,
  setTarget,
  TargetField,
  unitFor,
  updateSet,
} from "./shared.tsx";
import { t } from "./text.tsx";

/** A quiet text action, smaller than Core's add action, for the expanded editor's last line. */
export function Quiet({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-primary min-h-11 text-sm font-semibold hover:underline"
    >
      {children}
    </button>
  );
}

/** A note, disclosed: "Note" until opened or written, then a small field. */
export function NoteDisclosure({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(value !== "");
  if (!open) return <Quiet onClick={() => setOpen(true)}>+ Note</Quiet>;
  return (
    <label className="flex w-full flex-col gap-1">
      <span className="text-sm font-semibold">{label}</span>
      <textarea
        rows={1}
        autoFocus={value === ""}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-border-strong bg-surface field-sizing-content min-h-11 rounded-lg border px-3 py-2"
      />
    </label>
  );
}

/** Recovery, disclosed: offered as an action, a field once wanted. */
export function RecoveryInline({
  between,
  value,
  onChange,
}: {
  between: "sets" | "rounds";
  value: Target | null;
  onChange: (v: Target | null) => void;
}) {
  const [open, setOpen] = useState(value !== null);
  if (!open) return <Quiet onClick={() => setOpen(true)}>{`+ Recovery between ${between}`}</Quiet>;
  return (
    <span className="flex items-center gap-2 text-sm">
      <span className="font-semibold">Recovery</span>
      <TargetField
        field="time"
        label={`Recovery between ${between}`}
        target={value}
        width="w-28"
        onChange={onChange}
      />
      <span className="text-text-muted">between {between}</span>
    </span>
  );
}

const fieldsOf = (ex: Exercise) => FIELD_ORDER.filter((f) => ex.fields.includes(f));

export function SetsEditor({
  step,
  onChange,
}: {
  step: ExerciseStep;
  onChange: (s: ExerciseStep) => void;
}) {
  const ex = exercise(step.exerciseId);
  const fields = fieldsOf(ex);
  const [noting, setNoting] = useState<ReadonlySet<string>>(new Set());
  const hint = [perSideHint(ex), loadHint(ex)].filter(Boolean).join(" ");
  let working = 0;
  return (
    <div className="flex min-w-0 flex-col gap-1 overflow-x-auto">
      <div
        className="grid w-fit items-center gap-x-1 gap-y-1 sm:gap-x-2"
        style={{ gridTemplateColumns: `auto repeat(${fields.length}, auto) 2.75rem` }}
      >
        <span className="text-text-muted text-sm">Set</span>
        {fields.map((f) => (
          <span key={f} className="text-text-muted text-sm" title={FIELD_NAME[f]}>
            {FIELD_SHORT[f]}
          </span>
        ))}
        <span />
        {step.sets.map((set) => {
          const label = set.warmUp ? "Warm-up" : String(++working);
          const name = set.warmUp ? "warm-up set" : `set ${label}`;
          const conflict =
            set.targets.rir &&
            (set.targets.repetitions?.kind === "failure" || set.targets.hold?.kind === "failure");
          const showNote = set.note !== "" || noting.has(set.id);
          return [
            <span
              key={`${set.id}l`}
              className={`text-sm ${set.warmUp ? "text-text-muted italic" : "font-semibold"}`}
            >
              {label}
            </span>,
            ...fields.map((f) => (
              <TargetField
                key={`${set.id}${f}`}
                field={f}
                label={`${FIELD_NAME[f]}, ${name}`}
                target={set.targets[f]}
                unit={unitFor(f)}
                width={f === "setting" ? "w-24 sm:w-28" : "w-16 sm:w-20"}
                invalid={conflict && f === "rir" ? "To failure leaves none in reserve." : undefined}
                onChange={(target) => onChange(updateSet(step, set.id, setTarget(set, f, target)))}
              />
            )),
            <ActionMenu
              key={`${set.id}m`}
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
                        s.id === set.id ? [s, { ...s, id: newId() }] : [s],
                      ),
                    }),
                },
                ...(step.sets.length > 1
                  ? [
                      {
                        label: t("Remove set"),
                        destructive: true,
                        onSelect: () =>
                          onChange({ ...step, sets: step.sets.filter((s) => s.id !== set.id) }),
                      },
                    ]
                  : []),
              ]}
            />,
            showNote ? (
              <label
                key={`${set.id}n`}
                className="col-span-full col-start-2 flex items-center gap-2 text-sm"
              >
                <span className="text-text-muted shrink-0">Note</span>
                <input
                  autoFocus={set.note === ""}
                  value={set.note}
                  aria-label={`Note for ${name}`}
                  onChange={(event) =>
                    onChange(updateSet(step, set.id, { note: event.target.value }))
                  }
                  className="border-border-strong bg-surface min-h-11 w-full rounded-lg border px-2"
                />
              </label>
            ) : null,
          ];
        })}
      </div>
      {hint && <p className="text-text-muted text-sm">{hint}</p>}
      <div className="flex flex-wrap items-center gap-x-4">
        <Quiet onClick={() => onChange(addSet(step))}>+ Set</Quiet>
        {step.sets.length > 1 && (
          <RecoveryInline
            between="sets"
            value={step.recovery}
            onChange={(recovery) => onChange({ ...step, recovery })}
          />
        )}
        <NoteDisclosure
          label="Note"
          value={step.note}
          onChange={(note) => onChange({ ...step, note })}
        />
      </div>
    </div>
  );
}

/** A series member: one prescription, every round, its fields in a row. */
export function MemberEditor({
  step,
  onChange,
}: {
  step: ExerciseStep;
  onChange: (s: ExerciseStep) => void;
}) {
  const ex = exercise(step.exerciseId);
  const set = step.sets[0] as SetP;
  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
      {fieldsOf(ex).map((f) => (
        <TargetField
          key={f}
          field={f}
          visibleLabel={FIELD_SHORT[f]}
          label={`${FIELD_NAME[f]}, ${ex.name}`}
          target={set.targets[f]}
          unit={unitFor(f)}
          width="w-20"
          onChange={(target) => onChange(updateSet(step, set.id, setTarget(set, f, target)))}
        />
      ))}
      <NoteDisclosure
        label="Note"
        value={step.note}
        onChange={(note) => onChange({ ...step, note })}
      />
    </div>
  );
}

// ---------- the series timeline: only from durations the routine states

const fixedSeconds = (target: Target | undefined | null) =>
  target?.kind === "fixed" ? target.value : null;

interface Segment {
  label: string;
  seconds: number;
  rest: boolean;
}

export function roundSegments(series: SeriesStep): Segment[] | null {
  const segments: Segment[] = [];
  for (const m of series.steps) {
    if (m.kind === "note") continue;
    if (m.kind === "rest") {
      const s = fixedSeconds(m.duration);
      if (s === null) return null;
      segments.push({ label: "Rest", seconds: s, rest: true });
      continue;
    }
    const set = m.sets[0] as SetP;
    const s = fixedSeconds(set.targets.duration) ?? fixedSeconds(set.targets.hold);
    if (s === null) return null;
    segments.push({ label: exercise(m.exerciseId).name, seconds: s, rest: false });
  }
  return segments.length > 0 ? segments : null;
}

/**
 * One round drawn to scale, then the rounds and their recovery. Nothing is drawn unless every
 * activity's duration is stated: a missing one is never guessed.
 */
export function SeriesTimeline({ series }: { series: SeriesStep }) {
  const segments = roundSegments(series);
  if (!segments) return null;
  const round = segments.reduce((sum, s) => sum + s.seconds, 0);
  const recovery = fixedSeconds(series.recovery);
  const total = round * series.rounds + (recovery ?? 0) * (series.rounds - 1);
  const known = series.recovery === null || recovery !== null;
  return (
    <div className="flex flex-col gap-1">
      <div aria-hidden className="flex h-6 w-full max-w-md gap-0.5">
        {segments.map((s, i) => (
          <div
            key={i}
            style={{ flexGrow: s.seconds }}
            className={`text-text flex min-w-0 basis-0 items-center overflow-hidden rounded px-1 text-xs whitespace-nowrap ${s.rest ? "border-border-strong border border-dashed" : "bg-border"}`}
          >
            {s.label} {clock(s.seconds)}
          </div>
        ))}
      </div>
      <p className="text-text-muted text-sm">
        <span className="sr-only">
          Each round: {segments.map((s) => `${s.label} ${clock(s.seconds)}`).join(", ")}.{" "}
        </span>
        {clock(round)} a round{known ? ` · ${clock(total)} in all` : ""}
      </p>
    </div>
  );
}
