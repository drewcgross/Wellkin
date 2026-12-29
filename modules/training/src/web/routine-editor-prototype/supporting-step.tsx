/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Warm-up, rest, cooldown and instruction: a row with an icon, a label, one
// field and a menu.
import { ActionMenu } from "@wellkin/core/web";
import { Flame, Text, Timer, Wind } from "lucide-react";
import { addNote, item, moveItems, tailItems, useEditorContext } from "./context.tsx";
import { LongText, TimeField } from "./fields.tsx";
import type { Instruction, SupportingStep } from "./model.ts";
import { updateStep } from "./operations.ts";
import { bareFor, fieldId } from "./readiness.ts";
import { t } from "./text.tsx";

const LABEL = { warmUp: "Warm-up", cooldown: "Cooldown", rest: "Rest", instruction: "Instruction" };
const ICON = { warmUp: Flame, cooldown: Wind, rest: Timer, instruction: Text };

function Row({
  kind,
  htmlFor,
  children,
  menu,
}: {
  kind: keyof typeof LABEL;
  htmlFor: string;
  children: React.ReactNode;
  menu: React.ReactNode;
}) {
  const { width } = useEditorContext();
  const Icon = ICON[kind];
  // The right inset matches a card's padding, so every step's menu sits on one line.
  const gap =
    width === "wide"
      ? "gap-3 pr-5 pl-3"
      : width === "narrow"
        ? "gap-2 pr-4 pl-1"
        : "gap-1 pr-3 pl-1";
  // Top-aligned, so a field message under the value leaves the label beside the value.
  return (
    <div className={`flex items-start ${gap}`}>
      <span className="text-text-muted inline-flex w-7 shrink-0 justify-center pt-2.5">
        <Icon aria-hidden className="size-5" />
      </span>
      <label
        htmlFor={htmlFor}
        className={`${width === "wide" ? "w-24" : "w-20"} shrink-0 pt-2.5 font-semibold`}
      >
        {LABEL[kind]}
      </label>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="shrink-0">{menu}</div>
    </div>
  );
}

export function SupportingRow({ step }: { step: SupportingStep }) {
  const ctx = useEditorContext();
  const { editor } = ctx;
  const id = fieldId(step.id, "duration");
  const set = (change: Partial<SupportingStep>) =>
    editor.edit((r) => updateStep<SupportingStep>(r, step.id, (s) => ({ ...s, ...change })));
  // The note follows the row directly: its own top padding is the gap.
  return (
    <div className="flex flex-col">
      <Row
        kind={step.kind}
        htmlFor={id}
        menu={
          <ActionMenu
            label={t(`Actions for ${LABEL[step.kind]}`)}
            items={[
              ...(step.note === null ? [item("Add a note", () => addNote(editor, step.id))] : []),
              ...moveItems(editor.draft, step.id, editor),
              ...tailItems(step.id, ctx),
            ]}
          />
        }
      >
        <TimeField
          id={id}
          label={LABEL[step.kind]}
          look="line"
          bare={bareFor(step.kind)}
          extraWidth={ctx.width === "tight" ? 8 : 0}
          value={step.duration}
          onChange={(duration) => set({ duration })}
        />
      </Row>
      {step.note !== null && (
        <LongText
          id={fieldId(step.id, "note")}
          label={`${LABEL[step.kind]} note`}
          labelHidden
          value={step.note}
          onChange={(note) => set({ note })}
          className="pt-1 pb-2 pl-10"
        />
      )}
    </div>
  );
}

export function InstructionRow({ step }: { step: Instruction }) {
  const ctx = useEditorContext();
  const { editor } = ctx;
  const id = fieldId(step.id, "text");
  const wide = ctx.width === "wide";
  const field = (
    <LongText
      id={id}
      label="Instruction"
      labelHidden
      look="line"
      placeholder="Write the instruction"
      value={step.text}
      missing={step.text.trim() ? undefined : "Write the instruction, or remove this step."}
      onChange={(text) =>
        editor.edit((r) => updateStep<Instruction>(r, step.id, (s) => ({ ...s, text })))
      }
    />
  );
  const menu = (
    <ActionMenu
      label={t("Actions for Instruction")}
      items={[...moveItems(editor.draft, step.id, editor), ...tailItems(step.id, ctx)]}
    />
  );
  if (wide)
    return (
      <Row kind="instruction" htmlFor={id} menu={menu}>
        {field}
      </Row>
    );
  return (
    <div className="flex flex-col gap-1">
      <Row kind="instruction" htmlFor={id} menu={menu}>
        {null}
      </Row>
      <div className="pr-1 pl-10">{field}</div>
    </div>
  );
}
