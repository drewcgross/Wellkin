import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface PillOption<T extends string> {
  value: T;
  label: TextDescriptor;
}

export interface PillToggleProps<T extends string> {
  /** Names the group for assistive technology. */
  label: TextDescriptor;
  options: readonly PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * A small set of mutually exclusive views (Recorded / All, 1M / 3M / 1Y / All) as toggle buttons.
 * The chosen one is a Soft Mint pill in bold Evergreen, so it is marked by weight and shape as well
 * as colour; the rest are plain muted text. Each button keeps the 44px target around a smaller pill.
 */
export function PillToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: PillToggleProps<T>) {
  const text = useText();
  return (
    <div role="group" aria-label={text(label)} className="flex flex-wrap items-center gap-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className="group inline-flex min-h-11 min-w-11 items-center justify-center"
          >
            <span
              className={cn(
                "rounded-full px-3 py-1 text-sm tabular-nums",
                selected
                  ? "bg-accent-surface text-text-strong font-bold"
                  : "text-text-muted group-hover:text-text",
              )}
            >
              {text(option.label)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
