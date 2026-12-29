/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). An exercise step: its heading, any library notice, then its prescription as
// shared fields, a set table, or the table's summary.
import { ActionMenu, AddAction, Button } from "@wellkin/core/web";
import { CircleAlert, MessageSquare, RefreshCw } from "lucide-react";
import { useState } from "react";
import { addNote, item, moveItems, tailItems, useEditorContext } from "./context.tsx";
import { LongText, TextField, TimeField } from "./fields.tsx";
import type { Exercise, ExerciseStep, Prescription, Routine, WorkSet } from "./model.ts";
import {
  addSet,
  addWarmUpSet,
  customizeSets,
  duplicateSet,
  makeWarmUp,
  removeSet,
  stepNumbers,
  updateSet,
  updateStep,
} from "./operations.ts";
import { CardioFields, loadUnit, StrengthFields, TargetSelect } from "./prescription-fields.tsx";
import { fieldId } from "./readiness.ts";
import { type GridRow, SetGrid } from "./set-grid.tsx";
import { setsHeading, setsSummary } from "./summary.ts";
import { t } from "./text.tsx";

export const EachSide = () => (
  <span className="border-border-strong text-text inline-flex min-h-6 items-center rounded-full border px-2 text-sm whitespace-nowrap">
    Each side
  </span>
);

/** "Retired from the library…" with Replace, or "Updated in the library…" with Got it. */
export function LibraryNotice({ exercise, onDone }: { exercise: Exercise; onDone: () => void }) {
  if (!exercise.status) return null;
  const retired = exercise.status.kind === "retired";
  const Icon = retired ? CircleAlert : RefreshCw;
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <p className="text-text flex items-start gap-2">
        <Icon aria-hidden className="text-warning mt-[3px] size-[18px] shrink-0" />
        <span>
          {retired
            ? "Retired from the library. It stays here until you replace it."
            : `Updated in the library: ${exercise.status.kind === "updated" ? exercise.status.change : ""}.`}
        </span>
      </p>
      <Button variant="link" onClick={onDone}>
        {retired ? "Replace" : "Got it"}
      </Button>
    </div>
  );
}

const setLabel = (sets: WorkSet[], i: number) => {
  const s = sets[i]!;
  const n = sets.slice(0, i + 1).filter((x) => x.warmUp === s.warmUp).length;
  return s.warmUp
    ? { label: `Warm-up ${n}`, short: `W${n}` }
    : { label: `Set ${n}`, short: String(n) };
};

