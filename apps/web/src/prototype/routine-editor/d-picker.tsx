/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant D's exercise picker: a contextual panel beside the routine (a sheet
// from the bottom when narrow, non-modal), with the Exercise Library's search and Filters. Tick
// several, then add them as steps or as a new series; "Add" on a row adds that one and opens it.
import {
  Button,
  ContextualPanel,
  FiltersDisclosure,
  PillToggle,
  ResultsCount,
  SearchField,
  Select,
  useFiltersOpen,
} from "@wellkin/core/web";
import { useId, useState } from "react";
import { type Activity, type Exercise, EXERCISES } from "./data.ts";
import { t } from "./text.tsx";

export const FAVOURITES = new Set(["back-squat", "push-up", "running", "plank"]);
const AVAILABLE = new Set([
  "Barbell",
  "Squat rack",
  "Bench",
  "Dumbbell",
  "Pull-up bar",
  "Kettlebell",
  "None",
]);
export const fits = (e: Exercise) =>
  e.equipment === "None" ||
  (e.equipment !== "Not specified" &&
    e.equipment.split(", ").every((need) => need.split(" or ").some((alt) => AVAILABLE.has(alt))));
export const ACTIVITIES: readonly Activity[] = [
  "Strength",
  "Cardio",
  "Mobility",
  "Balance",
  "Sport",
  "Martial arts",
];

export interface PickProps {
  /** Adding into a series: no "as a series" choice. */
  intoSeries: boolean;
  onAdd: (exercises: readonly Exercise[], how: "steps" | "series") => void;
  onClose: () => void;
}

export function ExercisePanel({ intoSeries, onAdd, onClose }: PickProps) {
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "favourites">("all");
  const [fitsOnly, setFitsOnly] = useState(false);
  const [activity, setActivity] = useState<"" | Activity>("");
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const filtersOpen = useFiltersOpen(Number(activity !== ""));
  const activityId = useId();
  const matches = EXERCISES.filter(
    (e) =>
      !e.retired &&
      e.name.toLowerCase().includes(search.toLowerCase()) &&
      (scope === "all" || FAVOURITES.has(e.id)) &&
      (!fitsOnly || fits(e)) &&
      (activity === "" || e.activity === activity),
  );
  const groups = ACTIVITIES.filter((a) => matches.some((e) => e.activity === a));
  const picked = chosen.map((id) => EXERCISES.find((e) => e.id === id) as Exercise);
  const toggle = (id: string) =>
    setChosen((was) => (was.includes(id) ? was.filter((x) => x !== id) : [...was, id]));
  return (
    <ContextualPanel
      heading={t("Add exercises")}
      subject={intoSeries ? "To the series" : undefined}
      closeLabel={t("Close Add exercises")}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <SearchField label={t("Search exercises")} value={search} onChange={setSearch} />
        <FiltersDisclosure
          on={Number(activity !== "")}
          results={`${matches.length} exercises`}
          onClear={() => setActivity("")}
          state={filtersOpen}
          beside={
            <PillToggle
              label={t("Show")}
              options={[
                { value: "all", label: t("All") },
                { value: "favourites", label: t("Favourites") },
              ]}
              value={scope}
              onChange={setScope}
            />
          }
        >
          <div className="flex flex-col gap-1">
            <label htmlFor={activityId} className="font-semibold">
              Activity
            </label>
            <Select
              id={activityId}
              value={activity}
              onChange={(event) => setActivity(event.target.value as Activity | "")}
            >
              <option value="">Any</option>
              {ACTIVITIES.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </div>
        </FiltersDisclosure>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="accent-primary size-4"
            checked={fitsOnly}
            onChange={(event) => setFitsOnly(event.target.checked)}
          />
          Fits my equipment
        </label>
        <ResultsCount
          onClearFilters={
            activity !== "" && !filtersOpen.inline ? () => setActivity("") : undefined
          }
        >{`${matches.length} exercises`}</ResultsCount>
        {groups.map((group) => (
          <section key={group} aria-label={group} className="flex flex-col gap-1">
            <h3 className="text-text-muted text-sm font-semibold">{group}</h3>
            <ul className="divide-border border-border divide-y rounded-lg border">
              {matches
                .filter((e) => e.activity === group)
                .map((e) => (
                  <li key={e.id} className="flex items-center gap-2 pr-1 pl-3">
                    <label className="flex min-h-11 min-w-0 grow items-center gap-3 py-1.5">
                      <input
                        type="checkbox"
                        className="accent-primary size-4 shrink-0"
                        checked={chosen.includes(e.id)}
                        onChange={() => toggle(e.id)}
                      />
                      <span className="flex min-w-0 flex-col">
                        <span>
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
                      </span>
                    </label>
                    {chosen.length === 0 && (
                      <Button
                        variant="link"
                        className="px-2 text-sm"
                        aria-label={`Add ${e.name}`}
                        onClick={() => onAdd([e], "steps")}
                      >
                        Add
                      </Button>
                    )}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      {chosen.length > 0 && (
        <div className="bg-surface border-border sticky bottom-0 -mx-5 flex flex-wrap items-center gap-2 border-t px-5 py-3">
          <Button onClick={() => onAdd(picked, "steps")}>
            {chosen.length === 1 ? "Add 1 exercise" : `Add ${chosen.length} exercises`}
          </Button>
          {!intoSeries && chosen.length > 1 && (
            <Button variant="secondary" onClick={() => onAdd(picked, "series")}>
              Add as a series
            </Button>
          )}
          <Button variant="link" onClick={() => setChosen([])}>
            Clear
          </Button>
        </div>
      )}
    </ContextualPanel>
  );
}
