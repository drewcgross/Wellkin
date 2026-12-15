import { CHART_RANGES, type ChartRange } from "../../chart/range.ts";
import { PillToggle } from "../pill-toggle/pill-toggle.tsx";

export interface RangePickerProps {
  value: ChartRange;
  onChange: (range: ChartRange) => void;
}

const OPTIONS = CHART_RANGES.map((range) => ({
  value: range,
  label: { key: `core.chart.range.${range}` } as const,
}));

/**
 * 1M / 3M / 1Y / All as pills. The caller holds the choice in component state: it is never
 * persisted, so every visit starts at the default.
 */
export function RangePicker({ value, onChange }: RangePickerProps) {
  return (
    <PillToggle
      label={{ key: "core.chart.range" }}
      options={OPTIONS}
      value={value}
      onChange={onChange}
    />
  );
}
