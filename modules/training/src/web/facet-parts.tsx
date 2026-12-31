import { useText } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import { useId } from "react";
import { type TrainingText, useTrainingText } from "./training-text.ts";

// The parts of a list's filters that the routine list and the routine editor's library share.

/** A button's own count, as Filters (2), and `spoken`, which says to a screen reader of what. */
export function CountOn({ id, count, spoken }: { id: string; count: number; spoken: string }) {
  const text = useText();
  if (count === 0) return null;
  return (
    <>
      <span aria-hidden className="tabular-nums">
        {text({ key: "core.filters.count", values: { count } })}
      </span>
      <span id={id} hidden>
        {spoken}
      </span>
    </>
  );
}

/**
 * One facet: its legend opens and closes it, and says how many of its values are chosen. In a
 * panel or sheet under its own h2 (`inPanel`), a rule stands above each, its name is a heading, and
 * the count is a badge at the end of its line.
 */
export function Facet({
  legend,
  choices,
  chosen,
  onToggle,
  open,
  onOpen,
  inPanel = false,
}: {
  legend: TrainingText;
  choices: readonly { value: string; label: string }[];
  chosen: readonly string[];
  onToggle: (value: string) => void;
  open: boolean;
  onOpen: () => void;
  inPanel?: boolean;
}) {
  const say = useTrainingText();
  const id = useId();
  const spoken = say({
    key: "modules.training.routines.filters.chosen.count",
    values: { count: String(chosen.length) },
  });
  const button = (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={`${id}-choices`}
      aria-describedby={chosen.length > 0 ? `${id}-on` : undefined}
      onClick={onOpen}
      className={`flex min-h-11 w-full items-center text-left font-semibold ${inPanel ? "gap-2 px-2" : "gap-1"}`}
    >
      <ChevronRight
        aria-hidden
        className={`shrink-0 transition-transform ${inPanel ? "size-4.5" : "size-4"} ${open ? "rotate-90" : ""}`}
      />
      {say(legend)}
      {inPanel ? (
        chosen.length > 0 && (
          <span className="bg-accent-surface font-body ms-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-sm tabular-nums">
            <span aria-hidden>{chosen.length}</span>
            <span id={`${id}-on`} hidden>
              {spoken}
            </span>
          </span>
        )
      ) : (
        <CountOn id={`${id}-on`} count={chosen.length} spoken={spoken} />
      )}
    </button>
  );
  const columns = inPanel
    ? "grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] sm:max-xl:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-3 ps-8 pe-2 pb-2"
    : "grid-cols-2 gap-x-0.5";
  return (
    // The rule is around the fieldset: its own top edge would run through its legend.
    <div className={inPanel ? "border-border border-t" : "contents"}>
      <fieldset className="min-w-0">
        <legend className="w-full">
          {inPanel ? <h3 className="text-base">{button}</h3> : button}
        </legend>
        <div id={`${id}-choices`} hidden={!open} className={open ? `grid ${columns}` : ""}>
          {choices.map(({ value, label }) => (
            <Tick
              key={value}
              label={label}
              ticked={chosen.includes(value)}
              onChange={() => onToggle(value)}
              className={inPanel ? "gap-2" : "gap-1.5"}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** A filter's checkbox and its label, a finger's height on a touch screen. */
export function Tick({
  label,
  ticked,
  onChange,
  className,
}: {
  label: string;
  ticked: boolean;
  onChange: () => void;
  className: string;
}) {
  return (
    <label className={`flex min-h-11 min-w-0 items-center pointer-fine:min-h-8 ${className}`}>
      <input
        type="checkbox"
        className="accent-primary size-5 shrink-0"
        checked={ticked}
        onChange={onChange}
      />
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </label>
  );
}
