import { Info } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/**
 * An info button, `label`, that explains what stands before it: over the pointer, on focus or on a
 * tap, and read out as the button's description. Unlike a control's name in Core's `Tooltip`, what
 * it says shows nowhere else, so it wraps, a tap opens it, and the pointer can move onto it.
 * Escape, or a press anywhere else, closes it. It opens under the nearest positioned ancestor, from
 * its start and no wider than it: put it in a `relative` element that holds the text it explains.
 */
export function Explanation({
  label,
  describedBy,
  children,
}: {
  label: TrainingText;
  /** The id of what this explains, where several buttons on a page share the label. */
  describedBy?: string;
  children: ReactNode;
}) {
  const say = useTrainingText();
  const id = useId();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // How the press now ending began. Focus comes between, and would have opened it.
  const press = useRef<{ isMouse: boolean; wasOpen: boolean }>(undefined);
  // Wide enough to reach the button, and joined to it past any lines of text between them, so the
  // pointer can move onto it.
  const said = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const [tip, from] = [said.current, button.current];
    if (!open || tip === null || from === null) return;
    const end = from.offsetLeft + from.offsetWidth;
    tip.style.minWidth = `${end}px`;
    const below = from.offsetTop + from.offsetHeight;
    tip.style.setProperty("--between", `${Math.max(0, tip.offsetTop - below)}px`);
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const pressed = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !wrap.current?.contains(event.target)) setOpen(false);
    };
    const escaped = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", pressed);
    document.addEventListener("keydown", escaped);
    return () => {
      document.removeEventListener("pointerdown", pressed);
      document.removeEventListener("keydown", escaped);
    };
  }, [open]);
  return (
    <span
      ref={wrap}
      // For what it is on to tell being pointed at from this being.
      data-explanation
      className="inline-flex align-middle"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && document.activeElement !== button.current) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={say(label)}
        aria-describedby={describedBy === undefined ? id : `${describedBy} ${id}`}
        // Above a link that covers the card it is on, and no taller than the line it ends. Its
        // focus ring is drawn inside it, clear of the text around it.
        className="text-text-muted hover:text-text relative z-1 -my-3 inline-flex size-11 cursor-help items-center justify-center rounded-lg focus-visible:-outline-offset-10 pointer-fine:-my-2 pointer-fine:size-8 pointer-fine:focus-visible:-outline-offset-4"
        onPointerDown={(event) => {
          press.current = { isMouse: event.pointerType === "mouse", wasOpen: open };
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => {
          const began = press.current ?? { isMouse: false, wasOpen: open };
          press.current = undefined;
          // The mouse opened it on its way here; a second tap, or key, closes it.
          setOpen(began.isMouse || !began.wasOpen);
        }}
      >
        <Info aria-hidden className="size-4.5" />
      </button>
      {/* Clear of the button, which reaches below its line. The strip above it keeps it open while
          the pointer crosses what is between them. */}
      <span
        ref={said}
        id={id}
        role="tooltip"
        hidden={!open}
        className="bg-text text-surface absolute top-full left-0 z-10 mt-3.5 w-max max-w-[min(--spacing(70),100%)] rounded-lg px-3 py-2 text-sm font-normal break-words whitespace-normal before:absolute before:inset-x-0 before:bottom-full before:h-(--between) pointer-fine:mt-2"
      >
        {children}
      </span>
    </span>
  );
}
