/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). Finding a routine: the muscles and filters panel (beside the results at 1440,
// in a Core Sheet at 820 and below: decision 6), the results card with its groups and rows, the
// group page and the empty library. Renders the canvas's view model (model.ts) as drawn.
import { Button, PillToggle, SearchField, Sheet } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { Bodies, c, Card, Icon, Name, Star, Swatch, Thumbs, Turn } from "./ui.tsx";
import { t, type Width } from "./text.tsx";

// oxlint-disable-next-line typescript/no-explicit-any -- the canvas's untyped view model
type V = any;

const PILLS = [
  { value: "all", label: t("All") },
  { value: "mine", label: t("Yours") },
  { value: "favourites", label: t("Favourites") },
] as const;
const MODES = [
  { value: "work", label: t("Work") },
  { value: "avoid", label: t("Avoid") },
] as const;

function NewRoutine() {
  return (
    <Button variant="link">
      <Icon name="plus" size={16} />
      New routine
    </Button>
  );
}

const Count = ({ v }: { v: V }) => (
  <p role="status" className="text-text-muted mb-1 text-sm">
    {v.count}
  </p>
);

function Chips({ v }: { v: V }) {
  if (!v.hasChips) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {v.chips.map((h: V) => (
        <button
          key={h.label}
          type="button"
          className={c.chip}
          aria-label={h.label}
          onClick={h.drop}
        >
          {h.t}
          <Icon name="x" size={14} />
        </button>
      ))}
    </div>
  );
}

// ---------- muscles

function Context({ v }: { v: V }) {
  if (!v.ctxOn) return null;
  return (
    <div
      role="group"
      aria-label={v.ctxName}
      className="border-border bg-bg rounded-xl border p-3 text-sm/[1.5]"
    >
      <div className="flex items-start gap-2">
        <Swatch kind="secondary" />
        <div className="min-w-0 flex-1">
          <div className="text-text-muted">{v.ctxVerb}</div>
          <button type="button" className={c.nm2} onClick={v.ctxOpen}>
            {v.ctxName}
          </button>
          <div className="pt-1">{v.ctxM}</div>
        </div>
        <button
          type="button"
          className={`${c.nb} -mt-3 -mr-3`}
          aria-label="Stop showing these muscles"
          onClick={v.ctxOff}
        >
          <Icon name="x" size={16} />
        </button>
      </div>
      <div className="flex gap-4 pl-5">
        <button type="button" className={c.lk} onClick={v.ctxWork}>
          Work these
        </button>
        <button type="button" className={c.lk} onClick={v.ctxAvoid}>
          Avoid these
        </button>
      </div>
    </div>
  );
}

