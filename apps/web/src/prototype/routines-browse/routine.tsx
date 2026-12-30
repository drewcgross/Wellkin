/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). A routine on its own page (decision: the section 5 exception): previous and
// next, its header and actions, its steps, and Muscles and equipment beside them at 1440, after
// them below. Renders the canvas's view model `D` as drawn.
import { ActionMenu, AddAction, Button } from "@wellkin/core/web";
import { useState } from "react";
import { Bodies, c, Card, Icon, type IconName, Star, Swatch } from "./ui.tsx";
import { t, type Width } from "./text.tsx";

// oxlint-disable-next-line typescript/no-explicit-any -- the canvas's untyped view model
type V = any;

export interface RoutineActions {
  onCopy: (go: () => void) => void;
  /** Keeps a copy pending, so a story can show "Copying…". */
  holdCopy?: boolean;
  onRetire: () => void;
  onRestore: () => void;
}

import { Steps } from "./steps.tsx";

function Tags({ D }: { D: V }) {
  return (
    <>
      <div className="text-text-muted pb-1 text-sm">Your tags</div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {D.tags.map((x: string) => (
          <span key={x} className="bg-accent-surface rounded-full px-2.5 py-0.5">
            {x}
          </span>
        ))}
        <AddAction label={t("Add a tag")} />
      </div>
    </>
  );
}

