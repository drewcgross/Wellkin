// PROTOTYPE, throwaway. Goals/Settings variant 1: "Master-detail, in place".
// Goals mirrors Biometrics: goal list on the left (Active / Past), detail on the right with inline edit + close.
// Shell patterns: skeletons while loading; errors shown where they happened; toast (bottom-left) only when the
// thing you acted on moves away (create, close); otherwise inline "Saved". Settings autosave per field.
import { Check, Flag, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { type Goal, useStore, setPrefs, fmtDate } from "../data";
import { cx, VLink } from "../shared";
import { Alert, CloseGoalForm, dismissToast, errorText, GoalChart, GoalChartSummary, GoalForm, type GoalRange, GoalRangePicker, LoadError, pushToast, SkeletonRows, TimeZoneField, toneIcon, toneText, UnitSystemField, useGoalView, useLoad, useToasts } from "./common";

export function Toaster1() {
  const ts = useToasts();
  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 left-24 z-[80] flex w-96 flex-col gap-2">
      {ts.map((t) => (
        <div key={t.id} className="flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm shadow-lg">
          <span className={toneText[t.tone]}>{toneIcon(t.tone)}</span>
          <span className="flex-1">{t.text}</span>
          {t.action && <button onClick={() => { t.action!.run(); dismissToast(t.id); }} className="font-semibold text-primary">{t.action.label}</button>}
          <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-muted">✕</button>
        </div>
      ))}
    </div>
  );
}

function useV(search = location.search) {
  const nav = useNavigate();
  return (to: string) => nav(`${to}${search}`);
}

export function Goals1() {
  const { id } = useParams();
  const { allGoals } = useStore();
  const { state, retry } = useLoad("goals");
  const go = useV();
  const active = allGoals.filter((g) => g.status === "active");
  const past = allGoals.filter((g) => g.status === "closed").sort((a, b) => b.closedAt! - a.closedAt!);
  const isNew = id === "new";
  const sel = isNew ? undefined : (allGoals.find((g) => g.id === id) ?? active[0] ?? past[0]);
  const [pastLimit, setPastLimit] = useState(5);

  return (
    <div className="grid max-w-[1440px] gap-6 px-8 py-8 md:grid-cols-[280px_1fr]">
      <nav aria-label="Goals">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Goals</h1>
          <VLink to="/goals/new" className="btn-secondary h-10 px-3 text-sm"><Plus className="size-4" />New goal</VLink>
        </div>
        {state === "loading" ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16" />)}</div>
        ) : state === "error" ? null : (
          <>
            <h2 className="mt-4 mb-1 px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">Active</h2>
            {active.length === 0 ? <p className="px-4 py-2 text-sm text-muted">None</p> : <ul className="space-y-1">{active.map((g) => <Entry key={g.id} g={g} selected={sel?.id === g.id} />)}</ul>}
            <h2 className="mt-6 mb-1 px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">Past</h2>
            {past.length === 0 ? <p className="px-4 py-2 text-sm text-muted">None</p> : (
              <>
                <ul className="space-y-1">{past.slice(0, pastLimit).map((g) => <Entry key={g.id} g={g} selected={sel?.id === g.id} />)}</ul>
                {past.length > pastLimit && <button onClick={() => setPastLimit(pastLimit + 10)} className="mt-2 px-4 text-sm font-semibold text-primary">Show earlier</button>}
              </>
            )}
          </>
        )}
      </nav>

      <div className="min-w-0 space-y-6">
        {state === "loading" ? (
          <><div className="skeleton h-48" /><div className="skeleton h-80" /></>
        ) : state === "error" ? (
          <LoadError retry={retry} />
        ) : isNew ? (
          <section className="card p-6">
            <h2 className="mb-4 text-xl font-semibold">New goal</h2>
            <GoalForm onDone={(g, s) => { pushToast({ tone: "success", text: s }); go(`/goals/${g!.id}`); }} onCancel={() => go("/goals")} />
          </section>
        ) : sel ? (
          <Detail key={sel.id} g={sel} />
        ) : (
          <section className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <Flag className="size-8 text-muted" />
            <p className="font-heading text-lg font-bold">No goals yet</p>
            <p className="max-w-sm text-sm text-muted">Pick a measure and a value to aim for. Wellkin shows where you stand; it won't nag.</p>
            <VLink to="/goals/new" className="btn-primary"><Plus className="size-5" />New goal</VLink>
          </section>
        )}
      </div>
    </div>
  );
}

