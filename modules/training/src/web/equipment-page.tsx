import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, LOCALE } from "@wellkin/core";
import {
  Button,
  PageLoad,
  SaveBar,
  saveFailure,
  SettingsCard,
  SettingsSection,
  UnsavedChangesGuard,
} from "@wellkin/core/web";
import { useEffect, useRef, useState } from "react";
import {
  availableEquipmentQuery,
  type EquipmentItem,
  equipmentChoicesQuery,
  type SavedEquipment,
} from "./equipment-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

const TITLE = { key: "modules.training.equipment.title" } satisfies TrainingText;

/**
 * The Your equipment tab at `/training/equipment`, Sectioned settings: the user's available
 * equipment, which only they see. It loads with the equipment they can choose from.
 */
export function EquipmentPage() {
  const say = useTrainingText();
  const client = useClient();
  const page = useQueries({
    queries: [availableEquipmentQuery(client), equipmentChoicesQuery(client)],
    combine: ([saved, choices]) => ({
      ...(saved.isSuccess && choices.isSuccess
        ? {
            status: "success" as const,
            data: { saved: saved.data, choices: choices.data.items },
          }
        : {
            status: saved.isError || choices.isError ? ("error" as const) : ("pending" as const),
          }),
      refetch: () => Promise.all([saved.refetch(), choices.refetch()]),
    }),
  });
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <h2 className="sr-only">{say(TITLE)}</h2>
      <PageLoad query={page}>
        {({ saved, choices }) => <EquipmentForm saved={saved} choices={choices} />}
      </PageLoad>
      <p className="text-text-muted text-sm">
        {say({ key: "modules.training.equipment.private" })}
      </p>
    </div>
  );
}

/** What the form shows: not set up, none, or the checklist with the ids ticked (maybe none). */
type Draft = { kind: "notSetUp" } | { kind: "none" } | { kind: "items"; ids: readonly string[] };

const draftOf = ({ available }: SavedEquipment): Draft =>
  available.kind === "items"
    ? { kind: "items", ids: available.items.map(({ id }) => id) }
    : available;

/** What saving `draft` records: a checklist with nothing ticked is no equipment. */
const recorded = (draft: Draft): Draft =>
  draft.kind === "items" && draft.ids.length === 0 ? { kind: "none" } : draft;

const same = (a: Draft, b: Draft) => {
  const [x, y] = [recorded(a), recorded(b)];
  if (x.kind !== "items" || y.kind !== "items") return x.kind === y.kind;
  return x.ids.length === y.ids.length && x.ids.every((id) => y.ids.includes(id));
};

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

/**
 * One form over the saved list, a draft until Save, presented by its state: not set up offers to
 * choose equipment or say there is none; none says so and offers to add some; otherwise the
 * checklist. Clearing the preferences, back to not set up, is staged like any other change.
 */