function Figure({ D }: { D: V }) {
  return (
    <>
      {D.hasFig && (
        <>
          <div className="flex justify-center">
            <Bodies fill={D.f} w={91} h={200} gap={20} />
          </div>
          <div className="flex gap-2">
            <Swatch kind="primary" />
            <div>
              <div className="font-semibold">{D.by1}</div>
              <div className="text-sm">{D.prim}</div>
            </div>
          </div>
          {D.hasAlso && (
            <div className="flex gap-2">
              <Swatch kind="secondary" />
              <div>
                <div className="font-semibold">Secondary</div>
                <div className="text-sm">{D.also}</div>
              </div>
            </div>
          )}
        </>
      )}
      {D.noFig && <p className="text-text-muted">Muscles not specified</p>}
      {D.unk && <p className="text-text-muted text-sm">{D.unkT}</p>}
      {D.hasFig && (
        <div className="flex flex-col items-start">
          {D.canCount && (
            <button
              type="button"
              className={c.lk}
              aria-expanded={D.bymE === "true"}
              onClick={D.bymGo}
            >
              {D.bymT}
            </button>
          )}
          {D.bym && (
            <div className="w-full pb-2 text-sm">
              <ul className="grid grid-cols-1 gap-x-6">
                {D.counts.map((n: V) => (
                  <li key={n.name} className="flex justify-between gap-2 py-0.5">
                    <span className="font-semibold">{n.name}</span>
                    <span className="text-text-muted tabular-nums">{n.n}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" className={c.lk} onClick={D.goMuscle}>
            Find routines by muscle
          </button>
        </div>
      )}
    </>
  );
}

function Equipment({ D, v, rule }: { D: V; v: V; rule: boolean }) {
  return (
    <dl className={rule ? "border-border border-t pt-3" : ""}>
      <dt className="text-text-muted text-sm">Equipment</dt>
      {D.eqItems.map((e: V) => (
        <dd key={e.t} className="pt-1">
          <span className="font-semibold">{e.t}</span>
          {e.hasSub && <div className="text-text-muted text-sm">{e.sub}</div>}
        </dd>
      ))}
      {D.unkE && <dd className="pt-1 text-sm">Some exercises don’t say what they need.</dd>}
      {D.hasMiss && (
        <dd className="flex flex-col items-start">
          <button type="button" className={c.lk}>
            Update your equipment
          </button>
          <button type="button" className={c.lk} onClick={D.goFits}>
            Find routines that fit
          </button>
        </dd>
      )}
      {v.noeq && (
        <dd>
          <button type="button" className={c.lk}>
            List your equipment
          </button>
        </dd>
      )}
    </dl>
  );
}

function Support({ D, v, width }: { D: V; v: V; width: Width }) {
  const pad = width === "phone" ? "p-4" : "p-5";
  if (D.none)
    return (
      <section aria-label="Your tags" className={`card ${pad}`}>
        <Tags D={D} />
      </section>
    );
  const tags = (
    <div className="border-border border-t pt-3">
      <Tags D={D} />
    </div>
  );
  return (
    <section
      id="support"
      aria-label="Muscles and equipment"
      className={`card flex flex-col gap-3 ${pad}`}
    >
      <h3 className="text-lg">Muscles and equipment</h3>
      {width === "mid" ? (
        <div className="grid grid-cols-2 gap-8">
          <div className="flex flex-col gap-3">
            <Figure D={D} />
          </div>
          <div className="flex flex-col gap-3">
            <Equipment D={D} v={v} rule={false} />
            {tags}
          </div>
        </div>
      ) : (
        <>
          <Figure D={D} />
          <Equipment D={D} v={v} rule />
          {tags}
        </>
      )}
    </section>
  );
}

function Fact({
  icon,
  children,
  className = "",
}: {
  icon: IconName;
  children: string;
  className?: string;
}) {
  return (
    <li className={`inline-flex items-center gap-1.5 ${className}`}>
      <Icon name={icon} size={18} />
      <span>{children}</span>
    </li>
  );
}

function Header({
  D,
  width,
  actions,
  link,
}: {
  D: V;
  width: Width;
  actions: RoutineActions;
  link: boolean;
}) {
  const [copying, setCopying] = useState(false);
  const copy = () => {
    setCopying(true);
    if (actions.holdCopy) return;
    setTimeout(() => {
      setCopying(false);
      actions.onCopy(D.copyGo);
    }, 700);
  };
  return (
    <div
      className={`border-border flex flex-col gap-3 border-b ${width === "phone" ? "pb-3" : "pb-5"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <h2 className="text-3xl">{D.name}</h2>
            <Star fav={D.fav} label={D.favLabel} onToggle={D.toggle} />
          </div>
          <p className="text-text-muted">{D.by}</p>
          {D.inCol && (
            <button type="button" className={c.lk} onClick={D.goCol}>
              Part of {D.colName}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 @max-[327px]:gap-1 @max-[327px]:[&_button:not([aria-haspopup])_svg]:hidden">
          {D.canCopy && (
            <Button variant="secondary" disabled={copying} onClick={copy}>
              <Icon name="copy" size={20} />
              {copying ? "Copying…" : "Make a copy"}
            </Button>
          )}
          {D.isRet && (
            <Button variant="secondary" onClick={actions.onRestore}>
              <Icon name="restore" size={20} />
              Restore
            </Button>
          )}
          {D.canEdit && (
            <Button variant="secondary">
              <Icon name="edit" size={20} />
              Edit
            </Button>
          )}
          {D.canEdit && (
            <ActionMenu
              label={t("More actions")}
              items={[{ label: t("Retire"), onSelect: actions.onRetire }]}
            />
          )}
        </div>
      </div>
      {D.hasDesc && <p className="max-w-[65ch] text-lg">{D.desc}</p>}
      {D.isRet && (
        <p className="flex gap-2">
          <Icon name="info" size={20} />
          <span>Retired: it isn’t listed with your routines. Restore it to bring it back.</span>
        </p>
      )}
      {D.any && (
        <ul className="text-text-muted flex flex-wrap gap-x-5 gap-y-1">
          {D.hasActs && <Fact icon="activity">{D.act}</Fact>}
          <Fact icon="exercises">{D.count}</Fact>
          <Fact icon="clock">{D.time}</Fact>
          {D.isFit && (
            <Fact icon="check" className="text-primary">
              {D.eqs}
            </Fact>
          )}
          {D.notFit && (
            <Fact icon="info" className="text-text font-semibold">
              {D.eqs}
            </Fact>
          )}
          {D.hasRetEx && (
            <Fact icon="alert" className="text-text">
              Includes a retired exercise
            </Fact>
          )}
        </ul>
      )}
      {link && (
        <div>
          <button
            type="button"
            className={`${c.lk.replace("min-h-11", "min-h-6")} mb-2`}
            onClick={D.toAside}
          >
            Muscles and equipment
          </button>
        </div>
      )}
    </div>
  );
}

export function Routine({ v, width, actions }: { v: V; width: Width; actions: RoutineActions }) {
  const D = v.D;
  const wide = width === "wide";
  return (
    <div className={wide ? "max-w-280" : width === "phone" ? "flex flex-col gap-3" : ""}>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <button type="button" className={`${c.bk2} whitespace-nowrap`} onClick={v.back}>
          <Icon name="chevronLeft" size={16} />
          {v.backT}
        </button>
        {v.hasPos && (
          <div className="text-text-muted flex items-center text-sm">
            <button
              type="button"
              className={c.nb}
              aria-label="Previous routine"
              disabled={v.noPrev}
              onClick={v.prev}
            >
              <Icon name="chevronLeft" size={20} />
            </button>
            <span className="whitespace-nowrap">{v.pos}</span>
            <button
              type="button"
              className={c.nb}
              aria-label="Next routine"
              disabled={v.noNext}
              onClick={v.next}
            >
              <Icon name="chevronRight" size={20} />
            </button>
          </div>
        )}
      </div>
      {D.hasSibs && (
        <nav aria-label={D.colT} className="flex flex-wrap items-center gap-2 pb-3">
          <span className="text-text-muted text-sm">In this group</span>
          {D.sibs.map((b: V) => (
            <button
              key={b.t}
              type="button"
              className={c.mp}
              aria-current={b.cur}
              onClick={b.go}
              style={{ background: b.bg, borderColor: b.cur ? b.bd : undefined, fontWeight: b.wt }}
            >
              {b.t}
            </button>
          ))}
        </nav>
      )}
      {D.wasCopied && (
        <div
          role="status"
          className="bg-accent-surface mb-3 flex items-center gap-2 rounded-xl py-2 pr-2 pl-4"
        >
          <Icon name="check" size={20} />
          <span className="flex-1">
            Copied to your routines. Changing it won’t change the original.
          </span>
          <button type="button" className={c.nb} aria-label="Dismiss" onClick={D.copyOff}>
            <Icon name="x" size={16} />
          </button>
        </div>
      )}
      <div className={`flex flex-col ${width === "phone" ? "gap-3" : "gap-4"}`}>
        <Header D={D} width={width} actions={actions} link={!wide && D.any} />
        {wide ? (
          <div className="flex items-start gap-6">
            <Steps D={D} width={width} />
            <div className="w-86 shrink-0">
              <Support D={D} v={v} width={width} />
            </div>
          </div>
        ) : (
          <>
            <Steps D={D} width={width} />
            <Support D={D} v={v} width={width} />
            {v.hasNext && (
              <button type="button" className={c.nx} onClick={v.next}>
                <span>
                  <span className="text-text-muted block text-sm font-normal">Next</span>
                  {v.nextT}
                </span>
                <Icon name="chevronRight" size={20} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export { Card };
