import { CHART_RANGES, type ChartRange } from "../../chart/range.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface RangePickerProps {
  value: ChartRange;
  onChange: (range: ChartRange) => void;
}

/**
 * 1M / 3M / 1Y / All as toggle buttons. The caller holds the choice in component state: it is
 * never persisted, so every visit starts at the default.
 */
export function RangePicker({ value, onChange }: RangePickerProps) {
  const text = useText();
  return (
    <div
      role="group"
      aria-label={text({ key: "core.chart.range" })}
      className="border-border-strong inline-flex rounded-md border"
    >
      {CHART_RANGES.map((range) => {
        const selected = range === value;
        return (
          <button
            key={range}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(range)}
            className={cn(
              "min-h-11 min-w-11 px-3 text-sm first:rounded-l-md last:rounded-r-md",
              // Selected is tint plus weight and an underline, never colour alone.
              selected ? "bg-selected/50 font-bold underline underline-offset-4" : "hover:bg-bg",
            )}
          >
            {text({ key: `core.chart.range.${range}` })}
          </button>
        );
      })}
    </div>
  );
}
