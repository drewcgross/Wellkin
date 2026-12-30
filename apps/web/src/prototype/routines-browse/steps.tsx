/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). A routine's steps as drawn: note, supporting rows, series, exercises and set tables.
import { type Width } from "./text.tsx";
import { c, Icon, Name, StepIcon } from "./ui.tsx";

// oxlint-disable-next-line typescript/no-explicit-any -- the canvas's untyped view model
type V = any;

function Tip({ s, ink }: { s: V; ink: string }) {
  if (!s.hasTip) return null;
  return (
    <div className="flex gap-1.5 pt-1 text-sm">
      <span className={`pt-0.5 ${ink}`}>
        <Icon name="note" size={16} />
      </span>
      <span>
        <span className="sr-only">Note:</span>
        {s.tip}{" "}
        {s.longTip && (
          <button
            type="button"
            className={`${c.mo} @max-[327px]:block @max-[327px]:w-fit`}
            onClick={s.tipGo}
          >
            {s.tipT}
          </button>
        )}
      </span>
    </div>
  );
}

function Warn({ s }: { s: V }) {
  return (
    <>
      {s.hasNeed && <div className="pt-0.5 text-sm font-normal">{s.need}</div>}
      {s.hasWarn && (
        <div className="flex gap-1.5 py-1 text-sm font-normal">
          {s.warnA && (
            <span className="pt-0.5">
              <Icon name="alert" size={16} />
            </span>
          )}
          {s.warnU && (
            <span className="pt-0.5">
              <Icon name="updated" size={16} />
            </span>
          )}
          <span>
            {s.warn}{" "}
            {s.canRep && (
              <button type="button" className={`${c.lk.replace("min-h-11", "min-h-6")} ml-0.5`}>
                Replace
              </button>
            )}
          </span>
        </div>
      )}
    </>
  );
}

function Side({ brand }: { brand?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2 text-sm font-normal whitespace-nowrap ${brand ? "border-accent-border" : "border-border-strong"}`}
    >
      Each side
    </span>
  );
}

function Supporting({ s, phone }: { s: V; phone: boolean }) {
  return (
    <li
      className={`flex min-h-6 py-1.5 @max-[280px]:flex-wrap ${phone ? "gap-2 px-1" : "gap-3 px-3"}`}
    >
      <span className="text-text-muted inline-flex w-7 shrink-0 justify-center pt-0.5">
        <StepIcon kind={s.icon} />
      </span>
      <span className={`${phone ? "w-22" : "w-24"} shrink-0 font-semibold`}>{s.label}</span>
      <span className="min-w-0 tabular-nums @max-[280px]:basis-full @max-[280px]:pl-9">
        <span style={{ color: s.vink }}>{s.v}</span>
        <Tip s={s} ink="text-text-muted" />
      </span>
    </li>
  );
}

function Series({ s, width }: { s: V; width: Width }) {
  const phone = width === "phone";
  const rule = "border-border";
  return (
    <li>
      <section
        aria-label={s.label}
        className={`surface-brand surface-brand-tokens rounded-2xl ${phone ? "p-4 @max-[260px]:px-2.5" : "p-5"}`}
      >
        <div className="flex gap-2">
          <span className="text-accent-border w-6 shrink-0 pt-0.5 font-semibold">{s.num}</span>
          <h4 className="text-lg leading-[1.35] text-inherit">{s.name}</h4>
        </div>
        {s.hasTip && (
          <div className={phone ? "" : "pl-8"}>
            <Tip s={s} ink="text-accent-border" />
          </div>
        )}
        <div className={`mt-3 flex ${phone ? "flex-col gap-4" : "flex-row gap-8 pl-8"}`}>
          <div
            className={`flex flex-col gap-4 ${phone ? "" : "sticky top-6 w-53 shrink-0 self-start"}`}
          >
            <div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-heading leading-[1.1] font-bold ${phone ? "text-4xl" : "text-5xl"}`}
                >
                  {s.rounds}
                </span>
                <span className="text-xl">rounds</span>
              </div>
              {s.hasHint && <p className="text-accent-border mt-1">{s.hint}</p>}
            </div>
            {s.hasRec && (
              <div>
                <div className="text-accent-border">Recovery between rounds</div>
                <div className="font-heading text-2xl leading-[1.3] font-bold">{s.rec}</div>
              </div>
            )}
          </div>
          <ol
            className={`${rule} min-w-0 border-b ${phone ? "flex-none self-stretch" : "flex-1 self-start"}`}
          >
            {s.m.map((m: V) => (
              <li key={m.num} className={`${rule} border-t py-3`}>
                <div
                  className={`flex gap-x-3 gap-y-1 ${phone ? "flex-col" : "flex-row items-baseline justify-between"}`}
                >
                  <div className="flex min-w-0 gap-2">
                    <span className="text-accent-border w-6 shrink-0 font-semibold">{m.num}</span>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h5 className="text-base leading-[1.35] font-bold text-inherit">
                        {m.link ? (
                          <a className={c.ex} href="#exercise">
                            <Name t={m.name} />
                          </a>
                        ) : (
                          <Name t={m.name} />
                        )}
                      </h5>
                      {m.side && <Side brand />}
                    </div>
                  </div>
                  <span className={`tabular-nums ${phone ? "pl-8" : "shrink-0 text-right"}`}>
                    {m.v}
                    {m.hasBy &&
                      m.by.map((u: V) => (
                        <span
                          key={u.r}
                          className={`flex gap-3 ${phone ? "justify-start" : "justify-end"}`}
                        >
                          <span className="text-accent-border">{u.r}</span>
                          <span className="min-w-29 text-left whitespace-nowrap">{u.v}</span>
                        </span>
                      ))}
                  </span>
                </div>
                <div className="pl-8">
                  <Warn s={m} />
                  {m.hasEst && (
                    <div className={`text-accent-border text-sm ${phone ? "" : "text-right"}`}>
                      {m.est}
                    </div>
                  )}
                  <Tip s={m} ink="text-accent-border" />
                </div>
              </li>
            ))}
            {s.noM && <li className={`${rule} border-t py-3`}>No exercises in this series yet.</li>}
          </ol>
        </div>
        {phone && s.manyM && <p className="text-accent-border mt-3">{s.closeT}</p>}
      </section>
    </li>
  );
}

