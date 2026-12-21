/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241). Your equipment as Sectioned settings, one presentation per state:
// - not set up: a way to choose equipment or say you have none;
// - equipment: the grouped checklist directly, groups side by side;
// - none: says so, with a way to add equipment.
// Every change, including Clear equipment preferences, is a draft saved with the Save / Discard
// bar. Unticking the last item reads as "no equipment" and says so, with Clear offered beside it.
import {
  Button,
  SaveBar,
  SettingsCard,
  SettingsSection,
  UnsavedChangesGuard,
} from "@wellkin/core/web";
import { useState } from "react";
import { Link } from "react-router";
import { type Available, EQUIPMENT_GROUPS } from "./data.ts";
import { EXERCISES_PATH, t, usePrototypeState } from "./shared.tsx";

/** An empty checklist saves as no equipment. */
const normal = (a: Available): Available =>
  a.kind === "items" && a.items.length === 0 ? { kind: "none" } : a;

const same = (a: Available, b: Available) => {
  const [x, y] = [normal(a), normal(b)];
  if (x.kind !== y.kind) return false;
  if (x.kind !== "items" || y.kind !== "items") return true;
  return x.items.length === y.items.length && x.items.every((item) => y.items.includes(item));
};

export function EquipmentSettings() {
  const { available, setAvailable } = usePrototypeState();
  const [draft, setDraft] = useState<Available | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const shown = draft ?? available;
  const dirty = draft !== null && !same(draft, available);
  const checkbox = "accent-primary size-5";

  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <form
        aria-label="Your equipment"
        onSubmit={(event) => {
          event.preventDefault();
          setAvailable(normal(shown));
          setDraft(null);
          setJustSaved(true);
        }}
      >
        <SettingsCard>
          {shown.kind === "notSetUp" && (
            <SettingsSection heading={t("Your equipment")}>
              <p>
                {available.kind === "notSetUp"
                  ? "List the equipment you can use, at home or elsewhere, to find exercises that fit it."
                  : "Saving clears your equipment preferences. Fits my equipment is hidden until you list equipment again."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setDraft({ kind: "items", items: [] })}>
                  Choose equipment
                </Button>
                <Button variant="secondary" onClick={() => setDraft({ kind: "none" })}>
                  I have no equipment
                </Button>
              </div>
            </SettingsSection>
          )}

          {shown.kind === "none" && (
            <SettingsSection heading={t("Your equipment")}>
              <p>You have no equipment. Fits my equipment shows exercises that need none.</p>
              <Button
                variant="secondary"
                className="self-start"
                onClick={() => setDraft({ kind: "items", items: [] })}
              >
                Add equipment
              </Button>
            </SettingsSection>
          )}

          {shown.kind === "items" && (
            <SettingsSection heading={t("Equipment you can use")}>
              <p className="text-text-muted -mt-1 text-sm">
                Include what you can use elsewhere, such as at a gym.
              </p>
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {EQUIPMENT_GROUPS.map((group) => (
                  <fieldset key={group.name} className="flex flex-col">
                    <legend className="text-text-muted mb-1 text-sm font-semibold">
                      {group.name}
                    </legend>
                    {group.items.map((item) => (
                      <label key={item} className="flex min-h-11 items-center gap-2">
                        <input
                          type="checkbox"
                          className={checkbox}
                          checked={shown.items.includes(item)}
                          onChange={(event) => {
                            setJustSaved(false);
                            setDraft({
                              kind: "items",
                              items: event.target.checked
                                ? [...shown.items, item]
                                : shown.items.filter((have) => have !== item),
                            });
                          }}
                        />
                        {item}
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
              {shown.items.length === 0 && (
                <p role="status" className="bg-bg rounded-lg p-3 text-sm">
                  Nothing ticked: saving records that you have no equipment. To stop filtering by
                  equipment altogether, clear your preferences instead.
                </p>
              )}
            </SettingsSection>
          )}

          {shown.kind !== "notSetUp" && (
            <div className="flex flex-col items-start px-4 py-2 sm:px-5">
              <Button variant="link" onClick={() => setDraft({ kind: "notSetUp" })}>
                Clear equipment preferences
              </Button>
              <p className="text-text-muted -mt-2 pb-2 text-sm">
                Back to not set up: Fits my equipment is hidden until you list equipment again.
              </p>
            </div>
          )}

          <SaveBar
            dirty={dirty}
            saving={false}
            saved={justSaved ? t("Equipment saved") : null}
            onDiscard={() => {
              setDraft(null);
              setJustSaved(false);
            }}
          />
        </SettingsCard>
        <UnsavedChangesGuard dirty={dirty} page={t("Your equipment")} />
      </form>
      <p className="text-text-muted text-sm">
        Only you see this. It filters <Link to={EXERCISES_PATH}>exercises</Link>; it doesn't say
        whether one suits you.
      </p>
    </div>
  );
}
