/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295 Routine editor composition). Throwaway: never merged.
// In-memory routines, the pure edit operations every variant calls, the floating variant
// switcher, and the few pieces every variant shows the same way: a target field, the exercise
// picker (the library's discovery, condensed), routine details, readiness and indications.
import { extraRoutines } from "./e-data.ts";
import { Button, Dialog, FormField, Select, Tag } from "@wellkin/core/web";
import { ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Info } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import {
  type Exercise,
  type Field,
  type Level,
  newId,
  parseTarget,
  readiness,
  type Routine,
  sampleRoutines,
  type Target,
  targetInput,
} from "./data.ts";
import { AddLink, t } from "./text.tsx";

// ---------- in-memory routines

interface PrototypeState {
  routines: readonly Routine[];
  save: (routine: Routine) => void;
}
const StateContext = createContext<PrototypeState | null>(null);

export function PrototypeStateProvider({ children }: { children: ReactNode }) {
  const [routines, setRoutines] = useState<readonly Routine[]>(() => [
    ...sampleRoutines(),
    ...extraRoutines(),
  ]);
  const value = useMemo(
    () => ({
      routines,
      save: (routine: Routine) =>
        setRoutines((was) =>
          was.some((r) => r.id === routine.id)
            ? was.map((r) => (r.id === routine.id ? routine : r))
            : [...was, routine],
        ),
    }),
    [routines],
  );
  return <StateContext value={value}>{children}</StateContext>;
}

export function usePrototypeState() {
  const state = useContext(StateContext);
  if (!state) throw new Error("PrototypeStateProvider missing");
  return state;
}

export const blankRoutine = (): Routine => ({
  id: newId(),
  name: "",
  description: "",
  note: "",
  level: "",
  steps: [],
});

// ---------- target field: one value, a range, or To failure, typed

interface TargetFieldProps {
  field: Field | "time";
  /** The accessible name ("Repetitions, set 2"). */
  label: string;
  /** Shown above the field; hidden when the column heading names it. */
  visibleLabel?: string | undefined;
  target: Target | null | undefined;
  onChange: (target: Target | null) => void;
  unit?: string | undefined;
  width?: string;
  invalid?: string | undefined;
}

/**
 * One text field per target: "8", "8-12", "failure" or a clock "1:30". It reads back what was
 * typed until it leaves the field, then shows the target as kept, or the problem beneath.
 */
