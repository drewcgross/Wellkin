// PROTOTYPE, throwaway. Shared bits for the Goals + Settings variants (not layouts: those live in each variant).
import { AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw, XCircle } from "lucide-react";
import { type ReactNode, useEffect, useId, useState, useSyncExternalStore } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  CapError,
  closeGoal,
  createGoal,
  dayKey,
  displayUnit,
  editGoal,
  fmt,
  fmtDate,
  fmtNumber,
  fromDisplay,
  type Goal,
  MEASURES,
  type Measure,
  measureById,
  NOW,
  type Reading,
  sim,
  toDisplay,
  useStore,
  zonedInstant,
} from "../data";
import { cx } from "../shared";

const DAY = 86_400_000;

// ---------- simulated query loading (mock data is sync; this fakes the fetch so loading/error states are visible) ----------
export function useLoad(key: string) {
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [n, setN] = useState(0);
  useEffect(() => {
    setState("loading");
    const t = setTimeout(() => setState(sim === "read-unavailable" ? "error" : "ready"), sim === "slow" ? 2500 : 350);
    return () => clearTimeout(t);
  }, [key, n]);
  return { state, retry: () => setN(n + 1) };
}

// ---------- toasts (store only; each variant renders its own toaster) ----------
export type Tone = "success" | "error" | "info" | "warning";
export type Toast = { id: number; tone: Tone; text: string; action?: { label: string; run: () => void } };
let toasts: Toast[] = [];
let tid = 0;
const tl = new Set<() => void>();
const temit = () => tl.forEach((l) => l());
export function pushToast(t: Omit<Toast, "id">, ms = 5000) {
  const id = ++tid;
  toasts = [...toasts, { ...t, id }];
  temit();
  if (t.tone !== "error") setTimeout(() => dismissToast(id), ms); // errors stay until dismissed
}
export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  temit();
}
export function useToasts() {
  return useSyncExternalStore(
    (l) => (tl.add(l), () => tl.delete(l)),
    () => toasts,
  );
}
export const toneIcon = (t: Tone, cls = "size-5") =>
  ({ success: <CheckCircle2 className={cls} />, error: <XCircle className={cls} />, info: <Info className={cls} />, warning: <AlertTriangle className={cls} /> })[t];
export const toneText = { success: "text-success", error: "text-error", info: "text-info", warning: "text-warning" };
export const toneBg = { success: "bg-success-subtle", error: "bg-error-subtle", info: "bg-info-subtle", warning: "bg-warning-subtle" };

/** Result error code -> user message (Result `message` is never shown). */
export function errorText(e: unknown) {
  const code = e instanceof CapError ? e.code : "internal";
  return {
    conflict: "This changed somewhere else since you opened it. Reload to see the latest, then try again.",
    rule_violation: "That value isn't allowed.",
    unavailable: "This part of Wellkin is unavailable right now. Your data is safe.",
    internal: "Something went wrong and nothing was saved. Try again.",
  }[code];
}

export function Alert({ tone, children, action }: { tone: Tone; children: ReactNode; action?: ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex items-start gap-3 rounded-xl px-4 py-3 text-sm", toneBg[tone])}>
      <span className={cx("mt-px", toneText[tone])}>{toneIcon(tone)}</span>
      <div className="flex-1 text-text">{children}</div>
      {action}
    </div>
  );
}

export function LoadError({ retry, compact }: { retry: () => void; compact?: boolean }) {
  return (
    <div className={cx("card flex flex-col items-center gap-3 text-center", compact ? "p-6" : "px-6 py-14")}>
      <span className="text-error">{toneIcon("error", "size-8")}</span>
      <p className="font-heading text-lg font-bold">Couldn't load this page</p>
      <p className="max-w-sm text-sm text-muted">This part of Wellkin is unavailable right now. Your data is safe.</p>
      <button onClick={retry} className="btn-secondary"><RefreshCw className="size-4" /> Try again</button>
    </div>
  );
}

