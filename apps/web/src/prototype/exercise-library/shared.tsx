/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241 Exercise Library browse and detail composition). Throwaway: never merged.
// In-memory state, the address-held filter, the floating variant switcher, and the few small
// pieces every variant shows the same way (favourite toggle, muscle figure stand-in, facts).
import type { TextDescriptor } from "@wellkin/core";
import { TextProvider, useText } from "@wellkin/core/web";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import {
  type Available,
  type Category,
  EQUIPMENT,
  type Equipment,
  type Exercise,
  fitOf,
  matchesSearch,
  type Muscle,
  requirementText,
} from "./data.ts";

// ---------- text: literal English for prototype copy, the app's catalogue for everything else

/** Prototype copy is its own key: `t("Exercises")`. */
export const t = (key: string): TextDescriptor => ({ key });

export function PrototypeText({ children }: { children: ReactNode }) {
  const parent = useText();
  const render = useCallback(
    (descriptor: TextDescriptor) => {
      try {
        return parent(descriptor);
      } catch {
        return descriptor.key;
      }
    },
    [parent],
  );
  return <TextProvider render={render}>{children}</TextProvider>;
}

// ---------- in-memory state: favourites and available equipment

interface PrototypeState {
  favourites: ReadonlySet<string>;
  toggleFavourite: (id: string) => void;
  available: Available;
  setAvailable: (available: Available) => void;
}

const StateContext = createContext<PrototypeState | null>(null);

export const SOME_EQUIPMENT: Available = {
  kind: "items",
  items: ["Pull-up bar", "Resistance band", "Dumbbell", "Elevated surface"],
};

export function PrototypeStateProvider({
  initial = SOME_EQUIPMENT,
  children,
}: {
  initial?: Available;
  children: ReactNode;
}) {
  const [favourites, setFavourites] = useState<ReadonlySet<string>>(
    () => new Set(["push-up", "goblet-squat", "running"]),
  );
  const [available, setAvailable] = useState<Available>(initial);
  const value = useMemo(
    () => ({
      favourites,
      toggleFavourite: (id: string) =>
        setFavourites((was) => {
          const next = new Set(was);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        }),
      available,
      setAvailable,
    }),
    [favourites, available],
  );
  return <StateContext value={value}>{children}</StateContext>;
}

export function usePrototypeState() {
  const state = useContext(StateContext);
  if (!state) throw new Error("PrototypeStateProvider missing");
  return state;
}

// ---------- the filter, held in the address so the trip to an item and back keeps it

export interface Filter {
  search: string;
  favourites: boolean;
  fits: boolean;
  category: string;
  family: string;
  muscle: string;
  equipment: string;
  owner: string;
  tag: string;
}

const KEYS = [
  "search",
  "favourites",
  "fits",
  "category",
  "family",
  "muscle",
  "equipment",
  "owner",
  "tag",
] as const;

export function useFilter() {
  const [params, setParams] = useSearchParams();
  const filter: Filter = {
    search: params.get("search") ?? "",
    favourites: params.get("favourites") === "1",
    fits: params.get("fits") === "1",
    category: params.get("category") ?? "",
    family: params.get("family") ?? "",
    muscle: params.get("muscle") ?? "",
    equipment: params.get("equipment") ?? "",
    owner: params.get("owner") ?? "",
    tag: params.get("tag") ?? "",
  };
  const change = (patch: Partial<Filter>) =>
    setParams(
      (was) => {
        const next = new URLSearchParams(was);
        for (const [key, value] of Object.entries(patch)) {
          if (value === "" || value === false) next.delete(key);
          else next.set(key, value === true ? "1" : String(value));
        }
        return next;
      },
      { replace: true },
    );
  const clear = () => change(Object.fromEntries(KEYS.map((key) => [key, ""])));
  /** Facets behind the disclosure (search, favourites and fits sit in the open). */
  const facetsOn = [
    filter.category,
    filter.family,
    filter.muscle,
    filter.equipment,
    filter.owner,
    filter.tag,
  ].filter(Boolean).length;
  const anyOn = facetsOn > 0 || filter.search !== "" || filter.favourites || filter.fits;
  return { filter, change, clear, facetsOn, anyOn, search: params.toString() };
}

