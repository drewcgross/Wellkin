/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241). Variant C, "Browse, then a page".
// List and detail's other form: detail is its own page, not beside the list. The browse page is wide:
// a facet rail of checkboxes beside result rows that show activity, equipment and primary muscles,
// each with its own favourite star. Narrow: the rail goes behind a Filters button into a Sheet and
// rows stack. The detail page compares variations in a small table.
import { BackLink, Button, FormField, Sheet } from "@wellkin/core/web";
import { Plus, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  CATEGORIES,
  EQUIPMENT,
  EXERCISES,
  type Exercise,
  exerciseOf,
  FAMILIES,
  MUSCLES,
  requirementText,
  TAGS,
  variationsOf,
} from "./data.ts";
import {
  applyFilter,
  EQUIPMENT_PATH,
  EXERCISES_PATH,
  exercisePath,
  Facts,
  FavouriteButton,
  FitLine,
  type Filter,
  MuscleFigure,
  ownerText,
  t,
  useFilter,
  usePrototypeState,
} from "./shared.tsx";

export function VariantC() {
  const chosen = exerciseOf(useParams().exercise);
  return chosen ? <DetailPage exercise={chosen} /> : <Browse />;
}

function Rail({ filter, change }: { filter: Filter; change: (patch: Partial<Filter>) => void }) {
  const { available } = usePrototypeState();
  const radios = (
    legend: string,
    key: "category" | "family" | "muscle" | "equipment" | "owner" | "tag",
    options: readonly (readonly [string, string])[],
  ) => (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 font-semibold">{legend}</legend>
      {[["", "Any"] as const, ...options].map(([value, label]) => (
        <label key={value || "any"} className="flex items-center gap-2">
          <input
            type="radio"
            name={key}
            checked={filter[key] === value}
            onChange={() => change({ [key]: value })}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
  const same = (values: readonly string[]) => values.map((v) => [v, v] as const);
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 font-semibold">Show</legend>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={filter.favourites}
            onChange={(event) => change({ favourites: event.target.checked })}
          />
          Favourites only
        </label>
        {available.kind === "notSetUp" ? (
          <Link to={EQUIPMENT_PATH} className="text-sm">
            List your equipment to filter by it
          </Link>
        ) : (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filter.fits}
              onChange={(event) => change({ fits: event.target.checked })}
            />
            Fits my equipment
          </label>
        )}
      </fieldset>
      {radios("Activity", "category", same(CATEGORIES))}
      {radios("Family", "family", same(FAMILIES))}
      <label className="flex flex-col gap-1">
        <span className="font-semibold">Muscle group</span>
        <select
          className="border-border-strong bg-surface min-h-11 rounded-lg border px-2"
          value={filter.muscle}
          onChange={(event) => change({ muscle: event.target.value })}
        >
          <option value="">Any</option>
          {MUSCLES.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-semibold">Uses</span>
        <select
          className="border-border-strong bg-surface min-h-11 rounded-lg border px-2"
          value={filter.equipment}
          onChange={(event) => change({ equipment: event.target.value })}
        >
          <option value="">Any</option>
          {EQUIPMENT.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {radios("Made by", "owner", [
        ["system", "Wellkin"],
        ["you", "You"],
      ])}
      {radios("Your tags", "tag", same(TAGS))}
    </div>
  );
}

function Browse() {
  const { filter, change, clear, anyOn, facetsOn, search } = useFilter();
  const { favourites, available } = usePrototypeState();
  const { shown, hiddenUnknown } = applyFilter(EXERCISES, filter, favourites, available);
  const [sheet, setSheet] = useState(false);
  const on = facetsOn + (filter.favourites ? 1 : 0) + (filter.fits ? 1 : 0);
  return (
    <div className="@container">
      <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-start">
        <aside className="hidden w-56 shrink-0 @3xl:block" aria-label="Filters">
          <Rail filter={filter} change={change} />
        </aside>
        <section className="flex min-w-0 flex-1 flex-col gap-3" aria-labelledby="results">
          <div className="flex items-center justify-between gap-2">
            <h2 id="results" className="text-xl">
              Exercises
            </h2>
            <Button variant="secondary">
              <Plus aria-hidden className="size-5" />
              New exercise
            </Button>
          </div>
          <div role="search" className="flex flex-wrap items-end gap-2">
            <div className="max-w-md flex-1">
              <FormField
                type="search"
                labelInside
                label={t("Search exercises")}
                value={filter.search}
                onChange={(event) => change({ search: event.target.value })}
              />
            </div>
            <Button variant="secondary" className="@3xl:hidden" onClick={() => setSheet(true)}>
              <SlidersHorizontal aria-hidden className="size-5" />
              Filters{on > 0 ? ` (${on} on)` : ""}
            </Button>
          </div>
          <p role="status" className="text-text-muted text-sm">
            {shown.length} exercises
            {hiddenUnknown > 0 && ` · ${hiddenUnknown} not shown: equipment not specified`}
            {anyOn && (
              <>
                {" · "}
                <button type="button" className="text-primary font-semibold" onClick={clear}>
                  Clear all
                </button>
              </>
            )}
          </p>
          {shown.length === 0 ? (
            <div className="card flex flex-col items-start gap-2 p-6">
              <p>No exercises match.</p>
              <Button variant="secondary" onClick={clear}>
                Clear search and filters
              </Button>
            </div>
          ) : (
            <ul className="card divide-border flex flex-col divide-y">
              {shown.map((e) => (
                <li key={e.id} className="flex items-center gap-2 pr-2">
                  <Link
                    to={{ pathname: exercisePath(e.id), search }}
                    className="hover:bg-accent-surface/50 grid flex-1 gap-x-4 px-4 py-3 no-underline @3xl:grid-cols-[2fr_1fr_2fr_2fr]"
                  >
                    <span className="text-text-strong font-semibold">
                      {e.name}
                      {e.owner === "you" && (
                        <span className="text-text-muted text-sm font-normal"> · yours</span>
                      )}
                    </span>
                    <span className="text-text-muted text-sm">{e.category}</span>
                    <span className="text-text-muted text-sm">
                      {requirementText(e.requirement)}
                    </span>
                    <span className="text-text-muted text-sm">{e.primary.join(", ") || "—"}</span>
                  </Link>
                  <FavouriteButton exercise={e} compact />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {sheet && (
        <Sheet title="Filters" onClose={() => setSheet(false)}>
          <div className="flex flex-col gap-4">
            <Rail filter={filter} change={change} />
            <Button onClick={() => setSheet(false)} className="self-start">
              Show {shown.length} exercises
            </Button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function DetailPage({ exercise }: { exercise: Exercise }) {
  const { search } = useFilter();
  const variations = variationsOf(exercise);
  return (
    <article aria-labelledby="detail-name" className="flex max-w-4xl flex-col gap-6">
      <BackLink back={{ to: { pathname: EXERCISES_PATH, search }, label: t("All exercises") }} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="detail-name" className="text-4xl">
            {exercise.name}
          </h2>
          <p className="text-text-muted">
            {ownerText(exercise)} · {exercise.category}
            {exercise.family && ` · ${exercise.family} family`}
          </p>
          <FitLine exercise={exercise} />
        </div>
        <div className="flex gap-2">
          <FavouriteButton exercise={exercise} />
          <Button variant="secondary">{exercise.owner === "you" ? "Edit" : "Make a copy"}</Button>
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h3 className="text-xl">How it's done</h3>
          <p>{exercise.description || "No description yet."}</p>
          <Facts exercise={exercise} />
        </section>
        <section className="card flex flex-col gap-2 p-4">
          <h3 className="text-xl">Muscles</h3>
          <MuscleFigure exercise={exercise} />
        </section>
      </div>
      {variations.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-xl">Variations</h3>
          <p className="text-text-muted text-sm">
            Other exercises in the {exercise.family} family. Each has its own equipment, muscles and
            what it records.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-text-muted text-sm">
                <tr>
                  <th className="py-2 pr-4">Exercise</th>
                  <th className="py-2 pr-4">Equipment</th>
                  <th className="py-2 pr-4">Records</th>
                  <th className="py-2">Primary muscles</th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {variations.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2 pr-4">
                      <Link to={{ pathname: exercisePath(v.id), search }}>{v.name}</Link>
                      {v.owner === "you" && <span className="text-text-muted"> · yours</span>}
                    </td>
                    <td className="py-2 pr-4">{requirementText(v.requirement)}</td>
                    <td className="py-2 pr-4">{v.fields.join(", ")}</td>
                    <td className="py-2">{v.primary.join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </article>
  );
}
