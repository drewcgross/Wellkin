import {
  ActionMenu,
  Breadcrumb,
  Button,
  ConfirmDialog,
  SaveBar,
  UnsavedChangesGuard,
  useBlurAfterClick,
  useDeclareFocusedTask,
} from "@wellkin/core/web";
import { CircleAlert, Plus } from "lucide-react";
import { type RefObject, useEffect, useId, useRef, useState } from "react";
import { focusIsLost } from "../../routines/list-place.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import { AddRoutinesDialog } from "./add-routines-dialog.tsx";
import { RetireDialog, SaveFirstDialog } from "./group-dialogs.tsx";
import { ADD_ROUTINES, controlIn, GROUP_NAME } from "./group-field.ts";
import { GroupFields } from "./group-fields.tsx";
import { GroupRoutines } from "./group-routines.tsx";
import { GroupStatus } from "./group-status.tsx";
import type { AdministeredGroup } from "./groups-query.ts";
import { type GroupEditorState, useGroupEditor } from "./use-group-editor.ts";
import type { Retirement } from "./use-group-retirement.ts";

/** What is being asked, over the editor. */
type Asking = "discard" | "retire" | { first: Retirement } | null;

/**
 * A group's whole draft on one page, saved at once: its name, level and description, its routines
 * in order, and whether users see it. Leaving with changes asks first.
 */
export function GroupEditor({
  group: opened,
  onCreated,
}: {
  /** The group to edit; null for a new one. */
  group: AdministeredGroup | null;
  onCreated: (id: string) => void;
}) {
  const say = useTrainingText();
  const form = useRef<HTMLFormElement>(null);
  const retireOrRestoreControl = useRef<HTMLButtonElement>(null);
  /** What gets focus back when a question closes. */
  const askedFrom = useRef<HTMLElement | null>(null);
  const [asking, setAsking] = useState<Asking>(null);
  useDeclareFocusedTask();
  useBlurAfterClick(form);
  const editor = useGroupEditor({
    opened,
    form,
    onCreated,
    // The failure's Retry goes once pressed, and focus would go with it.
    onRetryRetirement: () => retireOrRestoreControl.current?.focus(),
  });
  const { group, isDirty, saving, retirement } = editor;
  const title = say({
    key:
      group === null
        ? "modules.training.administration.groups.new"
        : "modules.training.administration.groups.edit",
  });
  const page: TrainingText =
    group === null
      ? { key: "modules.training.administration.groups.page" }
      : {
          key: "modules.training.administration.groups.page.named",
          values: { name: group.name },
        };

  const ask = (question: Asking) => {
    askedFrom.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAsking(question);
  };
  const dialog = (isOpen: boolean) => ({
    open: isOpen,
    onOpenChange: (open: boolean) => {
      if (!open) setAsking(null);
    },
    returnFocusTo: askedFrom,
  });
  /** Restore acts at once; Retire asks, unless `saved` or discarded changes come first. */
  const retireOrRestore = (action: Retirement, saved?: AdministeredGroup) => {
    if (action === "retire") setAsking("retire");
    else retirement.change("restore", saved);
  };
  const first = typeof asking === "object" ? asking?.first : undefined;

  return (
    <>
      <h1 className="sr-only">{title}</h1>
      {/* Fills the frame's content area edge to edge, past the width it keeps other pages to, and
          scrolls on its own, so what stands beside the form stays in view. */}
      <div className="relative -m-4 h-[calc(100dvh-4rem-1px)] overflow-y-auto sm:-m-8 min-[96rem]:w-[calc(100vw-6rem)]">
        <div className="flex min-h-full gap-8 px-5 pt-3 sm:px-8 sm:pt-5">
          <form
            ref={form}
            noValidate
            className="@container flex max-w-200 min-w-0 flex-1 flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (isDirty && !saving.isSaving) editor.save();
            }}
          >
            <div className="flex h-11 items-center justify-between gap-3">
              <Breadcrumb
                label={
                  { key: "modules.training.routines.editor.breadcrumb" } satisfies TrainingText
                }
                trail={[
                  {
                    to: ADMINISTRATION_ROUTINE_GROUPS_PATH,
                    name: say({ key: "modules.training.administration.groups" }),
                  },
                ]}
                current={title}
              />
              {group !== null && (
                <RetireOrRestore
                  control={retireOrRestoreControl}
                  isRetired={group.retiredAt !== null}
                  isPending={retirement.isPending || saving.isSaving}
                  onChoose={(action) => {
                    ask(isDirty ? { first: action } : null);
                    if (!isDirty) retireOrRestore(action);
                  }}
                />
              )}
            </div>
            <GroupFields editor={editor} />
            <RoutinesSection editor={editor} />
            <div className="border-border sticky bottom-0 z-3 mt-auto overflow-hidden rounded-t-xl border border-b-0 max-sm:-mx-5 max-sm:rounded-none max-sm:border-x-0 [&>div]:rounded-none [&>div]:px-4 [&>div]:py-3">
              <SaveBar
                dirty={isDirty}
                saving={saving.isSaving}
                saved={
                  saving.isSaved
                    ? ({
                        key: "modules.training.administration.groups.saved",
                      } satisfies TrainingText)
                    : null
                }
                failure={saving.failure}
                undo={editor.undo}
                onDiscard={() => ask("discard")}
              />
            </div>
          </form>
        </div>
      </div>
      <UnsavedChangesGuard dirty={isDirty} page={page} />
      <ConfirmDialog
        {...dialog(asking === "discard")}
        title={{ key: "core.unsavedChanges.title" }}
        description={{ key: "core.unsavedChanges.description", values: { page: say(page) } }}
        confirmLabel={{ key: "core.unsavedChanges.discard" }}
        cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
        onConfirm={() => {
          editor.discard();
          // Discard has nothing left to do, so focus goes to the first field instead.
          askedFrom.current = form.current && controlIn(form.current, GROUP_NAME);
        }}
      />
      {group !== null && (
        <RetireDialog
          {...dialog(asking === "retire")}
          name={group.name}
          onRetire={() => retirement.change("retire")}
        />
      )}
      <SaveFirstDialog
        {...dialog(first !== undefined)}
        first={first ?? "retire"}
        onSave={() => {
          if (first === undefined) return;
          const wrong = editor.save((saved) => retireOrRestore(first, saved));
          if (wrong !== null) askedFrom.current = form.current && controlIn(form.current, wrong);
        }}
        onDiscard={() => {
          if (first === undefined) return;
          editor.discard();
          setAsking(null);
          retireOrRestore(first);
        }}
      />
    </>
  );
}

