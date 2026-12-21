/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241). Variant B, "Families first".
// ListDetailLayout; the list is grouped by exercise family, Favourites pinned as the list's first
// section (not a filter). Filters are chips above the list, the rarer ones in a Sheet. The detail
// opens with the family as a row of sibling variations to step across, then facts and muscles side
// by side.
import { Button, FormField, ListDetailLayout, Sheet } from "@wellkin/core/web";
import { Plus, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";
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
} from "./data.ts";
import {
  applyFilter,
  EQUIPMENT_PATH,
  EXERCISES_PATH,
  exercisePath,
  Facts,
  FavouriteButton,
  MuscleFigure,
  ownerText,
  t,
  useFilter,
  usePrototypeState,
} from "./shared.tsx";

export function VariantB() {
  const chosen = exerciseOf(useParams().exercise);
  const { search } = useFilter();
  return (
    <ListDetailLayout
      heading={t("Exercises")}
      back={{ to: { pathname: EXERCISES_PATH, search }, label: t("All exercises") }}
      list={<FamilyList />}
      placeholder={<p>Choose an exercise to see it and its variations.</p>}
      detail={chosen && <Detail exercise={chosen} />}
    />
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-9 rounded-full border px-3 text-sm whitespace-nowrap ${on ? "bg-primary text-on-primary border-primary font-semibold" : "border-border-strong bg-surface"}`}
    >
      {on && "✓ "}
      {children}
    </button>
  );
}

function FamilyList() {
  const { filter, change, clear, anyOn, facetsOn, search } = useFilter();
  const { favourites, available } = usePrototypeState();
  const { shown, hiddenUnknown } = applyFilter(EXERCISES, filter, favourites, available);
  const [sheet, setSheet] = useState(false);
  const pinned = anyOn ? [] : EXERCISES.filter((e) => favourites.has(e.id));
  const families = new Map<string, Exercise[]>();
  for (const e of shown) {
    const key = e.family ? `${e.family} family` : e.category;
    families.set(key, [...(families.get(key) ?? []), e]);
  }
  const row = (e: Exercise) => (
    <li key={e.id}>
      <NavLink
        to={{ pathname: exercisePath(e.id), search }}
        className={({ isActive }) =>
          `flex items-center justify-between gap-2 rounded-lg px-3 py-2 no-underline ${isActive ? "bg-accent-surface font-bold" : "hover:bg-accent-surface/50"}`
        }
      >
        <span className="text-text-strong">
          {e.name}
          {e.owner === "you" && (
            <span className="text-text-muted text-sm font-normal"> · yours</span>
          )}
        </span>
        <FavouriteButton exercise={e} compact />
      </NavLink>
    </li>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-text-muted text-sm">{EXERCISES.length} exercises</span>
        <Button variant="link">
          <Plus aria-hidden className="size-4" />
          New exercise
        </Button>
      </div>
      <div role="search" className="flex flex-col gap-2">
        <FormField
          type="search"
          labelInside
          label={t("Search exercises")}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip on={filter.favourites} onClick={() => change({ favourites: !filter.favourites })}>
            Favourites
          </Chip>
          {available.kind !== "notSetUp" && (
            <Chip on={filter.fits} onClick={() => change({ fits: !filter.fits })}>
              Fits my equipment
            </Chip>
          )}
          {CATEGORIES.slice(0, 3).map((category) => (
            <Chip
              key={category}
              on={filter.category === category}
              onClick={() => change({ category: filter.category === category ? "" : category })}
            >
              {category}
            </Chip>
          ))}
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="border-border-strong bg-surface flex min-h-9 items-center gap-1 rounded-full border px-3 text-sm whitespace-nowrap"
          >
            <SlidersHorizontal aria-hidden className="size-4" />
            More filters{facetsOn > 0 ? ` (${facetsOn})` : ""}
          </button>
        </div>
        {available.kind === "notSetUp" && (
          <p className="text-text-muted text-sm">
            <Link to={EQUIPMENT_PATH}>List your equipment</Link> to filter by what you have.
          </p>
        )}
      </div>
      {pinned.length > 0 && (
        <section className="card flex flex-col gap-1 p-2">
          <h3 className="text-text-muted px-1 text-sm font-semibold">★ Favourites</h3>
          <ul>{pinned.map(row)}</ul>
        </section>
      )}
      <p role="status" className="text-text-muted text-sm">
        {anyOn && `${shown.length} match`}
        {hiddenUnknown > 0 && ` · ${hiddenUnknown} with unspecified equipment not shown`}
      </p>
      {shown.length === 0 ? (
        <div className="flex flex-col gap-2">
          <p>No exercises match.</p>
          <Button variant="secondary" className="self-start" onClick={clear}>
            Clear search and filters
          </Button>
        </div>
      ) : (
        <div className="card flex flex-col gap-3 p-2">
          {[...families].map(([heading, items]) => (
            <section key={heading} className="flex flex-col">
              <h3 className="text-text-muted px-1 text-sm font-semibold">{heading}</h3>
              <ul>{items.map(row)}</ul>
            </section>
          ))}
        </div>
      )}
      {anyOn && shown.length > 0 && (
        <Button variant="link" className="self-start" onClick={clear}>
          Clear search and filters
        </Button>
      )}
      {sheet && <FilterSheet onClose={() => setSheet(false)} />}
    </div>
  );
}

function FilterSheet({ onClose }: { onClose: () => void }) {
  const { filter, change } = useFilter();
  const group = (
    legend: string,
    key: "category" | "family" | "muscle" | "equipment" | "tag" | "owner",
    options: readonly (readonly [string, string])[],
  ) => (
    <fieldset className="flex flex-col gap-1">
      <legend className="font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <Chip
            key={value}
            on={filter[key] === value}
            onClick={() => change({ [key]: filter[key] === value ? "" : value })}
          >
            {label}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
  const same = (values: readonly string[]) => values.map((v) => [v, v] as const);
  return (
    <Sheet title="Filters" onClose={onClose}>
      <div className="flex flex-col gap-5">
        {group("Activity", "category", same(CATEGORIES))}
        {group("Family", "family", same(FAMILIES))}
        {group("Muscle group", "muscle", same(MUSCLES))}
        {group("Uses", "equipment", same(EQUIPMENT))}
        {group("Made by", "owner", [
          ["system", "Wellkin"],
          ["you", "You"],
        ])}
        {group("Your tags", "tag", same(TAGS))}
        <Button onClick={onClose} className="self-start">
          Show exercises
        </Button>
      </div>
    </Sheet>
  );
}

function Detail({ exercise }: { exercise: Exercise }) {
  const { search } = useFilter();
  const family = exercise.family ? EXERCISES.filter((e) => e.family === exercise.family) : [];
  return (
    <section aria-labelledby="detail-name" className="flex flex-col gap-6">
      {family.length > 1 && (
        <nav aria-label={`${exercise.family} family`} className="flex flex-col gap-1">
          <span className="text-text-muted text-sm">{exercise.family} family</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {family.map((v) => (
              <Link
                key={v.id}
                to={{ pathname: exercisePath(v.id), search }}
                aria-current={v.id === exercise.id ? "page" : undefined}
                className={`flex min-w-36 flex-col rounded-xl border px-3 py-2 text-sm no-underline ${v.id === exercise.id ? "border-primary bg-accent-surface font-bold" : "border-border"}`}
              >
                <span className="text-text-strong">{v.name}</span>
                <span className="text-text-muted font-normal">
                  {requirementText(v.requirement)}
                </span>
              </Link>
            ))}
          </div>
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="detail-name" className="text-3xl">
            {exercise.name}
          </h2>
          <p className="text-text-muted">{ownerText(exercise)}</p>
        </div>
        <div className="flex gap-2">
          <FavouriteButton exercise={exercise} />
          <Button variant="secondary">{exercise.owner === "you" ? "Edit" : "Make a copy"}</Button>
        </div>
      </div>
      <div className="flex flex-col gap-6 @5xl:flex-row">
        <div className="flex flex-1 flex-col gap-4">
          {exercise.description && <p className="max-w-prose">{exercise.description}</p>}
          <Facts exercise={exercise} />
          {exercise.links?.map((link) => (
            <a key={link.label} href="#reference">
              ▶ {link.label} ({link.host}) — loads only when you choose play
            </a>
          ))}
        </div>
        <section className="card flex flex-col gap-2 p-4">
          <h3 className="text-lg">Muscles</h3>
          <MuscleFigure exercise={exercise} />
        </section>
      </div>
    </section>
  );
}
