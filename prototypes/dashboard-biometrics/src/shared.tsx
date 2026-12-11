// PROTOTYPE, throwaway. Small shared bits; layouts deliberately live in each variant.
import { Check, Loader2 } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Link, type LinkProps, useLocation } from "react-router";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  type Goal,
  type Measure,
  type Reading,
  displayUnit,
  editReading,
  fmt,
  fmtDate,
  fmtNumber,
  fromDisplay,
  logReading,
  NOW,
  toDisplay,
  useStore,
  whenLabel,
  zonedInstant,
  dayKey,
} from "./data";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Link that keeps ?variant= so the prototype switcher survives navigation. */
export function VLink({ to, ...rest }: LinkProps & { to: string }) {
  const { search } = useLocation();
  return <Link to={`${to}${search}`} {...rest} />;
}

// ---------- ranges ----------
export const RANGES = [
  { key: "1m", label: "1M", days: 30 },
  { key: "3m", label: "3M", days: 90 },
  { key: "1y", label: "1Y", days: 365 },
  { key: "all", label: "All", days: Infinity },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];
export function inRange(rs: Reading[], key: RangeKey) {
  const days = RANGES.find((r) => r.key === key)!.days;
  const from = NOW() - days * 86_400_000;
  return rs.filter((r) => r.takenAt >= from);
}
export function RangePicker({ value, onChange, className }: { value: RangeKey; onChange: (k: RangeKey) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="Time range" className={cx("inline-flex rounded-[10px] border border-border bg-surface p-0.5", className)}>
      {RANGES.map((r) => (
        <button
          key={r.key}
          role="radio"
          aria-checked={value === r.key}
          onClick={() => onChange(r.key)}
          className={cx("h-8 min-w-10 rounded-lg px-2 text-[13px] font-semibold", value === r.key ? "bg-primary text-white" : "text-muted hover:text-text")}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
export function rangeLabel(key: RangeKey) {
  return { "1m": "last 30 days", "3m": "last 90 days", "1y": "last 12 months", all: "all time" }[key];
}

// ---------- chart ----------
export function ReadingChart({ measure, readings, height = 260, goal, compact }: { measure: Measure; readings: Reading[]; height?: number; goal?: Goal; compact?: boolean }) {
  const { sys, tz } = useStore();
  const data = [...readings].sort((a, b) => a.takenAt - b.takenAt).map((r) => ({ t: r.takenAt, v: +toDisplay(measure, sys, r.value).toFixed(2) }));
  const unit = displayUnit(measure, sys);
  if (data.length === 0) return <div style={{ height }} className="grid place-items-center text-sm text-muted">No readings in this period</div>;
  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: compact ? -24 : 0 }}>
          {!compact && <CartesianGrid stroke="var(--wk-border)" vertical={false} />}
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(t) => fmtDate(t, tz, { month: "short", year: "2-digit" })}
            stroke="var(--wk-text-muted)"
            fontSize={12}
            tickLine={false}
            hide={compact}
          />
          <YAxis domain={["auto", "auto"]} stroke="var(--wk-text-muted)" fontSize={12} tickLine={false} axisLine={false} width={compact ? 40 : 52} unit={compact ? "" : ` ${unit}`} />
          <Tooltip
            labelFormatter={(t) => fmtDate(Number(t), tz, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
            formatter={(v) => [`${v} ${unit}`, measure.name]}
            contentStyle={{ borderRadius: 12, border: "1px solid var(--wk-border)", background: "var(--wk-surface)", color: "var(--wk-text)" }}
          />
          {goal && <ReferenceLine y={toDisplay(measure, sys, goal.target)} stroke="var(--wk-amber)" strokeDasharray="6 4" label={{ value: "Goal", position: "insideTopRight", fill: "var(--wk-text-muted)", fontSize: 12 }} />}
          <Line dataKey="v" stroke="var(--wk-primary)" strokeWidth={2} dot={data.length < 60 ? { r: 3, fill: "var(--wk-primary)" } : false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Descriptive text alternative: observed facts only, no interpretation. */
export function ChartSummary({ measure, readings, range, className }: { measure: Measure; readings: Reading[]; range: RangeKey; className?: string }) {
  const { sys, tz } = useStore();
  if (readings.length === 0) return null;
  const sorted = [...readings].sort((a, b) => a.takenAt - b.takenAt);
  const lo = sorted.reduce((a, b) => (b.value < a.value ? b : a));
  const hi = sorted.reduce((a, b) => (b.value > a.value ? b : a));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return (
    <p className={cx("text-sm text-muted", className)}>
      {readings.length} {readings.length === 1 ? "reading" : "readings"}, {rangeLabel(range)} ({fmtDate(first.takenAt, tz)} to {fmtDate(last.takenAt, tz)}). Lowest {fmt(measure, sys, lo.value)} on {fmtDate(lo.takenAt, tz)}, highest{" "}
      {fmt(measure, sys, hi.value)} on {fmtDate(hi.takenAt, tz)}, latest {fmt(measure, sys, last.value)}.
    </p>
  );
}

export function Sparkline({ readings, width = 120, height = 32 }: { readings: Reading[]; width?: number; height?: number }) {
  const pts = [...readings].sort((a, b) => a.takenAt - b.takenAt);
  if (pts.length < 2) return <svg width={width} height={height} aria-hidden="true" />;
  const t0 = pts[0].takenAt, t1 = pts[pts.length - 1].takenAt;
  const lo = Math.min(...pts.map((p) => p.value)), hi = Math.max(...pts.map((p) => p.value));
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(((p.takenAt - t0) / (t1 - t0 || 1)) * (width - 4) + 2).toFixed(1)},${(height - 2 - ((p.value - lo) / (hi - lo || 1)) * (height - 4)).toFixed(1)}`).join("");
  return (
    <svg width={width} height={height} aria-hidden="true">
      <path d={d} fill="none" stroke="var(--wk-primary)" strokeWidth={1.75} strokeLinejoin="round" />
    </svg>
  );
}

// ---------- goals (Goals module's card content, descriptive only) ----------
export function goalFacts(goal: Goal, measure: Measure, latest: Reading | undefined, sys: "metric" | "imperial", tz: string) {
  const met = latest ? (goal.direction === "<=" ? latest.value <= goal.target : latest.value >= goal.target) : false;
  const remaining = latest ? Math.abs(latest.value - goal.target) : undefined;
  return {
    target: `${goal.direction === "<=" ? "At or below" : "At or above"} ${fmt(measure, sys, goal.target)}`,
    current: latest ? fmt(measure, sys, latest.value) : "No readings yet",
    remaining: met ? "Target met" : remaining !== undefined ? `${fmt(measure, sys, remaining)} to go` : "",
    deadline: goal.deadline ? (goal.deadline < NOW() ? `Deadline passed ${fmtDate(goal.deadline, tz)}` : `By ${fmtDate(goal.deadline, tz)}`) : "No deadline",
    met,
  };
}

// ---------- entry form ----------
type Draft = { value: string; setWhen: boolean; date: string; time: string; note: string };
function validate(measure: Measure, sys: "metric" | "imperial", d: Draft, tz: string) {
  const errs: Partial<Record<keyof Draft, string>> = {};
  const n = Number(d.value.replace(",", "."));
  const unit = displayUnit(measure, sys);
  const lo = fmtNumber(measure, sys, measure.min), hi = fmtNumber(measure, sys, measure.max);
  if (!d.value.trim()) errs.value = "Enter a value";
  else if (!Number.isFinite(n)) errs.value = "Enter a number";
  else {
    const c = fromDisplay(measure, sys, n);
    if (c < measure.min || c > measure.max) errs.value = `Must be between ${lo} and ${hi} ${unit}`;
  }
  let takenAt = NOW();
  if (d.setWhen) {
    if (!d.date) errs.date = "Pick a date";
    else {
      takenAt = zonedInstant(d.date, d.time || undefined, tz);
      if (takenAt > NOW() + 5 * 60_000) errs.date = "Can't be in the future";
    }
  }
  if (d.note.trim().length > 500) errs.note = `${d.note.trim().length}/500 characters`;
  return { errs, takenAt, canonical: fromDisplay(measure, sys, n) };
}

export function EntryForm({
  measure,
  editing,
  layout = "stacked",
  onDone,
  submitLabel,
  autoFocus,
}: {
  measure: Measure;
  editing?: Reading;
  layout?: "stacked" | "inline";
  onDone?: () => void;
  submitLabel?: string;
  autoFocus?: boolean;
}) {
  const { sys, tz } = useStore();
  const id = useId();
  const init = (): Draft =>
    editing
      ? { value: fmtNumber(measure, sys, editing.value), setWhen: true, date: dayKey(editing.takenAt, tz), time: new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(editing.takenAt), note: editing.note ?? "" }
      : { value: "", setWhen: false, date: dayKey(NOW(), tz), time: "", note: "" };
  const [d, setD] = useState<Draft>(init);
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const { errs, takenAt, canonical } = validate(measure, sys, d, tz);
  const show = touched ? errs : {};
  const unit = displayUnit(measure, sys);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errs).length) return;
    setStatus("saving");
    const note = d.note.trim() || undefined;
    if (editing) await editReading(editing.id, { value: canonical, takenAt, note });
    else await logReading({ measureId: measure.id, value: canonical, takenAt, note });
    setStatus("saved");
    setTouched(false);
    if (!editing) setD({ ...init(), setWhen: d.setWhen, date: d.date });
    setTimeout(() => setStatus("idle"), 1600);
    onDone?.();
  }

  const valueField = (
    <div className={layout === "inline" ? "w-36" : ""}>
      <label htmlFor={`${id}-v`} className={cx("mb-1 block text-[13px] font-semibold", layout === "inline" && "sr-only")}>
        {measure.name}
      </label>
      <div className="relative">
        <input
          id={`${id}-v`}
          inputMode="decimal"
          autoFocus={autoFocus}
          value={d.value}
          onChange={(e) => setD({ ...d, value: e.target.value })}
          aria-invalid={!!show.value}
          aria-describedby={`${id}-ve`}
          placeholder={layout === "inline" ? measure.name : ""}
          className="field tabular pr-10 text-lg font-semibold"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">{unit}</span>
      </div>
      <p id={`${id}-ve`} className="mt-1 min-h-4 text-[13px] text-[var(--wk-error)]">
        {show.value}
      </p>
    </div>
  );
  const whenField = (
    <div>
      {!editing && (
        <label className="flex h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={d.setWhen} onChange={(e) => setD({ ...d, setWhen: e.target.checked })} className="size-4 accent-[var(--wk-primary)]" />
          {d.setWhen ? "Set date and time" : "Now (set a different time)"}
        </label>
      )}
      {d.setWhen && (
        <div className="flex gap-2">
          <div>
            <label htmlFor={`${id}-d`} className="mb-1 block text-[13px] font-semibold">Date</label>
            <input id={`${id}-d`} type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} className="field" aria-invalid={!!show.date} />
          </div>
          <div>
            <label htmlFor={`${id}-t`} className="mb-1 block text-[13px] font-semibold">Time <span className="font-normal text-muted">(optional)</span></label>
            <input id={`${id}-t`} type="time" value={d.time} onChange={(e) => setD({ ...d, time: e.target.value })} className="field" />
          </div>
        </div>
      )}
      <p className="mt-1 min-h-4 text-[13px] text-[var(--wk-error)]">{show.date}</p>
    </div>
  );
  const noteField = (
    <div>
      <label htmlFor={`${id}-n`} className="mb-1 block text-[13px] font-semibold">Note <span className="font-normal text-muted">(optional)</span></label>
      <textarea id={`${id}-n`} rows={2} value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} className="field h-auto py-2" aria-invalid={!!show.note} />
      <p className="mt-1 min-h-4 text-[13px] text-[var(--wk-error)]">{show.note}</p>
    </div>
  );
  const button = (
    <button type="submit" disabled={status === "saving"} className="btn-primary">
      {status === "saving" ? <Loader2 className="size-5 animate-spin" /> : status === "saved" ? <Check className="size-5" /> : null}
      {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : (submitLabel ?? (editing ? "Save changes" : "Log reading"))}
    </button>
  );

  if (layout === "inline")
    return (
      <form onSubmit={submit} noValidate className="flex flex-wrap items-start gap-3">
        {valueField}
        <div className="pt-0">{button}</div>
        <div className="basis-full -mt-3">{whenField}</div>
        {d.setWhen && <div className="basis-full">{noteField}</div>}
      </form>
    );
  return (
    <form onSubmit={submit} noValidate className="space-y-1">
      {valueField}
      {whenField}
      {noteField}
      {button}
    </form>
  );
}

export function useReadingsLabel() {
  const { tz } = useStore();
  return (r: Reading, all: Reading[], opts?: Intl.DateTimeFormatOptions) => whenLabel(r, all, tz, opts);
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      <div className="text-muted">{icon}</div>
      <p className="font-heading text-lg font-bold">{title}</p>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}