export interface Filtered {
  shown: Exercise[];
  /** Hidden by Fits my equipment because their equipment is unknown (#239: hide and count). */
  hiddenUnknown: number;
}

export function applyFilter(
  exercises: readonly Exercise[],
  filter: Filter,
  favourites: ReadonlySet<string>,
  available: Available,
): Filtered {
  let hiddenUnknown = 0;
  const fitsApplies = filter.fits && available.kind !== "notSetUp";
  const shown = exercises.filter((e) => {
    if (!matchesSearch(e, filter.search)) return false;
    if (filter.favourites && !favourites.has(e.id)) return false;
    if (filter.category && e.category !== filter.category) return false;
    if (filter.family && e.family !== filter.family) return false;
    if (
      filter.muscle &&
      !e.primary.includes(filter.muscle as Muscle) &&
      !e.secondary.includes(filter.muscle as Muscle)
    )
      return false;
    if (
      filter.equipment &&
      !(
        e.requirement.kind === "needs" &&
        e.requirement.groups.some((g) => g.includes(filter.equipment as Equipment))
      )
    )
      return false;
    if (filter.owner && e.owner !== filter.owner) return false;
    if (filter.tag && !(e.tags ?? []).includes(filter.tag)) return false;
    if (fitsApplies) {
      const fit = fitOf(e.requirement, available);
      if (fit === "unknown") {
        hiddenUnknown += 1;
        return false;
      }
      if (fit === "doesNotFit") return false;
    }
    return true;
  });
  return { shown, hiddenUnknown };
}

export const byCategory = (exercises: readonly Exercise[]) => {
  const sections = new Map<Category, Exercise[]>();
  for (const e of exercises) sections.set(e.category, [...(sections.get(e.category) ?? []), e]);
  return [...sections];
};

// ---------- paths

export const EXERCISES_PATH = "/training/exercises";
export const EQUIPMENT_PATH = "/training/equipment";
export const exercisePath = (id: string) => `${EXERCISES_PATH}/${id}`;

export const TABS = [
  { to: EXERCISES_PATH, label: t("Exercises") },
  { to: EQUIPMENT_PATH, label: t("Your equipment") },
];

// ---------- shared small pieces

