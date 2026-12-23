/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's exercise library: a toolbox beside the routine (a sheet on a
// narrower screen). It says where it adds and keeps adding there; Search, All or Favourites,
// Fits my equipment, Filters and collapsible activity groups as on the Exercises tab.
import {
  FiltersDisclosure,
  GroupedList,
  PillToggle,
  ResultsCount,
  SearchField,
  Select,
  useFiltersOpen,
  useGroupDisclosure,
} from "@wellkin/core/web";
import { Plus, Star } from "lucide-react";
import { type Ref, useId, useState } from "react";
import { type Activity, type Exercise, EXERCISES, type Routine } from "./data.ts";
import { ACTIVITIES, FAVOURITES, fits } from "./d-picker.tsx";
import { t } from "./text.tsx";

export interface LibraryProps {
  routine: Routine;
  /** "the end of the routine" or "series 2". */
  destination: string;
  inSeries: boolean;
  onEndInstead: () => void;
  onAdd: (ex: Exercise) => void;
  /** What just happened, said in the banner: an addition, or a destination that went away. */
  notice: string;
  searchRef?: Ref<HTMLInputElement>;
  /** In a sheet: the sheet has the heading. */
  bare?: boolean;
}

const inRoutine = (r: Routine) =>
  new Set(
    r.steps
      .flatMap((s) => (s.kind === "series" ? s.steps : [s]))
      .flatMap((s) => (s.kind === "exercise" ? [s.exerciseId] : [])),
  );

export function Library({
  routine,
  destination,
  inSeries,
  onEndInstead,
  onAdd,
  notice,
  bare = false,
}: LibraryProps) {
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "favourites">("all");
  const [fitsOnly, setFitsOnly] = useState(false);
  const [activity, setActivity] = useState<"" | Activity>("");
  const on = Number(activity !== "");
  const filters = useFiltersOpen(on);
  const groups = useGroupDisclosure(search);
  const activityId = useId();
  const used = inRoutine(routine);
  const shown = EXERCISES.filter(
    (e) =>
      !e.retired &&
      e.name.toLowerCase().includes(search.toLowerCase()) &&
      (scope === "all" || FAVOURITES.has(e.id)) &&
      (!fitsOnly || fits(e)) &&
      (activity === "" || e.activity === activity),
  );
  const count = `${shown.length} ${shown.length === 1 ? "exercise" : "exercises"}`;
  return (
    <div className="flex flex-col gap-3">
      {!bare && <h3 className="text-text-strong text-xl">Exercise library</h3>}
      <div className="bg-accent-surface text-text-strong flex flex-col rounded-lg px-3 py-1">
        <p className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
          <span>
            Adding to <strong>{destination}</strong>
          </span>
          {inSeries && (
            <button
              type="button"
              onClick={onEndInstead}
              className="min-h-11 text-sm font-semibold underline"
            >
              Add to end instead
            </button>
          )}
        </p>
        <p aria-live="polite" className={notice ? "pb-2 text-sm" : "sr-only"}>
          {notice}
        </p>
      </div>
      <SearchField label={t("Search exercises")} value={search} onChange={setSearch} />
      <FiltersDisclosure
        on={on}
        results={count}
        onClear={() => setActivity("")}
        state={filters}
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
      <ResultsCount onClearFilters={on && !filters.inline ? () => setActivity("") : undefined}>
        {count}
      </ResultsCount>
      <GroupedList
        disclosure={groups}
        groups={ACTIVITIES.filter((a) => shown.some((e) => e.activity === a)).map((a) => {
          const items = shown.filter((e) => e.activity === a);
          return {
            key: a.replace(/\s/g, "-"),
            heading: a,
            count: items.length,
            countLabel: `${items.length} ${items.length === 1 ? "exercise" : "exercises"}`,
            children: items.map((e) => (
              <li key={e.id} className="flex items-center gap-2 rounded-lg pl-1">
                <span className="flex min-w-0 grow flex-col py-1.5">
                  <span className="text-text-strong flex items-center gap-1 font-medium">
                    {e.name}
                    {FAVOURITES.has(e.id) && (
                      <Star
                        aria-label="Favourite"
                        className="text-primary size-4 shrink-0 fill-current"
                      />
                    )}
                  </span>
                  <span className="text-text-muted text-sm">
                    {e.equipment === "None"
                      ? "No equipment"
                      : e.equipment === "Not specified"
                        ? "Equipment not specified"
                        : e.equipment}
                  </span>
                </span>
                {used.has(e.id) && (
                  <span className="text-text-muted shrink-0 text-sm">In routine</span>
                )}
                <button
                  type="button"
                  aria-label={`Add ${e.name} to ${destination}`}
                  onClick={() => onAdd(e)}
                  className="text-primary hover:bg-accent-surface flex size-11 shrink-0 items-center justify-center rounded-full"
                >
                  <Plus aria-hidden className="size-5" />
                </button>
              </li>
            )),
          };
        })}
      />
    </div>
  );
}
