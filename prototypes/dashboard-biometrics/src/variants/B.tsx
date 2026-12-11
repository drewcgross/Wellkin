// PROTOTYPE, throwaway. Variant B: "Master-detail".
// Light top bar with horizontal nav; dashboard = single-column summary list (no card grid);
// Biometrics = one page: measure list on the left, detail on the right with an inline quick-log bar,
// chart, and readings grouped by day (click a reading to edit it in place).
import { ChevronRight, Flag, Settings, Sprout, Trash2 } from "lucide-react";
import { useState } from "react";
import { NavLink, Route, Routes, useLocation, useParams } from "react-router";
import { MEASURES, type Reading, dayKey, deleteReading, fmt, fmtDate, fmtTime, measureById, useStore } from "../data";
import { ChartSummary, cx, EntryForm, Empty, goalFacts, inRange, RangePicker, type RangeKey, ReadingChart, Sparkline, VLink } from "../shared";

export function VariantB() {
  return (
    <div className="min-h-screen pb-24">
      <TopBar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/biometrics/:measure?" element={<Biometrics />} />
        <Route path="*" element={<div className="mx-auto max-w-3xl p-8"><Empty icon={<Flag className="size-8" />} title="Not part of this prototype" /></div>} />
      </Routes>
    </div>
  );
}

export function TopBar({ showNav = true }: { showNav?: boolean }) {
  const { search } = useLocation();
  const link = (to: string, label: string, end = false) => (
    <NavLink to={`${to}${search}`} end={end} className={({ isActive }) => cx("flex h-16 items-center border-b-2 px-1 font-semibold", isActive ? "border-primary text-text" : "border-transparent text-muted hover:text-text")}>
      {label}
    </NavLink>
  );
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl items-center gap-8 px-6">
        <VLink to="/" className="flex items-center gap-2 text-evergreen dark:text-mint">
          <Sprout className="size-6 text-primary" />
          <span className="font-heading text-xl font-extrabold">wellkin</span>
        </VLink>
        {showNav && (<nav className="flex gap-6" aria-label="Main">
          {link("/", "Home", true)}
          {link("/biometrics", "Biometrics")}
          {link("/goals", "Goals")}
        </nav>)}
        <VLink to="/settings" aria-label="Settings" className="ml-auto rounded-lg p-2.5 text-muted hover:text-text"><Settings className="size-5" /></VLink>
      </div>
    </header>
  );
}

