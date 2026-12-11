// PROTOTYPE, throwaway. Variant A: "Sidebar workspace".
// Persistent evergreen sidebar; dashboard = card grid (one card per measure + Goals card);
// measure page = chart + always-visible entry panel side by side, readings table below.
import { Activity, Flag, LayoutDashboard, Pencil, Ruler, Scale, Settings, Sprout, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useParams } from "react-router";
import { MEASURES, type MeasureId, type Reading, deleteReading, fmt, fmtDate, measureById, useStore } from "../data";
import { ChartSummary, cx, EntryForm, Empty, goalFacts, inRange, RangePicker, type RangeKey, ReadingChart, Sparkline, useReadingsLabel, VLink } from "../shared";

const ICON: Record<MeasureId, typeof Scale> = { weight: Scale, "body-fat": Activity, waist: Ruler };

export function VariantA() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 px-8 py-8 pb-24">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/biometrics" element={<Navigate to={`/biometrics/weight${useLocation().search}`} replace />} />
          <Route path="/biometrics/:measure" element={<MeasurePage />} />
          <Route path="*" element={<Placeholder />} />
        </Routes>
      </main>
    </div>
  );
}

function Sidebar() {
  const { search } = useLocation();
  const { persona } = useStore();
  const item = (to: string, label: string, Icon: typeof Scale, end = false) => (
    <NavLink
      to={`${to}${search}`}
      end={end}
      className={({ isActive }) => cx("flex h-11 items-center gap-3 rounded-xl px-3 font-medium", isActive ? "bg-white/12 text-white" : "text-white/75 hover:bg-white/6 hover:text-white")}
    >
      {({ isActive }) => (
        <>
          <Icon className="size-5" strokeWidth={1.75} />
          {label}
          {isActive && <span className="ml-auto size-1.5 rounded-full bg-mint" />}
        </>
      )}
    </NavLink>
  );
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-evergreen px-4 py-6 text-white">
      <div className="mb-8 flex items-center gap-2 px-3">
        <Sprout className="size-6 text-mint" />
        <span className="font-heading text-2xl font-extrabold tracking-tight">wellkin</span>
      </div>
      <nav className="space-y-1" aria-label="Main">
        {item("/", "Dashboard", LayoutDashboard, true)}
        <p className="px-3 pt-5 pb-1 text-[12px] font-semibold tracking-wide text-white/50 uppercase">Modules</p>
        {item("/biometrics", "Biometrics", Scale)}
        {item("/goals", "Goals", Flag)}
      </nav>
      <div className="mt-auto space-y-1">
        {item("/settings", "Settings", Settings)}
        <div className="px-3 pt-3 text-sm text-white/60">{persona.displayName}</div>
      </div>
    </aside>
  );
}

