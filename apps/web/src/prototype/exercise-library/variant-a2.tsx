/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241). Variant A2, "Catalogue panel, refined": A with the first review's changes.
// Catalogue: New exercise at its head; search; All / Favourites and Filters (with its count) in one
// row above the results, the facets opening there; Fits my equipment in the open; independent
// favourite stars on rows; no pinned section, no scrolling chips. Detail: facts beside muscles when
// the detail is wide, stacked when narrow; enriched variations before references; incomplete and
// non-strength exercises omit what they lack rather than show empty rows.
import {
  Button,
  ButtonLink,
  FormField,
  ListDetailLayout,
  PillToggle,
  Sheet,
} from "@wellkin/core/web";
import { ChevronRight, Copy, Pencil, Plus, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Link, NavLink, useParams } from "react-router";
import {
  CATEGORIES,
  EQUIPMENT,
  EXERCISES,
  type Exercise,
  exerciseOf,
  FAMILIES,
  fitOf,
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
  FavouriteButton,
  FitLine,
  type Filter,
  t,
  useFilter,
  usePrototypeState,
} from "./shared.tsx";

export function VariantA2() {
  const chosen = exerciseOf(useParams().exercise);
  const { search } = useFilter();
  return (
    <ListDetailLayout
      heading={t("Exercises")}
      back={{ to: { pathname: EXERCISES_PATH, search }, label: t("All exercises") }}
      list={<Catalogue />}
      placeholder={<p>Choose an exercise to see how it's done and what it works.</p>}
      detail={chosen && <Detail key={chosen.id} exercise={chosen} />}
    />
  );
}

// ---------- catalogue

/** Wide enough for list and detail side by side (prototype: the viewport stands in for the layout). */
function useWide() {
  const query = "(min-width: 1024px)";
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const on = () => setWide(list.matches);
    list.addEventListener("change", on);
    return () => list.removeEventListener("change", on);
  }, []);
  return wide;
}

