/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's exercise: a white card. Simple (every set alike) edits in one line;
// customized opens a set table, and reads as a short summary when closed. Done only closes the
// table: the routine is saved as a whole.
import { ActionMenu, type ActionMenuItem } from "@wellkin/core/web";
import { MessageSquareText } from "lucide-react";
import { useState } from "react";
import {
  type Exercise,
  type ExerciseStep,
  exercise,
  type Field,
  newId,
  type SetP,
  type Target,
} from "./data.ts";
import {
  customSummary,
  durText,
  fieldsOf,
  fieldText,
  HEADING,
  isSimple,
  isTimeField,
  parseDur,
  parseField,
  UNIT,
} from "./e-data.ts";
import { type Look, Quiet, QuietText, ValueInput } from "./e-inputs.tsx";
import { addSet, ExerciseIndications, setTarget, updateSet } from "./shared.tsx";
import { t } from "./text.tsx";

const SHORT_UNIT: Partial<Record<Field, string>> = {
  repetitions: "reps",
  rir: "RIR",
  hold: "hold",
  setting: "setting",
  ...UNIT,
};

export function FieldInput({
  ex,
  f,
  target,
  onChange,
  look,
  dark,
  label,
  withUnit,
}: {
  ex: Exercise;
  f: Field;
  target: Target | undefined;
  onChange: (t: Target | null) => void;
  look: Look;
  dark?: boolean;
  label: string;
  withUnit: boolean;
}) {
  return (
    <ValueInput
      look={look}
      dark={dark}
      label={label}
      unit={withUnit ? SHORT_UNIT[f] : undefined}
      width={isTimeField(f) || f === "setting" || target?.kind === "failure" ? "w-28" : "w-16"}
      value={fieldText(f, target)}
      inputMode={isTimeField(f) || f === "setting" ? "text" : "numeric"}
      onCommit={(raw) => {
        const r = parseField(f, raw, ex.activity === "Cardio");
        if ("error" in r) return r.error;
        onChange(r.target);
        return null;
      }}
    />
  );
}

export function RecoveryInput({
  value,
  onChange,
  label,
  dark,
  large,
}: {
  value: Target | null;
  onChange: (t: Target | null) => void;
  label: string;
  dark?: boolean;
  large?: boolean;
}) {
  return (
    <ValueInput
      look="underline"
      dark={dark}
      large={large}
      align="left"
      width={large ? "w-40" : "w-28"}
      label={label}
      placeholder={large ? "None" : "–"}
      value={durText(value)}
      onCommit={(raw) => {
        const r = parseDur(raw, "min");
        if ("error" in r) return r.error;
        onChange(r.target);
        return null;
      }}
    />
  );
}

interface CardProps {
  step: ExerciseStep;
  number: number;
  onChange: (s: ExerciseStep) => void;
  menu: readonly ActionMenuItem[];
  /** Customizing: the set table is open. */
  noting: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}

const Card = ({ children, id }: { children: React.ReactNode; id: string }) => (
  <article
    data-step={id}
    aria-label={undefined}
    className="bg-surface border-border rounded-xl border px-4 py-3 transition-colors sm:px-5"
  >
    {children}
  </article>
);

function Title({ ex, number, sub }: { ex: Exercise; number: number; sub?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 grow basis-56 gap-3">
      <span className="text-text-muted w-5 shrink-0 pt-0.5 text-right tabular-nums">{number}</span>
      <div className="flex min-w-0 flex-col">
        <h4 className="text-text-strong text-lg font-semibold text-pretty">{ex.name}</h4>
        <ExerciseIndications ex={ex} />
        {sub}
      </div>
    </div>
  );
}