function Entry({ g, selected }: { g: Goal; selected: boolean }) {
  const v = useGoalView(g);
  return (
    <li>
      <VLink to={`/goals/${g.id}`} aria-current={selected ? "page" : undefined} className={cx("block rounded-xl border-l-[3px] px-4 py-3", selected ? "border-primary bg-mint/50" : "border-transparent hover:bg-surface")}>
        <div className="font-semibold">{v.name}</div>
        <div className="tabular text-sm text-muted">
          {v.unavailable ? "Unavailable" : g.status === "closed" ? `${v.targetShort} · ${v.closed}` : `${v.targetShort} · ${v.remaining || v.current}`}
        </div>
      </VLink>
    </li>
  );
}

function Detail({ g }: { g: Goal }) {
  const v = useGoalView(g);
  const { tz } = useStore();
  const go = useV();
  const [mode, setMode] = useState<"view" | "edit" | "close">("view");
  const [range, setRange] = useState<GoalRange>("goal");
  const [saved, setSaved] = useState(false);
  const closed = g.status === "closed";
  return (
    <>
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[13px] font-semibold tracking-wide text-muted uppercase">{v.name} goal</h2>
            <p className="tabular font-heading text-4xl font-bold">{v.unavailable ? "Unavailable" : v.target}</p>
            <p className="mt-1 text-sm text-muted">{v.unavailable ? "The module that provided this measure isn't installed. The goal is kept, read-only." : closed ? `${v.started} · ${v.closed}` : v.started}</p>
          </div>
          {!closed && !v.unavailable && mode === "view" && (
            <div className="flex gap-2">
              {saved && <span role="status" className="flex items-center gap-1 text-sm text-success"><Check className="size-4" />Saved</span>}
              <button onClick={() => { setMode("edit"); setSaved(false); }} className="btn-secondary">Edit</button>
              <button onClick={() => setMode("close")} className="btn-secondary">Close goal</button>
            </div>
          )}
        </div>
        {!v.unavailable && (
          <dl className="mt-6 grid gap-4 border-t border-border pt-4 sm:grid-cols-4">
            <Fact k="Current" v={v.current} sub={v.currentDate} />
            <Fact k={v.met ? "Status" : "Remaining"} v={v.met ? "Target met" : v.remaining || "—"} sub={v.firstMetText} tone={v.met ? "success" : undefined} />
            <Fact k="Deadline" v={g.deadline ? fmtDate(g.deadline, tz) : "None"} sub={v.deadlinePassed ? "Passed" : undefined} />
            <Fact k={closed ? "Closed" : "Started"} v={fmtDate(closed ? g.closedAt! : g.createdAt, tz)} />
          </dl>
        )}
        {closed && g.closeNote && <p className="mt-4 rounded-xl bg-bg px-4 py-3 text-sm"><span className="font-semibold">Note: </span>{g.closeNote}</p>}
        {mode === "edit" && <div className="mt-6 border-t border-border pt-6" onKeyDown={(e) => e.key === "Escape" && setMode("view")}><GoalForm goal={g} onDone={() => { setMode("view"); setSaved(true); }} onCancel={() => setMode("view")} /></div>}
        {mode === "close" && <div className="mt-6"><CloseGoalForm goal={g} onDone={(s) => { pushToast({ tone: "success", text: `${s}. It's in Past goals.` }); go(`/goals/${g.id}`); setMode("view"); }} onCancel={() => setMode("view")} /></div>}
      </section>

      {v.m && (
        <section className="card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Over time</h2>
            <GoalRangePicker value={range} onChange={setRange} options={["goal", "1m", "3m", "1y", "all"]} />
          </div>
          <GoalChart goal={g} m={v.m} range={range} height={300} markStart />
          <GoalChartSummary goal={g} m={v.m} range={range} />
        </section>
      )}

      <section>
        <h2 className="mb-3 text-xl font-semibold">History</h2>
        <ul className="card divide-y divide-border text-sm">
          {g.closedAt && <li className="px-5 py-3"><span className="font-semibold">Closed</span> <span className="text-muted">· {fmtDate(g.closedAt, tz)}</span></li>}
          {[...g.history].reverse().map((h, i) => <li key={i} className="px-5 py-3"><span className="font-semibold">{h.field === "target" ? "Target" : "Deadline"} changed</span> {h.from} → {h.to} <span className="text-muted">· {fmtDate(h.at, tz)}</span></li>)}
          <li className="px-5 py-3"><span className="font-semibold">Created</span> <span className="text-muted">· {fmtDate(g.createdAt, tz)}</span></li>
        </ul>
      </section>
    </>
  );
}

