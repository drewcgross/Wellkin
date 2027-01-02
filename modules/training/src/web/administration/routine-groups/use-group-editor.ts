import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { SaveBarUndo } from "@wellkin/core/web";
import { type RefObject, useState } from "react";
import { GROUP_DESCRIPTION_MAX, GROUP_NAME_MAX } from "../../../routine/group-input.ts";
import type { TrainingText } from "../../training-text.ts";
import { useFocusNext } from "../../routines/editor/use-focus-next.ts";
import { systemRoutinesQuery } from "../../routines/routines-query.ts";
import { isTooLong } from "../../routines/too-long.ts";
import {
  draftAfterSaving,
  draftOfGroup,
  EMPTY_GROUP,
  type GroupDraft,
  isSameDraft,
  movedTo,
} from "./group-draft.ts";
import { ADD_ROUTINES, controlOrAdd, GROUP_DESCRIPTION, GROUP_NAME } from "./group-field.ts";
import { type AdministeredGroup, type GroupRoutine, standingOf } from "./groups-query.ts";
import { type Retirement, useGroupRetirement } from "./use-group-retirement.ts";
import { useGroupStorage } from "./use-group-storage.ts";
import { useReloadGroup } from "./use-reload-group.ts";
import { useSaveGroup } from "./use-save-group.ts";

/** What is done to the group as stored, but for saving it. */
export type GroupAction = Retirement | "reload";

const movedText = (name: string, position: number): TrainingText => ({
  key: "modules.training.administration.groups.moved",
  values: { name, position: String(position) },
});

/** What is wrong with a draft, by the field it is in; each absent while it is right. */
export interface GroupErrors {
  name?: TrainingText;
  description?: TrainingText;
  routines?: TrainingText;
}

const tooLong = (max: number): TrainingText => ({
  key: "modules.training.administration.groups.tooLong",
  values: { max: String(max) },
});

/** `isAsked`: a save was refused, so what is missing is an error; `taken` is a name refused. */
function errorsIn(
  { name, description, routines }: GroupDraft,
  { isAsked, taken }: { isAsked: boolean; taken: string | null },
): GroupErrors {
  const nameError: TrainingText | null = isTooLong(name, GROUP_NAME_MAX)
    ? tooLong(GROUP_NAME_MAX)
    : isAsked && name.trim() === ""
      ? { key: "modules.training.administration.groups.name.missing" }
      : taken === name
        ? { key: "modules.training.administration.groups.name.taken" }
        : null;
  return {
    ...(nameError && { name: nameError }),
    ...(isTooLong(description, GROUP_DESCRIPTION_MAX) && {
      description: tooLong(GROUP_DESCRIPTION_MAX),
    }),
    ...(isAsked &&
      routines.length === 0 && {
        routines: { key: "modules.training.administration.groups.routines.missing" },
      }),
  };
}

/** The first of a draft's fields with an error, as focus finds it; null when it can be saved. */
const firstWrong = ({ name, description, routines }: GroupErrors): string | null =>
  name ? GROUP_NAME : description ? GROUP_DESCRIPTION : routines ? ADD_ROUTINES : null;

