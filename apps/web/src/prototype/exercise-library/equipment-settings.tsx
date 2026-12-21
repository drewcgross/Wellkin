/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241). Your equipment as Sectioned settings: one choice (none / some) that makes
// "not set up" a state only before the first save, the items in grouped sections shown only
// for "some", and the Save / Discard bar. "Some" with nothing chosen can't be saved, so the saved
// state is never contradictory. The draft is local until Save; Save writes the in-memory state.
import {
  SaveBar,
  SettingsCard,
  SettingsChoiceSection,
  SettingsSection,
  UnsavedChangesGuard,
} from "@wellkin/core/web";
import { useState } from "react";
import { Link } from "react-router";
import { type Available, type Equipment, EQUIPMENT_GROUPS } from "./data.ts";
import { EXERCISES_PATH, t, usePrototypeState } from "./shared.tsx";

type Choice = "none" | "some" | null;

interface Draft {
  choice: Choice;
  items: readonly Equipment[];
}

const draftOf = (available: Available): Draft =>
  available.kind === "notSetUp"
    ? { choice: null, items: [] }
    : available.kind === "none"
      ? { choice: "none", items: [] }
      : { choice: "some", items: available.items };

const same = (a: Draft, b: Draft) =>
  a.choice === b.choice &&
  (a.choice !== "some" ||
    (a.items.length === b.items.length && a.items.every((item) => b.items.includes(item))));

export function EquipmentSettings() {
  const { available, setAvailable } = usePrototypeState();
  const saved = draftOf(available);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState(false);
  const shown = draft ?? saved;
  const dirty = draft !== null && !same(draft, saved);
  const change = (next: Draft) => {
    setDraft(next);
    setError(false);
  };

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {available.kind === "notSetUp" && (
        <p className="card p-4">
          You haven't listed your equipment yet. Once you do, you can filter exercises to the ones
          that fit it.
        </p>
      )}
      <form
        aria-label="Your equipment"
        onSubmit={(event) => {
          event.preventDefault();
          if (shown.choice === null) return;
          if (shown.choice === "some" && shown.items.length === 0) {
            setError(true);
            return;
          }
          setAvailable(
            shown.choice === "none" ? { kind: "none" } : { kind: "items", items: shown.items },
          );
          setDraft(null);
          setJustSaved(true);
        }}
      >
        <SettingsCard>
          <SettingsChoiceSection heading={t("What you can use")}>
            <p className="text-text-muted -mt-2">
              Count what you own and what you can use elsewhere, such as at a gym.
            </p>
            {(
              [
                [
                  "none",
                  "I have no equipment",
                  "Fits my equipment shows exercises that need none.",
                ],
                ["some", "I have equipment", "Choose it below."],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${shown.choice === value ? "border-primary bg-accent-surface" : "border-border"}`}
              >
                <input
                  type="radio"
                  name="choice"
                  className="mt-1"
                  checked={shown.choice === value}
                  onChange={() => change({ ...shown, choice: value })}
                />
                <span className="flex flex-col">
                  <span className="font-semibold">{label}</span>
                  <span className="text-text-muted text-sm">{hint}</span>
                </span>
              </label>
            ))}
          </SettingsChoiceSection>
          {shown.choice === "some" &&
            EQUIPMENT_GROUPS.map((group) => (
              <SettingsSection key={group.name} heading={t(group.name)}>
                <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <label key={item} className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={shown.items.includes(item)}
                        onChange={(event) =>
                          change({
                            ...shown,
                            items: event.target.checked
                              ? [...shown.items, item]
                              : shown.items.filter((have) => have !== item),
                          })
                        }
                      />
                      {item}
                    </label>
                  ))}
                </div>
              </SettingsSection>
            ))}
          {error && (
            <p role="alert" className="text-error p-4 sm:p-5">
              Choose at least one item, or choose I have no equipment.
            </p>
          )}
          <SaveBar
            dirty={dirty}
            saving={false}
            saved={justSaved ? t("Equipment saved") : null}
            onDiscard={() => {
              setDraft(null);
              setError(false);
              setJustSaved(false);
            }}
          />
        </SettingsCard>
        <UnsavedChangesGuard dirty={dirty} page={t("Your equipment")} />
      </form>
      <p className="text-text-muted text-sm">
        Only you see this list. It's used to filter <Link to={EXERCISES_PATH}>exercises</Link>; it
        doesn't say whether an exercise suits you.
      </p>
    </div>
  );
}
