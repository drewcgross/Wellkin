import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { movedTo } from "./group-draft.ts";

/** Marks a row the routines are ordered by, with the routine's id. */
export const REORDERED = "data-reorder";

/** How close to an edge of what scrolls a drag scrolls it; more at the foot, under the save bar. */
const EDGE = { top: 70, bottom: 110 };
const SCROLL = { by: 12, everyMs: 16 };

interface Lift {
  id: string;
  name: string;
  by: "pointer" | "keyboard";
  /** The order to go back to. */
  was: readonly string[];
}

function scrollerOf(element: Element): HTMLElement | null {
  let parent = element.parentElement;
  while (parent && getComputedStyle(parent).overflowY !== "auto") parent = parent.parentElement;
  return parent;
}

/**
 * Reordering by a row's handle, with a mouse, a finger or the keyboard. The order changes as the
 * row moves, so the page shows where it would land; Escape puts it back, and leaving a handle that
 * the keyboard picked up puts it down. Each step is `said`, for a live region.
 */
export function useReorder({
  order,
  onOrder,
  onDropped,
}: {
  order: readonly string[];
  onOrder: (order: readonly string[]) => void;
  /** It was put down in a new place, counted from 1; `was` is the order before. */
  onDropped: (row: { id: string; name: string }, position: number, was: readonly string[]) => void;
}) {
  const say = useTrainingText();
  const [lifted, setLifted] = useState<Lift | null>(null);
  const [said, setSaid] = useState("");
  // What a listener on the window reads: the render that added it is long gone.
  const lift = useRef<Lift | null>(null);
  const now = useRef(order);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  // Moving a row in the page can take focus off its handle. A new object each time, so that every
  // key press puts it back.
  const [moved, setMoved] = useState<{ handle: HTMLElement } | null>(null);
  useLayoutEffect(() => {
    moved?.handle.focus();
    // The row's scroll margin keeps it clear of the save bar, which is over the foot of the page.
    moved?.handle.closest(`[${REORDERED}]`)?.scrollIntoView({ block: "nearest" });
  }, [moved]);

  const announce = (text: TrainingText) => setSaid(say(text));
  const hold = (next: Lift | null) => {
    lift.current = next;
    setLifted(next);
  };
  const reorder = (next: readonly string[]) => {
    now.current = next;
    onOrder(next);
  };
  const pickUp = ({ id, name }: { id: string; name: string }, by: Lift["by"]) => {
    now.current = order;
    hold({ id, name, by, was: order });
  };
  const place = ({ id, name }: Lift, to: number) => {
    const ids = now.current;
    const from = ids.indexOf(id);
    const at = Math.max(0, Math.min(ids.length - 1, to));
    if (at === from) return;
    reorder(movedTo(ids, from, at));
    announce({
      key: "modules.training.administration.groups.reorder.at",
      values: { name, position: String(at + 1), count: String(ids.length) },
    });
  };
  const letGo = () => {
    stop.current?.();
    const held = lift.current;
    hold(null);
    return held;
  };
  const putDown = () => {
    const held = letGo();
    if (held === null) return;
    const { id, name, was } = held;
    const position = now.current.indexOf(id) + 1;
    const isMoved = position !== was.indexOf(id) + 1;
    if (isMoved) onDropped({ id, name }, position, was);
    announce(
      isMoved
        ? {
            key: "modules.training.administration.groups.reorder.dropped",
            values: { name, position: String(position) },
          }
        : { key: "modules.training.administration.groups.reorder.back", values: { name } },
    );
  };
  const cancel = () => {
    const held = letGo();
    if (held === null) return;
    reorder(held.was);
    announce({ key: "modules.training.administration.groups.reorder.cancelled" });
  };

  // Wherever focus is: a drag doesn't move it, and needs no ring to show what it holds.
  const cancelOnEscape = (key: globalThis.KeyboardEvent) => {
    if (key.key !== "Escape") return;
    key.preventDefault();
    cancel();
  };

  const drag = (row: { id: string; name: string }) => (event: PointerEvent<HTMLButtonElement>) => {
    const list = event.currentTarget.closest("ol");
    if (event.button !== 0 || lift.current?.by === "pointer" || list === null) return;
    event.preventDefault();
    // One the keyboard still holds: a drag may not take focus from it, so it isn't left.
    putDown();
    const pointer = event.pointerId;
    let y = event.clientY;
    pickUp(row, "pointer");
    const follow = () => {
      const held = lift.current;
      if (held === null) return;
      const above = [...list.querySelectorAll<HTMLElement>(`[${REORDERED}]`)].filter((each) => {
        const { top, height } = each.getBoundingClientRect();
        return each.getAttribute(REORDERED) !== row.id && top + height / 2 < y;
      });
      place(held, above.length);
    };
    const onMove = (move: globalThis.PointerEvent) => {
      if (move.pointerId !== pointer) return;
      move.preventDefault();
      y = move.clientY;
      follow();
    };
    const onUp = (lifting: globalThis.PointerEvent) => {
      if (lifting.pointerId === pointer) putDown();
    };
    const onCancel = (lost: globalThis.PointerEvent) => {
      if (lost.pointerId === pointer) cancel();
    };
    const box = scrollerOf(list);
    const scrolling = setInterval(() => {
      if (box === null) return;
      const { top, bottom } = box.getBoundingClientRect();
      const by = y < top + EDGE.top ? -SCROLL.by : y > bottom - EDGE.bottom ? SCROLL.by : 0;
      if (by === 0) return;
      box.scrollBy(0, by);
      follow();
    }, SCROLL.everyMs);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", cancelOnEscape);
    stop.current = () => {
      clearInterval(scrolling);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", cancelOnEscape);
      stop.current = null;
    };
  };

  const press =
    (row: { id: string; name: string }) => (event: KeyboardEvent<HTMLButtonElement>) => {
      const held = lift.current;
      if (held?.by === "pointer") return;
      const handle = event.currentTarget;
      const keepingFocus = (change: () => void) => {
        event.preventDefault();
        change();
        setMoved({ handle });
      };
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (event.repeat) return;
        if (held !== null) {
          keepingFocus(putDown);
          return;
        }
        pickUp(row, "keyboard");
        announce({
          key: "modules.training.administration.groups.reorder.lifted",
          values: { name: row.name },
        });
      } else if (held === null) {
        return;
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        const by = event.key === "ArrowUp" ? -1 : 1;
        keepingFocus(() => place(held, now.current.indexOf(held.id) + by));
      } else if (event.key === "Escape") {
        keepingFocus(cancel);
      }
    };
  const leave = (event: FocusEvent<HTMLButtonElement>) => {
    // Another window took the focus, and gives it back.
    if (document.activeElement === event.currentTarget) return;
    if (lift.current?.by === "keyboard") putDown();
  };

  return {
    /** The routine picked up, by its id. */
    lifted: lifted?.id ?? null,
    said,
    handleOf: (row: { id: string; name: string }) => ({
      onPointerDown: drag(row),
      onKeyDown: press(row),
      onBlur: leave,
    }),
  };
}
