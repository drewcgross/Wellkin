/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's series: the dark Evergreen block. Left, how it runs: the round
// count, its note, recovery between rounds. Right, what each round does. When it's where the
// library adds, it's ringed and says so. A round drawn to scale only from stated durations.
import { ActionMenu, type ActionMenuItem } from "@wellkin/core/web";
import { Timer } from "lucide-react";
import {
  exercise,
  type ExerciseStep,
  type MemberStep,
  type SeriesStep,
  type SetP,
  type Target,
} from "./data.ts";
import { dur, durText, fieldsOf, HEADING, isTimeField } from "./e-data.ts";
import { FieldInput, RecoveryInput } from "./e-exercise.tsx";
import { Quiet, QuietText, Stepper, ValueInput } from "./e-inputs.tsx";
import { setTarget, updateSet } from "./shared.tsx";
import { t } from "./text.tsx";

const DARK_MENU = "text-on-brand-surface hover:bg-on-brand-surface/15";

export interface SeriesProps {
  step: SeriesStep;
  number: number;
  onChange: (s: SeriesStep) => void;
  menu: readonly ActionMenuItem[];
  memberMenu: (id: string) => readonly ActionMenuItem[];
  noting: boolean;
  isDestination: boolean;
  onAddHere: () => void;
  onEndInstead: () => void;
  onAddMember: (kind: "rest" | "note") => void;
}

const shift = (t: Target | null, by: number): Target | null => {
  if (!t) return by > 0 ? { kind: "fixed", value: 60 } : null;
  if (t.kind === "fixed") return t.value + by <= 0 ? null : { kind: "fixed", value: t.value + by };
  if (t.kind === "range")
    return t.low + by <= 0 ? t : { kind: "range", low: t.low + by, high: t.high + by };
  return t;
};

