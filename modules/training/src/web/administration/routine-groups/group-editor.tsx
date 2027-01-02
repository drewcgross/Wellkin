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
import { type RefObject, useEffect, useRef, useState } from "react";
import { focusIsLost } from "../../routines/list-place.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import { RetireDialog, SaveFirstDialog } from "./group-dialogs.tsx";
import { controlIn, GROUP_NAME } from "./group-field.ts";
import { GroupFields } from "./group-fields.tsx";
import type { AdministeredGroup } from "./groups-query.ts";
import { RoutineLibrary } from "./routine-library.tsx";
import { RoutinePreview } from "./routine-preview.tsx";
import { RoutinesSection } from "./routines-section.tsx";
import { type GroupAction, useGroupEditor } from "./use-group-editor.ts";
import type { Retirement } from "./use-group-retirement.ts";
import { useGroupSide } from "./use-group-side.ts";

/** What is being asked, over the editor. */
type Asking = "discard" | "reload" | "retire" | { first: Retirement } | null;

/**
 * A group's whole draft on one page, saved at once: its name, level and description, its routines
 * in order, and whether users see it. Leaving with changes asks first. Beside it, or over it where
 * there isn't room, the routines to add and a look at any of them.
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
  /** What a toast's button does: a toast outlives the render that made it, and edits since. */
  const fromToast = useRef<(action: GroupAction) => void>(() => {});
  const [asking, setAsking] = useState<Asking>(null);
  const ask = (question: Asking) => {
    askedFrom.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAsking(question);
  };
  useDeclareFocusedTask();
  useBlurAfterClick(form);
  const editor = useGroupEditor({
    opened,
    form,
    onCreated,
    onOffered: (action) => fromToast.current(action),
    onChangedMeanwhile: () => ask("reload"),
  });
  const { group, isDirty, isBusy, saving } = editor;
  const side = useGroupSide({ isNew: opened === null, focusNext: editor.focusNext });
  const inGroup = new Set(editor.draft.routines);
  const previewed = side.previewed && editor.routineOf(side.previewed.routine);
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

  const dialog = (isOpen: boolean) => ({
    open: isOpen,
    onOpenChange: (open: boolean) => {
      if (!open) setAsking(null);
    },
    returnFocusTo: askedFrom,
  });
  /**
   * Does `action`, once unsaved changes are saved or discarded. Retire asks, unless it is only
   * tried again.
   */
  const choose = (action: GroupAction, isAgreed = false) => {
    if (isBusy) return;
    if (action === "reload") {
      if (isDirty) ask("reload");
      else editor.reload();
    } else if (isDirty) ask({ first: action });
    else if (action === "retire" && !isAgreed) ask("retire");
    else editor.retireOrRestore(action);
  };
  /** Goes on to `action` once the changes before it are settled: `saved`, or discarded. */
  const goOn = (action: Retirement, saved?: AdministeredGroup) => {
    // Retired already by a try whose reply was lost, there is nothing left to ask.
    if (action === "retire" && (saved?.retiredAt ?? null) === null) setAsking("retire");
    else editor.retireOrRestore(action, saved);
  };
  useEffect(() => {
    fromToast.current = (action) => {
      // A toast's button goes once pressed, and focus would go with it.
      retireOrRestoreControl.current?.focus();
      choose(action, true);
    };
  });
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
              if (isDirty && !isBusy) editor.save();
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
                  isPending={isBusy}
                  onChoose={choose}
                />
              )}
            </div>
            <GroupFields editor={editor} />
            <RoutinesSection editor={editor} side={side} />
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
          {side.library && <RoutineLibrary side={side} inGroup={inGroup} onAdd={editor.add} />}
          {previewed && (
            <RoutinePreview
              key={previewed.id}
              side={side}
              routine={previewed}
              isInGroup={inGroup.has(previewed.id)}
              onAdd={() => editor.add(previewed)}
            />
          )}
        </div>
      </div>
      <UnsavedChangesGuard dirty={isDirty} page={page} />
      <ConfirmDialog
        {...dialog(asking === "discard" || asking === "reload")}
        title={{ key: "core.unsavedChanges.title" }}
        description={{ key: "core.unsavedChanges.description", values: { page: say(page) } }}
        confirmLabel={{ key: "core.unsavedChanges.discard" }}
        cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
        onConfirm={() => {
          if (asking === "reload") {
            editor.reload();
            return;
          }
          editor.discard();
          // Discard has nothing left to do, so focus goes to the first field instead.
          askedFrom.current = form.current && controlIn(form.current, GROUP_NAME);
        }}
      />
      {group !== null && (
        <RetireDialog
          {...dialog(asking === "retire")}
          name={group.name}
          onRetire={() => editor.retireOrRestore("retire")}
        />
      )}
      <SaveFirstDialog
        {...dialog(first !== undefined)}
        first={first ?? "retire"}
        onSave={() => {
          if (first === undefined) return;
          const wrong = editor.save((saved) => goOn(first, saved));
          if (wrong !== null) askedFrom.current = form.current && controlIn(form.current, wrong);
        }}
        onDiscard={() => {
          if (first === undefined) return;
          editor.discard();
          setAsking(null);
          goOn(first);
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
          destructive: true,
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