export function Dashboard() {
  const { readings, latest, sys, tz, goals, persona } = useStore();
  const any = readings().length > 0;
  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted">{fmtDate(Date.now(), tz, { weekday: "long", day: "numeric", month: "long" })}</p>
      </header>
      {!any && (
        <div className="mb-6">
          <Empty icon={<Sprout className="size-8" />} title={`Welcome to Wellkin, ${persona.displayName}`}>
            Log your first reading to start seeing your data here. <VLink to="/biometrics/weight" className="font-semibold text-primary underline">Log weight</VLink>
          </Empty>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {MEASURES.map((m) => {
          const l = latest(m.id);
          const Icon = ICON[m.id];
          return (
            <section key={m.id} className="card flex flex-col p-5">
              <div className="mb-3 flex items-center gap-2 text-muted">
                <Icon className="size-4" />
                <h2 className="text-[13px] font-semibold tracking-wide uppercase">{m.name}</h2>
              </div>
              {l ? (
                <>
                  <p className="tabular font-heading text-4xl font-bold">{fmt(m, sys, l.value)}</p>
                  <p className="text-sm text-muted">Latest, {fmtDate(l.takenAt, tz)}</p>
                  <div className="mt-4">
                    <Sparkline readings={inRange(readings(m.id), "3m")} width={280} height={48} />
                    <p className="text-[12px] text-muted">Last 90 days</p>
                  </div>
                </>
              ) : (
                <p className="py-6 text-sm text-muted">No readings yet</p>
              )}
              <div className="mt-auto flex gap-2 pt-4">
                <VLink to={`/biometrics/${m.id}`} className="btn-secondary flex-1">View</VLink>
                <VLink to={`/biometrics/${m.id}`} state={{ focus: true }} className="btn-primary flex-1">Log</VLink>
              </div>
            </section>
          );
        })}
        <section className="card p-5 md:col-span-2 xl:col-span-3">
          <div className="mb-3 flex items-center gap-2 text-muted">
            <Flag className="size-4" />
            <h2 className="text-[13px] font-semibold tracking-wide uppercase">Active goals</h2>
            <span className="ml-auto text-[12px]">from the Goals module</span>
          </div>
          {goals.length === 0 ? (
            <p className="text-sm text-muted">No active goals. Goals let you set a target for a measure.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {goals.map((g) => {
                const m = measureById(g.measureId)!;
                const f = goalFacts(g, m, latest(m.id), sys, tz);
                return (
                  <li key={g.measureId} className="rounded-xl bg-bg p-4">
                    <p className="font-semibold">{m.name}: {f.target}</p>
                    <p className="tabular text-sm text-muted">Now {f.current} · {f.remaining} · {f.deadline}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function MeasurePage() {
  const { measure: mid } = useParams();
  const m = measureById(mid ?? "");
  const { readings, latest, sys, tz, goals } = useStore();
  const [range, setRange] = useState<RangeKey>("3m");
  const [editing, setEditing] = useState<Reading | undefined>();
  const focus = !!(useLocation().state as { focus?: boolean } | null)?.focus;
  if (!m) return <Placeholder />;
  const all = readings(m.id);
  const shown = inRange(all, range);
  const l = latest(m.id);
  return (
    <div className="mx-auto max-w-6xl">
      <nav className="mb-6 flex gap-1 border-b border-border" aria-label="Measures">
        {MEASURES.map((x) => (
          <VLink key={x.id} to={`/biometrics/${x.id}`} className={cx("-mb-px border-b-2 px-4 py-3 font-semibold", x.id === m.id ? "border-primary text-text" : "border-transparent text-muted hover:text-text")}>
            {x.name}
          </VLink>
        ))}
      </nav>
      <header className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">{m.name}</h1>
          <p className="text-muted">{l ? <>Latest <span className="tabular font-semibold text-text">{fmt(m, sys, l.value)}</span>, {fmtDate(l.takenAt, tz)}</> : "No readings yet"}</p>
        </div>
      </header>
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Over time</h2>
            <RangePicker value={range} onChange={setRange} />
          </div>
          <ReadingChart measure={m} readings={shown} goal={goals.find((g) => g.measureId === m.id)} />
          <ChartSummary measure={m} readings={shown} range={range} className="mt-3" />
        </section>
        <section className="card p-5" aria-label={editing ? "Edit reading" : "Log a reading"}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">{editing ? "Edit reading" : "Log a reading"}</h2>
            {editing && <button onClick={() => setEditing(undefined)} aria-label="Cancel edit" className="rounded-lg p-2 hover:bg-bg"><X className="size-5" /></button>}
          </div>
          <EntryForm key={`${m.id}-${editing?.id ?? "new"}`} measure={m} editing={editing} onDone={() => setEditing(undefined)} autoFocus={focus || !!editing} />
        </section>
      </div>
      <section className="card mt-4 overflow-hidden">
        <h2 className="px-5 pt-5 pb-3 text-xl font-semibold">Readings</h2>
        {all.length === 0 ? (
          <div className="p-5"><Empty icon={<Scale className="size-8" />} title="No readings yet">Use the form above to log your first {m.name.toLowerCase()} reading.</Empty></div>
        ) : (
          <ReadingsTable rows={all} onEdit={setEditing} />
        )}
      </section>
    </div>
  );
}

function ReadingsTable({ rows, onEdit }: { rows: Reading[]; onEdit: (r: Reading) => void }) {
  const { sys } = useStore();
  const label = useReadingsLabel();
  const [confirm, setConfirm] = useState<string>();
  const [limit, setLimit] = useState(25);
  return (
    <>
      <table className="w-full text-left text-sm">
        <thead className="border-y border-border bg-bg text-[12px] tracking-wide text-muted uppercase">
          <tr><th className="px-5 py-2 font-semibold">When</th><th className="px-5 py-2 text-right font-semibold">Value</th><th className="px-5 py-2 font-semibold">Note</th><th className="w-32" /></tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((r) => {
            const m = measureById(r.measureId)!;
            return (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 whitespace-nowrap">{label(r, rows)}</td>
                <td className="tabular px-5 py-3 text-right font-semibold">{fmt(m, sys, r.value)}</td>
                <td className="max-w-md truncate px-5 py-3 text-muted" title={r.note}>{r.note}</td>
                <td className="px-3 py-1 text-right whitespace-nowrap">
                  {confirm === r.id ? (
                    <span className="inline-flex items-center gap-2">
                      <button onClick={() => deleteReading(r.id)} className="rounded-lg bg-[var(--wk-error)] px-3 py-2 font-semibold text-white">Delete</button>
                      <button onClick={() => setConfirm(undefined)} className="px-2 py-2 text-muted">Cancel</button>
                    </span>
                  ) : (
                    <>
                      <button onClick={() => onEdit(r)} aria-label="Edit reading" className="rounded-lg p-2.5 text-muted hover:bg-bg hover:text-text"><Pencil className="size-4" /></button>
                      <button onClick={() => setConfirm(r.id)} aria-label="Delete reading" className="rounded-lg p-2.5 text-muted hover:bg-bg hover:text-text"><Trash2 className="size-4" /></button>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length > limit && (
        <div className="p-4 text-center"><button onClick={() => setLimit(limit + 25)} className="btn-secondary">Show more ({rows.length - limit} older)</button></div>
      )}
    </>
  );
}

export function Placeholder() {
  return <Empty icon={<Flag className="size-8" />} title="Not part of this prototype">Goals pages and Settings are out of this prototype's question.</Empty>;
}
