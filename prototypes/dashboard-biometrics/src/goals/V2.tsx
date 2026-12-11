// PROTOTYPE, throwaway. Goals/Settings variant 2: "Separate pages".
// /goals = list with Active | Past tabs; /goals/new and /goals/:id/edit are full pages; /goals/:id is a detail page
// with stat tiles, 3M-default chart, history; Close uses a modal confirm.
// Shell patterns: delayed centred spinner while loading; whole-page error state; every mutation outcome is a toast
// (top-right, under the top bar; errors stay until dismissed and offer Retry). Settings = explicit Save / Discard bar.
import { ChevronLeft, ChevronRight, Flag, Loader2, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { fmtDate, type Goal, type Prefs, setPrefs, useStore } from "../data";
import { cx, Sparkline, VLink } from "../shared";
import { CloseGoalForm, dismissToast, errorText, GoalChart, GoalChartSummary, GoalForm, type GoalRange, GoalRangePicker, LoadError, pushToast, TimeZoneField, toneIcon, toneText, UnitSystemField, useGoalView, useLoad, useToasts } from "./common";

export function Toaster2() {
  const ts = useToasts();
  return (
    <div role="status" aria-live="polite" className="fixed top-20 right-4 z-[80] flex w-96 flex-col gap-2">
      {ts.map((t) => (
        <div key={t.id} className={cx("flex items-start gap-3 rounded-xl border-l-4 bg-surface px-4 py-3 text-sm shadow-lg", { success: "border-success", error: "border-error", info: "border-info", warning: "border-warning" }[t.tone])}>
          <span className={toneText[t.tone]}>{toneIcon(t.tone)}</span>
          <span className="flex-1">{t.text}</span>
          {t.action && <button onClick={() => { t.action!.run(); dismissToast(t.id); }} className="font-semibold text-primary">{t.action.label}</button>}
          <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-muted">✕</button>
        </div>
      ))}
    </div>
  );
}
const toastErr = (e: unknown) => { pushToast({ tone: "error", text: errorText(e) }); return true; };

function Loading({ state, retry, children }: { state: "loading" | "error" | "ready"; retry: () => void; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShow(true), 300); return () => clearTimeout(t); }, []);
  if (state === "loading") return show ? <div className="grid h-80 place-items-center" aria-busy="true"><Loader2 className="size-8 animate-spin text-primary" aria-label="Loading" /></div> : null;
  if (state === "error") return <LoadError retry={retry} />;
  return <>{children}</>;
}

export function Goals2() {
  const { id, action } = useParams();
  if (id === "new") return <NewPage />;
  if (id && action === "edit") return <EditPage id={id} />;
  if (id) return <DetailPage id={id} />;
  return <ListPage />;
}

function ListPage() {
  const { allGoals } = useStore();
  const { state, retry } = useLoad("goals");
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") === "past" ? "past" : "active";
  const active = allGoals.filter((g) => g.status === "active");
  const past = allGoals.filter((g) => g.status === "closed").sort((a, b) => b.closedAt! - a.closedAt!);
  const setTab = (t: string) => { const n = new URLSearchParams(sp); n.set("tab", t); setSp(n, { replace: true }); };
  return (
    <div className="max-w-3xl px-8 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Goals</h1>
        <VLink to="/goals/new" className="btn-primary"><Plus className="size-5" />New goal</VLink>
      </div>
      <div role="tablist" className="mb-4 flex gap-6 border-b border-border">
        {(["active", "past"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("-mb-px border-b-2 pb-2 font-semibold", tab === t ? "border-primary text-text" : "border-transparent text-muted")}>
            {t === "active" ? `Active (${active.length})` : `Past (${past.length})`}
          </button>
        ))}
      </div>
      <Loading state={state} retry={retry}>
        {tab === "active" ? (
          active.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
              <Flag className="size-8 text-muted" /><p className="font-heading text-lg font-bold">No active goals</p>
              <VLink to="/goals/new" className="btn-primary"><Plus className="size-5" />New goal</VLink>
            </div>
          ) : <ul className="space-y-3">{active.map((g) => <ActiveRow key={g.id} g={g} />)}</ul>
        ) : past.length === 0 ? <p className="card px-5 py-4 text-sm text-muted">No past goals. Goals you close show up here.</p> : (
          <table className="card w-full text-left text-sm">
            <thead className="text-[13px] text-muted"><tr><th className="px-5 py-3">Measure</th><th className="py-3">Target</th><th className="py-3">Period</th><th className="py-3">Outcome</th><th /></tr></thead>
            <tbody className="divide-y divide-border">{past.map((g) => <PastRow key={g.id} g={g} />)}</tbody>
          </table>
        )}
      </Loading>
    </div>
  );
}