function EquipmentForm({
  saved,
  choices,
}: {
  saved: SavedEquipment;
  choices: readonly EquipmentItem[];
}) {
  const say = useTrainingText();
  const client = useClient();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const savedDraft = draftOf(saved);
  const shown = draft ?? savedDraft;
  const dirty = !same(shown, savedDraft);
  const section = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  // A state's own action leaves with it, so focus moves to what the new state shows first.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    section.current?.querySelector<HTMLElement>("input, button")?.focus();
  });
  const change = (next: Draft) => {
    refocus.current = next.kind !== shown.kind;
    setDraft(next);
  };

  const save = useMutation({
    mutationFn: (next: Draft) =>
      valueOf(
        client.invoke("modules.training.setAvailableEquipment", {
          available: next.kind === "items" ? { kind: "items", items: [...next.ids] } : next,
          expectedVersion: saved.version,
        }),
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(availableEquipmentQuery(client).queryKey, updated);
      setDraft(null);
    },
  });
  const reload = () => {
    setDraft(null);
    save.reset();
    void queryClient.invalidateQueries({ queryKey: availableEquipmentQuery(client).queryKey });
  };
  const failure = save.isError
    ? saveFailure(
        save.error instanceof FailedResult ? save.error.failure.code : ErrorCode.Internal,
        reload,
      )
    : null;
  const saving = save.isPending;
  // Retired items stay ticked where already listed, but aren't offered otherwise.
  const kept =
    saved.available.kind === "items" ? saved.available.items.filter((item) => item.retired) : [];
  const listed = [...choices, ...kept].toSorted((a, b) => collator.compare(a.name, b.name));

  return (
    <form
      aria-label={say(TITLE)}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(recorded(shown));
      }}
    >
      <SettingsCard>
        <fieldset disabled={saving}>
          <div ref={section}>
            <SettingsSection heading={{ key: "modules.training.equipment.section" }}>
              {shown.kind === "notSetUp" && (
                <>
                  <p>
                    {say({
                      key:
                        saved.available.kind === "notSetUp"
                          ? "modules.training.equipment.notSetUp"
                          : "modules.training.equipment.clearing",
                    })}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => change({ kind: "items", ids: [] })}>
                      {say({ key: "modules.training.equipment.choose" })}
                    </Button>
                    <Button variant="secondary" onClick={() => change({ kind: "none" })}>
                      {say({ key: "modules.training.equipment.haveNone" })}
                    </Button>
                  </div>
                </>
              )}
              {shown.kind === "none" && (
                <>
                  <p>{say({ key: "modules.training.equipment.haveNoneSaved" })}</p>
                  <Button
                    variant="secondary"
                    className="self-start"
                    onClick={() => change({ kind: "items", ids: [] })}
                  >
                    {say({ key: "modules.training.equipment.add" })}
                  </Button>
                </>
              )}
              {shown.kind === "items" && (
                <Checklist
                  items={listed}
                  ticked={shown.ids}
                  onChange={(ids) => setDraft({ kind: "items", ids })}
                />
              )}
            </SettingsSection>
          </div>
        </fieldset>
        <SaveBar
          dirty={dirty}
          saving={saving}
          saved={
            save.isSuccess && save.data.available.kind !== "notSetUp"
              ? ({ key: "modules.training.equipment.saved" } satisfies TrainingText)
              : null
          }
          failure={failure}
          onDiscard={() => {
            refocus.current = draft !== null && draft.kind !== savedDraft.kind;
            setDraft(null);
            save.reset();
          }}
          secondary={
            shown.kind !== "notSetUp" && (
              <Button variant="secondary" onClick={() => change({ kind: "notSetUp" })}>
                {say({ key: "modules.training.equipment.clear" })}
              </Button>
            )
          }
        />
      </SettingsCard>
      <UnsavedChangesGuard dirty={dirty} page={TITLE} />
    </form>
  );
}

/**
 * The equipment as standard checkboxes in compact columns at the form's width. Unticking the last
 * says what saving then records.
 */
function Checklist({
  items,
  ticked,
  onChange,
}: {
  items: readonly EquipmentItem[];
  ticked: readonly string[];
  onChange: (ids: readonly string[]) => void;
}) {
  const say = useTrainingText();
  return (
    <>
      <p className="text-text-muted text-sm">
        {say({ key: "modules.training.equipment.elsewhere" })}
      </p>
      {items.length === 0 ? (
        <p>{say({ key: "modules.training.equipment.noChoices" })}</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6">
          {items.map((item) => (
            <label key={item.id} className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                className="accent-primary size-5 shrink-0"
                checked={ticked.includes(item.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...ticked, item.id]
                      : ticked.filter((id) => id !== item.id),
                  )
                }
              />
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span>{item.name}</span>
                {item.retired && (
                  <span className="text-text-muted text-sm">
                    {say({ key: "modules.training.equipment.retired" })}
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
      )}
      {ticked.length === 0 && (
        <p role="status" className="bg-bg rounded-lg p-3 text-sm">
          {say({ key: "modules.training.equipment.nothingTicked" })}
        </p>
      )}
    </>
  );
}
