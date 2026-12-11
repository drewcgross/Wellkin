// PROTOTYPE, throwaway. Goals/Settings variant 3: "Board by measure".
// /goals = one card per measure (the one-active-goal-per-metric rule made visible). Each card shows its active goal or
// a "Set a goal" button (inline form), expands to chart + edit/close, and holds its own Past goals disclosure.
// Chart default: from goal start, x-axis runs out to the deadline. /goals/:id opens that measure's card.
// Shell patterns: no floating toasts: outcomes appear in a status banner at the top of the content; a thin progress
// bar under the top bar while loading (content kept); load errors are a banner with Retry. Settings = two-pane,
// save on change with Undo in the banner.
import { ChevronDown, Flag, Plus, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { fmt, fmtDate, type Goal, MEASURES, type Prefs, setPrefs, useStore } from "../data";
import { cx } from "../shared";
import { CloseGoalForm, dismissToast, errorText, GoalChart, GoalChartSummary, GoalForm, type GoalRange, GoalRangePicker, pushToast, TimeZoneField, toneBg, toneIcon, toneText, UnitSystemField, useGoalView, useLoad, useToasts } from "./common";

export function ProgressBar3({ on }: { on: boolean }) {
  return on ? <div className="fixed top-16 right-0 left-0 z-[70] h-0.5 overflow-hidden bg-mint" aria-hidden="true"><div className="h-full w-1/3 bg-primary" style={{ animation: "wk-bar 1s linear infinite" }} /></div> : null;
}
function Banner() {
  const ts = useToasts();
  return (
    <div role="status" aria-live="polite" className="mb-4 space-y-2 empty:mb-0">
      {ts.slice(-2).map((t) => (
        <div key={t.id} className={cx("flex items-center gap-3 rounded-xl px-4 py-3 text-sm", toneBg[t.tone])}>
          <span className={toneText[t.tone]}>{toneIcon(t.tone)}</span>
          <span className="flex-1">{t.text}</span>
          {t.action && <button onClick={() => { t.action!.run(); dismissToast(t.id); }} className="font-semibold text-primary underline">{t.action.label}</button>}
          <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-muted">✕</button>
        </div>
      ))}
    </div>
  );
}
const bannerErr = (e: unknown) => { pushToast({ tone: "error", text: errorText(e) }); return true; };

export function Goals3() {
  const { id } = useParams();
  const { allGoals } = useStore();
  const { state, retry } = useLoad("goals");
  const focus = allGoals.find((g) => g.id === id);
  const focusMetric = focus?.measureId;
  const extra = [...new Set(allGoals.filter((g) => !MEASURES.some((m) => m.id === g.measureId)).map((g) => g.measureId))];
  const first = useRef(true);
  if (state === "ready") first.current = false;
  return (
    <div className="max-w-3xl px-8 py-8">
      <ProgressBar3 on={state === "loading"} />
      <h1 className="mb-1 text-3xl font-bold">Goals</h1>
      <p className="mb-6 text-muted">One goal per measure at a time. Wellkin shows where you stand, nothing more.</p>
      <Banner />
      {state === "error" && (
        <div role="alert" className="mb-4 flex items-center gap-3 rounded-xl bg-error-subtle px-4 py-3 text-sm">
          <span className="text-error">{toneIcon("error")}</span><span className="flex-1">Couldn't load goals. This part of Wellkin is unavailable right now. Your data is safe.</span>
          <button onClick={retry} className="flex items-center gap-1 font-semibold text-primary"><RefreshCw className="size-4" />Retry</button>
        </div>
      )}
      {first.current && state !== "error" ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div>
      ) : state === "error" && first.current ? null : (
        <div className={cx("space-y-4", state === "loading" && "opacity-60")}>
          {MEASURES.map((m) => <MetricCard key={m.id} metric={m.id} open={focusMetric === m.id} focusId={id} />)}
          {extra.map((x) => <MetricCard key={x} metric={x} open={focusMetric === x} focusId={id} />)}
        </div>
      )}
    </div>
  );
}