export function TargetField({
  field,
  label,
  visibleLabel,
  target,
  onChange,
  unit,
  width = "w-24",
  invalid,
}: TargetFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shown = draft ?? targetInput(field, target);
  const problem = error ?? invalid;
  const commit = (raw: string) => {
    const parsed = parseTarget(field, raw);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setDraft(null);
    onChange(parsed.target);
  };
  return (
    <div className="flex flex-col gap-1">
      {visibleLabel && (
        <label htmlFor={id} className="text-sm font-semibold">
          {visibleLabel}
        </label>
      )}
      <div
        className={`border-border-strong bg-surface flex items-center rounded-lg border ${problem ? "border-error border-2" : ""} ${width}`}
      >
        <input
          id={id}
          aria-label={visibleLabel ? undefined : label}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-e` : undefined}
          value={shown}
          placeholder="–"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commit(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit((event.target as HTMLInputElement).value);
          }}
          className="placeholder:text-text-muted min-h-11 w-full min-w-0 rounded-lg bg-transparent px-2"
        />
        {unit && <span className="text-text-muted pr-2 text-sm">{unit}</span>}
      </div>
      {problem && (
        <p id={`${id}-e`} className="text-error flex items-start gap-1 text-sm font-semibold">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {problem}
        </p>
      )}
    </div>
  );
}

export const unitFor = (field: Field): string | undefined =>
  field === "load" || field === "assistance" ? "kg" : field === "distance" ? "km" : undefined;

export function perSideHint(ex: Exercise): string | null {
  if (ex.laterality === "unilateral") return "Reps and holds are per side.";
  if (ex.laterality === "alternating") return "Reps count both sides.";
  return null;
}

export function loadHint(ex: Exercise): string | null {
  if (!ex.fields.includes("load")) return null;
  return ex.loadBasis === "perImplement" ? "Load per implement." : null;
}

// ---------- small text field used for notes

export function NoteField({
  label,
  value,
  onChange,
  rows = 2,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-border-strong bg-surface text-text rounded-lg border px-3 py-2"
      />
    </div>
  );
}

// ---------- routine details: name, description, level, note

export function RoutineDetails({
  routine,
  onChange,
  compact = false,
  nameError,
}: {
  routine: Routine;
  onChange: (patch: Partial<Routine>) => void;
  compact?: boolean;
  nameError?: string | null;
}) {
  const [showNote, setShowNote] = useState(routine.note !== "");
  const [showDescription, setShowDescription] = useState(routine.description !== "");
  const levelId = useId();
  return (
    <div className="flex flex-col gap-4">
      <div className={compact ? "flex flex-col gap-4" : "flex flex-wrap items-end gap-4"}>
        <div className="min-w-0 grow basis-64">
          <FormField
            label={t("Name")}
            error={nameError ? t(nameError) : undefined}
            value={routine.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={levelId} className="font-semibold">
            Level
          </label>
          <Select
            id={levelId}
            value={routine.level}
            onChange={(event) => onChange({ level: event.target.value as Level })}
          >
            <option value="">Not specified</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </Select>
        </div>
      </div>
      {showDescription ? (
        <NoteField
          label="Description"
          value={routine.description}
          autoFocus={routine.description === ""}
          onChange={(description) => onChange({ description })}
        />
      ) : (
        <AddLink onClick={() => setShowDescription(true)}>Add a description</AddLink>
      )}
      {showNote ? (
        <NoteField
          label="Note for the whole routine"
          value={routine.note}
          rows={3}
          autoFocus={routine.note === ""}
          onChange={(note) => onChange({ note })}
        />
      ) : (
        <AddLink onClick={() => setShowNote(true)}>Add a note</AddLink>
      )}
    </div>
  );
}

// ---------- readiness: saveable work vs. ready to use (#290 executable)

export function ReadinessLine({ routine }: { routine: Routine }) {
  const state = readiness(routine);
  return (
    <p
      role="status"
      className={`flex items-start gap-2 text-sm ${state.ready ? "text-text-muted" : "text-text"}`}
    >
      {state.ready ? (
        <CircleCheck aria-hidden className="text-primary mt-0.5 size-4 shrink-0" />
      ) : (
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      )}
      {state.ready ? "Ready to use" : `You can save it as it is. ${state.reason}`}
    </p>
  );
}

// ---------- indications on an exercise step (#294)

export function ExerciseIndications({ ex }: { ex: Exercise }) {
  const [reviewing, setReviewing] = useState(false);
  if (!ex.retired && !ex.changed) return null;
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm">
      {ex.retired && <Tag>Retired</Tag>}
      {ex.changed && (
        <>
          <span className="text-text-muted">Exercise changed</span>
          <button
            type="button"
            className="text-primary min-h-11 font-semibold hover:underline"
            onClick={() => setReviewing(true)}
          >
            Review changes
          </button>
        </>
      )}
      {reviewing && ex.changed && (
        <Dialog title={`${ex.name} changed`} onClose={() => setReviewing(false)}>
          <div className="flex flex-col gap-3">
            <p>
              This step keeps the exercise as it was when you added it until you choose otherwise.
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-text-muted">Before</dt>
              <dd>{ex.changed.before}</dd>
              <dt className="text-text-muted">Now</dt>
              <dd>{ex.changed.now}</dd>
            </dl>
            <p className="text-text-muted text-sm">
              No targets are affected. Load becomes available to target.
            </p>
            <div className="flex gap-3">
              <Button onClick={() => setReviewing(false)}>Use current</Button>
              <Button variant="secondary" onClick={() => setReviewing(false)}>
                Keep as it is
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </span>
  );
}

// ---------- the floating variant switcher

interface VariantInfo {
  key: string;
  name: string;
}

export function PrototypeSwitcher({ variants }: { variants: readonly VariantInfo[] }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = Math.max(
    0,
    variants.findIndex(({ key }) => key === (params.get("variant") ?? variants[0]?.key)),
  );
  const go = useCallback(
    (by: number) => {
      const next = variants[(current + by + variants.length) % variants.length];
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
      if (target?.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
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
      <span className="font-bold">
        {variant?.key} · {variant?.name}
      </span>
      <button type="button" aria-label="Next variant" onClick={() => go(1)}>
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </div>
  );
}

export * from "./operations.ts";
export * from "./picker.tsx";
export * from "./text.tsx";
export { exercise } from "./data.ts";
