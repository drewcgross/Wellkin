/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295). The exercise picker and the add-a-step choices.
import { Button, FormField, PillToggle, Select, Sheet } from "@wellkin/core/web";
import { useId, useState } from "react";
import { type Activity, type Exercise, EXERCISES } from "./data.ts";
import type { AddKind } from "./operations.ts";
import { AddLink, t } from "./text.tsx";

// ---------- exercise picker: the library's discovery, condensed into a sheet

const FAVOURITES = new Set(["back-squat", "push-up", "running", "plank"]);
const AVAILABLE = new Set([
  "Barbell",
  "Squat rack",
  "Bench",
  "Dumbbell",
  "Pull-up bar",
  "Kettlebell",
  "None",
]);
const fits = (e: Exercise) =>
  e.equipment === "None" ||
  (e.equipment !== "Not specified" &&
    e.equipment.split(", ").every((need) => need.split(" or ").some((alt) => AVAILABLE.has(alt))));

export function ExercisePicker({
  onPick,
  onClose,
  title = "Add an exercise",
}: {
  onPick: (ex: Exercise) => void;
  onClose: () => void;
  title?: string;
}) {
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "favourites">("all");
  const [fitsOnly, setFitsOnly] = useState(false);
  const [activity, setActivity] = useState<"" | Activity>("");
  const matches = EXERCISES.filter(
    (e) =>
      !e.retired &&
      e.name.toLowerCase().includes(search.toLowerCase()) &&
      (scope === "all" || FAVOURITES.has(e.id)) &&
      (!fitsOnly || fits(e)) &&
      (activity === "" || e.activity === activity),
  );
  const groups = [...new Set(matches.map((e) => e.activity))];
  const activityId = useId();
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <FormField
          label={t("Search exercises")}
          labelInside
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <PillToggle
            label={t("Show")}
            options={[
              { value: "all", label: t("All") },
              { value: "favourites", label: t("Favourites") },
            ]}
            value={scope}
            onChange={setScope}
          />
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={fitsOnly}
              onChange={(event) => setFitsOnly(event.target.checked)}
            />
            Fits my equipment
          </label>
          <label htmlFor={activityId} className="sr-only">
            Activity
          </label>
          <Select
            id={activityId}
            value={activity}
            onChange={(event) => setActivity(event.target.value as Activity | "")}
          >
            <option value="">Any activity</option>
            {["Strength", "Cardio", "Mobility", "Balance", "Sport", "Martial arts"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </Select>
        </div>
        <p className="text-text-muted text-sm" role="status">
          {matches.length} exercises
        </p>
        {groups.map((group) => (
          <section key={group} aria-label={group} className="flex flex-col">
            <h3 className="text-text-muted text-sm font-semibold uppercase">{group}</h3>
            <ul className="border-border bg-surface divide-border divide-y rounded-lg border">
              {matches
                .filter((e) => e.activity === group)
                .map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onPick(e)}
                      className="hover:bg-bg flex min-h-11 w-full flex-col items-start px-3 py-2 text-left"
                    >
                      <span className="font-semibold">
                        {FAVOURITES.has(e.id) && (
                          <span aria-label="Favourite" className="text-primary mr-1">
                            ★
                          </span>
                        )}
                        {e.name}
                      </span>
                      <span className="text-text-muted text-sm">
                        {e.equipment === "None"
                          ? "No equipment"
                          : e.equipment === "Not specified"
                            ? "Equipment not specified"
                            : e.equipment}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}

/** "+ Add a step" opening its choices in place, never a modal. */
export function AddStepChoices({
  kinds,
  label,
  onChoose,
}: {
  kinds: readonly { kind: AddKind; label: string }[];
  label: string;
  onChoose: (kind: AddKind) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!open) return <AddLink onClick={() => setOpen(true)}>{label}</AddLink>;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {kinds.map(({ kind, label: name }) => (
        <Button
          key={kind}
          variant="secondary"
          autoFocus={kind === "exercise"}
          onClick={() => {
            setOpen(false);
            onChoose(kind);
          }}
        >
          {name}
        </Button>
      ))}
      <Button variant="link" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </div>
  );
}