function ActiveRow({ g }: { g: Goal }) {
  const v = useGoalView(g);
  const { readings } = useStore();
  return (
    <li>
      <VLink to={`/goals/${g.id}`} className="card flex items-center gap-5 p-5 hover:border-primary">
        <div className="flex-1">
          <p className="text-[13px] font-semibold tracking-wide text-muted uppercase">{v.name}</p>
          <p className="font-heading text-xl font-bold">{v.unavailable ? "Unavailable" : v.target}</p>
          <p className="text-sm text-muted">{v.unavailable ? "Its module isn't installed; kept read-only" : v.deadline}</p>
        </div>
        {v.m && <Sparkline readings={readings(v.m.id).filter((r) => r.takenAt >= g.createdAt)} width={140} height={40} />}
        {!v.unavailable && (
          <div className="tabular w-32 text-right">
            <p className="text-lg font-semibold">{v.current}</p>
            <p className={cx("text-sm", v.met ? "font-semibold text-success" : "text-muted")}>{v.remaining}</p>
          </div>
        )}
        <ChevronRight className="size-5 text-muted" />
      </VLink>
    </li>
  );
}
function PastRow({ g }: { g: Goal }) {
  const v = useGoalView(g);
  const { tz } = useStore();
  const nav = useNavigate();
  return (
    <tr className="cursor-pointer hover:bg-bg" onClick={() => nav(`/goals/${g.id}${location.search.replace(/&?tab=past/, "")}`)}>
      <td className="px-5 py-3 font-semibold">{v.name}</td>
      <td className="tabular py-3">{v.unavailable ? "—" : v.targetShort}</td>
      <td className="py-3 text-muted">{fmtDate(g.createdAt, tz, { month: "short", year: "numeric" })} – {fmtDate(g.closedAt!, tz, { month: "short", year: "numeric" })}</td>
      <td className="py-3">{v.unavailable ? "Unavailable" : v.firstMetText ?? "Not met before closing"}</td>
      <td className="pr-4"><ChevronRight className="size-4 text-muted" /></td>
    </tr>
  );
}

function Back({ to, label }: { to: string; label: string }) {
  return <VLink to={to} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"><ChevronLeft className="size-4" />{label}</VLink>;
}

function NewPage() {
  const nav = useNavigate();
  return (
    <div className="max-w-3xl px-8 py-8">
      <Back to="/goals" label="Goals" />
      <h1 className="mb-6 text-3xl font-bold">New goal</h1>
      <div className="card p-6">
        <GoalForm onError={toastErr} onDone={(g, s) => { pushToast({ tone: "success", text: s }); nav(`/goals/${g!.id}${location.search}`); }} onCancel={() => nav(`/goals${location.search}`)} />
      </div>
    </div>
  );
}
function EditPage({ id }: { id: string }) {
  const { allGoals } = useStore();
  const nav = useNavigate();
  const g = allGoals.find((x) => x.id === id);
  const v = g && useGoalView(g);
  if (!g || !v) return <div className="p-8">Not found</div>;
  return (
    <div className="max-w-3xl px-8 py-8">
      <Back to={`/goals/${id}`} label={`${v.name} goal`} />
      <h1 className="mb-6 text-3xl font-bold">Edit {v.name.toLowerCase()} goal</h1>
      <div className="card p-6"><GoalForm goal={g} onError={toastErr} onDone={(_, s) => { pushToast({ tone: "success", text: s }); nav(`/goals/${id}${location.search}`); }} onCancel={() => nav(`/goals/${id}${location.search}`)} /></div>
    </div>
  );
}

