/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241). Variant A, "Catalogue panel": Biometrics Measurements parity.
// ListDetailLayout; the list is a compact card: search, All / Favourites, Fits my equipment, count,
// sections by activity, then Filters disclosure and New exercise at its foot. Detail beside it in
// one column; variations close the detail as a plain list of links.
import { Button, ButtonLink, FormField, ListDetailLayout, PillToggle } from "@wellkin/core/web";
import { ChevronRight, Copy, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { Link, NavLink, useParams } from "react-router";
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
  byCategory,
  EQUIPMENT_PATH,
  EXERCISES_PATH,
  exercisePath,
  Facts,
  FavouriteButton,
  type Filter,
  MuscleFigure,
  ownerText,
  t,
  useFilter,
  usePrototypeState,
} from "./shared.tsx";

export function VariantA() {
  const chosen = exerciseOf(useParams().exercise);
  const { search } = useFilter();
  return (
    <ListDetailLayout
      heading={t("Exercises")}
      back={{ to: { pathname: EXERCISES_PATH, search }, label: t("All exercises") }}
      list={<Catalogue />}
      placeholder={<p>Choose an exercise to see how it's done and what it works.</p>}
      detail={chosen && <Detail exercise={chosen} />}
    />
  );
}

function Catalogue() {
  const { filter, change, clear, anyOn, search } = useFilter();
  const { favourites, available } = usePrototypeState();
  const { shown, hiddenUnknown } = applyFilter(EXERCISES, filter, favourites, available);
  const id = useId();
  return (
    <nav aria-label="Exercises" className="card flex flex-col gap-4 p-3">
      <div role="search" className="flex flex-col gap-2">
        <FormField
          type="search"
          labelInside
          label={t("Search exercises")}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <PillToggle
          label={t("Show")}
          options={[
            { value: "all", label: t("All") },
            { value: "favourites", label: t("Favourites") },
          ]}
          value={filter.favourites ? "favourites" : "all"}
          onChange={(value) => change({ favourites: value === "favourites" })}
        />
        {available.kind === "notSetUp" ? (
          <p className="text-text-muted px-1 text-sm">
            <Link to={EQUIPMENT_PATH}>List your equipment</Link> to find exercises that fit it.
          </p>
        ) : (
          <label className="flex items-center gap-2 px-1">
            <input
              type="checkbox"
              checked={filter.fits}
              onChange={(event) => change({ fits: event.target.checked })}
            />
            Fits my equipment
          </label>
        )}
        {anyOn && (
          <Button variant="secondary" onClick={clear}>
            <X aria-hidden className="size-5" />
            Clear search and filters
          </Button>
        )}
      </div>
      <p role="status" className="text-text-muted px-1 text-sm">
        {shown.length} {shown.length === 1 ? "exercise" : "exercises"}
        {hiddenUnknown > 0 && ` · ${hiddenUnknown} not shown: their equipment isn't specified`}
      </p>
      {shown.length === 0 ? (
        <div className="flex flex-col gap-2 px-1">
          <p>
            {filter.favourites && favourites.size === 0
              ? "No favourites yet. Star an exercise to keep it here."
              : "No exercises match."}
          </p>
          {anyOn && (
            <Button variant="secondary" className="self-start" onClick={clear}>
              Clear search and filters
            </Button>
          )}
        </div>
      ) : (
        byCategory(shown).map(([category, items]) => (
          <section
            key={category}
            aria-labelledby={`${id}-${category}`}
            className="flex flex-col gap-1"
          >
            <h3 id={`${id}-${category}`} className="text-text-muted px-1 text-sm font-semibold">
              {category}
            </h3>
            <ul className="flex flex-col gap-1">
              {items.map((exercise) => (
                <li key={exercise.id}>
                  <NavLink
                    to={{ pathname: exercisePath(exercise.id), search }}
                    className={({ isActive }) =>
                      `flex items-start justify-between gap-2 rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text" : "text-text-muted hover:bg-accent-surface/50 hover:text-text"}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex flex-col">
                          <span
                            className={`text-text-strong ${isActive ? "font-bold" : "font-medium"}`}
                          >
                            {exercise.name}
                            {favourites.has(exercise.id) && <span aria-label="Favourite"> ★</span>}
                          </span>
                          <span className="text-sm">
                            {requirementText(exercise.requirement)}
                            {exercise.owner === "you" && " · Yours"}
                          </span>
                        </span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <div className="border-border flex flex-col items-start border-t px-1 pt-2">
        <Facets filter={filter} change={change} />
        <ButtonLink to={EXERCISES_PATH} variant="link">
          <Plus aria-hidden className="size-4" />
          New exercise
        </ButtonLink>
      </div>
    </nav>
  );
}

function Facets({ filter, change }: { filter: Filter; change: (patch: Partial<Filter>) => void }) {
  const { facetsOn } = useFilter();
  const [open, setOpen] = useState(facetsOn > 0);
  const select = (label: string, key: keyof Filter, options: readonly string[], any: string) => (
    <label className="flex flex-col gap-1">
      <span className="font-semibold">{label}</span>
      <select
        className="border-border-strong bg-surface min-h-11 rounded-lg border px-2"
        value={String(filter[key])}
        onChange={(event) => change({ [key]: event.target.value })}
      >
        <option value="">{any}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button variant="link" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
          Filters
          <ChevronRight aria-hidden className={`size-4 ${open ? "rotate-90" : ""}`} />
        </Button>
        {facetsOn > 0 && <span className="text-text-muted text-sm">{facetsOn} on</span>}
      </div>
      <div hidden={!open} className="flex flex-col gap-3 pb-2">
        {select("Activity", "category", CATEGORIES, "All activities")}
        {select("Family", "family", FAMILIES, "Any family")}
        {select("Muscle group", "muscle", MUSCLES, "Any muscle group")}
        {select("Uses", "equipment", EQUIPMENT, "Any equipment")}
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Made by</span>
          <select
            className="border-border-strong bg-surface min-h-11 rounded-lg border px-2"
            value={filter.owner}
            onChange={(event) => change({ owner: event.target.value })}
          >
            <option value="">Wellkin or you</option>
            <option value="system">Wellkin</option>
            <option value="you">You</option>
          </select>
        </label>
        {select("Your tag", "tag", TAGS, "Any tag")}
      </div>
    </div>
  );
}

function Detail({ exercise }: { exercise: Exercise }) {
  const { search } = useFilter();
  const variations = variationsOf(exercise);
  return (
    <section aria-labelledby="detail-name" className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col">
          <h2 id="detail-name" className="text-3xl">
            {exercise.name}
          </h2>
          <p className="text-text-muted">
            {ownerText(exercise)}
            {exercise.alternateNames?.length
              ? ` · Also called ${exercise.alternateNames.join(", ")}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FavouriteButton exercise={exercise} />
          <Button variant="secondary">
            <Copy aria-hidden className="size-5" />
            {exercise.owner === "you" ? "Edit" : "Make a copy"}
          </Button>
        </div>
      </div>
      {exercise.description && <p className="max-w-prose">{exercise.description}</p>}
      <div className="card p-6">
        <Facts exercise={exercise} />
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="text-xl">Muscles</h3>
        <MuscleFigure exercise={exercise} />
      </section>
      {(exercise.links?.length || exercise.images) && (
        <section className="flex flex-col gap-2">
          <h3 className="text-xl">Reference</h3>
          {exercise.images ? (
            <p className="text-text-muted">{exercise.images} images (thumbnails here)</p>
          ) : null}
          {exercise.links?.map((link) => (
            <a key={link.label} href="#reference">
              {link.label} ({link.host})
            </a>
          ))}
        </section>
      )}
      {exercise.family && (
        <section className="flex flex-col gap-2">
          <h3 className="text-xl">Other {exercise.family.toLowerCase()} variations</h3>
          {variations.length === 0 ? (
            <p className="text-text-muted">No other exercises in this family.</p>
          ) : (
            <ul className="card divide-border flex flex-col divide-y px-4">
              {variations.map((v) => (
                <li key={v.id}>
                  <Link
                    to={{ pathname: exercisePath(v.id), search }}
                    className="flex items-center justify-between gap-2 py-3 no-underline"
                  >
                    <span className="flex flex-col">
                      <span className="text-text-strong font-medium">
                        {v.name}
                        {v.owner === "you" && " · Yours"}
                      </span>
                      <span className="text-text-muted text-sm">
                        {requirementText(v.requirement)}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="text-text-muted text-sm">
            Variations share a movement pattern; each works differently.
          </p>
        </section>
      )}
    </section>
  );
}
