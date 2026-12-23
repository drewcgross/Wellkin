/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant D's step list: one surface, a compact row per step that opens its
// editor in place, a series as one indented group. Reorder by dragging the grip, or focus the
// grip and press ↑/↓ (announced); the row's menu also moves, duplicates and removes.
import { ActionMenu, Tag } from "@wellkin/core/web";
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  MessageSquareText,
  Pause,
  Repeat,
  Sunrise,
  Sunset,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import {
  durationText,
  exercise,
  type ExerciseStep,
  type MemberStep,
  type Routine,
  type SeriesStep,
  type SetP,
  setsSummary,
  setText,
  STEP_NAME,
  type Step,
  type TimedStep,
} from "./data.ts";
import {
  MemberEditor,
  NoteDisclosure,
  Quiet,
  RecoveryInline,
  SeriesTimeline,
  SetsEditor,
} from "./d-editors.tsx";
import {
  findStep,
  moveStep,
  moveTo,
  seriesOf,
  stepMenu,
  TargetField,
  updateStep,
} from "./shared.tsx";
import { t } from "./text.tsx";

export interface ListProps {
  routine: Routine;
  set: (r: Routine) => void;
  open: string | null;
  setOpen: (id: string | null) => void;
  onAddExercises: (seriesId?: string) => void;
  onAddStep: (kind: "rest" | "note", seriesId: string) => void;
}

const KIND_ICON = {
  warmup: Sunrise,
  cooldown: Sunset,
  rest: Pause,
  note: MessageSquareText,
} as const;

export function title(s: Step): string {
  return s.kind === "exercise"
    ? exercise(s.exerciseId).name
    : s.kind === "series"
      ? `${s.rounds} rounds`
      : STEP_NAME[s.kind];
}

/** The collapsed line: what the step prescribes, in the routine's own words. */
function summary(s: Step, member: boolean): string {
  if (s.kind === "exercise") {
    const ex = exercise(s.exerciseId);
    if (member) return setText(ex, s.sets[0] as SetP);
    const warm = s.sets.filter((x) => x.warmUp).length;
    const work = setsSummary(
      ex,
      s.sets.filter((x) => !x.warmUp),
    );
    const recovery = s.recovery && s.sets.length > 1 ? `recovery ${durationText(s.recovery)}` : "";
    return [warm ? `${warm} warm-up` : "", ...work, recovery].filter(Boolean).join(" · ");
  }
  if (s.kind === "note") return s.note || "Empty note";
  if (s.kind === "series")
    return s.recovery ? `recovery ${durationText(s.recovery)} between rounds` : "";
  return [s.duration ? durationText(s.duration) : "", s.note].filter(Boolean).join(" · ");
}

export function StepList(props: ListProps) {
  const { routine, set } = props;
  const [dragging, setDragging] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [focusAfter, setFocusAfter] = useState<string | null>(null);
  useEffect(() => {
    if (!focusAfter) return;
    document.querySelector<HTMLElement>(`[data-grip="${focusAfter}"]`)?.focus();
    setFocusAfter(null);
  }, [focusAfter]);
  const keyMove = (id: string, by: -1 | 1) => {
    const next = moveStep(routine, id, by);
    if (next === routine) return;
    set(next);
    const series = seriesOf(next, id);
    const list = series ? series.steps : next.steps;
    setAnnounce(
      `${title(findStep(next, id) as Step)} moved to position ${list.findIndex((s) => s.id === id) + 1} of ${list.length}`,
    );
    setFocusAfter(id);
  };
  const row = { ...props, dragging, setDragging, keyMove };
  return (
    <>
      <ol className="divide-border flex flex-col divide-y">
        {routine.steps.map((s, i) =>
          s.kind === "series" ? (
            <SeriesGroup key={s.id} step={s} number={i + 1} {...row} />
          ) : (
            <Row key={s.id} step={s} number={i + 1} {...row} />
          ),
        )}
      </ol>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </>
  );
}

interface RowProps extends ListProps {
  step: Step;
  number: number | string;
  member?: boolean;
  dragging: string | null;
  setDragging: (id: string | null) => void;
  keyMove: (id: string, by: -1 | 1) => void;
}

