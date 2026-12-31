import { Button, PillToggle } from "@wellkin/core/web";
import { Ban, Check, ChevronRight, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { MUSCLE_GROUPS } from "../../vocabulary/muscle-groups.ts";
import { FigurePair, Swatch } from "../muscle-figure.tsx";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { listOf } from "./activities-text.ts";
import { type ChosenMuscles, type MuscleMode, withPicked } from "./routine-muscle-filter.ts";
import type { RoutineSummary } from "./routines-query.ts";
import type { ViewLink } from "./routines-view.ts";
import { muscleName } from "./summary-text.ts";

const MODES = [
  {
    value: "work",
    label: { key: "modules.training.routines.byMuscle.work" } satisfies TrainingText,
  },
  {
    value: "avoid",
    label: { key: "modules.training.routines.byMuscle.avoid" } satisfies TrainingText,
  },
] as const satisfies readonly { value: MuscleMode; label: TrainingText }[];

/** How the muscles are being chosen, kept while a routine is open: transient, never what is chosen. */
export interface MuscleChoosingState {
  /** What the next muscle chosen is for. */
  mode: MuscleMode;
  setMode: (mode: MuscleMode) => void;
  /** Whether the names are open; undefined until the user opens or closes them. */
  namesOpen: boolean | undefined;
  setNamesOpen: (open: boolean) => void;
  /** Whether the sheet that holds them on a narrower screen is open. */
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
}

/** `opened`: the sheet starts open, for an address that leads to the muscles. */
export function useMuscleChoosing({
  chosen,
  opened,
}: {
  chosen: ChosenMuscles;
  opened: boolean;
}): MuscleChoosingState {
  const [mode, setMode] = useState<MuscleMode>(
    chosen.avoid.length > 0 && chosen.work.length === 0 ? "avoid" : "work",
  );
  const [namesOpen, setNamesOpen] = useState<boolean>();
  const [sheetOpen, setSheetOpen] = useState(opened);
  return { mode, setMode, namesOpen, setNamesOpen, sheetOpen, setSheetOpen };
}

/**
 * Choosing the muscles to work and to avoid, on the figure or by name. The names are the way in
 * for a keyboard and a screen reader; the figure takes a pointer only. `source` is the routine the
 * user came from, whose primary muscles are tinted: it says what they are, and chooses none.
 */
export function MuscleChoosing({
  state: { mode, setMode, namesOpen, setNamesOpen },
  chosen,
  onChange,
  source,
  inSheet,
}: {
  state: MuscleChoosingState;
  chosen: ChosenMuscles;
  onChange: (next: (was: ChosenMuscles) => ChosenMuscles) => void;
  source: MuscleSource | undefined;
  /** In a sheet, which has the heading and more room. */
  inSheet: boolean;
}) {
  const say = useTrainingText();
  const id = useId();
  const section = useRef<HTMLElement>(null);
  const open = namesOpen ?? inSheet;
  const pick = (muscle: string) => onChange((was) => withPicked(was, mode, muscle));
  const title = say({ key: "modules.training.routines.byMuscle" });
  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={title}
      className="flex flex-col gap-3 outline-none"
    >
      <div className="flex items-center justify-between">
        {!inSheet && <h2 className="text-lg">{title}</h2>}
        <PillToggle
          label={{ key: "modules.training.routines.byMuscle.mode" } satisfies TrainingText}
          options={MODES}
          value={mode}
          onChange={setMode}
        />
      </div>
      <p className="text-text-muted text-sm">
        {say({
          key:
            mode === "work"
              ? "modules.training.routines.byMuscle.work.about"
              : "modules.training.routines.byMuscle.avoid.about",
        })}
      </p>
      {source && (
        <Source
          source={source}
          onChoose={(next) => {
            setMode(next);
            source.onChoose(next);
            // These controls go with the choice.
            section.current?.focus({ preventScroll: true });
          }}
          onStop={() => {
            source.onStop();
            section.current?.focus({ preventScroll: true });
          }}
        />
      )}
      <FigurePair
        size={inSheet ? "sheet" : "panel"}
        worked={{ primary: chosen.work, secondary: source?.primary ?? [] }}
        avoided={chosen.avoid}
        onPick={pick}
      />
      <div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-names`}
          onClick={() => setNamesOpen(!open)}
          className="text-text hover:text-primary flex min-h-11 items-center gap-1 text-left font-semibold"
        >
          <ChevronRight
            aria-hidden
            className={`size-4 shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          />
          {say({ key: "modules.training.routines.byMuscle.names" })}
        </button>
        <ul id={`${id}-names`} hidden={!open} className={open ? "flex flex-wrap gap-2 pt-1" : ""}>
          {MUSCLE_GROUPS.filter(({ retired }) => !retired).map((group) => (
            <li key={group.id} className="flex">
              <NamePill
                name={group.name}
                chosen={MODES.find(({ value }) => chosen[value].includes(group.id))}
                onPick={() => pick(group.id)}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function NamePill({
  name,
  chosen,
  onPick,
}: {
  name: string;
  chosen: (typeof MODES)[number] | undefined;
  onPick: () => void;
}) {
  const say = useTrainingText();
  const id = useId();
  const Mark = chosen?.value === "avoid" ? Ban : Check;
  return (
    <button
      type="button"
      aria-pressed={chosen !== undefined}
      aria-describedby={chosen && `${id}-for`}
      onClick={onPick}
      className={`text-text hover:border-primary active:bg-selected inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm pointer-fine:min-h-8 ${chosen ? "bg-accent-surface border-primary" : "border-border-strong"}`}
    >
      {chosen && <Mark aria-hidden className="size-3.5 shrink-0" />}
      {name}
      {chosen && (
        <span id={`${id}-for`} hidden>
          {say(chosen.label)}
        </span>
      )}
    </button>
  );
}

/** The routine whose primary muscles are tinted, and what can be done with them. */
export interface MuscleSource {
  routine: RoutineSummary;
  /** Its primary muscle group ids, those with most sets first. */
  primary: readonly string[];
  link: ViewLink;
  /** The routine was opened from here. */
  onFollow: () => void;
  /** Its muscles are chosen to work or to avoid, in place of any chosen before. */
  onChoose: (mode: MuscleMode) => void;
  onStop: () => void;
}

function Source({
  source: { routine, primary, link, onFollow },
  onChoose,
  onStop,
}: {
  source: MuscleSource;
  onChoose: (mode: MuscleMode) => void;
  onStop: () => void;
}) {
  const say = useTrainingText();
  return (
    <div
      role="group"
      aria-label={routine.name}
      className="border-border bg-bg rounded-xl border p-3 text-sm"
    >
      <div className="flex items-start gap-2">
        <span className="pt-1">
          <Swatch kind="secondary" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-text-muted">
            {say({
              key: routine.muscles.stretches
                ? "modules.training.routines.byMuscle.from.stretched"
                : "modules.training.routines.byMuscle.from",
            })}
          </p>
          <Link
            {...link}
            onClick={onFollow}
            className="text-text-strong font-semibold break-words underline underline-offset-3"
          >
            {routine.name}
          </Link>
          <p className="pt-1">{listOf(primary.map(muscleName))}</p>
        </div>
        <button
          type="button"
          aria-label={say({ key: "modules.training.routines.byMuscle.from.stop" })}
          onClick={onStop}
          className="text-text hover:bg-accent-surface active:bg-selected -mt-3 -mr-3 inline-flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:-outline-offset-4"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <div className="flex gap-4 pl-5">
        <Button
          variant="link"
          className="text-sm focus-visible:outline-offset-0"
          onClick={() => onChoose("work")}
        >
          {say({ key: "modules.training.routines.byMuscle.from.work" })}
        </Button>
        <Button
          variant="link"
          className="text-sm focus-visible:outline-offset-0"
          onClick={() => onChoose("avoid")}
        >
          {say({ key: "modules.training.routines.byMuscle.from.avoid" })}
        </Button>
      </div>
    </div>
  );
}
