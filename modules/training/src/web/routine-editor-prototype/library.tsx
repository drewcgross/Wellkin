/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The exercise library beside the editor: where it adds, search, filters, the
// grouped list. Its container (panel, layer or sheet) is the page's.
import { AddAction, Button, PillToggle, SearchField } from "@wellkin/core/web";
import { Check, ChevronDown, ChevronRight, Star } from "lucide-react";
import { useState } from "react";
import { useEditorContext } from "./context.tsx";
import { EQUIPMENT, GROUP_PREVIEW, LIBRARY, type LibraryExercise } from "./exercises.ts";
import { type Routine, type Series, exercisesOf } from "./model.ts";
import { addExercise, type Destination, seriesName, stepNumbers } from "./operations.ts";
import { t } from "./text.tsx";

export interface LibraryUi {
  query?: string;
  favourites?: boolean;
  filtersOpen?: boolean;
  activity?: string[];
  equipment?: string[];
  /** The exercise whose preview shows. */
  preview?: string | null;
}

export function destinationName(routine: Routine, to: Destination) {
  if (to.kind === "end") return "End of routine";
  const step = routine.steps.find((s) => s.id === to.id);
  if (!step) return "End of routine";
  if (step.kind === "series")
    return to.kind === "series"
      ? seriesName(routine, step as Series)
      : `After ${seriesName(routine, step as Series)}`;
  if (step.kind === "exercise")
    return `After #${stepNumbers(routine).get(step.id)} - ${step.exercise.name}`;
  return "End of routine";
}

const FILTER_GROUPS = ["Activity", "Family", "Muscle group", "Equipment", "Your tags"] as const;

function Disclosure({
  id,
  label,
  count,
  open,
  onToggle,
  children,
}: {
  id: string;
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-border border-t">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="text-text flex min-h-11 w-full items-center gap-2 px-2 font-semibold"
        >
          {open ? (
            <ChevronDown aria-hidden className="size-[18px]" />
          ) : (
            <ChevronRight aria-hidden className="size-[18px]" />
          )}
          <span className="flex-1 text-left">{label}</span>
          {count > 0 && (
            <span className="bg-accent-surface text-text inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-sm font-semibold">
              <span aria-hidden>{count}</span>
              <span className="sr-only">{count} chosen</span>
            </span>
          )}
        </button>
      </h3>
      {open && children}
    </div>
  );
}