// ---------- goal facts ----------
export function useGoalView(g: Goal) {
  const { readings, sys, tz } = useStore();
  const m = measureById(g.measureId);
  if (!m) return { g, m: undefined, name: g.metricName ?? g.measureId, unavailable: true as const };
  const rs = readings(m.id);
  const latest = rs[0];
  const meets = (r: Reading) => (g.direction === "<=" ? r.value <= g.target : r.value >= g.target);
  const met = latest ? meets(latest) : false;
  const end = g.closedAt ?? Infinity;
  const firstMet = [...rs].reverse().find((r) => r.takenAt >= g.createdAt && r.takenAt <= end && meets(r));
  const remaining = latest && !met ? Math.abs(latest.value - g.target) : undefined;
  const deadlinePassed = !!g.deadline && g.deadline < NOW();
  return {
    g,
    m,
    name: m.name,
    unavailable: false as const,
    latest,
    met,
    firstMet,
    target: `${g.direction === "<=" ? "At or below" : "At or above"} ${fmt(m, sys, g.target)}`,
    targetShort: `${g.direction === "<=" ? "≤" : "≥"} ${fmt(m, sys, g.target)}`,
    current: latest ? fmt(m, sys, latest.value) : "No readings yet",
    currentDate: latest ? fmtDate(latest.takenAt, tz) : "",
    remaining: met ? "Target met" : remaining !== undefined ? `${fmt(m, sys, remaining)} to go` : "",
    firstMetText: firstMet ? `First met ${fmtDate(firstMet.takenAt, tz)}` : undefined,
    deadline: g.deadline ? (deadlinePassed ? `Deadline passed ${fmtDate(g.deadline, tz)}` : `By ${fmtDate(g.deadline, tz)}`) : "No deadline",
    deadlinePassed,
    started: `Started ${fmtDate(g.createdAt, tz)}`,
    closed: g.closedAt ? `Closed ${fmtDate(g.closedAt, tz)}` : undefined,
  };
}