/** The group being edited, what can be done to it, and saving, retiring and restoring it. */
export function useGroupEditor({
  opened,
  form,
  onCreated,
  onOffered,
  onChangedMeanwhile,
}: {
  /** The group to edit; null for a new one. */
  opened: AdministeredGroup | null;
  form: RefObject<HTMLFormElement | null>;
  onCreated: (id: string) => void;
  /** The user chose what a toast offered after a failure. */
  onOffered: (action: GroupAction) => void;
  /** It was read again, but the draft was changed while it was: nothing is taken over it. */
  onChangedMeanwhile: () => void;
}) {
  const client = useClient();
  const focusNext = useFocusNext(form, controlOrAdd);
  const [group, setGroup] = useState(opened);
  const saved = group === null ? EMPTY_GROUP : draftOfGroup(group);
  const [draft, setDraft] = useState(saved);
  const [undo, setUndo] = useState<SaveBarUndo | null>(null);
  const [isAsked, setAsked] = useState(false);
  const [taken, setTaken] = useState<string | null>(null);
  const { data: catalogue } = useQuery(systemRoutinesQuery(client));
  const known = new Map<string, GroupRoutine>(
    [...(group?.routines ?? []), ...(catalogue?.items ?? [])].map((each) => [each.id, each]),
  );
  const routinesOf = (ids: readonly string[]) => ids.flatMap((id) => known.get(id) ?? []);
  const errors = errorsIn(draft, { isAsked, taken });

  /** Takes `stored` over the draft: just opened again, or discarded to. */
  const startFrom = (stored: AdministeredGroup | null) => {
    setGroup(stored);
    setDraft(stored === null ? EMPTY_GROUP : draftOfGroup(stored));
    setUndo(null);
    setAsked(false);
    setTaken(null);
    saving.clearFailure();
  };
  const storage = useGroupStorage(group);
  const reload = useReloadGroup({
    storage,
    onRead: (stored, over) => {
      if (!isSameDraft(draft, saved) && !isSameDraft(draft, over)) {
        onChangedMeanwhile();
        return;
      }
      storage.settled();
      startFrom(stored);
      if (group === null) onCreated(stored.id);
    },
    onRetry: () => onOffered("reload"),
  });
  const retireOrRestore = useGroupRetirement({
    storage,
    onChanged: setGroup,
    onReload: () => onOffered("reload"),
    onRetry: onOffered,
  });
  /** Takes the group as it is stored now, over the draft. */
  const reloadNow = () => {
    // A new one that conflicted may be stored under the id it was sent with.
    const id = group?.id ?? storage.idSent();
    if (id !== null) storage.begin(() => reload(id, draft));
  };
  const saving = useSaveGroup({
    storage,
    group,
    nameOfRoutine: (id) => known.get(id)?.name ?? "",
    onSaved: (stored, sent) => {
      setGroup(stored);
      setDraft((now) => draftAfterSaving(now, sent, draftOfGroup(stored)));
      setUndo(null);
      setAsked(false);
      setTaken(null);
      if (group === null) onCreated(stored.id);
    },
    onNameTaken: (name) => {
      setTaken(name);
      focusNext(GROUP_NAME);
    },
    onReload: reloadNow,
  });

  /** Changes the draft as the user asks: a save that failed is no longer about it. */
  const change = (changes: Partial<GroupDraft>, undoing: SaveBarUndo | null = null) => {
    saving.clearFailure();
    setUndo(undoing);
    setDraft((now) => ({ ...now, ...changes }));
  };
  /** Offers back `was`, the routines before routine `id` was moved or removed. */
  const undoTo = (was: readonly string[], id: string, message: TrainingText): SaveBarUndo => ({
    message,
    onUndo: () => {
      change({ routines: was });
      // Undo goes with what it undid, so focus goes to the routine.
      focusNext(id);
    },
  });

  return {
    group,
    draft,
    routines: routinesOf(draft.routines),
    /** A routine in the group or that could be, once it is read. */
    routineOf: (id: string) => known.get(id),
    /** Whether users see the group as last saved, or null for a new one, and as it is drafted. */
    standing: {
      saved:
        group === null
          ? null
          : standingOf({ isRetired: group.retiredAt !== null }, routinesOf(saved.routines)),
      draft: standingOf(
        { isRetired: (group?.retiredAt ?? null) !== null },
        routinesOf(draft.routines),
      ),
    },
    isDirty: !isSameDraft(draft, saved),
    errors,
    undo,
    saving,
    /** Whether the group is being saved, retired, restored or reloaded: only one runs at a time. */
    isBusy: storage.isBusy,
    change,
    add: ({ id }: { id: string }) => {
      if (!draft.routines.includes(id)) change({ routines: [...draft.routines, id] });
    },
    /** Takes the order as it is dragged: a change only once `dragged`, so an Undo stands till then. */
    reorder: (routines: readonly string[]) => setDraft((now) => ({ ...now, routines })),
    /** Offers back `was`, the order before the routine was dragged to `position`. */
    dragged: (
      { id, name }: { id: string; name: string },
      position: number,
      was: readonly string[],
    ) => {
      saving.clearFailure();
      setUndo(undoTo(was, id, movedText(name, position)));
    },
    move: ({ id, name }: GroupRoutine, by: 1 | -1) => {
      const from = draft.routines.indexOf(id);
      change(
        { routines: movedTo(draft.routines, from, from + by) },
        undoTo(draft.routines, id, movedText(name, from + by + 1)),
      );
    },
    remove: ({ id, name }: GroupRoutine) => {
      const at = draft.routines.indexOf(id);
      const routines = draft.routines.toSpliced(at, 1);
      change(
        { routines },
        undoTo(draft.routines, id, {
          key: "modules.training.administration.groups.removed",
          values: { name },
        }),
      );
      // Its menu goes with it, so focus goes to the routine that took its place.
      focusNext(routines[at] ?? routines.at(-1) ?? ADD_ROUTINES);
    },
    /**
     * Saves the draft, then does `then`. Returns the field to put right instead when it can't be
     * saved as it is, with focus moved there.
     */
    save: (then?: (stored: AdministeredGroup) => void): string | null => {
      // A name that was taken may be free by now: only the server can say.
      const wrong = firstWrong(errorsIn(draft, { isAsked: true, taken: null }));
      if (wrong === null) {
        storage.begin(() => {
          setUndo(null);
          saving.save(draft, then);
        });
        return null;
      }
      setAsked(true);
      focusNext(wrong);
      return wrong;
    },
    discard: () => startFrom(group),
    reload: reloadNow,
    /** Retires or restores the group as last saved: `stored`, where that was just now. */
    retireOrRestore: (action: Retirement, stored = group) => {
      if (stored !== null) storage.begin(() => retireOrRestore(action, stored));
    },
    focusNext,
  };
}
export type GroupEditorState = ReturnType<typeof useGroupEditor>;
