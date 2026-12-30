/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296 Routines browse and detail composition). Throwaway: never merged.
// The canvas's local parts as Tailwind: its icons (lucide shapes, copied as drawn), the figures
// drawn from the sprite, and one class string per canvas class (.lk, .nb, .mp …). Hover on rows
// and cards is accent-surface at 50% (#296 decision 2); pressed is the library's bg-selected.
import type { ReactNode } from "react";
import { BACK, DEFS, FRONT, THUMB_BACK, THUMB_FRONT } from "./sprite.ts";

// ---------- icons

const PATHS = {
  chevronRight: <path d="m9 18 6-6-6-6" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  x: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  plus: (
    <>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  avoid: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m5.6 5.6 12.8 12.8" />
    </>
  ),
  copy: (
    <>
      <rect width="14" height="14" x="8" y="8" rx="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </>
  ),
  restore: (
    <>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </>
  ),
  edit: (
    <>
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      <path d="m15 5 4 4" />
    </>
  ),
  activity: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  exercises: <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16h.01" />
    </>
  ),
  note: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  updated: <path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size }: { name: IconName; size: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {PATHS[name]}
    </svg>
  );
}

/** A supporting step's icon, from the sprite: Warm-up, Rest, Cooldown, Instruction. */
export function StepIcon({ kind }: { kind: string }) {
  return (
    <svg
      aria-hidden
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <use href={`#rb-i${kind}`} />
    </svg>
  );
}

const STAR =
  "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";

/** The favourite star, after Training's FavouriteStar, for a routine (decision 4: local). */
export function Star({
  fav,
  label,
  onToggle,
}: {
  fav: string;
  label: string;
  onToggle: () => void;
}) {
  const on = fav === "true";
  return (
    <button
      type="button"
      className={c.star}
      aria-pressed={on}
      aria-label={label}
      onClick={onToggle}
    >
      <svg
        aria-hidden
        width={20}
        height={20}
        viewBox="0 0 24 24"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={on ? "fill-primary stroke-primary" : "stroke-text-muted fill-none"}
      >
        <path d={STAR} />
      </svg>
    </button>
  );
}

/** A disclosure chevron that turns a quarter when open. */
export function Turn({ open, size = 16 }: { open: boolean; size?: number }) {
  return (
    <span className={`inline-flex ${open ? "rotate-90" : ""}`}>
      <Icon name="chevronRight" size={size} />
    </span>
  );
}

// ---------- figures

/** The figure sprite (decision 3: local, from Training's anatomy paths). Once per page. */
export function Sprite() {
  return (
    <svg
      aria-hidden
      width={0}
      height={0}
      className="absolute"
      dangerouslySetInnerHTML={{ __html: `<defs>${DEFS}</defs>` }}
    />
  );
}

type Fills = Record<string, string>;
const fix = (v: string | undefined) => (v === "url(#hatch)" ? "url(#rb-hatch)" : v);

/** One full figure, front or back, at the board's size; regions pick a muscle when `pick` is given. */
export function Body({
  side,
  fill,
  w,
  h,
  pick,
}: {
  side: "front" | "back";
  fill: Fills;
  w: number;
  h: number;
  pick?: Record<string, () => void> | undefined;
}) {
  const ids = side === "front" ? FRONT : BACK;
  const p = side === "front" ? "F" : "B";
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 440"
      width={w}
      height={h}
      className="h-auto max-w-full min-w-0 shrink"
    >
      <use href="#rb-bd" />
      {ids.map((m) => (
        <g key={m} className={pick ? "cursor-pointer hover:brightness-80" : undefined}>
          <use
            href={`#rb-${p}${m}`}
            fill={fix(fill[m])}
            pointerEvents={pick ? "all" : undefined}
            onClick={pick?.[m]}
          />
        </g>
      ))}
    </svg>
  );
}

/** Front and back side by side, `gap` px apart, optionally labelled. */
export function Bodies({
  fill,
  w,
  h,
  gap,
  pick,
  labelled,
}: {
  fill: Fills;
  w: number;
  h: number;
  gap: number;
  pick?: Record<string, () => void> | undefined;
  labelled?: boolean | undefined;
}) {
  const one = (side: "front" | "back") =>
    labelled ? (
      <span key={side} className="text-text-muted flex flex-col items-center gap-1 text-xs">
        <Body side={side} fill={fill} w={w} h={h} pick={pick} />
        {side === "front" ? "Front" : "Back"}
      </span>
    ) : (
      <Body key={side} side={side} fill={fill} w={w} h={h} pick={pick} />
    );
  return (
    <span aria-hidden className="inline-flex max-w-full min-w-0 shrink" style={{ gap }}>
      {one("front")}
      {one("back")}
    </span>
  );
}

