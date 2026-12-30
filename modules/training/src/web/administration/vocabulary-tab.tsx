import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import {
  ActionMenu,
  Button,
  ConfirmDialog,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  PageHeader,
  toast,
  useClock,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { NAME_TAKEN } from "../../vocabulary/administered-vocabularies.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { ItemNameDialog } from "./item-name-dialog.tsx";
import {
  invalidateVocabularies,
  type Vocabularies,
  type Vocabulary,
  type VocabularyItem,
  vocabulariesQuery,
} from "./vocabularies-query.ts";

interface VocabularyText {
  title: TrainingText;
  description: TrainingText;
  add: TrainingText;
  empty: TrainingText;
  list: TrainingText;
  items: (vocabularies: Vocabularies) => VocabularyItem[];
}

const TEXT: Record<Vocabulary, VocabularyText> = {
  equipment: {
    title: { key: "modules.training.administration.tabs.equipment" },
    description: { key: "modules.training.administration.equipment.description" },
    add: { key: "modules.training.administration.equipment.add" },
    empty: { key: "modules.training.administration.equipment.empty" },
    list: { key: "modules.training.administration.list.equipment" },
    items: ({ equipment }) => equipment,
  },
  activityCategory: {
    title: { key: "modules.training.administration.tabs.activityCategories" },
    description: { key: "modules.training.administration.activityCategories.description" },
    add: { key: "modules.training.administration.activityCategories.add" },
    empty: { key: "modules.training.administration.activityCategories.empty" },
    list: { key: "modules.training.administration.list.activityCategories" },
    items: ({ activityCategories }) => activityCategories,
  },
  family: {
    title: { key: "modules.training.administration.tabs.families" },
    description: { key: "modules.training.administration.families.description" },
    add: { key: "modules.training.administration.families.add" },
    empty: { key: "modules.training.administration.families.empty" },
    list: { key: "modules.training.administration.list.families" },
    items: ({ families }) => families,
  },
};

const failureOf = (error: Error) =>
  error instanceof FailedResult
    ? error.failure
    : { code: ErrorCode.Internal, message: error.message };

// The name's own copy, where the core default is too vague.
const NAME_ERRORS = {
  name: {
    [NAME_TAKEN]: { key: "modules.training.administration.name.taken" } satisfies TrainingText,
  },
};

type Editing = { kind: "add" } | { kind: "rename"; item: VocabularyItem } | null;

/**
 * One administrator-maintained vocabulary in the Training catalogue: what it is for, Add, and its
 * items by name, retired ones marked, in rows as compact as Built-in definitions' where a mouse
 * points. Catalogue keys stay off the page: only the baseline's items have one, and nothing here
 * acts on it. Each item's ⋯ menu renames it in a dialog, retires it once a confirmation has said
 * what that does, or restores it at once, as restoring only undoes a retirement.
 */
export function VocabularyTab({ vocabulary }: { vocabulary: Vocabulary }) {
  const say = useTrainingText();
  const headingId = useId();
  const text = TEXT[vocabulary];
  const { data } = useQuery(vocabulariesQuery(useClient()));
  const [editing, setEditing] = useState<Editing>(null);
  const [retiring, setRetiring] = useState<VocabularyItem | null>(null);
  const menus = useRef(new Map<string, HTMLButtonElement>());
  const retiringMenu = useRef<HTMLButtonElement | null>(null);
  const retirement = useRetirement(vocabulary);
  const items = data === undefined ? [] : text.items(data);

  return (
    <section aria-labelledby={headingId} className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        heading={
          <h2 id={headingId} className="text-2xl">
            {say(text.title)}
          </h2>
        }
        description={say(text.description)}
        action={
          <Button onClick={() => setEditing({ kind: "add" })}>
            <Plus aria-hidden className="size-5" />
            {say(text.add)}
          </Button>
        }
      />
      {items.length === 0 ? (
        <p>{say(text.empty)}</p>
      ) : (
        <ul aria-label={say(text.list)} className="card flex flex-col px-4">
          {items.map((item) => (
            <li
              key={item.id}
              className="border-border flex items-center gap-3 border-b py-1 last:border-b-0"
            >
              <span className={`min-w-0 ${item.retired ? "text-text-muted" : ""}`}>
                {item.name}
              </span>
              {item.retired && (
                <span className="text-text-muted ms-auto text-sm font-semibold">
                  {say({ key: "modules.training.administration.item.retired" })}
                </span>
              )}
              <ActionMenu
                ref={(button) => {
                  if (button) menus.current.set(item.id, button);
                  else menus.current.delete(item.id);
                }}
                className={`pointer-fine:size-8 ${item.retired ? "" : "ms-auto"}`}
                label={{
                  key: "modules.training.administration.item.actions",
                  values: { name: item.name },
                }}
                items={[
                  {
                    label: { key: "modules.training.administration.item.rename" },
                    onSelect: () => setEditing({ kind: "rename", item }),
                  },
                  item.retired
                    ? {
                        label: { key: "modules.training.administration.item.restore" },
                        onSelect: () => retirement.mutate({ item, retire: false }),
                      }
                    : {
                        label: { key: "modules.training.administration.item.retire" },
                        onSelect: () => {
                          retiringMenu.current = menus.current.get(item.id) ?? null;
                          setRetiring(item);
                        },
                      },
                ]}
              />
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={retiring !== null}
        onOpenChange={(open) => {
          if (!open) setRetiring(null);
        }}
        returnFocusTo={retiringMenu}
        title={
          {
            key: "modules.training.administration.retireTitle",
            values: { name: retiring?.name ?? "" },
          } satisfies TrainingText
        }
        description={
          { key: "modules.training.administration.retireDescription" } satisfies TrainingText
        }
        confirmLabel={{ key: "modules.training.administration.item.retire" } satisfies TrainingText}
        onConfirm={() => {
          if (retiring) retirement.mutate({ item: retiring, retire: true });
        }}
      />
      {editing?.kind === "add" && (
        <AddItemDialog vocabulary={vocabulary} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === "rename" && (
        <RenameItemDialog
          vocabulary={vocabulary}
          item={editing.item}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

/** Retires or restores an item at once, saying so in a toast. */
function useRetirement(vocabulary: Vocabulary) {
  const client = useClient();
  const queryClient = useQueryClient();
  const retirement = useMutation({
    mutationFn: ({ item, retire }: { item: VocabularyItem; retire: boolean }) =>
      valueOf(
        client.invoke(
          retire
            ? "modules.training.retireVocabularyItem"
            : "modules.training.restoreVocabularyItem",
          { vocabulary, id: item.id, expectedVersion: item.version },
        ),
      ),
    onSuccess: async (changed) => {
      toast.success({
        key: changed.retired
          ? "modules.training.administration.retiredToast"
          : "modules.training.administration.restored",
        values: { name: changed.name },
      } satisfies TrainingText);
      await invalidateVocabularies(queryClient);
    },
    onError: (error, sent) => {
      const { code } = failureOf(error);
      toast.error(
        errorToastText(code),
        code === ErrorCode.Conflict
          ? { action: { kind: "reload", run: () => void invalidateVocabularies(queryClient) } }
          : { action: { kind: "retry", run: () => retirement.mutate(sent) } },
      );
    },
  });
  return retirement;
}

/** The name's error from a failed save; anything not about the name goes to a toast. */
function nameErrorOf(error: Error | null): FieldErrors[string] {
  return error === null ? undefined : fieldErrorsFromFailure(failureOf(error), NAME_ERRORS).name;
}

function toastUnlessAboutName(error: Error, retry: () => void, reload: () => void) {
  if (nameErrorOf(error) !== undefined) return;
  const { code } = failureOf(error);
  toast.error(
    errorToastText(code),
    code === ErrorCode.Conflict
      ? { action: { kind: "reload", run: reload } }
      : { action: { kind: "retry", run: retry } },
  );
}

/** Adds an item under one id per dialog, so a retry is replayed, never a second item. */
function AddItemDialog({ vocabulary, onClose }: { vocabulary: Vocabulary; onClose: () => void }) {
  const say = useTrainingText();
  const client = useClient();
  const queryClient = useQueryClient();
  const clock = useClock();
  const [id] = useState(() => newEntityId(clock));
  const add = useMutation({
    mutationFn: (name: string) =>
      valueOf(client.invoke("modules.training.createVocabularyItem", { vocabulary, id, name })),
    onSuccess: async (added) => {
      toast.success({
        key: "modules.training.administration.added",
        values: { name: added.name },
      } satisfies TrainingText);
      onClose();
      await invalidateVocabularies(queryClient);
    },
    onError: (error, name) =>
      toastUnlessAboutName(
        error,
        () => add.mutate(name),
        () => void invalidateVocabularies(queryClient),
      ),
  });
  return (
    <ItemNameDialog
      title={say(TEXT[vocabulary].add)}
      initial=""
      submitLabel={{ key: "modules.training.administration.add" }}
      pending={add.isPending}
      error={nameErrorOf(add.error)}
      onSubmit={(name) => add.mutate(name)}
      onClose={onClose}
    />
  );
}

function RenameItemDialog({
  vocabulary,
  item,
  onClose,
}: {
  vocabulary: Vocabulary;
  item: VocabularyItem;
  onClose: () => void;
}) {
  const say = useTrainingText();
  const client = useClient();
  const queryClient = useQueryClient();
  const reload = async () => {
    onClose();
    await invalidateVocabularies(queryClient);
  };
  const rename = useMutation({
    mutationFn: (name: string) =>
      valueOf(
        client.invoke("modules.training.renameVocabularyItem", {
          vocabulary,
          id: item.id,
          name,
          expectedVersion: item.version,
        }),
      ),
    onSuccess: async (renamed) => {
      toast.success({
        key: "modules.training.administration.renamed",
        values: { name: renamed.name },
      } satisfies TrainingText);
      onClose();
      await invalidateVocabularies(queryClient);
    },
    onError: (error, name) =>
      toastUnlessAboutName(
        error,
        () => rename.mutate(name),
        () => void reload(),
      ),
  });
  return (
    <ItemNameDialog
      title={say({
        key: "modules.training.administration.renameTitle",
        values: { name: item.name },
      })}
      initial={item.name}
      submitLabel={{ key: "modules.training.administration.renameSave" }}
      pending={rename.isPending}
      error={nameErrorOf(rename.error)}
      onSubmit={(name) => rename.mutate(name)}
      onClose={onClose}
    />
  );
}
