/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The canvas's local parts: its icons, the figures drawn from the sprite, and
// the muscle explanation (its own component, not Core's Tooltip: decision of 2026-12-30).
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { Routine } from "./data.ts";
import { type Fills, type Gaps, thumbFills } from "./derive.ts";
import { BACK, DEFS, FRONT, THUMB_BACK, THUMB_FRONT } from "./sprite.ts";

const PATHS = {
  chevronRight: <path d="m9 18 6-6-6-6" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  plus: <path d="M5 12h14M12 5v14" />,
  check: <path d="M20 6 9 17l-5-5" />,
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </>
  ),
  ok: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  hidden: (
    <>
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </>
  ),
  activity: (
    <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
  ),
  grip: (
    <>
      {[6, 12, 18].flatMap((cy) =>
        [9, 15].map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1" />),
      )}
    </>
  ),
} as const;

export function Icon({
  name,
  size = 20,
  color = "currentColor",
}: {
  name: keyof typeof PATHS;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="ic"
    >
      {PATHS[name]}
    </svg>
  );
}
export const SUCCESS = "var(--wk-success)";

/** The figure sprite, once per page; figures <use> its parts by id. */
export function Sprite() {
  return (
    <svg
      aria-hidden
      width={0}
      height={0}
      style={{ position: "absolute" }}
      dangerouslySetInnerHTML={{ __html: `<defs>${DEFS}</defs>` }}
    />
  );
}

/** A routine's small front and back pair. */
export function Thumbs({ r, w, h, gap }: { r: Routine; w: number; h: number; gap: number }) {
  const fill = thumbFills(r);
  const one = (ids: readonly string[], side: string) => (
    <svg aria-hidden viewBox="8 0 184 440" width={w} height={h} className="ic">
      <use href="#rb-tb" />
      {ids.map((m) => (
        <use key={m} href={`#rb-t${side}${m}`} fill={fill[m]} stroke={fill[m]} />
      ))}
    </svg>
  );
  return (
    <span aria-hidden className="pair" style={{ gap }}>
      {one(THUMB_FRONT, "F")}
      {one(THUMB_BACK, "B")}
    </span>
  );
}

/** The full front and back pair. */
export function Bodies({ fill, w, h }: { fill: Fills; w: number; h: number }) {
  const one = (ids: readonly string[], side: string) => (
    <svg aria-hidden viewBox="0 0 200 440" width={w} height={h} className="ic">
      <use href="#rb-bd" />
      {ids.map((m) => (
        <use key={m} href={`#rb-${side}${m}`} fill={fill[m]} />
      ))}
    </svg>
  );
  return (
    <span aria-hidden className="pair" style={{ gap: 10 }}>
      {one(FRONT, "F")}
      {one(BACK, "B")}
    </span>
  );
}

export function Counts({
  counts,
  one,
}: {
  counts: { name: string; sets: string }[];
  one?: boolean;
}) {
  return (
    <ul className={`ct ${one ? "ct1" : ""}`}>
      {counts.map((n) => (
        <li key={n.name}>
          <span className="b2">{n.name}</span>
          <span className="fs">{n.sets}</span>
        </li>
      ))}
    </ul>
  );
}

/** What the counts can't say: work without sets, and exercises with no muscles named. */
export function GapNotes({ gaps }: { gaps: Gaps }) {
  if (!gaps.timed && !gaps.unknown) return null;
  return (
    <div className="nts">
      {gaps.timed && <p className="fs">{gaps.timed}</p>}
      {gaps.unknown && (
        <div className="vs">
          <Icon name="info" size={18} />
          <div>
            <p className="b2 sm">Muscle information is incomplete</p>
            <p className="fs">{gaps.unknown}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Why diagrams are unshaded. Opens on hover, keyboard focus and tap; Escape or a press elsewhere
 * closes it. The text describes the button whether or not it shows, so it is read out.
 */
export function Explanation({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <span
      ref={wrap}
      className="tipw"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse" && document.activeElement !== button.current) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="tipb"
        aria-label={label}
        aria-describedby={id}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
      >
        <Icon name="info" size={18} />
      </button>
      <span role="tooltip" id={id} className="tipt" hidden={!open}>
        {children}
      </span>
    </span>
  );
}