function Catalogue() {
  const { filter, change, clear, anyOn, facetsOn, search } = useFilter();
  const { favourites, available } = usePrototypeState();
  const { shown, hiddenUnknown } = applyFilter(EXERCISES, filter, favourites, available);
  const wide = useWide();
  const [open, setOpen] = useState(facetsOn > 0 && wide);
  const id = useId();
  return (
    <nav aria-label="Exercises" className="card flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-semibold">Exercises</span>
        <ButtonLink to={EXERCISES_PATH} variant="link">
          <Plus aria-hidden className="size-4" />
          New exercise
        </ButtonLink>
      </div>
      <div role="search" className="flex flex-col gap-2">
        <FormField
          type="search"
          labelInside
          label={t("Search exercises")}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <PillToggle
            label={t("Show")}
            options={[
              { value: "all", label: t("All") },
              { value: "favourites", label: t("Favourites") },
            ]}
            value={filter.favourites ? "favourites" : "all"}
            onChange={(value) => change({ favourites: value === "favourites" })}
          />
          <span className="flex items-center gap-1">
            <Button
              variant="link"
              aria-expanded={open}
              aria-controls={`${id}-facets`}
              onClick={() => setOpen((was) => !was)}
            >
              Filters
              <ChevronRight aria-hidden className={`size-4 ${open ? "rotate-90" : ""}`} />
            </Button>
            {facetsOn > 0 && <span className="text-text-muted text-sm">{facetsOn} on</span>}
          </span>
        </div>
        {available.kind === "notSetUp" ? (
          <p className="text-text-muted px-1 text-sm">
            <Link to={EQUIPMENT_PATH}>List your equipment</Link> to find exercises that fit it.
          </p>
        ) : (
          <label className="flex min-h-11 items-center gap-2 px-1">
            <input
              type="checkbox"
              className="accent-primary size-5"
              checked={filter.fits}
              onChange={(event) => change({ fits: event.target.checked })}
            />
            Fits my equipment
          </label>
        )}
        {wide ? (
          <div id={`${id}-facets`} hidden={!open}>
            <Facets filter={filter} change={change} />
          </div>
        ) : (
          open && (
            // Narrow: the same filters, in a sheet over the list; results update behind it.
            <Sheet title="Filters" onClose={() => setOpen(false)}>
              <div className="flex flex-col gap-4">
                <Facets filter={filter} change={change} />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setOpen(false)}>
                    Show {shown.length} {shown.length === 1 ? "exercise" : "exercises"}
                  </Button>
                  {facetsOn > 0 && (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        change({
                          category: "",
                          family: "",
                          muscle: "",
                          equipment: "",
                          owner: "",
                          tag: "",
                        })
                      }
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              </div>
            </Sheet>
          )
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
        {hiddenUnknown > 0 &&
          ` · ${hiddenUnknown} not shown because their equipment isn't specified`}
      </p>
      {shown.length === 0 ? (
        <div className="flex flex-col gap-2 px-1">
          <p>
            {filter.favourites && favourites.size === 0
              ? "No favourites yet. Star an exercise to find it here."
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
                <li key={exercise.id} className="flex items-center gap-1">
                  <NavLink
                    to={{ pathname: exercisePath(exercise.id), search }}
                    className={({ isActive }) =>
                      `flex min-w-0 flex-1 flex-col rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text" : "text-text-muted hover:bg-accent-surface/50 hover:text-text"}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`text-text-strong ${isActive ? "font-bold" : "font-medium"}`}
                        >
                          {exercise.name}
                        </span>
                        <span className="text-sm">
                          {requirementText(exercise.requirement)}
                          {exercise.owner === "you" && " · Yours"}
                        </span>
                      </>
                    )}
                  </NavLink>
                  <FavouriteButton exercise={exercise} compact />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </nav>
  );
}

function Facets({ filter, change }: { filter: Filter; change: (patch: Partial<Filter>) => void }) {
  const select = (
    label: string,
    key: keyof Filter,
    options: readonly (readonly [string, string])[],
    any: string,
  ) => (
    <label className="flex flex-col gap-1">
      <span className="font-semibold">{label}</span>
      <select
        className="border-border-strong bg-surface min-h-11 rounded-lg border px-2"
        value={String(filter[key])}
        onChange={(event) => change({ [key]: event.target.value })}
      >
        <option value="">{any}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
  const same = (values: readonly string[]) => values.map((v) => [v, v] as const);
  return (
    <div className="border-border flex flex-col gap-3 border-y px-1 py-3">
      {select("Activity", "category", same(CATEGORIES), "All activities")}
      {select("Family", "family", same(FAMILIES), "Any family")}
      {select("Muscle group", "muscle", same(MUSCLES), "Any muscle group")}
      {select("Uses", "equipment", same(EQUIPMENT), "Any equipment")}
      {select(
        "Made by",
        "owner",
        [
          ["system", "Wellkin"],
          ["you", "You"],
        ],
        "Wellkin or you",
      )}
      {TAGS.length > 0 && select("Your tag", "tag", same(TAGS), "Any tag")}
    </div>
  );
}

// ---------- detail

/**
 * One information region: the anatomy figure is its focal point, the facts that decide whether to
 * use the exercise (activity, equipment) beside it, and the rest as quieter metadata below them.
 * Without muscle information the figure is left out and the facts take the region alone.
 */
function Detail({ exercise }: { exercise: Exercise }) {
  const { search } = useFilter();
  const variations = variationsOf(exercise);
  const hasMuscles = exercise.primary.length > 0 || exercise.secondary.length > 0;
  const hasReference = Boolean(exercise.links?.length || exercise.images);
  const yours = exercise.owner === "you";
  return (
    <section aria-labelledby="detail-name" className="@container flex max-w-4xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col">
            <h2 id="detail-name" className="text-3xl">
              {exercise.name}
            </h2>
            <p className="text-text-muted">
              {yours ? "Your exercise" : "Wellkin exercise"}
              {exercise.alternateNames?.length
                ? ` · Also called ${exercise.alternateNames.join(", ")}`
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <FavouriteButton exercise={exercise} />
            <Button variant="secondary">
              {yours ? (
                <Pencil aria-hidden className="size-5" />
              ) : (
                <Copy aria-hidden className="size-5" />
              )}
              {yours ? "Edit" : "Make a copy"}
            </Button>
          </div>
        </div>
        {exercise.description ? (
          <p className="max-w-prose text-lg">{exercise.description}</p>
        ) : (
          yours && (
            <Button variant="link" className="self-start">
              <Plus aria-hidden className="size-4" />
              Add a description
            </Button>
          )
        )}
      </div>

      <div
        className={`card grid gap-8 p-5 @2xl:p-6 ${hasMuscles ? "@2xl:grid-cols-[auto_1fr]" : ""}`}
      >
        {hasMuscles && (
          <section aria-labelledby="muscles" className="flex flex-col gap-4">
            <h3 id="muscles" className="sr-only">
              Intended muscles
            </h3>
            <div aria-hidden className="flex justify-center gap-3">
              {["Front", "Back"].map((side) => (
                <div
                  key={side}
                  className="border-border text-text-muted flex h-56 w-32 items-end justify-center rounded-xl border border-dashed pb-2 text-xs"
                >
                  {side}
                </div>
              ))}
            </div>
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex gap-2">
                <dt className="font-semibold">▮ Primary</dt>
                <dd>{exercise.primary.join(", ") || "None listed"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-semibold">▯ Secondary</dt>
                <dd>{exercise.secondary.join(", ") || "None listed"}</dd>
              </div>
            </dl>
          </section>
        )}
        <div className="flex flex-col gap-6">
          <dl className="flex flex-col gap-4">
            <div>
              <dt className="text-text-muted text-sm">Activity</dt>
              <dd className="text-lg font-semibold">{exercise.category}</dd>
            </div>
            <div>
              <dt className="text-text-muted text-sm">Equipment</dt>
              <dd className="text-lg font-semibold">{requirementText(exercise.requirement)}</dd>
              {exercise.requirement.kind !== "none" && (
                <dd>
                  <FitLine exercise={exercise} />
                </dd>
              )}
            </div>
          </dl>
          <Metadata exercise={exercise} />
        </div>
      </div>

      {variations.length > 0 && (
        <section aria-labelledby="variations" className="flex flex-col gap-2">
          <h3 id="variations" className="text-xl">
            Other {exercise.family?.toLowerCase()} family exercises
          </h3>
          <ul className="divide-border flex flex-col divide-y">
            {variations.map((v) => (
              <VariationRow key={v.id} variation={v} of={exercise} search={search} />
            ))}
          </ul>
        </section>
      )}

      {hasReference && (
        <section aria-labelledby="reference" className="flex flex-col gap-2">
          <h3 id="reference" className="text-xl">
            Reference
          </h3>
          {exercise.images ? (
            <div className="flex gap-2">
              {Array.from({ length: exercise.images }, (_, i) => (
                <div
                  key={i}
                  className="border-border text-text-muted flex size-24 items-center justify-center rounded-lg border text-xs"
                >
                  Image {i + 1}
                </div>
              ))}
            </div>
          ) : null}
          {exercise.links?.map((link) => (
            <a key={link.label} href="#reference" className="self-start">
              ▶ {link.label} ({link.host})
            </a>
          ))}
        </section>
      )}
    </section>
  );
}

/** Secondary facts, quieter and smaller; absent optional ones are left out. */
function Metadata({ exercise }: { exercise: Exercise }) {
  const rows: [string, string][] = [];
  if (exercise.family) rows.push(["Family", exercise.family]);
  if (exercise.movement) rows.push(["Movement", exercise.movement]);
  rows.push(["Records", exercise.fields.join(", ")]);
  if (exercise.tags?.length) rows.push(["Your tags", exercise.tags.join(", ")]);
  return (
    <dl className="border-border grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t pt-4 text-sm">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-text-muted">{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Name and equipment lead; primary muscles only when they differ from the open exercise's, and
 * a fit mark only when the variation needs equipment you have.
 */
function VariationRow({
  variation,
  of,
  search,
}: {
  variation: Exercise;
  of: Exercise;
  search: string;
}) {
  const { available } = usePrototypeState();
  const differentMuscles =
    variation.primary.join() !== of.primary.join() && variation.primary.length > 0;
  const fits =
    available.kind !== "notSetUp" &&
    variation.requirement.kind === "needs" &&
    fitOf(variation.requirement, available) === "fits";
  return (
    <li className="flex items-center gap-2">
      <Link
        to={{ pathname: exercisePath(variation.id), search }}
        className="flex min-w-0 flex-1 items-center justify-between gap-2 py-3 no-underline"
      >
        <span className="flex flex-col">
          <span className="text-text-strong font-medium">
            {variation.name}
            {variation.owner === "you" && (
              <span className="text-text-muted text-sm font-normal"> · Yours</span>
            )}
          </span>
          <span className="text-text-muted text-sm">
            {requirementText(variation.requirement)}
            {fits && " · ✓ fits your equipment"}
          </span>
          {differentMuscles && (
            <span className="text-text-muted text-sm">Mainly {variation.primary.join(", ")}</span>
          )}
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0" />
      </Link>
      <FavouriteButton exercise={variation} compact />
    </li>
  );
}