function Check2({
  label,
  checked,
  onChange,
  bold,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  bold?: boolean;
}) {
  return (
    <label className={`flex min-h-11 items-center gap-2 ${bold ? "font-semibold" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-primary size-[18px]"
      />
      {label}
    </label>
  );
}

export function useLibrary(initial: LibraryUi = {}) {
  const [query, setQuery] = useState(initial.query ?? "");
  const [favouritesOnly, setFavouritesOnly] = useState(initial.favourites ?? false);
  const [filtersOpen, setFiltersOpen] = useState(initial.filtersOpen ?? false);
  const [fits, setFits] = useState(true);
  const [activity, setActivity] = useState<string[]>(initial.activity ?? []);
  const [equipment, setEquipment] = useState<string[]>(initial.equipment ?? []);
  const [preview, setPreview] = useState<string | null>(initial.preview ?? null);
  const [favourites, setFavourites] = useState(
    () => new Set(LIBRARY.flatMap((g) => g.exercises.filter((e) => e.favourite).map((e) => e.id))),
  );
  const filterCount = (activity.length ? 1 : 0) + (equipment.length ? 1 : 0);
  const matches = (e: LibraryExercise) =>
    e.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!favouritesOnly || favourites.has(e.id)) &&
    (!activity.length || activity.includes(e.category)) &&
    (!equipment.length || e.equipment.some((x) => equipment.includes(x)));
  const groups = LIBRARY.map((g) => ({ ...g, exercises: g.exercises.filter(matches) })).filter(
    (g) => g.exercises.length > 0,
  );
  const clear = () => {
    setQuery("");
    setActivity([]);
    setEquipment([]);
  };
  const toggleFavourite = (id: string) =>
    setFavourites((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const all = LIBRARY.flatMap((g) => g.exercises);
  return {
    query,
    setQuery,
    favouritesOnly,
    setFavouritesOnly,
    filtersOpen,
    setFiltersOpen,
    fits,
    setFits,
    activity,
    setActivity,
    equipment,
    setEquipment,
    preview,
    setPreview,
    previewed: all.find((e) => e.id === preview) ?? null,
    favourites,
    toggleFavourite,
    filterCount,
    groups,
    clear,
  };
}
export type Library = ReturnType<typeof useLibrary>;

/** The filters themselves: inline under the button when wide, a sheet's content on a phone. */
export function Filters({ lib, boxed }: { lib: Library; boxed: boolean }) {
  const [open, setOpen] = useState<string | null>(lib.equipment.length ? "Equipment" : null);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <div
      role="group"
      aria-label="Filters"
      className={`flex flex-col ${boxed ? "border-border rounded-lg border px-3 pt-1 pb-2" : ""}`}
    >
      <Check2 label="Fits my equipment" checked={lib.fits} onChange={lib.setFits} bold />
      {FILTER_GROUPS.map((g) => {
        const id = `fg-${g.replace(" ", "-")}`;
        const chosen =
          g === "Activity" ? lib.activity.length : g === "Equipment" ? lib.equipment.length : 0;
        return (
          <Disclosure
            key={g}
            id={id}
            label={g}
            count={chosen}
            open={open === g}
            onToggle={() => setOpen(open === g ? null : g)}
          >
            <div
              id={id}
              role="group"
              aria-label={g}
              className="grid grid-cols-2 gap-x-3 pr-2 pb-2 pl-8"
            >
              {g === "Activity" &&
                LIBRARY.map((x) => (
                  <Check2
                    key={x.category}
                    label={x.label}
                    checked={lib.activity.includes(x.category)}
                    onChange={() => toggle(lib.activity, lib.setActivity, x.category)}
                  />
                ))}
              {g === "Equipment" &&
                EQUIPMENT.map((x) => (
                  <Check2
                    key={x}
                    label={x}
                    checked={lib.equipment.includes(x)}
                    onChange={() => toggle(lib.equipment, lib.setEquipment, x)}
                  />
                ))}
            </div>
          </Disclosure>
        );
      })}
    </div>
  );
}

/** The pinned part: where it adds, and search. */
export function LibraryHeader({ lib, className = "" }: { lib: Library; className?: string }) {
  const { editor } = useEditorContext();
  const to = editor.destination;
  return (
    <div
      className={`bg-surface border-border sticky z-[2] flex flex-col gap-3 border-b ${className}`}
    >
      <div
        role="status"
        className="bg-accent-surface border-accent-border text-text flex min-h-11 flex-wrap items-center justify-between gap-x-3 rounded-lg border pr-3 pl-4"
      >
        <p>
          Adding to <span className="font-bold">{destinationName(editor.draft, to)}</span>
        </p>
        {to.kind !== "end" && (
          <Button
            variant="link"
            className="text-primary-hover"
            onClick={() => editor.setDestination({ kind: "end" })}
          >
            Add to end
          </Button>
        )}
      </div>
      <SearchField label={t("Search exercises")} value={lib.query} onChange={lib.setQuery} />
    </div>
  );
}

export function LibraryList({
  lib,
  inlineFilters,
  onFilters,
}: {
  lib: Library;
  inlineFilters: boolean;
  onFilters: () => void;
}) {
  const { editor } = useEditorContext();
  const [closed, setClosed] = useState<string[]>(["cardio", "mobility", "balance", "sport"]);
  const [more, setMore] = useState<string[]>([]);
  const inRoutine = new Set(editor.draft.steps.flatMap(exercisesOf).map((e) => e.id));
  const total = lib.groups.reduce((n, g) => n + g.exercises.length, 0);
  const add = (e: LibraryExercise) => {
    editor.structural((r) => addExercise(r, e, editor.destination));
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PillToggle
            label={t("Show")}
            options={[
              { value: "all", label: t("All") },
              { value: "favourites", label: t("Favourites") },
            ]}
            value={lib.favouritesOnly ? "favourites" : "all"}
            onChange={(v) => lib.setFavouritesOnly(v === "favourites")}
          />
          <div>
            <Button
              variant="link"
              aria-expanded={inlineFilters ? lib.filtersOpen : undefined}
              onClick={inlineFilters ? () => lib.setFiltersOpen(!lib.filtersOpen) : onFilters}
            >
              {lib.filterCount ? `Filters (${lib.filterCount})` : "Filters"}
              {inlineFilters && lib.filtersOpen ? (
                <ChevronDown aria-hidden className="size-[18px]" />
              ) : (
                <ChevronRight aria-hidden className="size-[18px]" />
              )}
            </Button>
          </div>
        </div>
        {inlineFilters && lib.filtersOpen && <Filters lib={lib} boxed />}
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p role="status" className="text-text-muted">
            {total} exercises{lib.filterCount ? ` · ${lib.filterCount} filters on` : ""}
          </p>
          {lib.filterCount > 0 && (
            <Button
              variant="link"
              onClick={() => {
                lib.setActivity([]);
                lib.setEquipment([]);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>
      {total === 0 ? (
        <div
          role="status"
          className="border-border flex flex-col items-start gap-2 border-t px-2 py-6"
        >
          <p className="text-text-strong font-semibold">
            No exercises match “{lib.query}”{lib.filterCount ? " with these filters" : ""}.
          </p>
          <p className="text-text-muted">
            Try another name{lib.filterCount ? ", or take the filters off" : ""}.
          </p>
          <Button variant="secondary" onClick={lib.clear}>
            {lib.filterCount ? "Clear search and filters" : "Clear search"}
          </Button>
        </div>
      ) : (
        <div>
          {lib.groups.map((g) => {
            const open = !closed.includes(g.category) || lib.query.trim() !== "";
            const shown = more.includes(g.category)
              ? g.exercises
              : g.exercises.slice(0, GROUP_PREVIEW);
            return (
              <section key={g.category} className="border-border border-t py-1">
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() =>
                      setClosed((c) =>
                        open ? [...c, g.category] : c.filter((x) => x !== g.category),
                      )
                    }
                    className="font-heading text-text-strong flex min-h-11 w-full items-center gap-2 px-2 font-bold"
                  >
                    {open ? (
                      <ChevronDown aria-hidden className="size-[18px]" />
                    ) : (
                      <ChevronRight aria-hidden className="size-[18px]" />
                    )}
                    <span className="flex-1 text-left">{g.label}</span>
                    <span className="text-text-muted font-body font-normal tabular-nums">
                      {g.exercises.length}
                    </span>
                  </button>
                </h3>
                {open && (
                  <ul>
                    {shown.map((e) => (
                      <li
                        key={e.id}
                        className={`flex items-center gap-1 rounded-md px-2 ${lib.preview === e.id ? "bg-selected/50" : "hover:bg-accent-surface"}`}
                      >
                        <button
                          type="button"
                          onClick={() => lib.setPreview(e.id)}
                          aria-expanded={lib.preview === e.id}
                          className="text-text group/name flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col justify-center text-left"
                        >
                          <span className="text-text-strong font-medium [overflow-wrap:anywhere] underline-offset-4 group-hover/name:underline">
                            {e.name}
                          </span>
                          {inRoutine.has(e.id) && (
                            <span className="text-text inline-flex items-center gap-1 text-sm">
                              <Check aria-hidden className="text-success size-3.5" />
                              In routine
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-pressed={lib.favourites.has(e.id)}
                          aria-label={`Favourite ${e.name}`}
                          onClick={() => lib.toggleFavourite(e.id)}
                          className="text-text-muted inline-flex size-11 items-center justify-center rounded-md"
                        >
                          <Star
                            aria-hidden
                            className={`size-5 ${lib.favourites.has(e.id) ? "text-primary fill-current" : ""}`}
                          />
                        </button>
                        <AddAction
                          label={t(`Add ${e.name}`)}
                          iconOnly
                          onClick={() => add(e)}
                          className="hover:not-disabled:bg-primary hover:not-disabled:text-on-primary size-11 justify-center rounded-lg"
                        />
                      </li>
                    ))}
                    {g.exercises.length > shown.length && (
                      <li className="px-2">
                        <Button variant="link" onClick={() => setMore((m) => [...m, g.category])}>
                          Show {g.exercises.length - shown.length} more
                        </Button>
                      </li>
                    )}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
