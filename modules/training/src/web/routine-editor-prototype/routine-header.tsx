/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The routine's own fields, and whether it is ready to use.
import { AddAction, Breadcrumb } from "@wellkin/core/web";
import { CircleCheck, Info } from "lucide-react";
import { useEditorContext } from "./context.tsx";
import { Choice, FieldMessage, fieldClass, LongText } from "./fields.tsx";
import type { Level } from "./model.ts";
import { toFinish } from "./readiness.ts";
import { t } from "./text.tsx";

const LEVELS: { value: Level; label: string }[] = [
  { value: "", label: "Not specified" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export function RoutineHeader({ savedName, isNew }: { savedName: string; isNew: boolean }) {
  const { editor, width } = useEditorContext();
  const r = editor.draft;
  const wide = width === "wide";
  const set = (c: Partial<typeof r>) => editor.edit((x) => ({ ...x, ...c }));
  // A new routine starts nameless without an error; emptying a saved one's name is (board 32).
  const nameMissing = !isNew && !r.name.trim();
  const name = (
    <div className="flex min-w-0 flex-col">
      <label htmlFor="rf-name" className="sr-only">
        Routine name
      </label>
      <textarea
        id="rf-name"
        rows={1}
        placeholder="Name this routine"
        value={r.name}
        aria-invalid={nameMissing || undefined}
        aria-describedby={nameMissing ? "rf-name-error" : undefined}
        onChange={(e) => set({ name: e.target.value.replace(/\n/g, "") })}
        className={`${fieldClass("line")} font-heading text-text-strong [field-sizing:content] w-full resize-none px-0! pt-1 pb-2 leading-[1.2] font-bold ${wide ? "text-4xl" : width === "tight" ? "text-2xl" : "text-3xl"}`}
      />
      {nameMissing && (
        <FieldMessage id="rf-name-error" tone="error">
          Name the routine to save it.
        </FieldMessage>
      )}
    </div>
  );
  const level = (
    <Choice
      id="rf-level"
      label="Level"
      labelHidden={false}
      look="line"
      value={r.level}
      options={LEVELS}
      onChange={(level) => set({ level })}
    />
  );
  const adds = (
    <>
      {r.description === null && (
        <AddAction label={t("Add a description")} onClick={() => set({ description: "" })} />
      )}
      {r.note === null && <AddAction label={t("Add a note")} onClick={() => set({ note: "" })} />}
    </>
  );
  return (
    <div className={`flex flex-col ${wide ? "gap-4" : "gap-2"}`}>
      <Breadcrumb
        label={t("Breadcrumb")}
        trail={
          isNew
            ? [{ to: "/training", name: "Training" }]
            : [{ to: "/training/routines/r1", name: savedName }]
        }
        current={isNew ? "New routine" : "Edit routine"}
      />
      {wide ? (
        <div
          className="grid items-end gap-8"
          style={{ gridTemplateColumns: "minmax(0, 1fr) auto" }}
        >
          {name}
          <div className="pb-1">{level}</div>
        </div>
      ) : (
        name
      )}
      <div className={`flex flex-wrap items-center ${wide ? "gap-6" : "gap-x-4"}`}>
        {!wide && level}
        {adds}
      </div>
      {(r.description !== null || r.note !== null) && (
        <div className={`flex flex-col ${wide ? "gap-4" : "gap-2"}`}>
          {r.description !== null && (
            <LongText
              id="rf-description"
              label="Description"
              value={r.description}
              onChange={(description) => set({ description })}
              className="flex-1"
            />
          )}
          {r.note !== null && (
            <LongText
              id="rf-note"
              label="Routine note"
              value={r.note}
              onChange={(note) => set({ note })}
              hint="Separate from the description: shown to you as you start the routine."
              className="flex-1"
            />
          )}
        </div>
      )}
    </div>
  );
}

export function Readiness() {
  const { editor } = useEditorContext();
  const left = toFinish(editor.draft);
  if (left.length === 0)
    return (
      <p role="status" className="text-text-muted flex items-center gap-2">
        <CircleCheck aria-hidden className="text-success size-[18px]" />
        Ready to use
      </p>
    );
  return (
    <div role="status" className="flex basis-full flex-col">
      <p className="text-text flex items-center gap-2">
        <Info aria-hidden className="text-info size-[18px] shrink-0" />
        <span>
          <span className="font-semibold">Not ready to use yet</span> · {left.length}{" "}
          {left.length === 1 ? "thing" : "things"} to finish
        </span>
      </p>
      <ul className="flex flex-wrap gap-x-5 pl-7">
        {left.map((f) => (
          <li key={f.target + f.label}>
            <a
              href={`#${f.target}`}
              className="text-primary hover:text-primary-hover inline-flex min-h-11 items-center font-semibold underline-offset-3 hover:underline"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById(f.target);
                el?.scrollIntoView({ block: "center" });
                el?.focus();
              }}
            >
              {f.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