function Grip({ step, keyMove, setDragging }: Pick<RowProps, "step" | "keyMove" | "setDragging">) {
  return (
    <button
      type="button"
      data-grip={step.id}
      draggable
      aria-label={`Reorder ${title(step)}`}
      aria-description="Press up or down arrow to move"
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", step.id);
        event.dataTransfer.effectAllowed = "move";
        setDragging(step.id);
      }}
      onDragEnd={() => setDragging(null)}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          keyMove(step.id, event.key === "ArrowUp" ? -1 : 1);
        }
      }}
      className="text-text-muted hover:text-text flex min-h-11 w-8 shrink-0 cursor-grab items-center justify-center"
    >
      <GripVertical aria-hidden className="size-4" />
    </button>
  );
}

/** Drop handling for a row: the upper half drops before it, the lower half after. */
function useDrop(step: Step, props: RowProps) {
  const [edge, setEdge] = useState<"before" | "after" | null>(null);
  return {
    edge,
    handlers: {
      onDragOver: (event: React.DragEvent) => {
        if (!props.dragging || props.dragging === step.id) return;
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        setEdge(event.clientY < box.top + box.height / 2 ? "before" : "after");
      },
      onDragLeave: () => setEdge(null),
      onDrop: (event: React.DragEvent) => {
        event.preventDefault();
        const id = event.dataTransfer.getData("text/plain");
        if (id && edge) props.set(moveTo(props.routine, id, step.id, edge));
        setEdge(null);
        props.setDragging(null);
      },
    },
  };
}

function RowLine({
  step,
  number,
  member = false,
  children,
  ...props
}: RowProps & { children?: ReactNode }) {
  const expanded = props.open === step.id;
  const Icon = step.kind in KIND_ICON ? KIND_ICON[step.kind as keyof typeof KIND_ICON] : null;
  const ex = step.kind === "exercise" ? exercise(step.exerciseId) : null;
  const text = summary(step, member);
  return (
    <div className="flex items-start gap-1">
      <Grip step={step} keyMove={props.keyMove} setDragging={props.setDragging} />
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => props.setOpen(expanded ? null : step.id)}
        className="flex min-h-11 min-w-0 grow items-start gap-2 py-2.5 text-left"
      >
        <span
          aria-hidden
          className="text-text-muted w-5 shrink-0 pt-0.5 text-right text-sm tabular-nums"
        >
          {number}
        </span>
        {Icon && <Icon aria-hidden className="text-text-muted mt-1 size-4 shrink-0" />}
        {step.kind === "series" && <Repeat aria-hidden className="mt-1 size-4 shrink-0" />}
        <span className="flex min-w-0 flex-col sm:flex-row sm:gap-3">
          <span
            className={`shrink-0 ${ex || step.kind === "series" ? "font-semibold" : "text-text-muted"} ${step.kind === "note" ? "sr-only" : ""}`}
          >
            {title(step)}
          </span>
          {text && (
            <span
              className={`text-text-muted min-w-0 text-sm sm:pt-0.5 ${expanded ? "" : "sm:truncate"} ${step.kind === "note" ? "italic" : ""}`}
            >
              {text}
            </span>
          )}
        </span>
      </button>
      {ex?.retired && (
        <span className="pt-2.5">
          <Tag>Retired</Tag>
        </span>
      )}
      {ex?.changed && <span className="text-text-muted pt-3 text-sm">Changed</span>}
      {expanded ? (
        <ChevronDown
          aria-hidden
          className="text-text-muted mt-3.5 hidden size-4 shrink-0 sm:block"
        />
      ) : (
        <ChevronRight
          aria-hidden
          className="text-text-muted mt-3.5 hidden size-4 shrink-0 sm:block"
        />
      )}
      <ActionMenu
        label={t(`Actions for ${title(step)}`)}
        items={stepMenu(props.routine, step.id, props.set)}
      />
      {children}
    </div>
  );
}

