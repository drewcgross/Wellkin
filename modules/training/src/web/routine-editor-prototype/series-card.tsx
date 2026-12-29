/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). A series on Evergreen: its rounds and recovery beside (or above) its exercises.
import { ActionMenu, AddAction, Button } from "@wellkin/core/web";
import { CircleAlert, Minus, Plus } from "lucide-react";
import { addNote, item, moveItems, tailItems, useEditorContext } from "./context.tsx";
import { EachSide, LibraryNotice } from "./exercise-card.tsx";
import { LongText, TextField, TimeField } from "./fields.tsx";
import type { Prescription, Routine, Series, SeriesMember } from "./model.ts";
import {
  duplicateMember,
  editRounds,
  moveMember,
  moveOutOfSeries,
  removeMember,
  seriesHint,
  seriesLabel,
  stepNumbers,
  updateMember,
  updateStep,
} from "./operations.ts";
import { CardioEstimate, CardioFields, loadUnit, StrengthFields } from "./prescription-fields.tsx";
import { fieldId } from "./readiness.ts";
import { SetGrid } from "./set-grid.tsx";
import { roundsSummary } from "./summary.ts";
import { t } from "./text.tsx";
import { stepTime } from "./time.ts";
import { useState } from "react";

export const seriesSectionId = (id: string) => `series-${id}`;