// ---------- goal chart: observed points + dashed target line ----------
export type GoalRange = "goal" | "1m" | "3m" | "1y" | "all";
const RANGE_DAYS: Record<Exclude<GoalRange, "goal">, number> = { "1m": 30, "3m": 90, "1y": 365, all: Infinity };
export function goalWindow(g: Goal, range: GoalRange, extendToDeadline = false) {
  const end = g.closedAt ?? NOW();
  const from = range === "goal" ? g.createdAt : end - RANGE_DAYS[range] * DAY;
  const to = extendToDeadline && g.deadline && g.deadline > end ? g.deadline : end;
  return { from, to, end };
}
export function GoalRangePicker({ value, onChange, options }: { value: GoalRange; onChange: (r: GoalRange) => void; options: GoalRange[] }) {
  const label = { goal: "Since start", "1m": "1M", "3m": "3M", "1y": "1Y", all: "All" };
  return (
    <div role="radiogroup" aria-label="Time range" className="inline-flex rounded-[10px] border border-border bg-surface p-0.5">
      {options.map((k) => (
        <button key={k} role="radio" aria-checked={value === k} onClick={() => onChange(k)} className={cx("h-8 min-w-10 rounded-lg px-2 text-[13px] font-semibold", value === k ? "bg-primary text-white" : "text-muted hover:text-text")}>
          {label[k]}
        </button>
      ))}
    </div>
  );
}
export function GoalChart({ goal, m, range, height = 280, extendToDeadline, markStart }: { goal: Goal; m: Measure; range: GoalRange; height?: number; extendToDeadline?: boolean; markStart?: boolean }) {
  const { readings, sys, tz } = useStore();
  const { from, to, end } = goalWindow(goal, range, extendToDeadline);
  const pts = readings(m.id)
    .filter((r) => (range === "all" || r.takenAt >= from) && r.takenAt <= end)
    .sort((a, b) => a.takenAt - b.takenAt)
    .map((r) => ({ t: r.takenAt, v: +toDisplay(m, sys, r.value).toFixed(2) }));
  const unit = displayUnit(m, sys);
  const target = +toDisplay(m, sys, goal.target).toFixed(2);
  if (pts.length === 0) return <div style={{ height }} className="grid place-items-center text-sm text-muted">No readings in this period</div>;
  const vs = [...pts.map((p) => p.v), target];
  const lo = Math.min(...vs), hi = Math.max(...vs), pad = Math.max((hi - lo) * 0.1, 0.5);
  const x0 = range === "all" ? pts[0].t : from;
  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer>
        <LineChart data={pts} margin={{ top: 16, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--wk-border)" vertical={false} />
          <XAxis dataKey="t" type="number" scale="time" domain={[x0, to]} tickFormatter={(t) => fmtDate(t, tz, { day: "numeric", month: "short" })} stroke="var(--wk-text-muted)" fontSize={12} tickLine={false} />
          <YAxis domain={[Math.floor(lo - pad), Math.ceil(hi + pad)]} stroke="var(--wk-text-muted)" fontSize={12} tickLine={false} axisLine={false} width={56} unit={` ${unit}`} />
          <Tooltip labelFormatter={(t) => fmtDate(Number(t), tz)} formatter={(v) => [`${v} ${unit}`, m.name]} contentStyle={{ borderRadius: 12, border: "1px solid var(--wk-border)" }} />
          <ReferenceLine y={target} stroke="var(--wk-chart-goal)" strokeDasharray="6 4" strokeWidth={2} label={{ value: `Target ${fmt(m, sys, goal.target)}`, position: "insideTopRight", fill: "var(--wk-chart-goal)", fontSize: 12 }} />
          {markStart && goal.createdAt > x0 && <ReferenceLine x={goal.createdAt} stroke="var(--wk-border-strong)" strokeDasharray="2 3" label={{ value: "Started", position: "insideTopLeft", fill: "var(--wk-text-muted)", fontSize: 12 }} />}
          {extendToDeadline && goal.deadline && <ReferenceLine x={goal.deadline} stroke="var(--wk-border-strong)" strokeDasharray="2 3" label={{ value: "Deadline", position: "insideTopLeft", fill: "var(--wk-text-muted)", fontSize: 12 }} />}
          <Line dataKey="v" stroke="var(--wk-primary)" strokeWidth={2} dot={pts.length < 60 ? { r: 3, fill: "var(--wk-primary)" } : false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
export function GoalChartSummary({ goal, m, range }: { goal: Goal; m: Measure; range: GoalRange }) {
  const { readings, sys, tz } = useStore();
  const { from, end } = goalWindow(goal, range);
  const rs = readings(m.id).filter((r) => (range === "all" || r.takenAt >= from) && r.takenAt <= end).sort((a, b) => a.takenAt - b.takenAt);
  if (!rs.length) return null;
  const lo = rs.reduce((a, b) => (b.value < a.value ? b : a)), hi = rs.reduce((a, b) => (b.value > a.value ? b : a));
  const f = rs[0], l = rs[rs.length - 1];
  return (
    <p className="mt-3 text-sm text-muted">
      {rs.length} readings, {fmtDate(f.takenAt, tz)} to {fmtDate(l.takenAt, tz)}. First {fmt(m, sys, f.value)}, lowest {fmt(m, sys, lo.value)} on {fmtDate(lo.takenAt, tz)}, highest {fmt(m, sys, hi.value)} on {fmtDate(hi.takenAt, tz)}, latest {fmt(m, sys, l.value)} on {fmtDate(l.takenAt, tz)}. Target {goal.direction === "<=" ? "at or below" : "at or above"} {fmt(m, sys, goal.target)}.
    </p>
  );
}

// ---------- create / edit goal form ----------
export function GoalForm({
  goal,
  presetMetric,
  onDone,
  onCancel,
  onError,
  compact,
}: {
  goal?: Goal; // edit mode when set
  presetMetric?: string;
  onDone: (g: Goal | undefined, summary: string) => void;
  onCancel?: () => void;
  onError?: (e: unknown) => boolean; // return true if the variant shows the error itself
  compact?: boolean;
}) {
  const { sys, tz, latest, goals } = useStore();
  const id = useId();
  const editing = !!goal;
  const taken = new Set(goals.map((g) => g.measureId));
  const firstFree = MEASURES.find((x) => !taken.has(x.id))?.id;
  const [metric, setMetric] = useState(goal?.measureId ?? presetMetric ?? firstFree ?? "");
  const m = measureById(metric);
  const [target, setTarget] = useState(goal && m ? fmtNumber(m, sys, goal.target) : "");
  const [dirOverride, setDirOverride] = useState<"<=" | ">=" | null>(null);
  const [hasDeadline, setHasDeadline] = useState(!!goal?.deadline);
  const [deadline, setDeadline] = useState(goal?.deadline ? dayKey(goal.deadline, tz) : "");
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving">("idle");
  const [formErr, setFormErr] = useState<string>();
  const [serverField, setServerField] = useState<string>();

  if (!m) return <p className="text-sm text-muted">Every measure already has an active goal. Open one to edit it.</p>;
  const unit = displayUnit(m, sys);
  const n = Number(target.replace(",", "."));
  const canonical = Number.isFinite(n) ? fromDisplay(m, sys, n) : NaN;
  const l = latest(m.id);
  const inferred: "<=" | ">=" | null = l && Number.isFinite(canonical) && target.trim() ? (l.value > canonical ? "<=" : ">=") : null;
  const direction = goal?.direction ?? dirOverride ?? inferred ?? "<=";
  const today = dayKey(NOW(), tz);
  const errs: Record<string, string> = {};
  if (!target.trim()) errs.target = "Enter a target";
  else if (!Number.isFinite(n)) errs.target = "Enter a number";
  else if (canonical < m.min || canonical > m.max) errs.target = `Must be between ${fmtNumber(m, sys, m.min)} and ${fmtNumber(m, sys, m.max)} ${unit}`;
  if (hasDeadline && !deadline) errs.deadline = "Pick a date";
  else if (hasDeadline && deadline < today) errs.deadline = "Deadline can't be in the past";
  const show: Record<string, string> = touched ? { ...errs, ...(serverField ? { target: serverField } : {}) } : {};

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setFormErr(undefined);
    setServerField(undefined);
    if (Object.keys(errs).length) return;
    setStatus("saving");
    const dl = hasDeadline ? zonedInstant(deadline, "23:59", tz) : undefined;
    try {
      if (editing) {
        const hist: Goal["history"] = [];
        if (canonical !== goal!.target) hist.push({ at: NOW(), field: "target", from: fmt(m!, sys, goal!.target), to: fmt(m!, sys, canonical) });
        if (dl !== goal!.deadline) hist.push({ at: NOW(), field: "deadline", from: goal!.deadline ? fmtDate(goal!.deadline, tz) : "None", to: dl ? fmtDate(dl, tz) : "None" });
        await editGoal(goal!.id, { target: canonical, deadline: dl }, hist);
        onDone(goal, `${m!.name} goal updated`);
      } else {
        const g = await createGoal({ measureId: m!.id, target: canonical, direction, deadline: dl });
        onDone(g, `${m!.name} goal created`);
      }
    } catch (err) {
      if (err instanceof CapError && err.code === "rule_violation") setServerField(`Must be between ${fmtNumber(m!, sys, m!.min)} and ${fmtNumber(m!, sys, m!.max)} ${unit}`);
      else if (!onError?.(err)) setFormErr(errorText(err));
    } finally {
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {!editing && !presetMetric && (
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">Measure</legend>
          <div className={cx("grid gap-2", compact ? "" : "sm:grid-cols-3")}>
            {MEASURES.map((x) => {
              const has = taken.has(x.id);
              const lx = latest(x.id);
              return (
                <label key={x.id} className={cx("flex cursor-pointer items-start gap-3 rounded-xl border p-3", metric === x.id ? "border-primary bg-mint/30" : "border-border-strong", has && "cursor-not-allowed border-border bg-bg")}>
                  <input type="radio" name={`${id}-m`} disabled={has} checked={metric === x.id} onChange={() => { setMetric(x.id); setTarget(""); setDirOverride(null); }} className="mt-1 size-4 accent-[var(--wk-primary)]" />
                  <span>
                    <span className="block font-semibold">{x.name}</span>
                    <span className="block text-[13px] text-muted">{has ? "Already has an active goal" : lx ? `Latest ${fmt(x, sys, lx.value)}` : "No readings yet"}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <div className="w-44">
          <label htmlFor={`${id}-t`} className="mb-1 block text-[13px] font-semibold">Target</label>
          <div className="relative">
            <input id={`${id}-t`} inputMode="decimal" autoFocus={editing} value={target} onChange={(e) => { setTarget(e.target.value); setServerField(undefined); }} aria-invalid={!!show.target} aria-describedby={`${id}-te`} className="field tabular pr-10 text-lg font-semibold" />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">{unit}</span>
          </div>
          <p id={`${id}-te`} className="mt-1 min-h-4 text-[13px] text-error">{show.target}</p>
        </div>
        <fieldset>
          <legend className="mb-1 block text-[13px] font-semibold">Direction</legend>
          {editing ? (
            <p className="flex h-11 items-center text-sm">{direction === "<=" ? "At or below the target" : "At or above the target"}</p>
          ) : (
            <div role="radiogroup" className="inline-flex h-11 rounded-[10px] border border-border-strong bg-surface p-0.5">
              {(["<=", ">="] as const).map((d) => (
                <button type="button" key={d} role="radio" aria-checked={direction === d} onClick={() => setDirOverride(d)} className={cx("rounded-lg px-3 text-sm font-semibold", direction === d ? "bg-primary text-white" : "text-muted hover:text-text")}>
                  {d === "<=" ? "At or below" : "At or above"}
                </button>
              ))}
            </div>
          )}
          <p className="mt-1 min-h-4 text-[13px] text-muted">
            {!editing && (dirOverride ? "Set by you" : inferred ? `Picked from your latest reading (${fmt(m, sys, l!.value)})` : l ? "" : "No readings yet, pick one")}
          </p>
        </fieldset>
      </div>

      <div>
        <label className="flex h-8 items-center gap-2 text-sm">
          <input type="checkbox" checked={hasDeadline} onChange={(e) => setHasDeadline(e.target.checked)} className="size-4 accent-[var(--wk-primary)]" />
          Set a deadline
        </label>
        {hasDeadline && (
          <div className="mt-1 w-48">
            <label htmlFor={`${id}-d`} className="mb-1 block text-[13px] font-semibold">Deadline</label>
            <input id={`${id}-d`} type="date" min={today} value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-invalid={!!show.deadline} className="field" />
            <p className="mt-1 min-h-4 text-[13px] text-error">{show.deadline}</p>
          </div>
        )}
      </div>

      {formErr && <Alert tone="error" action={<button type="button" onClick={() => location.reload()} className="text-sm font-semibold text-primary underline">Reload</button>}>{formErr}</Alert>}

      <div className="flex gap-3">
        <button type="submit" disabled={status === "saving"} className="btn-primary">
          {status === "saving" && <Loader2 className="size-5 animate-spin" />}
          {status === "saving" ? "Saving…" : editing ? "Save changes" : "Create goal"}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>}
      </div>
    </form>
  );
}

// ---------- close goal (confirm + optional note) ----------
export function CloseGoalForm({ goal, onDone, onCancel, onError }: { goal: Goal; onDone: (summary: string) => void; onCancel: () => void; onError?: (e: unknown) => boolean }) {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string>();
  const id = useId();
  const name = measureById(goal.measureId)?.name ?? goal.metricName;
  return (
    <form
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        setErr(undefined);
        try {
          await closeGoal(goal.id, note.trim() || undefined);
          onDone(`${name} goal closed`);
        } catch (x) {
          if (!onError?.(x)) setErr(errorText(x));
        } finally {
          setSaving(false);
        }
      }}
      className="space-y-3 rounded-xl border border-border-strong bg-surface p-4"
    >
      <p className="font-semibold">Close this goal?</p>
      <p className="text-sm text-muted">It moves to past goals with its history. Closed goals can't be reopened; you can start a new goal for {name} any time.</p>
      <div>
        <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">Note <span className="font-normal text-muted">(optional)</span></label>
        <textarea id={id} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="field h-auto py-2" autoFocus />
      </div>
      {err && <Alert tone="error">{err}</Alert>}
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="size-5 animate-spin" />}{saving ? "Closing…" : "Close goal"}</button>
        <button type="button" onClick={onCancel} className="btn-secondary">Keep it</button>
      </div>
    </form>
  );
}

// ---------- settings fields ----------
const TZS: string[] = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? ["UTC", "Europe/London", "America/New_York", "Pacific/Auckland"];
export const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
export function tzLabel(tz: string) {
  const off = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(NOW()).find((p) => p.type === "timeZoneName")?.value;
  return `${tz.replaceAll("_", " ")} (${off})`;
}
export function UnitSystemField({ value, onChange, disabled }: { value: "metric" | "imperial"; onChange: (v: "metric" | "imperial") => void; disabled?: boolean }) {
  const opts = [
    { v: "metric" as const, label: "Metric", ex: "kg, cm" },
    { v: "imperial" as const, label: "Imperial", ex: "lb, in" },
  ];
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 font-semibold">Units</legend>
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <label key={o.v} className={cx("flex min-w-40 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3", value === o.v ? "border-primary bg-mint/30" : "border-border-strong")}>
            <input type="radio" name="unit-system" checked={value === o.v} onChange={() => onChange(o.v)} className="size-4 accent-[var(--wk-primary)]" />
            <span><span className="block font-semibold">{o.label}</span><span className="block text-[13px] text-muted">{o.ex}</span></span>
          </label>
        ))}
      </div>
      <p className="mt-2 text-[13px] text-muted">Changes how values are shown and entered. Body fat is always %. Stored readings are never converted.</p>
    </fieldset>
  );
}
export function TimeZoneField({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold">Time zone</label>
      <div className="flex flex-wrap items-center gap-3">
        <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="field w-80">
          {TZS.map((z) => <option key={z} value={z}>{tzLabel(z)}</option>)}
        </select>
        {value !== browserTz && <button type="button" disabled={disabled} onClick={() => onChange(browserTz)} className="text-sm font-semibold text-primary underline">Use this device's ({browserTz.replaceAll("_", " ")})</button>}
      </div>
      <p className="mt-2 text-[13px] text-muted">Used for days, dates and chart ranges. Readings keep the moment they were taken.</p>
    </div>
  );
}

// ---------- skeletons ----------
export function SkeletonRows({ n = 3 }: { n?: number }) {
  return (
    <div className="card divide-y divide-border" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4"><div className="skeleton size-5" /><div className="flex-1 space-y-2"><div className="skeleton h-4 w-1/2" /><div className="skeleton h-3 w-1/3" /></div><div className="skeleton h-6 w-20" /></div>
      ))}
    </div>
  );
}