export function ExerciseCard(props: CardProps) {
  const { step, number, onChange, menu, open, setOpen } = props;
  const ex = exercise(step.exerciseId);
  if (open) return <SetTable {...props} />;
  if (!isSimple(step.sets)) {
    const { head, lines } = customSummary(ex, step.sets, step.recovery);
    return (
      <Card id={step.id}>
        <div className="flex items-start gap-2">
          <Title
            ex={ex}
            number={number}
            sub={
              <>
                <p className="text-text-muted text-sm">{head}</p>
                <ul className="text-text mt-1 flex flex-col gap-0.5 pl-3 text-sm">
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            }
          />
          <Quiet onClick={() => setOpen(true)} label={`Edit sets, ${ex.name}`}>
            Edit sets
          </Quiet>
          <ActionMenu label={t(`Actions for ${ex.name}`)} items={menu} />
        </div>
        {(step.note !== "" || props.noting) && (
          <div className="pl-8">
            <QuietText
              autoFocus={step.note === ""}
              placeholder="Guidance for this exercise"
              label={`Note, ${ex.name}`}
              value={step.note}
              onChange={(note) => onChange({ ...step, note })}
            />
          </div>
        )}
      </Card>
    );
  }
  const first = step.sets[0] as SetP;
  const all = (patch: Partial<SetP>) =>
    onChange({ ...step, sets: step.sets.map((s) => ({ ...s, ...patch })) });
  return (
    <Card id={step.id}>
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 grow flex-wrap items-start gap-x-4 gap-y-2">
          <Title
            ex={ex}
            number={number}
            sub={
              <span className="flex flex-wrap items-center gap-x-4">
                <Quiet onClick={() => setOpen(true)}>Customize individual sets</Quiet>
                {step.sets.length > 1 && (
                  <span className="text-text-muted flex items-center gap-2 text-sm">
                    Recovery{" "}
                    <RecoveryInput
                      label={`Recovery between sets, ${ex.name}`}
                      value={step.recovery}
                      onChange={(recovery) => onChange({ ...step, recovery })}
                    />
                  </span>
                )}
              </span>
            }
          />
          <div className="flex flex-wrap items-start gap-x-2 gap-y-2 sm:gap-x-3">
            <ValueInput
              look="outline"
              label={`Sets, ${ex.name}`}
              unit={step.sets.length === 1 ? "set" : "sets"}
              width="w-14"
              inputMode="numeric"
              value={String(step.sets.length)}
              onCommit={(raw) => {
                const n = Number(raw);
                if (!Number.isInteger(n) || n < 1 || n > 20) return "Use 1 to 20 sets.";
                onChange({
                  ...step,
                  sets: Array.from(
                    { length: n },
                    (_, i) => step.sets[i] ?? { ...first, id: newId() },
                  ),
                });
                return null;
              }}
            />
            {fieldsOf(ex).map((f) => (
              <FieldInput
                key={f}
                ex={ex}
                f={f}
                look="outline"
                withUnit
                label={HEADING[f]}
                target={first.targets[f]}
                onChange={(target) => all(setTarget(first, f, target))}
              />
            ))}
          </div>
        </div>
        <ActionMenu label={t(`Actions for ${ex.name}`)} items={menu} />
      </div>
      {(step.note !== "" || props.noting) && (
        <div className="pl-8">
          <QuietText
            autoFocus={step.note === ""}
            placeholder="Guidance for this exercise"
            label={`Note, ${ex.name}`}
            value={step.note}
            onChange={(note) => onChange({ ...step, note })}
          />
        </div>
      )}
    </Card>
  );
}