/** The small front/back pair in results and group cards (viewBox 8 0 184 440). */
export function Thumbs({ fill, w, h }: { fill: Fills; w: number; h: number }) {
  const one = (ids: readonly string[], p: string) => (
    <svg aria-hidden viewBox="8 0 184 440" width={w} height={h} className="shrink-0">
      <use href="#rb-tb" />
      {ids.map((m) => (
        <use key={m} href={`#rb-t${p}${m}`} fill={fill[m]} stroke={fill[m]} />
      ))}
    </svg>
  );
  return (
    <span aria-hidden className="inline-flex shrink-0 gap-1">
      {one(THUMB_FRONT, "F")}
      {one(THUMB_BACK, "B")}
    </span>
  );
}

/** A 12px legend swatch. */
export function Swatch({ kind }: { kind: "primary" | "secondary" }) {
  return (
    <span
      className={`mt-1.25 size-3 shrink-0 rounded-xs ${kind === "primary" ? "bg-figure-primary" : "bg-figure-secondary"}`}
    />
  );
}

// ---------- canvas classes

const pill =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm pointer-fine:min-h-8 focus-visible:rounded-full";

export const c = {
  lk: "text-primary hover:text-primary-hover inline-flex min-h-11 items-center gap-1 rounded-md text-left font-semibold",
  bk2: "text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1",
  nb: "focus-visible:-outline-offset-4 text-text hover:bg-accent-surface active:bg-selected inline-flex size-11 shrink-0 items-center justify-center rounded-lg disabled:cursor-default disabled:bg-transparent disabled:opacity-35",
  star: "hover:bg-accent-surface active:bg-selected inline-flex size-11 shrink-0 items-center justify-center rounded-lg",
  gh: "font-heading text-text-strong hover:text-primary -ml-1.5 inline-flex rounded-md px-1.5 focus-visible:-outline-offset-2 min-h-11 items-center gap-1 text-left font-bold",
  gh2: "text-text hover:text-primary inline-flex min-h-11 items-center gap-1 text-left font-semibold",
  mo: "mt-0.5 inline-block min-h-6 rounded-md font-semibold underline underline-offset-3",
  mp: `${pill} border-border-strong text-text hover:border-primary`,
  chip: `${pill} bg-accent-surface hover:border-primary border-transparent font-semibold`,
  cb: "accent-primary size-5 shrink-0",
  nm2: "text-text-strong text-left font-semibold underline underline-offset-3",
  // A row's open area: the name button stretched over the whole row.
  nmb: "text-text-strong text-left font-semibold after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus",
  eqb: "text-text hover:text-primary relative z-1 inline-flex rounded-md min-h-8 items-center gap-1 text-left hover:underline hover:underline-offset-3",
  wr: "border-border hover:bg-accent-surface/50 active:bg-selected relative border-t",
  cc: "border-border hover:border-accent-border hover:bg-accent-surface/50 active:bg-selected relative flex flex-col rounded-xl border p-4",
  nr: "text-text hover:bg-accent-surface/50 active:bg-selected flex w-full min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left leading-[1.45] aria-[current=true]:hover:bg-accent-surface",
  nx: "text-text-strong border-border bg-surface hover:bg-accent-surface/50 active:bg-selected flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left font-semibold",
  sb: "text-text-strong border-border-strong bg-surface hover:bg-accent-surface active:bg-selected inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border font-semibold",
  ex: "rounded-md hover:underline hover:underline-offset-3",
  muted: "text-text-muted",
};

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

/** A name whose hyphenated words never break at the hyphen: each such word is kept whole. */
export function Name({ t, nowrap = "whitespace-nowrap" }: { t: string; nowrap?: string }) {
  return (
    <>
      {String(t)
        .split(/(\S*-\S*)/)
        .map((part, i) =>
          part.includes("-") ? (
            <span key={i} className={nowrap}>
              {part}
            </span>
          ) : (
            part
          ),
        )}
    </>
  );
}