function ByName({ v }: { v: V }) {
  return (
    <div>
      <button type="button" className={c.gh2} aria-expanded={v.names} onClick={v.toggleNames}>
        <Turn open={v.names} />
        Choose by name
      </button>
      {v.names && (
        <div className="flex flex-wrap gap-2 pt-1">
          {v.mp.map((m: V) => (
            <button
              key={m.t}
              type="button"
              className={c.mp}
              aria-pressed={m.v}
              aria-label={m.label}
              onClick={m.pick}
              style={{ background: m.bg, borderColor: m.isW || m.isA ? m.bd : undefined }}
            >
              {m.isW && <Icon name="check" size={14} />}
              {m.isA && <Icon name="avoid" size={14} />}
              {m.t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The Muscles section: in the 288 panel at 1440 (with its heading), or a sheet's content. */
function Muscles({ v, inSheet }: { v: V; inSheet: boolean }) {
  const toggle = (
    <PillToggle
      label={t("What to do with the muscles you choose")}
      options={MODES}
      value={v.mode}
      onChange={v.setMode}
    />
  );
  return (
    <section aria-label="Muscles" className="flex flex-col gap-3">
      {inSheet ? (
        <div className="flex items-center justify-between">{toggle}</div>
      ) : (
        <div className="flex items-center justify-between">
          <h3 className="text-lg">Muscles</h3>
          {toggle}
        </div>
      )}
      <p className="text-text-muted text-sm/[1.5]">{v.mhint}</p>
      <Context v={v} />
      <div className="flex justify-center">
        <Bodies
          fill={v.pf}
          pick={v.pk}
          labelled
          w={inSheet ? 136 : 102}
          h={inSheet ? 300 : 224}
          gap={inSheet ? 20 : 12}
        />
      </div>
      <ByName v={v} />
    </section>
  );
}

function Box({
  on,
  toggle,
  label,
  gap = "gap-2",
}: {
  on: boolean;
  toggle: () => void;
  label: string;
  gap?: string;
}) {
  return (
    <label className={`flex min-h-11 min-w-0 items-center ${gap} pointer-fine:min-h-8`}>
      <input type="checkbox" className={c.cb} checked={on} onChange={toggle} />
      <span>{label}</span>
    </label>
  );
}

/** Fits, the facets and the two retired boxes: under the muscles at 1440, a sheet at 820. */
function Filters({ v }: { v: V }) {
  return (
    <div className="flex flex-col gap-2">
      {v.hasEqs && (
        <div className="font-semibold">
          <Box {...v.fits} />
        </div>
      )}
      {v.noeq && (
        <div>
          <button type="button" className={c.lk}>
            List your equipment
          </button>
          <p className="text-text-muted text-sm/[1.5]">Then you can find routines that fit it.</p>
        </div>
      )}
      {v.facets.map((f: V) => (
        <fieldset key={f.legend} className="min-w-0">
          <legend className="w-full">
            <button type="button" className={c.gh2} aria-expanded={f.open} onClick={f.toggle}>
              <Turn open={f.open} />
              {f.legend} {f.n}
            </button>
          </legend>
          {f.open && (
            <div className="grid grid-cols-2 gap-x-0.5">
              {f.items.map((i: V) => (
                <Box key={i.label} {...i} gap="gap-1.5" />
              ))}
            </div>
          )}
        </fieldset>
      ))}
      <div className="pt-1">
        <Box {...v.incRetired} />
        <Box {...v.showRetired} />
      </div>
    </div>
  );
}

function Panel({ v }: { v: V }) {
  return (
    <div className="w-72 shrink-0">
      <Card className="p-4">
        <div className="flex flex-col gap-4">
          <Muscles v={v} inSheet={false} />
          <div className="border-border border-t pt-3">
            <Filters v={v} />
          </div>
        </div>
      </Card>
    </div>
  );
}

/** Muscles or Filters at 820 and below, in Core's Sheet, Done showing the count. */
export function FindSheet({ v }: { v: V }) {
  if (!v.shM && !v.shF) return null;
  const done = (
    <button
      type="button"
      className="bg-primary text-on-primary hover:bg-primary-hover min-h-11 w-full rounded-lg font-semibold"
      onClick={v.done}
    >
      {v.doneText}
    </button>
  );
  return (
    <Sheet
      title={v.shM ? "Muscles" : "Filters"}
      onClose={v.done}
      fullScreenBelow={1280}
      footer={done}
    >
      {v.shM ? <Muscles v={v} inSheet /> : <Filters v={v} />}
    </Sheet>
  );
}

// ---------- results

function Eq({ r }: { r: V }) {
  return (
    <>
      {r.plainEq && <span>{r.eqs}</span>}
      {r.hasEq && (
        <div>
          <button type="button" className={c.eqb} aria-expanded={r.eqOpen} onClick={r.eqToggle}>
            {r.eqs}
            <Turn open={r.eqOpen} size={14} />
          </button>
          {r.eqOpen && (
            <div className="pt-1 text-sm">
              {r.hasNeed && <div className="font-semibold">{r.eqNeed}</div>}
              <div className="text-text-muted">{r.eqHave}</div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Lines({ r, short }: { r: V; short: boolean }) {
  return (
    <>
      {r.hasActs && <span className="text-text-muted text-sm/[1.5]">{r.acts}</span>}
      <span className="text-sm/[1.5]">{short ? r.musS : r.mus}</span>
      {r.hasHit && <span className="text-primary text-sm/[1.5] font-semibold">{r.hit}</span>}
      {r.hasUses && <span className="text-sm/[1.5] font-semibold">{r.uses}</span>}
    </>
  );
}

const Mark = ({ r }: { r: V }) =>
  r.hasMark ? <span className="text-text-muted text-sm/[1.5] font-semibold">{r.mark}</span> : null;

function Thumb({ r, v }: { r: V; v: V }) {
  if (!v.thumbs) return null;
  return (
    <span className="inline-flex w-18.5 shrink-0">
      {r.hasFig && <Thumbs fill={r.tf} w={35} h={84} />}
    </span>
  );
}

/** A routine row in a grid: its name's button covers the row (decision: rows as drawn). */
function Row({ r, v, width }: { r: V; v: V; width: Width }) {
  if (width === "phone")
    return (
      <li className="flex items-center gap-1">
        <button
          type="button"
          className={c.nr}
          data-id={r.id}
          aria-current={r.current}
          onClick={r.go}
          style={{ background: r.bg }}
        >
          <Thumb r={r} v={v} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-text-strong" style={{ fontWeight: r.weight }}>
              <Name t={r.name} />
            </span>
            <Lines r={r} short />
            <span className="text-text-muted text-sm/[1.5]">{r.shortm}</span>
            <span className="text-text-muted text-sm/[1.5]">{r.eqs}</span>
            <Mark r={r} />
          </span>
        </button>
        <Star fav={r.fav} label={r.favLabel} onToggle={r.toggle} />
      </li>
    );
  const wide = width === "wide";
  const cols = wide
    ? v.thumbs
      ? "grid-cols-[74px_minmax(0,1fr)_124px_214px_44px]"
      : "grid-cols-[minmax(0,1fr)_124px_214px_44px]"
    : v.thumbs
      ? "grid-cols-[74px_minmax(0,1fr)_208px_44px]"
      : "grid-cols-[minmax(0,1fr)_208px_44px]";
  return (
    <li className={`${c.wr} grid ${cols} items-center gap-x-4 py-2.5 pr-0 pl-2`}>
      <Thumb r={r} v={v} />
      <div className="flex min-w-0 flex-col">
        <button type="button" className={c.nmb} data-id={r.id} onClick={r.go}>
          {r.name}
        </button>
        <Lines r={r} short={false} />
        <Mark r={r} />
      </div>
      {wide ? (
        <>
          <div className="flex min-w-0 flex-col">
            <span>{r.time}</span>
            <span className="text-text-muted text-sm/[1.5]">{r.lev}</span>
          </div>
          <div className="flex min-w-0 flex-col text-sm/[1.5]">
            <Eq r={r} />
          </div>
        </>
      ) : (
        <div className="flex min-w-0 flex-col text-sm/[1.5]">
          <span className="text-base">{r.time}</span>
          <span className="text-text-muted">{r.lev}</span>
          <Eq r={r} />
        </div>
      )}
      <span className="relative z-1">
        <Star fav={r.fav} label={r.favLabel} onToggle={r.toggle} />
      </span>
    </li>
  );
}

function Groups({ v, width }: { v: V; width: Width }) {
  if (!v.groups.length) return null;
  return (
    <div className={`flex flex-col ${width === "wide" ? "gap-4" : "gap-3"}`}>
      {v.groups.map((g: V) => (
        <section key={g.label} aria-label={g.label}>
          {g.titled && (
            <div className="flex items-center justify-between gap-2">
              <h3 className="min-w-0 text-base">
                <button type="button" className={c.gh} aria-expanded={g.open} onClick={g.toggle}>
                  <Turn open={g.open} />
                  {g.title}
                </button>
              </h3>
              <span className="text-text-muted text-sm">{g.n}</span>
            </div>
          )}
          {g.open && (
            <ul>
              {g.rows.map((r: V) => (
                <Row key={r.id} r={r} v={v} width={width} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function None({ v }: { v: V }) {
  if (!v.none) return null;
  return (
    <div className="flex flex-col items-start gap-1">
      <p>{v.noneT}</p>
      {v.canClear && (
        <Button variant="link" onClick={v.clear}>
          Clear search and filters
        </Button>
      )}
    </div>
  );
}

/** "Made to go together": cards at 1440, rows that open the group at 820 and below. */
function Together({ v, width }: { v: V; width: Width }) {
  if (!v.showCols) return null;
  if (width !== "wide")
    return (
      <section aria-label="Made to go together">
        <h3 className="py-2 text-base">Made to go together</h3>
        <ul>
          {v.cols.map((s: V) => (
            <li key={s.name}>
              <button type="button" className={c.nr} onClick={s.go}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-text-strong font-semibold">{s.name}</span>
                  <span className="text-text-muted text-sm">
                    {s.meta} · {s.time}
                  </span>
                </span>
                <Icon name="chevronRight" size={20} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <section aria-label="Made to go together" className="mb-3">
      <h3 className="text-lg">Made to go together</h3>
      <p className="text-text-muted mb-3 text-sm">Wellkin routines planned as a group.</p>
      <ul className="grid grid-cols-3 gap-3">
        {v.cols.map((s: V) => (
          <li key={s.name} className={c.cc}>
            <button
              type="button"
              className={`${c.nmb} font-heading text-lg font-bold`}
              onClick={s.go}
            >
              {s.name}
            </button>
            <span className="text-text-muted text-sm">{s.meta}</span>
            <span className="text-text-muted text-sm">{s.time}</span>
            {v.thumbs && (
              <span className="flex gap-3 pt-3">
                {s.days.map((d: V) => (
                  <Thumbs key={d.n} fill={d.tf} w={30} h={72} />
                ))}
              </span>
            )}
            {v.noThumbs && <span className="pt-2 text-sm">{s.names}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A Wellkin group: its name, what it's for, and its muscles across the routines. */
function About({ v, width }: { v: V; width: Width }) {
  const phone = width === "phone";
  const colv = v.colv;
  return (
    <section aria-label="About this group" className="flex flex-col gap-3 pb-5">
      <div>
        <button type="button" className={c.bk2} onClick={v.closeCol}>
          <Icon name="chevronLeft" size={16} />
          All routines
        </button>
      </div>
      <div>
        <h2 className="text-3xl">{colv.name}</h2>
        <p className="text-text-muted">
          Wellkin · {colv.meta} · {colv.time}
        </p>
      </div>
      <p className="max-w-[65ch] text-lg">{colv.desc}</p>
      <div
        className={`bg-bg flex items-center rounded-2xl p-4 @max-[327px]:flex-col @max-[327px]:items-stretch ${phone ? "gap-4" : "gap-8"}`}
      >
        <Bodies fill={colv.f} w={phone ? 59 : 80} h={phone ? 130 : 176} gap={phone ? 4 : 10} />
        <div className="min-w-0 flex-1">
          <h3 className="text-text-muted mb-1 text-sm font-medium">
            Primary muscles, working sets in total
          </h3>
          <ul className={`grid gap-x-6 ${phone ? "grid-cols-1" : "grid-cols-2"}`}>
            {colv.counts.map((n: V) => (
              <li key={n.name} className="flex justify-between gap-2 py-0.5">
                <span className="font-semibold">{n.name}</span>
                <span className="text-text-muted tabular-nums">{n.n}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** The search row, the Show toggle, the Muscles/Filters openers below 1440, chips and count. */
function Finder({ v, width }: { v: V; width: Width }) {
  const search = <SearchField label={t("Search routines")} value={v.q} onChange={v.setQ} />;
  const show = <PillToggle label={t("Show")} options={PILLS} value={v.show} onChange={v.setShow} />;
  const openers = (
    <div className={`flex gap-2 @max-[260px]:flex-col ${width === "mid" ? "w-65" : ""}`}>
      <button type="button" className={c.sb} onClick={v.openM}>
        Muscles{v.f2}
      </button>
      <button type="button" className={c.sb} onClick={v.openF}>
        Filters{v.f1}
      </button>
    </div>
  );
  if (width === "wide")
    return (
      <>
        <div className="flex items-center gap-4">
          <div className="w-75">{search}</div>
          {show}
          <div className="ml-auto">
            <NewRoutine />
          </div>
        </div>
        <Chips v={v} />
        <Count v={v} />
      </>
    );
  if (width === "mid")
    return (
      <>
        <div className="flex items-center gap-4">
          <div className="flex-1">{search}</div>
          <NewRoutine />
        </div>
        <div className="flex items-center justify-between gap-4">
          {show}
          {openers}
        </div>
        <Chips v={v} />
        <Count v={v} />
      </>
    );
  return (
    <>
      {search}
      {show}
      {openers}
      <Chips v={v} />
      <div
        className={`-mt-2 ${String(v.count).includes("·") ? "-mb-1" : "-mb-2"} flex flex-wrap items-center justify-between gap-x-2`}
      >
        <div className="min-w-24 flex-1 basis-auto @min-[327px]:basis-0 [&>p]:mb-0">
          <Count v={v} />
        </div>
        <div className="ml-auto shrink-0 whitespace-nowrap">
          <NewRoutine />
        </div>
      </div>
    </>
  );
}

function Empty() {
  return (
    <Card className="max-w-140 p-6">
      <h2 className="text-xl">No routines yet</h2>
      <p className="mt-1 mb-2">
        A routine is a list of exercises in order, with sets, times and rest, that you can use
        again.
      </p>
      <NewRoutine />
    </Card>
  );
}

/** The whole finding view: the empty library, a group, or the results with their filters. */
export function Browse({ v, width }: { v: V; width: Width }) {
  if (v.isEmpty) return <Empty />;
  const wide = width === "wide";
  const pad = wide ? "p-5 max-w-224" : width === "mid" ? "p-5" : "p-3";
  const results: ReactNode = (
    <Card className={pad}>
      <div className="flex flex-col gap-3">
        {v.notCol && <Finder v={v} width={width} />}
        {v.inCol && <About v={v} width={width} />}
        <None v={v} />
        <Together v={v} width={width} />
        <Groups v={v} width={width} />
      </div>
    </Card>
  );
  if (!wide)
    return (
      <>
        {v.notCol && <h2 className="sr-only">Routines</h2>}
        {results}
      </>
    );
  if (v.inCol) return results;
  return (
    <div className="flex items-start gap-6">
      {/* The boards draw no h2 here; a hidden one keeps the headings in order (axe). */}
      <h2 className="sr-only">Routines</h2>
      <Panel v={v} />
      <div className="min-w-0 flex-1">{results}</div>
    </div>
  );
}