function SetTable({ step, number, onChange, menu, setOpen, noting }: CardProps) {
  const ex = exercise(step.exerciseId);
  const fields = fieldsOf(ex);
  const [noteOpen, setNoteOpen] = useState<ReadonlySet<string>>(new Set());
  const toggleNote = (id: string) =>
    setNoteOpen((was) =>
      was.has(id) ? new Set([...was].filter((x) => x !== id)) : new Set([...was, id]),
    );
  const { head } = customSummary(ex, step.sets, null);
  const warmCount = step.sets.filter((s) => s.warmUp).length;
  let w = 0;
  let n = 0;
  const addWarmUp = () => {
    const blank: SetP = { id: newId(), warmUp: true, targets: {}, note: "" };
    const at = warmCount;
    onChange({ ...step, sets: [...step.sets.slice(0, at), blank, ...step.sets.slice(at)] });
  };
  return (
    <Card id={step.id}>
      <div className="flex items-start gap-2">
        <Title ex={ex} number={number} sub={<p className="text-text-muted text-sm">{head}</p>} />
        <Quiet onClick={() => setOpen(false)} label={`Done, ${ex.name}`}>
          Done
        </Quiet>
        <ActionMenu label={t(`Actions for ${ex.name}`)} items={menu} />
      </div>
      <div className="border-border mt-2 overflow-x-auto border-t pt-2 sm:pl-8">
        <table className="border-separate border-spacing-x-1 border-spacing-y-0 sm:border-spacing-x-2">
          <thead>
            <tr className="text-text-muted text-sm">
              <th scope="col" className="pr-4 text-left font-normal">
                Set
              </th>
              {fields.map((f) => (
                <th key={f} scope="col" className="px-1 text-center font-normal whitespace-nowrap">
                  {HEADING[f]}
                </th>
              ))}
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {step.sets.map((set) => {
              const name = set.warmUp ? `Warm-up ${++w}` : `Set ${++n}`;
              const showNote = noteOpen.has(set.id);
              return [
                <tr key={set.id}>
                  <th
                    scope="row"
                    className={`pr-4 text-left whitespace-nowrap ${set.warmUp ? "text-text-muted font-normal italic" : "text-text-strong font-semibold"}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {name}
                      {set.note && !showNote && (
                        <button
                          type="button"
                          onClick={() => toggleNote(set.id)}
                          aria-label={`Show the note for ${name}`}
                          className="text-text-muted hover:text-text flex size-8 items-center justify-center"
                        >
                          <MessageSquareText aria-hidden className="size-4" />
                        </button>
                      )}
                    </span>
                  </th>
                  {fields.map((f) => (
                    <td key={f} className="text-center">
                      <FieldInput
                        ex={ex}
                        f={f}
                        look="underline"
                        withUnit={false}
                        label={`${HEADING[f]}, ${name}`}
                        target={set.targets[f]}
                        onChange={(target) =>
                          onChange(updateSet(step, set.id, setTarget(set, f, target)))
                        }
                      />
                    </td>
                  ))}
                  <td>
                    <ActionMenu
                      label={t(`Actions for ${name}`)}
                      items={[
                        {
                          label: t(
                            set.note || showNote
                              ? showNote
                                ? "Hide note"
                                : "Show note"
                              : "Add a note",
                          ),
                          onSelect: () => toggleNote(set.id),
                        },
                        {
                          label: t(set.warmUp ? "Make it a working set" : "Make it a warm-up set"),
                          onSelect: () =>
                            onChange(updateSet(step, set.id, { warmUp: !set.warmUp })),
                        },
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
                  <tr key={`${set.id}n`}>
                    <td colSpan={fields.length + 2} className="pb-1">
                      <div className="border-border-strong ml-1 flex items-center gap-2 border-l-2 pl-3">
                        <span className="text-text-muted shrink-0 text-sm">
                          Note for {name.toLowerCase()}
                        </span>
                        <QuietText
                          autoFocus={set.note === ""}
                          label={`Note for ${name}`}
                          value={set.note}
                          placeholder="Write a note"
                          onChange={(note) => onChange(updateSet(step, set.id, { note }))}
                        />
                      </div>
                    </td>
                  </tr>
                ) : null,
              ];
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-end gap-x-5 sm:pl-10">
        <Quiet onClick={() => onChange(addSet(step))}>+ Add set</Quiet>
        <Quiet onClick={addWarmUp}>+ Add warm-up set</Quiet>
        {step.sets.length > 1 && (
          <span className="text-text-muted flex items-center gap-2 text-sm">
            Recovery between sets{" "}
            <RecoveryInput
              label={`Recovery between sets, ${ex.name}`}
              value={step.recovery}
              onChange={(recovery) => onChange({ ...step, recovery })}
            />
          </span>
        )}
      </div>
      {(step.note !== "" || noting) && (
        <div className="sm:pl-8">
          <QuietText
            autoFocus={step.note === ""}
            placeholder="Guidance for this exercise"
            label={`Note, ${ex.name}`}
            value={step.note}
            onChange={(note) => onChange({ ...step, note })}
          />
        </div>
      )}
    </Card>
  );
}
