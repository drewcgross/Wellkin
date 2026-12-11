// PROTOTYPE, throwaway. Variant C: "Log-first".
// Narrow icon rail; dashboard led by a quick-log composer, then stacked small-multiple charts sharing
// one time range; measure page = full-width chart, dense table with inline edit, entry in a
// NON-modal side sheet, and delete-with-undo (deferred client-side; no undelete capability in v1).
import { Flag, Home, Plus, Scale, Settings, Sprout, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Route, Routes, useLocation, useParams } from "react-router";
import { MEASURES, type MeasureId, type Reading, deleteReading, fmt, fmtDate, measureById, useStore } from "../data";
import { ChartSummary, cx, EntryForm, Empty, goalFacts, inRange, RangePicker, type RangeKey, ReadingChart, useReadingsLabel, VLink } from "../shared";

export function VariantC() {
  return (
    <div className="flex min-h-screen">
      <Rail />
      <main className="min-w-0 flex-1 px-6 py-6 pb-24">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/biometrics" element={<Dashboard />} />
          <Route path="/biometrics/:measure" element={<MeasurePage />} />
          <Route path="*" element={<Empty icon={<Flag className="size-8" />} title="Not part of this prototype" />} />
        </Routes>
      </main>
    </div>
  );
}

export function Rail({ underTopBar = false }: { underTopBar?: boolean }) {
  const { search } = useLocation();
  const item = (to: string, label: string, Icon: typeof Home, end = false) => (
    <NavLink to={`${to}${search}`} end={end} className={({ isActive }) => cx("flex w-16 flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold", isActive ? "bg-mint/60 text-evergreen dark:bg-white/10 dark:text-mint" : "text-muted hover:text-text")}>
      <Icon className="size-6" strokeWidth={1.75} />
      {label}
    </NavLink>
  );
  return (
    <aside className={cx("sticky flex w-20 shrink-0 flex-col items-center gap-2 border-r border-border bg-surface py-4", underTopBar ? "h-full" : "top-0 h-screen")}>
      {!underTopBar && <Sprout className="mb-4 size-7 text-primary" aria-label="Wellkin" />}
      {item("/", "Home", Home, true)}
      {item("/biometrics/weight", "Biometrics", Scale)}
      {item("/goals", "Goals", Flag)}
      {!underTopBar && <div className="mt-auto">{item("/settings", "Settings", Settings)}</div>}
    </aside>
  );
}