/** One gives way to the other, and keeps the focus it had. */
function RetireOrRestore({
  control,
  isRetired,
  isPending,
  onChoose,
}: {
  control: RefObject<HTMLButtonElement | null>;
  isRetired: boolean;
  isPending: boolean;
  onChoose: (action: Retirement) => void;
}) {
  const say = useTrainingText();
  const shown = useRef(isRetired);
  useEffect(() => {
    if (shown.current === isRetired) return;
    shown.current = isRetired;
    if (focusIsLost()) control.current?.focus();
  }, [isRetired, control]);
  return isRetired ? (
    <Button
      ref={control}
      variant="secondary"
      className="shrink-0"
      aria-disabled={isPending}
      onClick={() => {
        if (!isPending) onChoose("restore");
      }}
    >
      {say({ key: "modules.training.restore" })}
    </Button>
  ) : (
    <ActionMenu
      ref={control}
      label={{ key: "modules.training.administration.groups.actions" } satisfies TrainingText}
      items={[
        {
          label: { key: "modules.training.retire" } satisfies TrainingText,
          // Its question takes focus, and gives it back to the menu's button.
          movesFocus: true,
          onSelect: () => {
            control.current?.focus();
            if (!isPending) onChoose("retire");
          },
        },
      ]}
    />
  );
}

/** The routines, under whether users see the group with them. */
function RoutinesSection({ editor }: { editor: GroupEditorState }) {
  const say = useTrainingText();
  const id = useId();
  const [isAdding, setAdding] = useState(false);
  const { routines, errors, standing } = editor;
  const inGroup = new Set(editor.draft.routines);
  return (
    <section aria-labelledby={`${id}-routines`} className="mt-2 mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={`${id}-routines`} className="text-2xl leading-[1.3]">
          {say({ key: "modules.training.administration.groups.routines" })}
        </h2>
        <Button
          name={ADD_ROUTINES}
          variant="secondary"
          aria-describedby={errors.routines ? `${id}-missing` : undefined}
          onClick={() => setAdding(true)}
        >
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.training.administration.groups.add" })}
        </Button>
      </div>
      <GroupStatus saved={standing.saved} draft={standing.draft} count={routines.length} />
      {routines.length > 0 ? (
        <GroupRoutines editor={editor} />
      ) : errors.routines ? (
        <p
          id={`${id}-missing`}
          className="text-error flex items-start gap-1 py-5 text-sm font-semibold"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {say(errors.routines)}
        </p>
      ) : (
        <p className="text-text-muted py-5">
          {say({ key: "modules.training.administration.groups.routines.none" })}
        </p>
      )}
      {isAdding && (
        <AddRoutinesDialog
          routines={(editor.catalogue ?? []).filter(
            (routine) => routine.retiredAt === null && !inGroup.has(routine.id),
          )}
          onClose={() => setAdding(false)}
          onAdd={(routine) => {
            setAdding(false);
            editor.add(routine);
          }}
        />
      )}
    </section>
  );
}