export function ExerciseCard({ step }: { step: ExerciseStep }) {
  const ctx = useEditorContext();
  const { editor, width } = ctx;
  const number = stepNumbers(editor.draft).get(step.id);
  const open = editor.open.includes(step.id);
  const [openNotes, setOpenNotes] = useState<string[]>(
    () => step.sets?.filter((s) => s.note !== null).map((s) => s.id) ?? [],
  );
  const change = (fn: (s: ExerciseStep) => ExerciseStep) =>
    editor.edit((r: Routine) => updateStep<ExerciseStep>(r, step.id, fn));
  const shared = (c: Partial<Prescription>) =>
    change((s) => ({ ...s, shared: { ...s.shared, ...c } }));
  const highlighted = editor.highlight === step.id;
  const cardio = !!step.exercise.cardio;

  const menu = [
    ...(cardio
      ? [
          item(step.goBy === "distance" ? "Go by duration" : "Go by distance", () =>
            change((s) => ({ ...s, goBy: s.goBy === "distance" ? "duration" : "distance" })),
          ),
        ]
      : []),
    ...moveItems(editor.draft, step.id, editor),
    item("Move into a series", () => ctx.moveInto(step.id)),
    ...tailItems(step.id, ctx),
  ];

  const pad = width === "wide" ? "p-5" : width === "narrow" ? "p-4" : "px-3 py-4";
  // Board 15: a retired or updated exercise keeps the plain border; its notice carries the news.
  const border = highlighted ? "border-2 border-primary" : "border border-border";
  const sets = step.sets;

  const rows: GridRow[] =
    sets?.map((s, i) => ({
      id: s.id,
      ...setLabel(sets, i),
      warmUp: s.warmUp,
      p: s,
      recovery: i < sets.length - 1 ? s.recovery : undefined,
      note: s.note,
      menu: [
        ...(s.note === null
          ? [
              item("Add a note", () => {
                change((x) => updateSet(x, s.id, { note: "" }));
                setOpenNotes((n) => [...n, s.id]);
              }),
            ]
          : []),
        ...(!s.warmUp
          ? [item("Make it a warm-up set", () => change((x) => makeWarmUp(x, s.id)))]
          : []),
        item("Duplicate", () => change((x) => duplicateSet(x, s.id))),
        item("Remove set", () => change((x) => removeSet(x, s.id)), true),
      ],
    })) ?? [];

  return (
    <div className={`bg-surface relative rounded-xl ${border} ${pad}`}>
      <div className="flex items-start gap-2">
        <span className="text-text-muted w-6 shrink-0 pt-0.5 font-semibold tabular-nums">
          {number}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-text-strong font-heading text-lg leading-snug font-bold [overflow-wrap:anywhere]">
              {step.exercise.name}
            </h3>
            {step.exercise.eachSide && <EachSide />}
          </div>
          {sets && <p className="text-text-muted text-sm">{setsHeading(sets)}</p>}
        </div>
        <div className="-mt-2.5 flex shrink-0 items-center gap-1">
          {sets && (
            <Button variant="link" onClick={() => editor.toggleOpen(step.id)}>
              {open ? "Done" : "Edit sets"}
            </Button>
          )}
          <ActionMenu label={t(`Actions for ${step.exercise.name}`)} items={menu} />
        </div>
      </div>
      {/* A body with a set table stacks at 8, as drawn; one with fields only at 12. */}
      <div
        className={`mt-3 flex flex-col ${sets ? "gap-2" : "gap-3"} ${width === "wide" ? "pl-8" : ""}`}
      >
        <LibraryNotice
          exercise={step.exercise}
          onDone={() => change((s) => ({ ...s, exercise: { ...s.exercise, status: undefined } }))}
        />
        {sets && !open && <CollapsedSummary lines={setsSummary(step, loadUnit(ctx.units))} />}
        {sets && open && (
          <>
            <SetGrid
              exercise={step.exercise}
              rows={rows}
              openNotes={openNotes}
              onToggleNote={(id) =>
                setOpenNotes((n) => (n.includes(id) ? n.filter((x) => x !== id) : [...n, id]))
              }
              onChange={(id, c) => change((s) => updateSet(s, id, c))}
              onRecovery={(id, recovery) => change((s) => updateSet(s, id, { recovery }))}
              onNote={(id, note) => change((s) => updateSet(s, id, { note }))}
            />
            <div className="flex flex-wrap gap-x-6">
              <AddAction label={t("Add set")} onClick={() => change(addSet)} />
              {!cardio && (
                <AddAction label={t("Add warm-up set")} onClick={() => change(addWarmUpSet)} />
              )}
              {step.note === null && (
                <AddAction label={t("Add a note")} onClick={() => addNote(editor, step.id)} />
              )}
            </div>
          </>
        )}
        {!sets && cardio && (
          <CardioFields
            owner={step.id}
            exercise={step.exercise}
            p={step.shared}
            goBy={step.goBy}
            inSeries={false}
            onChange={shared}
            onGoBy={(goBy) => change((s) => ({ ...s, goBy }))}
          />
        )}
        {!sets && !cardio && (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <TextField
                id={fieldId(step.id, "sets")}
                label="Sets"
                unit={step.setCount === "1" ? "set" : "sets"}
                inputMode="numeric"
                value={step.setCount}
                onChange={(setCount) => change((s) => ({ ...s, setCount }))}
              />
              {/* Board 07 draws it for a hold too (Time, To failure). */}
              <TargetSelect
                id={fieldId(step.id, "target")}
                fields={step.exercise.fields}
                value={step.shared.target}
                onChange={(target) => shared({ target })}
              />
              <StrengthFields
                owner={step.id}
                exercise={step.exercise}
                p={step.shared}
                onChange={shared}
                timeLabel="Time per set"
              />
            </div>
            {step.setCount !== "1" && (
              <div className="flex flex-wrap items-center gap-x-3">
                <TimeField
                  id={fieldId(step.id, "recovery")}
                  label="Recovery between sets"
                  labelHidden={false}
                  labelClassName="font-semibold whitespace-nowrap"
                  look="line"
                  value={step.recovery}
                  onChange={(recovery) => change((s) => ({ ...s, recovery }))}
                  className="flex-row! flex-wrap items-center gap-x-3"
                />
              </div>
            )}
          </>
        )}
        {step.note !== null && (
          <LongText
            id={fieldId(step.id, "note")}
            label="Exercise note"
            value={step.note}
            onChange={(note) => change((s) => ({ ...s, note }))}
          />
        )}
        {!sets && (
          <div className="flex flex-wrap gap-x-6">
            {!cardio && (
              <Button
                variant="link"
                onClick={() => {
                  change(customizeSets);
                  editor.toggleOpen(step.id, true);
                }}
              >
                Customize individual sets
              </Button>
            )}
            {step.note === null && (
              <AddAction label={t("Add a note")} onClick={() => addNote(editor, step.id)} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Board 48: the set runs at body size, then recovery and the note count on one muted line. */
function CollapsedSummary({ lines }: { lines: string[] }) {
  const isNote = (l: string) => /^\d+ notes?$/.test(l);
  const isMeta = (l: string) => l.startsWith("Recovery") || isNote(l);
  const meta = lines.filter(isMeta);
  return (
    <div className="flex flex-col gap-1">
      <ul className="text-text flex flex-col gap-0.5 tabular-nums">
        {lines
          .filter((l) => !isMeta(l))
          .map((line) => (
            <li key={line}>{line}</li>
          ))}
      </ul>
      {meta.length > 0 && (
        <p className="text-text-muted flex flex-wrap items-center gap-x-4 text-sm">
          {meta.map((l) =>
            isNote(l) ? (
              <span key={l} className="inline-flex items-center gap-1">
                <MessageSquare aria-hidden className="size-4" />
                {l}
              </span>
            ) : (
              <span key={l}>{l}</span>
            ),
          )}
        </p>
      )}
    </div>
  );
}