export function Dashboard() {
  const { readings, latest, sys, tz, goals } = useStore();
  const [pick, setPick] = useState<MeasureId>("weight");
  const [range, setRange] = useState<RangeKey>("3m");
  const m = measureById(pick)!;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-3xl bg-evergreen p-6 text-white">
        <h1 className="mb-4 text-2xl font-bold">Log a reading</h1>
        <div role="radiogroup" aria-label="Measure" className="mb-4 inline-flex rounded-xl bg-white/10 p-1">
          {MEASURES.map((x) => (
            <button key={x.id} role="radio" aria-checked={pick === x.id} onClick={() => setPick(x.id)} className={cx("h-10 rounded-lg px-4 font-semibold", pick === x.id ? "bg-white text-evergreen" : "text-white/80 hover:text-white")}>
              {x.name}
            </button>
          ))}
        </div>
        <div className="rounded-2xl bg-surface p-4 text-text">
          <EntryForm key={pick} measure={m} layout="inline" submitLabel={`Log ${m.name.toLowerCase()}`} />
        </div>
      </section>

      {goals.length > 0 && (
        <section aria-label="Active goals" className="flex flex-wrap gap-2">
          {goals.map((g) => {
            const gm = measureById(g.measureId)!;
            const f = goalFacts(g, gm, latest(gm.id), sys, tz);
            return (
              <div key={g.measureId} className="card flex items-center gap-2 px-3 py-2 text-sm">
                <Flag className="size-4 text-primary" />
                <span className="font-semibold">{gm.name}</span>
                <span className="text-muted">{f.target} · {f.remaining} · {f.deadline}</span>
              </div>
            );
          })}
        </section>
      )}

      <section className="card p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Your measures</h2>
          <RangePicker value={range} onChange={setRange} />
        </div>
        <div className="divide-y divide-border">
          {MEASURES.map((x) => {
            const l = latest(x.id);
            return (
              <VLink key={x.id} to={`/biometrics/${x.id}`} className="grid grid-cols-[160px_1fr] items-center gap-4 py-3 hover:bg-bg">
                <div>
                  <div className="text-[13px] font-semibold text-muted">{x.name}</div>
                  <div className="tabular text-xl font-bold">{l ? fmt(x, sys, l.value) : "—"}</div>
                  <div className="text-[12px] text-muted">{l ? fmtDate(l.takenAt, tz) : "Not logged yet"}</div>
                </div>
                <ReadingChart measure={x} readings={inRange(readings(x.id), range)} height={90} compact />
              </VLink>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function MeasurePage() {
  const { measure: mid } = useParams();
  const m = measureById(mid ?? "")!;
  const { readings, latest, sys, tz, goals } = useStore();
  const [range, setRange] = useState<RangeKey>("1y");
  const [sheet, setSheet] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Reading>();
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!m) return null;
  const all = readings(m.id).filter((r) => r.id !== pendingDelete?.id);
  const shown = inRange(all, range);
  const l = latest(m.id);

  function del(r: Reading) {
    if (pendingDelete) deleteReading(pendingDelete.id);
    clearTimeout(timer.current);
    setPendingDelete(r);
    timer.current = window.setTimeout(() => {
      deleteReading(r.id);
      setPendingDelete(undefined);
    }, 5000);
  }

  return (
    <div className={cx("mx-auto max-w-5xl transition-[margin] duration-200", sheet && "lg:mr-[380px]")}>
      <div className="mb-4 flex gap-2">
        {MEASURES.map((x) => (
          <VLink key={x.id} to={`/biometrics/${x.id}`} className={cx("rounded-full border px-4 py-2 text-sm font-semibold", x.id === m.id ? "border-primary bg-primary text-white" : "border-border bg-surface text-muted hover:text-text")}>
            {x.name}
          </VLink>
        ))}
      </div>
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{m.name}</h1>
          <p className="text-muted">{l ? <>Latest <b className="tabular text-text">{fmt(m, sys, l.value)}</b> · {fmtDate(l.takenAt, tz)}</> : "No readings yet"}</p>
        </div>
        <button onClick={() => setSheet(true)} className="btn-primary"><Plus className="size-5" /> Log reading</button>
      </header>

      <section className="card mb-4 p-5">
        <div className="mb-2 flex justify-end"><RangePicker value={range} onChange={setRange} /></div>
        <ReadingChart measure={m} readings={shown} goal={goals.find((g) => g.measureId === m.id)} height={360} />
        <ChartSummary measure={m} readings={shown} range={range} className="mt-3" />
      </section>

      <section className="card overflow-hidden">
        {all.length === 0 ? <div className="p-5"><Empty icon={<Scale className="size-8" />} title="No readings yet" /></div> : <DenseTable rows={all} onDelete={del} />}
      </section>

      {sheet && (
        <aside aria-label="Log a reading" className="fixed top-0 right-0 bottom-0 z-20 w-[360px] border-l border-border bg-surface p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Log {m.name.toLowerCase()}</h2>
            <button onClick={() => setSheet(false)} aria-label="Close" className="rounded-lg p-2 hover:bg-bg"><X className="size-5" /></button>
          </div>
          <EntryForm key={m.id} measure={m} autoFocus />
          <p className="mt-4 text-sm text-muted">The sheet stays open so you can keep logging; the chart updates behind it.</p>
        </aside>
      )}

      {pendingDelete && (
        <div role="status" className="fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-4 rounded-xl bg-evergreen px-4 py-3 text-white shadow-xl">
          Reading of {fmt(m, sys, pendingDelete.value)} deleted
          <button
            onClick={() => {
              clearTimeout(timer.current);
              setPendingDelete(undefined);
            }}
            className="font-semibold text-mint underline"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}

function DenseTable({ rows, onDelete }: { rows: Reading[]; onDelete: (r: Reading) => void }) {
  const { sys } = useStore();
  const label = useReadingsLabel();
  const [edit, setEdit] = useState<string>();
  const [limit, setLimit] = useState(40);
  return (
    <>
      <table className="w-full text-left text-[13px]">
        <thead className="bg-bg text-[12px] text-muted">
          <tr><th className="px-4 py-2 font-semibold">When</th><th className="px-4 py-2 text-right font-semibold">Value</th><th className="px-4 py-2 font-semibold">Note</th><th /></tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((r) => {
            const m = measureById(r.measureId)!;
            return edit === r.id ? (
              <tr key={r.id} className="border-t border-border bg-mint/20">
                <td colSpan={4} className="px-4 py-3">
                  <EntryForm measure={m} editing={r} onDone={() => setEdit(undefined)} />
                  <button onClick={() => setEdit(undefined)} className="mt-2 text-sm text-muted underline">Cancel</button>
                </td>
              </tr>
            ) : (
              <tr key={r.id} className="group border-t border-border hover:bg-bg">
                <td className="px-4 py-1.5 whitespace-nowrap">{label(r, rows, { day: "numeric", month: "short", year: "2-digit" })}</td>
                <td className="tabular px-4 py-1.5 text-right font-semibold">{fmt(m, sys, r.value)}</td>
                <td className="max-w-sm truncate px-4 py-1.5 text-muted" title={r.note}>{r.note}</td>
                <td className="px-2 py-1 text-right whitespace-nowrap opacity-60 group-focus-within:opacity-100 group-hover:opacity-100">
                  <button onClick={() => setEdit(r.id)} className="rounded px-2 py-1.5 font-semibold text-primary hover:underline">Edit</button>
                  <button onClick={() => onDelete(r)} className="rounded px-2 py-1.5 font-semibold text-[var(--wk-error)] hover:underline">Delete</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length > limit && <button onClick={() => setLimit(limit + 40)} className="w-full border-t border-border py-3 text-sm font-semibold text-primary">Show {Math.min(40, rows.length - limit)} more</button>}
    </>
  );
}
