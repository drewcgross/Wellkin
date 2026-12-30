/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). The Routines tab: one in-memory store, started from a board's state, rendered
// through the canvas's view model at the width the screen has. Retire keeps you on the page and
// offers Undo in the toast (decision 5); Make a copy is busy for a moment, then opens the copy.
import { PageLoad, toast } from "@wellkin/core/web";
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { Browse, FindSheet } from "./browse.tsx";
import { initialState, R, retire, view } from "./model.ts";
import { Routine } from "./routine.tsx";
import { t, useWidth, widthNow } from "./text.tsx";
import { c, Sprite } from "./ui.tsx";

// The 320 board's content is 288px wide; narrow rules follow the content's own width (decision:
// with the rail beside it a 390 phone has less room than the 320 board).
const NARROW_PX = 327;

// oxlint-disable-next-line typescript/no-explicit-any -- the canvas's untyped state
export type Init = Record<string, any>;

// The canvas keeps routines in a module-level list that copies and retiring change. Each page
// starts from the list as loaded, so one story's copy or retire doesn't carry into the next.
const LOADED = R.map((q: { retired?: number; flag?: string }) => ({
  retired: q.retired,
  flag: q.flag,
}));
function resetRoutines() {
  R.length = LOADED.length;
  R.forEach((q: object, i: number) => Object.assign(q, LOADED[i]));
}

export function RoutinesPage({ init = {} }: { init?: Init }) {
  const width = useWidth();
  const [st, setSt] = useState(() => {
    resetRoutines();
    return initialState({
      ...(widthNow() === "wide" ? {} : { phone: true, names: true }),
      ...init,
    });
  });
  const [, bump] = useReducer((n: number) => n + 1, 0);
  // oxlint-disable-next-line typescript/no-explicit-any -- the canvas's untyped state
  const setState = useCallback((o: any) => setSt((s: any) => ({ ...s, ...o })), []);
  useEffect(() => setState({ phone: width !== "wide" }), [width, setState]);
  const box = useRef<HTMLDivElement>(null);
  const forced = "thumbs" in init;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || forced) return;
    const fit = () => setState({ thumbs: el.clientWidth >= NARROW_PX });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [forced, setState]);

  const v = view(st, setState);
  const id: string = st.open;
  // Stories set `fail` to show a save that fails (board 67, Error column): the favourite, the
  // copy or the retire is refused and says so; nothing changes.
  const fail = (key: string) => () => toast.error(t(key), { render: (d) => d.key });
  if (st.fail === "fav") {
    const no = fail("Couldn’t save that. Try again.");
    for (const g of v.groups) for (const r of g.rows) r.toggle = no;
    if (v.D) v.D.toggle = no;
  }
  const actions = {
    holdCopy: st.fail === "hold",
    onCopy: (go: () => void) =>
      st.fail === "copy" ? fail("Couldn’t copy this routine. Try again.")() : go(),
    onRetire: () => {
      if (st.fail === "retire") return fail("Couldn’t retire this routine. Try again.")();
      retire(id, true);
      bump();
      toast.success(t("Routine retired"), {
        render: (d) => d.key,
        action: {
          kind: "undo",
          run: () => {
            retire(id, false);
            bump();
          },
        },
      });
    },
    onRestore: () => {
      retire(id, false);
      bump();
    },
  };

  return (
    <div ref={box} className="@container">
      <Sprite />
      {v.hasLoad && <PageLoad query={v.loadq}>{() => null}</PageLoad>}
      {v.missing && (
        <div className="flex flex-col items-start gap-1">
          <h2 className="text-2xl">This routine isn’t available</h2>
          <p className="text-text-muted">It may have been removed.</p>
          <button type="button" className={c.lk} onClick={v.back}>
            See all routines
          </button>
        </div>
      )}
      {v.finding && <Browse v={v} width={width} />}
      <FindSheet v={v} />
      {v.reading && <Routine v={v} width={width} actions={actions} />}
    </div>
  );
}
