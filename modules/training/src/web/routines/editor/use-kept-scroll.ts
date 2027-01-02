import { type RefObject, useLayoutEffect, useRef } from "react";
import { scrollerOf } from "../list-place.ts";

/** Keeps where the panel or sheet around it is scrolled to in `kept`, and starts from there. */
export function useKeptScroll(kept: RefObject<number>) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current && scrollerOf(ref.current);
    if (!box) return undefined;
    box.scrollTop = kept.current;
    const keep = () => {
      kept.current = box.scrollTop;
    };
    box.addEventListener("scroll", keep);
    return () => box.removeEventListener("scroll", keep);
  }, [kept]);
  return ref;
}