function DetailPage({ id }: { id: string }) {
  const { allGoals, tz } = useStore();
  const { state, retry } = useLoad(`goal-${id}`);
  const g = allGoals.find((x) => x.id === id);
  const [range, setRange] = useState<GoalRange>("3m");
  const dlg = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  if (!g) return <div className="max-w-3xl px-8 py-8"><Back to="/goals" label="Goals" /><LoadError retry={retry} /></div>;
  const v = useGoalView(g);
  const closed = g.status === "closed";
  return (
    <div className="max-w-5xl px-8 py-8">
      <Back to={closed ? "/goals?tab=past" : "/goals"} label="Goals" />
      <Loading state={state} retry={retry}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold tracking-wide text-muted uppercase">{v.name} goal · {closed ? "Closed" : "Active"}</p>
            <h1 className="font-heading text-4xl font-bold">{v.unavailable ? "Unavailable" : v.target}</h1>
          </div>
          {!closed && !v.unavailable && (
            <div className="flex gap-2">
              <VLink to={`/goals/${id}/edit`} className="btn-secondary">Edit</VLink>
              <button onClick={() => { setConfirming(true); dlg.current?.showModal(); }} className="btn-secondary">Close goal</button>
            </div>
          )}
        </div>
        {v.unavailable ? (
          <p className="card px-5 py-4 text-sm text-muted">The module that provided {v.name} isn't installed. The goal is kept, read-only.</p>
        ) : (
          <>
            <div className="mb-6 grid gap-3 sm:grid-cols-4">
              <Tile k="Current" v={v.current} sub={v.currentDate} />
              <Tile k={v.met ? "Status" : "To go"} v={v.met ? "Target met" : v.remaining || "—"} sub={v.firstMetText} ok={v.met} />
              <Tile k="Deadline" v={g.deadline ? fmtDate(g.deadline, tz) : "None"} sub={v.deadlinePassed ? "Passed" : undefined} />
              <Tile k={closed ? "Period" : "Started"} v={fmtDate(g.createdAt, tz)} sub={closed ? `to ${fmtDate(g.closedAt!, tz)}` : undefined} />
            </div>
            {g.closeNote && <p className="card mb-6 px-5 py-4 text-sm"><span className="font-semibold">Closing note: </span>{g.closeNote}</p>}
            <section className="card mb-6 p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Over time</h2>
                <GoalRangePicker value={range} onChange={setRange} options={["1m", "3m", "1y", "all"]} />
              </div>
              <GoalChart goal={g} m={v.m} range={range} height={320} markStart />
              <GoalChartSummary goal={g} m={v.m} range={range} />
            </section>
          </>
        )}
        <section>
          <h2 className="mb-3 text-xl font-semibold">History</h2>
          <ol className="relative ml-2 space-y-4 border-l-2 border-border pl-6 text-sm">
            {g.closedAt && <li><p className="font-semibold">Closed</p><p className="text-muted">{fmtDate(g.closedAt, tz)}</p></li>}
            {[...g.history].reverse().map((h, i) => <li key={i}><p className="font-semibold">{h.field === "target" ? "Target" : "Deadline"}: {h.from} → {h.to}</p><p className="text-muted">{fmtDate(h.at, tz)}</p></li>)}
            <li><p className="font-semibold">Created</p><p className="text-muted">{fmtDate(g.createdAt, tz)}</p></li>
          </ol>
        </section>
      </Loading>
      <dialog ref={dlg} onClose={() => setConfirming(false)} className="m-auto w-[28rem] rounded-2xl p-0 backdrop:bg-text/40">
        {confirming && <CloseGoalForm goal={g} onError={toastErr} onCancel={() => dlg.current?.close()} onDone={(s) => { dlg.current?.close(); pushToast({ tone: "success", text: s }); }} />}
      </dialog>
    </div>
  );
}
function Tile({ k, v, sub, ok }: { k: string; v: string; sub?: string; ok?: boolean }) {
  return (
    <div className="card p-4">
      <p className="text-[13px] font-semibold text-muted">{k}</p>
      <p className={cx("tabular flex items-center gap-1 text-xl font-bold", ok && "text-success")}>{ok && toneIcon("success")}{v}</p>
      {sub && <p className="text-[13px] text-muted">{sub}</p>}
    </div>
  );
}

export function Settings2() {
  const { prefs } = useStore();
  const { state, retry } = useLoad("settings");
  const [draft, setDraft] = useState<Prefs>(prefs);
  const [saving, setSaving] = useState(false);
  useEffect(() => setDraft(prefs), [prefs.unitSystem, prefs.timeZone]);
  const dirty = draft.unitSystem !== prefs.unitSystem || draft.timeZone !== prefs.timeZone;
  async function save() {
    setSaving(true);
    try { await setPrefs(draft); pushToast({ tone: "success", text: "Settings saved" }); }
    catch (e) { pushToast({ tone: "error", text: errorText(e), action: { label: "Retry", run: save } }); }
    finally { setSaving(false); }
  }
  return (
    <div className="max-w-3xl px-8 py-8">
      <h1 className="mb-6 text-3xl font-bold">Settings</h1>
      <Loading state={state} retry={retry}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="card divide-y divide-border">
          <div className="p-6"><UnitSystemField value={draft.unitSystem} onChange={(unitSystem) => setDraft({ ...draft, unitSystem })} /></div>
          <div className="p-6"><TimeZoneField value={draft.timeZone} onChange={(timeZone) => setDraft({ ...draft, timeZone })} /></div>
          <div className={cx("flex items-center justify-end gap-3 rounded-b-2xl p-4", dirty ? "bg-warning-subtle" : "bg-bg")}>
            {dirty && <span className="mr-auto text-sm">Unsaved changes</span>}
            <button type="button" disabled={!dirty || saving} onClick={() => setDraft(prefs)} className="btn-secondary disabled:opacity-60">Discard</button>
            <button type="submit" disabled={!dirty || saving} className="btn-primary">{saving && <Loader2 className="size-5 animate-spin" />}{saving ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </Loading>
    </div>
  );
}