const HEAD_WIDE = ["w-[24%]", "w-[20%]", "w-[18%]", "w-[12%]", "w-[26%]"];
const HEAD_PHONE = ["w-[26%]", "w-[21.5%]", "w-[21.5%]", "w-[10.5%]", "w-[20.5%]"];

function Sets({ s, phone }: { s: V; phone: boolean }) {
  const heads = ["Set", "Reps", "Load (kg)", "RIR", phone ? "Recovery" : "Recovery after set"];
  const widths = phone ? HEAD_PHONE : HEAD_WIDE;
  const cell = phone ? "py-2 pr-1 pl-0 last:pr-0 @max-[260px]:pr-0.5" : "py-2 pr-2 pl-0";
  const tiny = "@max-[327px]:text-xs";
  return (
    <div
      className={`pt-1 ${phone ? "overflow-x-auto" : "pl-8"}`}
      {...(phone ? { role: "region", "aria-label": "Sets", tabIndex: 0 } : {})}
    >
      <table
        className={`w-full border-separate border-spacing-0 tabular-nums ${phone ? "text-sm @max-[327px]:table-auto" : "text-base"} table-fixed`}
      >
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`${widths[i]} text-text-muted font-body text-left text-sm font-medium @max-[260px]:w-auto ${cell} ${tiny}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.rows.map((w: V) => (
            <RowPair key={w.a} w={w} cell={`${cell} ${tiny}`} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RowPair({ w, cell }: { w: V; cell: string }) {
  const b = { borderBottom: w.ln === "0" ? "0" : w.ln };
  return (
    <>
      <tr>
        <th
          scope="row"
          style={{ ...b, color: w.ink }}
          className={`font-body text-left font-semibold ${cell}`}
        >
          <Name t={String(w.a)} nowrap="whitespace-nowrap @max-[260px]:whitespace-normal" />
        </th>
        {[w.b, w.c, w.d, w.e].map((x, i) => (
          <td key={i} style={b} className={cell}>
            {x}
          </td>
        ))}
      </tr>
      {w.hasNt && (
        <tr>
          <td style={{ borderBottom: w.nln }} />
          <td colSpan={4} style={{ borderBottom: w.nln }} className="pt-0 pr-2 pb-2 pl-0 text-sm">
            <span className="flex gap-1.5">
              <span className="pt-0.5">
                <Icon name="note" size={16} />
              </span>
              <span>
                <strong className="font-semibold">{w.a} note</strong> {w.nt}
              </span>
            </span>
          </td>
        </tr>
      )}
    </>
  );
}

function Exercise({ s, phone }: { s: V; phone: boolean }) {
  return (
    <li>
      <section
        aria-label={s.label}
        className={`card ${phone ? "p-4 @max-[260px]:px-2.5" : "px-5 py-4"}`}
      >
        <div className="flex flex-wrap gap-x-2">
          <span className="text-text-muted w-6 shrink-0 pt-0.5 font-semibold">{s.num}</span>
          <div className="flex min-w-0 flex-1 basis-24 flex-col">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h4 className="text-lg leading-[1.35] text-inherit">
                {s.link ? (
                  <a className={c.ex} href="#exercise">
                    <Name t={s.name} />
                  </a>
                ) : (
                  <Name t={s.name} />
                )}
              </h4>
              {s.side && <Side />}
            </div>
            {s.hasSub && <span className="text-text-muted text-sm">{s.sub}</span>}
            <Warn s={s} />
          </div>
          {s.custom && (
            <button
              type="button"
              className={`${c.lk.replace("min-h-11", "min-h-8")} -my-1 shrink-0 self-start @max-[260px]:my-0 @max-[260px]:ml-8`}
              aria-label={s.actLabel}
              aria-expanded={s.exp === "true"}
              onClick={s.toggle}
            >
              {s.act}
            </button>
          )}
        </div>
        <div className="pt-1 pl-8">
          {s.shut && (
            <div className="flex flex-col tabular-nums">
              {s.runs.map((u: V) => (
                <span key={u.t}>{u.t}</span>
              ))}
              {s.noTargets && <span className="text-text-muted">No targets</span>}
            </div>
          )}
          {s.hasEst && <div className="text-text-muted text-sm">{s.est}</div>}
          {s.hasFoot && (
            <div className="text-text-muted flex flex-wrap gap-x-4 text-sm">
              <span>{s.recT}</span>
              {s.hasNoteT && (
                <span className="inline-flex items-center gap-1">
                  <Icon name="note" size={16} />
                  {s.noteT}
                </span>
              )}
            </div>
          )}
          <Tip s={s} ink="text-text-muted" />
        </div>
        {s.hasRows && <Sets s={s} phone={phone} />}
      </section>
    </li>
  );
}

export function Steps({ D, width }: { D: V; width: Width }) {
  const phone = width === "phone";
  return (
    <div className="min-w-0 flex-1">
      {D.hasNote && (
        <div className="bg-accent-surface mb-3 flex gap-2 rounded-xl px-4 py-3">
          <span className="pt-0.5">
            <Icon name="note" size={18} />
          </span>
          <div className="min-w-0">
            <h3 className="font-body text-text text-base font-semibold">Note</h3>
            <p className="max-w-[65ch]">{D.note}</p>
            {D.longNote && (
              <button type="button" className={c.mo} onClick={D.noteGo}>
                {D.noteMore}
              </button>
            )}
          </div>
        </div>
      )}
      <section aria-labelledby="steps-h">
        <div className="mb-1 flex min-h-11 items-center justify-between">
          <h3 id="steps-h" className="text-xl">
            Steps
          </h3>
          {D.anyCustom && (
            <button type="button" className={c.lk} onClick={D.allGo}>
              {D.allT}
            </button>
          )}
        </div>
        {D.notReady && (
          <div className="pb-2">
            <p className="flex items-center gap-2">
              <Icon name="info" size={20} />
              <span>
                <strong className="font-semibold">Not ready to use yet</strong> · {D.todoN}
              </span>
            </p>
            <div className="flex flex-wrap gap-x-5 pl-7">
              {D.todo.map((x: V) => (
                <button key={x.t} type="button" className={c.lk}>
                  {x.t}
                </button>
              ))}
            </div>
          </div>
        )}
        {D.hasSteps && (
          <ol className="flex flex-col gap-2">
            {D.steps.map((s: V, i: number) =>
              s.isSup ? (
                <Supporting key={i} s={s} phone={phone} />
              ) : s.isSer ? (
                <Series key={i} s={s} width={width} />
              ) : (
                <Exercise key={i} s={s} phone={phone} />
              ),
            )}
          </ol>
        )}
      </section>
    </div>
  );
}