function Member({ series, m, letter }: { series: Series; m: SeriesMember; letter: string }) {
  const ctx = useEditorContext();
  const { editor, width } = ctx;
  const [roundsOpen, setRoundsOpen] = useState(false);
  const change = (fn: (x: SeriesMember) => SeriesMember) =>
    editor.edit((r: Routine) => updateMember(r, series.id, m.id, fn));
  const shared = (c: Partial<Prescription>) =>
    change((x) => ({ ...x, shared: { ...x.shared, ...c } }));
  const at = series.members.findIndex((x) => x.id === m.id);
  const cardio = !!m.exercise.cardio;
  const menu = [
    ...(m.note === null ? [item("Add a note", () => change((x) => ({ ...x, note: "" })))] : []),
    ...(cardio
      ? [
          item(m.goBy === "distance" ? "Go by duration" : "Go by distance", () =>
            change((x) => ({ ...x, goBy: x.goBy === "distance" ? "duration" : "distance" })),
          ),
        ]
      : []),
    ...(!cardio
      ? [
          item("Edit rounds", () => {
            change((x) => editRounds(series, x));
            setRoundsOpen(true);
          }),
        ]
      : []),
    ...(at > 0
      ? [item("Move up", () => editor.structural((r) => moveMember(r, series.id, m.id, -1), m.id))]
      : []),
    ...(at < series.members.length - 1
      ? [item("Move down", () => editor.structural((r) => moveMember(r, series.id, m.id, 1), m.id))]
      : []),
    item("Move out of series", () => editor.structural((r) => moveOutOfSeries(r, series.id, m.id))),
    item("Add exercise after", () => ctx.addFromLibrary({ kind: "series", id: series.id })),
    item("Duplicate", () => editor.structural((r) => duplicateMember(r, series.id, m.id))),
    item("Remove", () => editor.structural((r) => removeMember(r, series.id, m.id)), true),
  ];
  const highlighted = editor.highlight === m.id;
  // Wide: name, fields and menu on one line, fields to the right; a note gets its own row.
  // The fields wrap under the name when the name would get less than 8rem beside them, so the
  // member's own width decides, not the screen's (an 820 screen leaves a member ~230px).
  const inline = width === "wide" && !m.byRound;
  const fields = (
    // A cardio member's estimate sits on its own line: under its fields on a phone, and at the
    // left under its name on a wide screen, where the fields sit to the right.
    <div className={cardio ? "flex flex-col gap-2" : "flex flex-wrap items-center gap-x-3 gap-y-2"}>
      {cardio ? (
        <CardioFields
          owner={m.id}
          exercise={m.exercise}
          p={m.shared}
          goBy={m.goBy}
          inSeries
          withEstimate={!inline}
          onChange={shared}
          onGoBy={(goBy) => change((x) => ({ ...x, goBy }))}
        />
      ) : (
        <StrengthFields owner={m.id} exercise={m.exercise} p={m.shared} onChange={shared} />
      )}
    </div>
  );
  return (
    <li
      className={`border-border relative border-t py-3 ${highlighted ? "outline-primary rounded-md outline-2" : ""}`}
    >
      <div className="flex items-start gap-2">
        <span
          className={`text-text-muted flex w-7 shrink-0 font-semibold ${inline ? "min-h-11 items-center" : "pt-0.5"}`}
        >
          {letter}
        </span>
        <div
          className={`flex min-w-0 flex-1 ${inline ? "flex-wrap items-start gap-x-3 gap-y-2" : ""}`}
        >
          <div
            className={`flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 ${inline ? "min-h-11 basis-32" : "pt-0.5"}`}
          >
            <h4 className="font-heading text-base leading-snug font-bold [overflow-wrap:anywhere]">
              {m.exercise.name}
            </h4>
            {m.exercise.eachSide && <EachSide />}
          </div>
          {inline && <div className="shrink-0">{fields}</div>}
        </div>
        <div className={`flex shrink-0 items-center ${inline ? "min-h-11" : "-mt-2.5"}`}>
          {/* Open, the rounds' own Done under the table closes them: the heading keeps just the menu. */}
          {m.byRound && !roundsOpen && (
            <Button variant="link" onClick={() => setRoundsOpen(true)}>
              Edit rounds
            </Button>
          )}
          <ActionMenu label={t(`Actions for ${m.exercise.name}`)} items={menu} />
        </div>
      </div>
      <div
        className={`flex flex-col gap-2 empty:hidden ${inline ? "" : "mt-2"} ${width === "wide" ? "pl-9" : ""}`}
      >
        <LibraryNotice
          exercise={m.exercise}
          onDone={() => change((x) => ({ ...x, exercise: { ...x.exercise, status: undefined } }))}
        />
        {m.byRound && !roundsOpen && (
          <ul className="flex flex-col gap-0.5 tabular-nums">
            {roundsSummary(series, m, loadUnit(ctx.units)).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {m.byRound && roundsOpen && (
          <>
            <SetGrid
              exercise={m.exercise}
              first="Round"
              rows={m.byRound.map((p, i) => ({
                id: `${m.id}-r${i}`,
                label: `Round ${i + 1}`,
                short: `${i + 1}`,
                p,
                menu: [
                  item("Same as round 1", () =>
                    change((x) => ({
                      ...x,
                      byRound: x.byRound!.map((q, j) => (j === i ? { ...x.byRound![0]! } : q)),
                    })),
                  ),
                ],
              }))}
              onChange={(id, c) => {
                const i = Number(id.split("-r").at(-1));
                change((x) => ({
                  ...x,
                  byRound: x.byRound!.map((q, j) => (j === i ? { ...q, ...c } : q)),
                }));
              }}
            />
            <Button variant="link" className="self-start" onClick={() => setRoundsOpen(false)}>
              Done
            </Button>
          </>
        )}
        {!m.byRound && !inline && fields}
        {inline && cardio && (
          <CardioEstimate exercise={m.exercise} p={m.shared} goBy={m.goBy} inSeries />
        )}
        {m.note !== null && (
          <LongText
            id={fieldId(m.id, "note")}
            label={`${m.exercise.name} note`}
            labelHidden
            value={m.note}
            onChange={(note) => change((x) => ({ ...x, note }))}
          />
        )}
      </div>
    </li>
  );
}

export function SeriesCard({ series }: { series: Series }) {
  const ctx = useEditorContext();
  const { editor, width } = ctx;
  const number = stepNumbers(editor.draft).get(series.id) ?? 0;
  const label = seriesLabel(series);
  const set = (c: Partial<Series>) =>
    editor.edit((r) => updateStep<Series>(r, series.id, (s) => ({ ...s, ...c })));
  // Board 02 draws the pill with the library closed: the destination alone decides it.
  const adding = editor.destination.kind === "series" && editor.destination.id === series.id;
  const empty = series.members.length === 0;
  const wide = width === "wide";
  const imperialTrack =
    ctx.units === "imperial" && series.members.some((m) => m.exercise.trackDistance);
  const hint = `${seriesHint(series)}${imperialTrack ? " A 400 m track stays in meters." : ""}`;
  const pad = wide ? "px-5 pt-5 pb-4" : width === "narrow" ? "px-4 pt-4 pb-3" : "px-3 py-4";
  const ring =
    adding || editor.highlight === series.id
      ? "outline-3 outline-offset-3 outline-primary"
      : empty
        ? "outline-3 outline-offset-2 outline-warning"
        : "";
  // The ring reads the remapped tokens, as drawn: Soft Mint on the page.
  const menu = [
    ...(series.note === null ? [item("Add a note", () => addNote(editor, series.id))] : []),
    ...moveItems(editor.draft, series.id, editor),
    ...tailItems(series.id, ctx, "Remove series"),
  ];

  const rounds = (
    <div className="flex flex-col gap-1">
      <div className="flex items-end gap-2">
        <TextField
          id={fieldId(series.id, "rounds")}
          label="Rounds"
          look="line"
          chars={2}
          align="center"
          inputMode="numeric"
          value={series.rounds}
          onChange={(rounds) => set({ rounds })}
          inputClassName={`font-heading font-bold ${wide ? "text-5xl" : "text-4xl"}`}
        />
        <span aria-hidden className="pb-1 text-xl">
          rounds
        </span>
      </div>
      <p className="text-text-muted">{hint}</p>
    </div>
  );

  const recovery =
    series.recovery === null ? (
      <AddAction
        label={t("Add recovery between rounds")}
        onClick={() => set({ recovery: "" })}
        className="self-start"
      />
    ) : (
      <div className="flex flex-col">
        <label htmlFor={fieldId(series.id, "recovery")} className="text-text-muted">
          Recovery between rounds
        </label>
        <div className="flex items-center gap-1">
          <TimeField
            id={fieldId(series.id, "recovery")}
            label="Recovery between rounds"
            look="line"
            value={series.recovery}
            onChange={(recovery) => set({ recovery })}
            inputClassName="font-heading text-2xl font-bold"
          />
          <div className="ml-auto flex">
            {(["-", "+"] as const).map((sign) => (
              <button
                key={sign}
                type="button"
                aria-label={sign === "-" ? "15 seconds less recovery" : "15 seconds more recovery"}
                className="text-text inline-flex size-11 items-center justify-center rounded-md"
                onClick={() =>
                  set({ recovery: stepTime(series.recovery ?? "", sign === "-" ? -15 : 15) })
                }
              >
                {sign === "-" ? (
                  <Minus aria-hidden className="size-5" />
                ) : (
                  <Plus aria-hidden className="size-5" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    );

  const members = (
    <div className="min-w-0">
      <ul>
        {empty && (
          <li className="border-border border-t py-4">
            <p
              id={`${seriesSectionId(series.id)}-m`}
              className="flex items-start gap-2 font-semibold"
            >
              <CircleAlert aria-hidden className="text-selected mt-[3px] size-[18px] shrink-0" />
              No exercises in this series yet. Add one from the library, or remove the series.
            </p>
          </li>
        )}
        {series.members.map((m, i) => (
          <Member
            key={m.id}
            series={series}
            m={m}
            letter={`${number}${String.fromCharCode(97 + i)}`}
          />
        ))}
      </ul>
      {series.note !== null && (
        <LongText
          id={fieldId(series.id, "note")}
          label="Series note"
          value={series.note}
          onChange={(note) => set({ note })}
          className="pb-2"
        />
      )}
      {/* While the library is open and adding here, the pill says it: no link to open it again. */}
      {adding && editor.library ? (
        <div className="border-border border-t" />
      ) : (
        <div className="border-border border-t pt-2">
          <AddAction
            id={fieldId(series.id, "add")}
            label={t("Add to series")}
            onClick={() => ctx.addFromLibrary({ kind: "series", id: series.id })}
          />
        </div>
      )}
    </div>
  );

  return (
    <section
      id={seriesSectionId(series.id)}
      tabIndex={-1}
      aria-label={`${number} ${label}`}
      className={`surface-brand surface-brand-tokens rounded-2xl ${pad} ${ring}`}
    >
      <div className="flex items-start gap-2">
        <span className="text-text-muted w-6 shrink-0 pt-0.5 font-semibold">{number}</span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="font-heading text-lg leading-snug font-bold">{label}</h3>
          {adding && (
            <span className="bg-selected text-brand-surface inline-flex min-h-7 items-center rounded-full px-2.5 text-sm font-semibold">
              Adding here
            </span>
          )}
        </div>
        <div className="-mt-2.5">
          <ActionMenu label={t(`Actions for series ${number}`)} items={menu} />
        </div>
      </div>
      {wide ? (
        <div
          className="mt-3 grid gap-8 pl-8"
          style={{ gridTemplateColumns: "240px minmax(0, 1fr)" }}
        >
          <div className="flex flex-col gap-5">
            {rounds}
            <div className="border-border border-t" />
            {recovery}
          </div>
          {members}
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {rounds}
          {recovery}
          {members}
        </div>
      )}
    </section>
  );
}