function Row(props: RowProps) {
  const { step, routine, set } = props;
  const drop = useDrop(step, props);
  const change = <S extends Step>(next: S) => set(updateStep<S>(routine, step.id, () => next));
  const expanded = props.open === step.id;
  return (
    <li
      {...drop.handlers}
      className={`${drop.edge === "before" ? "border-t-primary border-t-2" : ""} ${drop.edge === "after" ? "border-b-primary border-b-2" : ""} ${props.dragging === step.id ? "opacity-50" : ""} ${expanded ? "bg-bg/60" : ""}`}
    >
      <RowLine {...props} />
      {expanded && (
        <div className="flex flex-col gap-2 pr-2 pb-3 pl-3 sm:pl-16">
          {step.kind === "exercise" && step.exerciseId && exercise(step.exerciseId).changed && (
            <ChangedLine step={step} />
          )}
          {step.kind === "exercise" &&
            (props.member ? (
              <MemberEditor step={step} onChange={(s) => change<ExerciseStep>(s)} />
            ) : (
              <SetsEditor step={step} onChange={(s) => change<ExerciseStep>(s)} />
            ))}
          {(step.kind === "warmup" || step.kind === "cooldown" || step.kind === "rest") && (
            <TimedEditor step={step} onChange={change} />
          )}
          {step.kind === "note" && (
            <textarea
              aria-label="Note"
              autoFocus
              rows={2}
              value={step.note}
              onChange={(event) => change({ ...step, note: event.target.value })}
              className="border-border-strong bg-surface field-sizing-content rounded-lg border px-3 py-2"
            />
          )}
        </div>
      )}
    </li>
  );
}

function ChangedLine({ step }: { step: ExerciseStep }) {
  const ex = exercise(step.exerciseId);
  return (
    <p className="text-text-muted text-sm">
      {ex.name} has changed since it was added ({ex.changed?.now}).{" "}
      <Quiet onClick={() => {}}>Review changes</Quiet>
    </p>
  );
}

function TimedEditor({ step, onChange }: { step: TimedStep; onChange: (s: TimedStep) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="flex items-center gap-2 text-sm">
        <span className="font-semibold">Duration</span>
        <TargetField
          field="time"
          label={`Duration, ${STEP_NAME[step.kind]}`}
          target={step.duration}
          width="w-32"
          onChange={(duration) => onChange({ ...step, duration })}
        />
      </span>
      <NoteDisclosure
        label="Note"
        value={step.note}
        onChange={(note) => onChange({ ...step, note })}
      />
    </div>
  );
}

function SeriesGroup(props: RowProps & { step: SeriesStep }) {
  const { step, routine, set } = props;
  const drop = useDrop(step, props);
  const change = (next: SeriesStep) => set(updateStep<SeriesStep>(routine, step.id, () => next));
  const expanded = props.open === step.id;
  return (
    <li className={`${props.dragging === step.id ? "opacity-50" : ""}`}>
      <div
        {...drop.handlers}
        className={`${drop.edge === "before" ? "border-t-primary border-t-2" : ""}`}
      >
        <RowLine {...props} />
      </div>
      <div className="flex flex-col gap-2 pr-2 pb-2 pl-3 sm:pl-16">
        {expanded && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <label className="flex items-center gap-2 text-sm">
              <span className="font-semibold">Rounds</span>
              <input
                type="number"
                min={1}
                value={step.rounds}
                onChange={(event) =>
                  change({ ...step, rounds: Math.max(1, Number(event.target.value) || 1) })
                }
                className="border-border-strong bg-surface min-h-11 w-16 rounded-lg border px-2"
              />
            </label>
            {step.rounds > 1 && (
              <RecoveryInline
                between="rounds"
                value={step.recovery}
                onChange={(recovery) => change({ ...step, recovery })}
              />
            )}
            <NoteDisclosure
              label="Note for the series"
              value={step.note}
              onChange={(note) => change({ ...step, note })}
            />
          </div>
        )}
        <SeriesTimeline series={step} />
      </div>
      <ol
        aria-label={`Each of the ${step.rounds} rounds`}
        className="border-border-strong divide-border mb-2 ml-4 divide-y border-l sm:ml-10"
      >
        {step.steps.map((m: MemberStep, i) => (
          <Row
            key={m.id}
            {...props}
            step={m}
            number={`${props.number}${String.fromCharCode(97 + i)}`}
            member
          />
        ))}
        {step.steps.length === 0 && (
          <li className="text-text-muted py-2 pl-4 text-sm">Add what each round repeats.</li>
        )}
        <li className="flex flex-wrap gap-x-4 pl-4">
          <Quiet onClick={() => props.onAddExercises(step.id)}>+ Exercises</Quiet>
          <Quiet onClick={() => props.onAddStep("rest", step.id)}>+ Rest</Quiet>
          <Quiet onClick={() => props.onAddStep("note", step.id)}>+ Note</Quiet>
        </li>
      </ol>
      <div {...drop.handlers} className={`h-1 ${drop.edge === "after" ? "bg-primary" : ""}`} />
    </li>
  );
}
