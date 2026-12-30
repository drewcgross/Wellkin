/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). Reordering by the handle: pointer, touch and keyboard. The order changes as
// the routine moves; Escape puts it back.
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { by } from "./derive.ts";
import { scroller } from "./store.tsx";

export interface Lift {
  id: string;
  old: string[];
}

export function useReorder({
  order,
  setOrder,
  onMoved,
  onLift,
  initial,
}: {
  order: { current: string[] };
  setOrder: (ids: string[]) => void;
  /** Put down somewhere else: where it was, and its new position from 1. */
  onMoved: (id: string, at: number, old: string[]) => void;
  onLift: () => void;
  initial: Lift | null;
}) {
  const [lift, setLiftState] = useState(initial);
  const lifted = useRef(initial);
  const [said, setSaid] = useState("");
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const setLift = (next: Lift | null) => {
    lifted.current = next;
    setLiftState(next);
  };
  const place = (id: string, to: number) => {
    const ids = order.current;
    const n = Math.max(0, Math.min(ids.length - 1, to));
    if (ids.indexOf(id) === n) return;
    const next = ids.filter((z) => z !== id);
    next.splice(n, 0, id);
    setOrder(next);
    setSaid(`${by(id).name}, position ${n + 1} of ${next.length}`);
  };
  const drop = (cancel: boolean) => {
    const was = lifted.current;
    if (!was) return;
    stop.current?.();
    setLift(null);
    if (cancel) {
      setOrder(was.old);
      setSaid("Move cancelled");
      return;
    }
    const at = order.current.indexOf(was.id) + 1;
    const moved = was.old.join() !== order.current.join();
    if (moved) onMoved(was.id, at, was.old);
    setSaid(`${by(was.id).name}${moved ? ` put down at position ${at}` : " put back"}`);
  };
  const pick = (id: string) => {
    onLift();
    setLift({ id, old: [...order.current] });
  };
  // React moves the row in the page, which can take focus off its handle.
  const keepFocus = (id: string, change: () => void) => {
    flushSync(change);
    document.getElementById(`grip-${id}`)?.focus();
  };

  const grab = (id: string) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button || lifted.current) return;
    e.preventDefault();
    e.currentTarget.focus();
    const list = e.currentTarget.closest("ol");
    const box = scroller(list);
    let y = e.clientY;
    pick(id);
    const follow = () => {
      const others = [...(list?.querySelectorAll<HTMLElement>(".rr") ?? [])].filter(
        (row) => row.dataset.id !== id,
      );
      const above = others.filter((row) => {
        const r = row.getBoundingClientRect();
        return r.top + r.height / 2 < y;
      });
      place(id, above.length);
    };
    const move = (m: globalThis.PointerEvent) => {
      y = m.clientY;
      m.preventDefault();
      follow();
    };
    const up = () => drop(false);
    const cancel = () => drop(true);
    const key = (k: globalThis.KeyboardEvent) => {
      if (k.key === "Escape") drop(true);
    };
    const timer = setInterval(() => {
      if (!box) return;
      const edge = box.getBoundingClientRect();
      const by = y < edge.top + 70 ? -12 : y > edge.bottom - 110 ? 12 : 0;
      if (!by) return;
      box.scrollBy(0, by);
      follow();
    }, 16);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    stop.current = () => {
      clearInterval(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      stop.current = null;
    };
  };

  const keys = (id: string) => (e: KeyboardEvent) => {
    const on = lifted.current?.id === id;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (on) keepFocus(id, () => drop(false));
      else {
        pick(id);
        setSaid(`${by(id).name} picked up. Use the arrow keys to move it.`);
      }
    } else if (on && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      keepFocus(id, () => place(id, order.current.indexOf(id) + (e.key === "ArrowUp" ? -1 : 1)));
    } else if (on && e.key === "Escape") {
      e.preventDefault();
      keepFocus(id, () => drop(true));
    } else if (on && e.key === "Tab") drop(false);
  };

  return { lift, said, setSaid, grab, keys, clear: () => setLift(null) };
}