function Fact({ k, v, sub, tone }: { k: string; v: string; sub?: string; tone?: "success" }) {
  return (
    <div>
      <dt className="text-[13px] font-semibold text-muted">{k}</dt>
      <dd className={cx("tabular text-lg font-semibold", tone === "success" && "flex items-center gap-1 text-success")}>{tone === "success" && toneIcon("success", "size-5")}{v}</dd>
      {sub && <dd className="text-[13px] text-muted">{sub}</dd>}
    </div>
  );
}

export function Settings1() {
  const { prefs } = useStore();
  const { state, retry } = useLoad("settings");
  const [st, setSt] = useState<Record<string, "saving" | "saved" | undefined>>({});
  const [err, setErr] = useState<string>();
  async function save(key: "unitSystem" | "timeZone", value: string) {
    setErr(undefined);
    setSt({ ...st, [key]: "saving" });
    try {
      await setPrefs({ [key]: value });
      setSt({ ...st, [key]: "saved" });
      setTimeout(() => setSt((s) => ({ ...s, [key]: undefined })), 2000);
    } catch (e) {
      setSt({ ...st, [key]: undefined });
      setErr(errorText(e));
    }
  }
  const badge = (k: string) => st[k] === "saving" ? <span className="flex items-center gap-1 text-[13px] text-muted"><Loader2 className="size-4 animate-spin" />Saving…</span> : st[k] === "saved" ? <span role="status" className="flex items-center gap-1 text-[13px] text-success"><Check className="size-4" />Saved</span> : null;
  return (
    <div className="max-w-3xl px-8 py-8">
      <h1 className="mb-1 text-3xl font-bold">Settings</h1>
      <p className="mb-8 text-muted">Changes save as you make them.</p>
      {state === "loading" ? <SkeletonRows n={2} /> : state === "error" ? <LoadError retry={retry} /> : (
        <div className="space-y-4">
          {err && <Alert tone="error">{err} Your previous setting is still in place.</Alert>}
          <section className="card relative p-6"><div className="absolute top-6 right-6">{badge("unitSystem")}</div><UnitSystemField value={prefs.unitSystem} disabled={st.unitSystem === "saving"} onChange={(v) => save("unitSystem", v)} /></section>
          <section className="card relative p-6"><div className="absolute top-6 right-6">{badge("timeZone")}</div><TimeZoneField value={prefs.timeZone} disabled={st.timeZone === "saving"} onChange={(v) => save("timeZone", v)} /></section>
        </div>
      )}
    </div>
  );
}