export function Dashboard({ start = false }: { start?: boolean }) {
  const { readings, latest, sys, tz, goals, persona } = useStore();
  return (
    <div className={start ? "max-w-3xl px-8 py-8" : "mx-auto max-w-3xl px-6 py-8"}>
      <h1 className="mb-1 text-3xl font-bold">Hi, {persona.displayName}</h1>
      <p className="mb-8 text-muted">Here's where your measures stand.</p>

      <h2 className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">Biometrics</h2>
      <ul className="card mb-8 divide-y divide-border">
        {MEASURES.map((m) => {
          const l = latest(m.id);
          return (
            <li key={m.id}>
              <VLink to={`/biometrics/${m.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-bg">
                <div className="w-28 font-semibold">{m.name}</div>
                <div className="flex-1">
                  {l ? (
                    <>
                      <span className="tabular text-2xl font-bold">{fmt(m, sys, l.value)}</span>
                      <span className="ml-2 text-sm text-muted">{fmtDate(l.takenAt, tz)}</span>
                    </>
                  ) : (
                    <span className="text-sm text-muted">Not logged yet</span>
                  )}
                </div>
                <div className="hidden text-right sm:block">
                  <Sparkline readings={inRange(readings(m.id), "3m")} />
                  {l && <div className="text-[11px] text-muted">90 days</div>}
                </div>
                <ChevronRight className="size-5 text-muted" />
              </VLink>
            </li>
          );
        })}
      </ul>

      <h2 className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">Goals</h2>
      {goals.length === 0 ? (
        <p className="card px-5 py-4 text-sm text-muted">No active goals.</p>
      ) : (
        <ul className="card divide-y divide-border">
          {goals.map((g) => {
            const m = measureById(g.measureId);
            if (!m) return (
              <li key={g.id}><VLink to={`/goals/${g.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-bg"><Flag className="size-5 text-muted" /><p className="flex-1 font-semibold">{g.metricName}</p><p className="text-sm text-muted">Unavailable</p></VLink></li>
            );
            const f = goalFacts(g, m, latest(m.id), sys, tz);
            return (
              <li key={g.id}><VLink to={`/goals/${g.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-bg">
                <Flag className="size-5 text-primary" />
                <div className="flex-1">
                  <p className="font-semibold">{m.name}: {f.target}</p>
                  <p className="text-sm text-muted">{f.deadline}</p>
                </div>
                <div className="tabular text-right">
                  <p className="font-semibold">{f.current}</p>
                  <p className="text-sm text-muted">{f.remaining}</p>
                </div>
              </VLink></li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Biometrics({ start = false }: { start?: boolean }) {
  const { measure: mid } = useParams();
  const m = measureById(mid ?? "weight") ?? measureById("weight")!;
  const { readings, latest, sys, tz, goals } = useStore();
  const [range, setRange] = useState<RangeKey>("3m");
  const all = readings(m.id);
  const shown = inRange(all, range);
  const l = latest(m.id);
  return (
    <div className={cx("grid gap-6 py-8 md:grid-cols-[240px_1fr]", start ? "max-w-[1440px] px-8" : "mx-auto max-w-6xl px-6")}>
      <nav aria-label="Measures">
        <h1 className="mb-3 text-2xl font-bold">Biometrics</h1>
        <ul className="space-y-1">
          {MEASURES.map((x) => {
            const lx = latest(x.id);
            return (
              <li key={x.id}>
                <VLink to={`/biometrics/${x.id}`} aria-current={x.id === m.id ? "page" : undefined} className={cx("block rounded-xl px-4 py-3", x.id === m.id ? "bg-mint/50 dark:bg-white/10" : "hover:bg-surface")}>
                  <div className="font-semibold">{x.name}</div>
                  <div className="tabular text-sm text-muted">{lx ? `${fmt(x, sys, lx.value)} · ${fmtDate(lx.takenAt, tz, { day: "numeric", month: "short" })}` : "No readings"}</div>
                </VLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0 space-y-6">
        <section className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <h2 className="text-[13px] font-semibold tracking-wide text-muted uppercase">{m.name}</h2>
              <p className="tabular font-heading text-5xl font-bold">{l ? fmt(m, sys, l.value) : "—"}</p>
              <p className="text-sm text-muted">{l ? `Latest, ${fmtDate(l.takenAt, tz)}` : "No readings yet"}</p>
            </div>
            <div className="rounded-2xl bg-bg p-4">
              <p className="mb-2 text-[13px] font-semibold">Quick log</p>
              <EntryForm key={m.id} measure={m} layout="inline" submitLabel="Log" />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Over time</h2>
            <RangePicker value={range} onChange={setRange} />
          </div>
          <ReadingChart measure={m} readings={shown} goal={goals.find((g) => g.measureId === m.id)} height={300} />
          <ChartSummary measure={m} readings={shown} range={range} className="mt-3" />
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Readings</h2>
          {all.length === 0 ? <Empty icon={<Sprout className="size-8" />} title="Nothing logged yet">Use Quick log above.</Empty> : <DayTimeline rows={all} />}
        </section>
      </div>
    </div>
  );
}

function DayTimeline({ rows }: { rows: Reading[] }) {
  const { sys, tz } = useStore();
  const [open, setOpen] = useState<string>();
  const [limit, setLimit] = useState(20);
  const days: [string, Reading[]][] = [];
  for (const r of rows) {
    const k = dayKey(r.takenAt, tz);
    const last = days[days.length - 1];
    if (last?.[0] === k) last[1].push(r);
    else days.push([k, [r]]);
  }
  return (
    <div className="space-y-4">
      {days.slice(0, limit).map(([k, rs]) => (
        <div key={k}>
          <h3 className="mb-1 font-sans text-[13px] font-semibold text-muted">{fmtDate(rs[0].takenAt, tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</h3>
          <ul className="card divide-y divide-border">
            {rs.map((r) => {
              const m = measureById(r.measureId)!;
              const isOpen = open === r.id;
              return (
                <li key={r.id}>
                  <button onClick={() => setOpen(isOpen ? undefined : r.id)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-bg">
                    <span className="tabular w-28 font-semibold">{fmt(m, sys, r.value)}</span>
                    {rs.length > 1 && <span className="w-20 text-sm text-muted">{fmtTime(r.takenAt, tz)}</span>}
                    <span className="flex-1 truncate text-sm text-muted">{r.note}</span>
                    <span className="text-sm text-primary">{isOpen ? "Close" : "Edit"}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-border bg-bg px-5 py-4">
                      <EntryForm measure={m} editing={r} onDone={() => setOpen(undefined)} />
                      <button onClick={() => confirm("Delete this reading?") && deleteReading(r.id)} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--wk-error)]">
                        <Trash2 className="size-4" /> Delete reading
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {days.length > limit && <button onClick={() => setLimit(limit + 20)} className="btn-secondary w-full">Show earlier days</button>}
    </div>
  );
}
