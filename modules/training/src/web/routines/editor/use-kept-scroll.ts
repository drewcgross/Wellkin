import { type RefObject, useLayoutEffect, useRef } from "react";

/** Keeps where the panel or sheet around it is scrolled to in `kept`, and starts from there. */
export function useKeptScroll(kept: RefObject<number>) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let scroller = ref.current?.parentElement ?? null;
    while (scroller && getComputedStyle(scroller).overflowY !== "auto") {
      scroller = scroller.parentElement;
    }
    if (!scroller) return undefined;
    const box = scroller;
    box.scrollTop = kept.current;
    const keep = () => {
      kept.current = box.scrollTop;
    };
    box.addEventListener("scroll", keep);
    return () => box.removeEventListener("scroll", keep);
  }, [kept]);
  return ref;
}