function MetricCard({ metric, open: initOpen, focusId }: { metric: string; open: boolean; focusId?: string }) {
  const { allGoals, latest, sys, tz } = useStore();
  const m = MEASURES.find((x) => x.id === metric);
  const goals = allGoals.filter((g) => g.measureId === metric);
  const active = goals.find((g) => g.status === "active");
  const past = goals.filter((g) => g.status === "closed").sort((a, b) => b.closedAt! - a.closedAt!);
  const [open, setOpen] = useState(initOpen);
  const [creating, setCreating] = useState(false);
  const [showPast, setShowPast] = useState(!!focusId && past.some((p) => p.id === focusId));
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (initOpen) ref.current?.scrollIntoView({ block: "start" }); }, [initOpen]);
  const l = m && latest(m.id);
  const name = m?.name ?? goals[0]?.metricName ?? metric;
  return (
    <section ref={ref} className="card overflow-hidden" aria-labelledby={`h-${metric}`}>
      <div className="flex items-center gap-4 border-b border-border bg-bg/60 px-5 py-3">
        <h2 id={`h-${metric}`} className="flex-1 text-lg font-bold">{name}</h2>
        <span className="tabular text-sm text-muted">{!m ? "Unavailable" : l ? `Latest ${fmt(m, sys, l.value)} · ${fmtDate(l.takenAt, tz, { day: "numeric", month: "short" })}` : "No readings yet"}</span>
      </div>
      <div className="p-5">
        {active ? (
          <ActiveGoal g={active} open={open} setOpen={setOpen} />
        ) : creating ? (
          <GoalForm presetMetric={metric} compact onError={bannerErr} onDone={(_, s) => { setCreating(false); setOpen(true); pushToast({ tone: "success", text: s }); }} onCancel={() => setCreating(false)} />
        ) : (
          <div className="flex items-center gap-4">
            <Flag className="size-5 text-muted" />
            <p className="flex-1 text-sm text-muted">No active goal</p>
            {m && <button onClick={() => setCreating(true)} className="btn-secondary"><Plus className="size-4" />Set a goal</button>}
          </div>
        )}
      </div>
      {past.length > 0 && (
        <div className="border-t border-border">
          <button onClick={() => setShowPast(!showPast)} aria-expanded={showPast} className="flex w-full items-center gap-2 px-5 py-3 text-sm font-semibold text-muted hover:text-text">
            <ChevronDown className={cx("size-4 transition-transform", showPast && "rotate-180")} />Past goals ({past.length})
          </button>
          {showPast && <ul className="divide-y divide-border border-t border-border">{past.map((g) => <PastGoal key={g.id} g={g} hl={g.id === focusId} />)}</ul>}
        </div>
      )}
    </section>
  );
}

function ActiveGoal({ g, open, setOpen }: { g: Goal; open: boolean; setOpen: (o: boolean) => void }) {
  const v = useGoalView(g);
  const [mode, setMode] = useState<"view" | "edit" | "close">("view");
  const [range, setRange] = useState<GoalRange>("goal");
  if (v.unavailable) return <p className="text-sm text-muted">Goal {g.direction === "<=" ? "at or below" : "at or above"} {g.target} · {v.name}'s module isn't installed, so this goal is read-only.</p>;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <div className="min-w-48 flex-1">
          <p className="font-heading text-2xl font-bold">{v.target}</p>
          <p className="text-sm text-muted">{v.deadline} · {v.started}</p>
        </div>
        <div className="tabular text-right">
          <p className="text-lg font-semibold">{v.current}</p>
          <p className={cx("flex items-center justify-end gap-1 text-sm", v.met ? "font-semibold text-success" : "text-muted")}>{v.met && toneIcon("success", "size-4")}{v.remaining}</p>
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn-secondary h-10 px-3 text-sm">{open ? "Less" : "Details"}<ChevronDown className={cx("size-4", open && "rotate-180")} /></button>
      </div>
      {open && (
        <div className="mt-5 space-y-4">
          <div className="flex justify-end"><GoalRangePicker value={range} onChange={setRange} options={["goal", "3m", "1y", "all"]} /></div>
          <GoalChart goal={g} m={v.m} range={range} height={260} extendToDeadline={range === "goal"} />
          <GoalChartSummary goal={g} m={v.m} range={range} />
          {v.firstMetText && <p className="text-sm">{v.firstMetText}</p>}
          {g.history.length > 0 && <p className="text-[13px] text-muted">Edited: {g.history.map((h) => `${h.field} ${h.from} → ${h.to} (${new Date(h.at).toLocaleDateString()})`).join("; ")}</p>}
          {mode === "view" && (
            <div className="flex gap-2 border-t border-border pt-4">
              <button onClick={() => setMode("edit")} className="btn-secondary">Edit goal</button>
              <button onClick={() => setMode("close")} className="btn-secondary">Close goal</button>
            </div>
          )}
          {mode === "edit" && <div className="border-t border-border pt-4" onKeyDown={(e) => e.key === "Escape" && setMode("view")}><GoalForm goal={g} onError={bannerErr} onDone={(_, s) => { setMode("view"); pushToast({ tone: "success", text: s }); }} onCancel={() => setMode("view")} /></div>}
          {mode === "close" && <CloseGoalForm goal={g} onError={bannerErr} onDone={(s) => pushToast({ tone: "success", text: `${s}. It's under Past goals.` })} onCancel={() => setMode("view")} />}
        </div>
      )}
    </div>
  );
}