export function FavouriteButton({
  exercise,
  compact = false,
}: {
  exercise: Exercise;
  compact?: boolean;
}) {
  const { favourites, toggleFavourite } = usePrototypeState();
  const on = favourites.has(exercise.id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={compact ? `Favourite ${exercise.name}` : undefined}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFavourite(exercise.id);
      }}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg font-semibold ${compact ? "" : "border-border-strong bg-surface border px-4"}`}
    >
      <Star aria-hidden className={`size-5 ${on ? "text-primary fill-current" : ""}`} />
      {!compact && (on ? "Favourite" : "Add to favourites")}
    </button>
  );
}

/** Stand-in for the original front-and-back illustration (EL-5): regions are labelled boxes. */
export function MuscleFigure({ exercise }: { exercise: Exercise }) {
  if (exercise.primary.length === 0 && exercise.secondary.length === 0) {
    return <p className="text-text-muted">No muscle information for this exercise.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="flex gap-3">
        {["Front", "Back"].map((side) => (
          <div
            key={side}
            className="border-border text-text-muted flex h-40 w-24 items-end justify-center rounded-xl border border-dashed pb-1 text-xs"
          >
            {side} (illustration)
          </div>
        ))}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="font-semibold">Primary</dt>
        <dd>{exercise.primary.join(", ") || "None listed"}</dd>
        <dt className="font-semibold">Secondary</dt>
        <dd>{exercise.secondary.join(", ") || "None listed"}</dd>
      </dl>
    </div>
  );
}

export function FitLine({ exercise }: { exercise: Exercise }) {
  const { available } = usePrototypeState();
  if (available.kind === "notSetUp") return null;
  const fit = fitOf(exercise.requirement, available);
  return (
    <span className="text-text-muted text-sm">
      {fit === "fits"
        ? "✓ Fits your equipment"
        : fit === "doesNotFit"
          ? "Needs equipment you haven't listed"
          : exercise.owner === "you"
            ? "Add its equipment to include it in Fits my equipment"
            : "Not included in Fits my equipment"}
    </span>
  );
}

export const ownerText = (exercise: Exercise) =>
  exercise.owner === "you" ? "Your exercise" : "Wellkin exercise";

export function Facts({ exercise }: { exercise: Exercise }) {
  const rows: [string, ReactNode][] = [
    ["Activity", exercise.category],
    ["Family", exercise.family ?? "None"],
    [
      "Equipment",
      <span key="eq" className="flex flex-col">
        {requirementText(exercise.requirement)}
        <FitLine exercise={exercise} />
      </span>,
    ],
    ["Movement", exercise.movement ?? "Not specified"],
    ["Records", exercise.fields.join(", ")],
  ];
  if (exercise.tags?.length) rows.push(["Your tags", exercise.tags.join(", ")]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-text-muted">{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The user's available equipment (#239): not set up, none, or items. Shared by every variant. */
export function EquipmentEditor() {
  const { available, setAvailable } = usePrototypeState();
  const items = available.kind === "items" ? available.items : [];
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-text-muted">
        List what you can use, at home or anywhere you train. Exercises can then be filtered to the
        ones that fit.
      </p>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={available.kind === "none"}
          onChange={(event) =>
            setAvailable(event.target.checked ? { kind: "none" } : { kind: "items", items: [] })
          }
        />
        I have no equipment
      </label>
      <fieldset disabled={available.kind === "none"} className="flex flex-col gap-1">
        <legend className="font-semibold">Equipment you can use</legend>
        {EQUIPMENT.map((item) => (
          <label key={item} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={items.includes(item)}
              onChange={(event) =>
                setAvailable({
                  kind: "items",
                  items: event.target.checked
                    ? [...items, item]
                    : items.filter((have) => have !== item),
                })
              }
            />
            {item}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

// ---------- the floating switcher (not part of any design)

export interface VariantInfo {
  key: string;
  name: string;
}

export function PrototypeSwitcher({ variants }: { variants: readonly VariantInfo[] }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { favourites, available, setAvailable } = usePrototypeState();
  const current = Math.max(
    0,
    variants.findIndex(({ key }) => key === (params.get("variant") ?? variants[0]?.key)),
  );
  const go = useCallback(
    (step: number) => {
      const next = variants[(current + step + variants.length) % variants.length];
      if (!next) return;
      const search = new URLSearchParams(params);
      search.set("variant", next.key);
      navigate({ pathname, search: search.toString() }, { replace: true });
    },
    [current, variants, params, navigate, pathname],
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);
  const variant = variants[current];
  return (
    <div
      style={{ background: "#111", color: "#fff" }}
      className="fixed bottom-3 left-1/2 z-50 flex max-w-[96vw] -translate-x-1/2 items-center gap-2 rounded-full px-3 py-2 text-xs whitespace-nowrap shadow-lg"
    >
      <button type="button" aria-label="Previous variant" onClick={() => go(-1)}>
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <span className="font-bold whitespace-nowrap">
        {variant?.key} · {variant?.name}
      </span>
      <button type="button" aria-label="Next variant" onClick={() => go(1)}>
        <ChevronRight aria-hidden className="size-5" />
      </button>
      <label className="flex items-center gap-1 whitespace-nowrap">
        Equipment
        <select
          className="rounded bg-white px-1 text-black"
          value={available.kind}
          onChange={(event) => {
            const kind = event.target.value;
            setAvailable(
              kind === "notSetUp"
                ? { kind: "notSetUp" }
                : kind === "none"
                  ? { kind: "none" }
                  : { kind: "items", items: ["Pull-up bar", "Resistance band", "Dumbbell"] },
            );
          }}
        >
          <option value="notSetUp">not set up</option>
          <option value="none">none</option>
          <option value="items">items</option>
        </select>
      </label>
      <span className="hidden whitespace-nowrap opacity-80 sm:inline">
        ★ {favourites.size} ·{" "}
        {available.kind === "items" ? `${available.items.length} items` : available.kind}
      </span>
    </div>
  );
}