export function SeriesBlock(props: SeriesProps) {
  const { step, number, onChange, menu, isDestination } = props;
  let letter = 0;
  return (
    <section
      data-step={step.id}
      aria-label={`Series ${number}, ${step.rounds} rounds`}
      className={`surface-brand bg-brand-surface text-on-brand-surface rounded-2xl px-3 py-4 sm:px-6 ${isDestination ? "ring-selected ring-offset-bg ring-4 ring-offset-2" : ""}`}
    >
      <div className="flex items-center gap-3">
        <span className="text-on-brand-surface w-5 text-right tabular-nums">{number}</span>
        <h4 className="text-on-brand-surface grow text-lg font-semibold">Series</h4>
        <ActionMenu label={t(`Actions for series ${number}`)} items={menu} className={DARK_MENU} />
      </div>
      <div className="mt-2 grid gap-x-8 gap-y-4 md:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-3 md:pl-8">
          <Stepper
            what="rounds"
            dark
            onStep={(by) => onChange({ ...step, rounds: Math.max(1, step.rounds + by) })}
          >
            <ValueInput
              look="underline"
              dark
              large
              align="left"
              width="w-20"
              label={`Rounds, series ${number}`}
              unit="rounds"
              inputMode="numeric"
              value={String(step.rounds)}
              onCommit={(raw) => {
                const n = Number(raw);
                if (!Number.isInteger(n) || n < 1 || n > 99) return "Use 1 to 99 rounds.";
                onChange({ ...step, rounds: n });
                return null;
              }}
            />
          </Stepper>
          {(step.note !== "" || props.noting) && (
            <QuietText
              dark
              autoFocus={step.note === ""}
              label={`Note, series ${number}`}
              value={step.note}
              placeholder="How to do the series"
              onChange={(note) => onChange({ ...step, note })}
            />
          )}
          {step.rounds > 1 && (
            <div className="border-on-brand-surface/30 flex flex-col border-t pt-3">
              <span className="text-on-brand-surface text-sm">Recovery between rounds</span>
              <Stepper
                what="recovery between rounds"
                dark
                onStep={(by) => onChange({ ...step, recovery: shift(step.recovery, by * 15) })}
              >
                <RecoveryInput
                  dark
                  label={`Recovery between rounds, series ${number}`}
                  value={step.recovery}
                  onChange={(recovery) => onChange({ ...step, recovery })}
                />
              </Stepper>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col">
          <ol className="divide-on-brand-surface/25 flex flex-col divide-y">
            {step.steps.map((m) => (
              <li
                key={m.id}
                data-step={m.id}
                className="flex items-start gap-2 py-2 transition-colors"
              >
                <Member
                  m={m}
                  label={
                    m.kind === "exercise" ? `${number}${String.fromCharCode(97 + letter++)}` : ""
                  }
                  series={step}
                  onChange={onChange}
                />
                <ActionMenu
                  label={t(`Actions for ${memberName(m)}`)}
                  items={props.memberMenu(m.id)}
                  className={DARK_MENU}
                />
              </li>
            ))}
            {step.steps.length === 0 && (
              <li className="text-on-brand-surface py-2 text-sm">
                No exercises yet. Each round does what's added here.
              </li>
            )}
          </ol>
          <div className="border-on-brand-surface/25 flex flex-wrap items-center gap-x-5 border-t">
            {isDestination ? (
              <p
                className="text-selected flex min-h-11 flex-wrap items-center gap-x-3 font-semibold"
                aria-live="polite"
              >
                Adding here from the library
                <Quiet dark onClick={props.onEndInstead}>
                  Add to end instead
                </Quiet>
              </p>
            ) : (
              <Quiet dark onClick={props.onAddHere}>
                + Add to series
              </Quiet>
            )}
            <Quiet dark onClick={() => props.onAddMember("rest")}>
              + Rest
            </Quiet>
            <Quiet dark onClick={() => props.onAddMember("note")}>
              + Note
            </Quiet>
          </div>
        </div>
      </div>
      <RoundBar series={step} />
    </section>
  );
}

const memberName = (m: MemberStep) =>
  m.kind === "exercise" ? exercise(m.exerciseId).name : m.kind === "rest" ? "rest" : "note";

function Member({
  m,
  label,
  series,
  onChange,
}: {
  m: MemberStep;
  label: string;
  series: SeriesStep;
  onChange: (s: SeriesStep) => void;
}) {
  const put = (next: MemberStep) =>
    onChange({ ...series, steps: series.steps.map((s) => (s.id === m.id ? next : s)) });
  if (m.kind === "rest")
    return (
      <span className="text-on-brand-surface flex grow items-end gap-3 pl-8">
        <Timer aria-hidden className="mb-3 size-4" />
        <span className="pb-2.5">Rest</span>
        <RecoveryInput
          dark
          label="Rest, in the series"
          value={m.duration}
          onChange={(duration) => put({ ...m, duration })}
        />
      </span>
    );
  if (m.kind === "note")
    return (
      <span className="grow pl-8 italic">
        <QuietText
          dark
          label="Note, in the series"
          value={m.note}
          placeholder="Write a note"
          onChange={(note) => put({ ...m, note })}
        />
      </span>
    );
  const ex = exercise(m.exerciseId);
  const set = m.sets[0] as SetP;
  return (
    <div className="flex min-w-0 grow flex-wrap items-start gap-x-4 gap-y-1">
      <div className="flex min-w-0 grow basis-48 gap-3 pt-2.5">
        <span className="text-on-brand-surface w-5 shrink-0 text-right tabular-nums">{label}</span>
        <span className="min-w-0">
          <span className="font-semibold text-pretty">{ex.name}</span>
          {ex.retired && <span className="text-on-brand-surface ml-2 text-sm">· Retired</span>}
          {m.note && <span className="text-on-brand-surface block text-sm italic">{m.note}</span>}
        </span>
      </div>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1 sm:pl-8">
        {fieldsOf(ex).map((f) => (
          <FieldInput
            key={f}
            ex={ex}
            f={f}
            dark
            look="outline"
            withUnit
            label={`${HEADING[f]}, ${ex.name}`}
            target={set.targets[f]}
            onChange={(target) =>
              put(updateSet(m as ExerciseStep, set.id, setTarget(set, f, target)))
            }
          />
        ))}
      </div>
    </div>
  );
}

/** Each round to scale, when every activity in it states a fixed duration. Nothing is guessed. */
function RoundBar({ series }: { series: SeriesStep }) {
  const parts: { name: string; seconds: number; rest: boolean }[] = [];
  for (const m of series.steps) {
    if (m.kind === "note") continue;
    const target =
      m.kind === "rest"
        ? m.duration
        : ((m.sets[0] as SetP).targets.duration ?? (m.sets[0] as SetP).targets.hold);
    if (target?.kind !== "fixed") return null;
    const ex = m.kind === "exercise" ? exercise(m.exerciseId) : null;
    if (ex && !fieldsOf(ex).some(isTimeField)) return null;
    parts.push({
      name: ex ? ex.name.toLowerCase() : "rest",
      seconds: target.value,
      rest: m.kind === "rest",
    });
  }
  if (parts.length === 0) return null;
  const round = parts.reduce((s, p) => s + p.seconds, 0);
  return (
    <div className="mt-4 flex flex-col gap-1.5">
      <p className="text-sm">
        Each round{" "}
        <span className="text-on-brand-surface">· {durText({ kind: "fixed", value: round })}</span>
      </p>
      <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        {parts.map((p, i) => (
          <span
            key={i}
            style={{ flexGrow: p.seconds }}
            className={`basis-0 ${p.rest ? "bg-on-brand-surface/30" : i % 2 === 0 ? "bg-selected" : "bg-selected/60"}`}
          />
        ))}
      </div>
      <p className="text-on-brand-surface flex flex-wrap justify-between gap-x-4 text-sm">
        {parts.map((p, i) => (
          <span key={i}>
            {dur(p.seconds)} {p.name}
          </span>
        ))}
      </p>
    </div>
  );
}