function PastGoal({ g, hl }: { g: Goal; hl: boolean }) {
  const v = useGoalView(g);
  const { tz } = useStore();
  return (
    <li className={cx("px-5 py-3 text-sm", hl && "bg-mint/30")}>
      <div className="flex justify-between gap-4">
        <span className="font-semibold">{v.unavailable ? "—" : v.target}</span>
        <span className="text-muted">{fmtDate(g.createdAt, tz)} – {fmtDate(g.closedAt!, tz)}</span>
      </div>
      <p className="text-muted">{v.unavailable ? "" : v.firstMetText ?? "Not met before closing"}{g.closeNote ? ` · “${g.closeNote}”` : ""}</p>
    </li>
  );
}

export function Settings3() {
  const { prefs } = useStore();
  const { state, retry } = useLoad("settings");
  const [section, setSection] = useState<"units" | "tz">("units");
  async function save(p: Partial<Prefs>, prev: Partial<Prefs>, label: string) {
    try {
      await setPrefs(p);
      pushToast({ tone: "success", text: label, action: { label: "Undo", run: () => void setPrefs(prev) } }, 8000);
    } catch (e) {
      pushToast({ tone: "error", text: errorText(e) });
    }
  }
  return (
    <div className="max-w-[1440px] px-8 py-8">
      <ProgressBar3 on={state === "loading"} />
      <h1 className="mb-6 text-3xl font-bold">Settings</h1>
      <div className="max-w-3xl"><Banner /></div>
      {state === "error" && <div role="alert" className="mb-4 flex max-w-3xl items-center gap-3 rounded-xl bg-error-subtle px-4 py-3 text-sm"><span className="text-error">{toneIcon("error")}</span><span className="flex-1">Couldn't load settings.</span><button onClick={retry} className="font-semibold text-primary">Retry</button></div>}
      <div className="grid max-w-4xl gap-6 md:grid-cols-[200px_1fr]">
        <nav aria-label="Settings sections">
          <ul className="space-y-1">
            {([["units", "Units"], ["tz", "Time zone"]] as const).map(([k, label]) => (
              <li key={k}><button onClick={() => setSection(k)} aria-current={section === k ? "page" : undefined} className={cx("w-full rounded-xl border-l-[3px] px-4 py-3 text-left font-semibold", section === k ? "border-primary bg-mint/50" : "border-transparent text-muted hover:bg-surface")}>{label}</button></li>
            ))}
          </ul>
        </nav>
        <section className={cx("card p-6", state !== "ready" && "pointer-events-none opacity-60")}>
          {section === "units"
            ? <UnitSystemField value={prefs.unitSystem} onChange={(v) => save({ unitSystem: v }, { unitSystem: prefs.unitSystem }, `Units set to ${v}`)} />
            : <TimeZoneField value={prefs.timeZone} onChange={(v) => save({ timeZone: v }, { timeZone: prefs.timeZone }, `Time zone set to ${v.replaceAll("_", " ")}`)} />}
        </section>
      </div>
    </div>
  );
}
