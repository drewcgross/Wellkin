import { useId } from "react";
import { type BodySide, MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import { BODY, HEAD, regionsOf } from "./anatomy-regions.ts";
import { listOf } from "./names-text.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/** The muscle group ids an exercise works, each primary or secondary. */
export interface MusclesWorked {
  primary: readonly string[];
  secondary: readonly string[];
}

type Involvement = "primary" | "secondary" | "neutral";

/** What a figure does with the muscle a pointer picks on it. */
type OnPick = (id: string) => void;

const REGION_FILL: Record<Involvement, string> = {
  primary: "fill-figure-primary",
  secondary: "fill-figure-secondary",
  neutral: "fill-figure-neutral",
};

/** The sizes the approved boards draw one view of the body at. */
const SIZE = {
  /** On an exercise's page: 192 px tall when the space is narrow, less where two don't fit, and
   *  224 px when wide. */
  exercise:
    "aspect-[200/440] h-auto w-[calc(12rem*200/440)] max-w-full @2xl:w-[calc(14rem*200/440)]",
  /** Beside a routine's steps. */
  routine: "h-50 w-22.75",
  /** On a group of routines' page; smaller on a phone. */
  group: "aspect-[200/440] h-32 w-auto sm:h-44",
  /** Over a group's routines in its editor; smaller on a phone, and beside one's steps there. */
  coverage: "h-31.25 w-13 sm:h-36 sm:w-15",
  preview: "h-31.25 w-13",
  /** Choosing muscles beside a list. */
  panel: "h-56 w-25.5",
  /** Choosing muscles in a sheet over it; smaller where two don't fit. */
  sheet: "aspect-[136/300] h-auto w-34 max-w-full",
} as const;

const SIDE_LABEL: Record<BodySide, TrainingText> = {
  front: { key: "modules.training.muscles.front" },
  back: { key: "modules.training.muscles.back" },
};

const LEGEND_LABEL: Record<"primary" | "secondary", TrainingText> = {
  primary: { key: "modules.training.muscles.primary" },
  secondary: { key: "modules.training.muscles.secondary" },
};

const involvementOf = (worked: MusclesWorked, id: string): Involvement => {
  if (worked.primary.includes(id)) return "primary";
  if (worked.secondary.includes(id)) return "secondary";
  return "neutral";
};

function Mirrored({ children }: { children: React.ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform="translate(200,0) scale(-1,1)">{children}</g>
    </>
  );
}

/**
 * One view of the body, each muscle group's regions coloured by how `worked` classifies it;
 * neutral means only "not classified", never "not worked". Hidden from assistive technology: the
 * text lists beside it carry the classification. Each region's title names its group on hover.
 * Groups `avoided` are hatched. With `onPick`, clicking a region picks its group: for a pointer
 * only, so what shows it offers the same groups by name.
 */
export function MuscleFigure({
  side,
  worked,
  avoided = [],
  size = "exercise",
  onPick,
}: {
  side: BodySide;
  worked: MusclesWorked;
  avoided?: readonly string[];
  size?: keyof typeof SIZE;
  onPick?: OnPick | undefined;
}) {
  const hatch = `${useId()}-hatch`;
  return (
    <svg data-testid="muscle-figure" viewBox="0 0 200 440" aria-hidden className={SIZE[size]}>
      {avoided.length > 0 && (
        <pattern
          id={hatch}
          width={9}
          height={9}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width={9} height={9} className="fill-surface" />
          <rect width={4} height={9} className="fill-text-strong" />
        </pattern>
      )}
      {/* A faint outline, stroked first and half covered by the fill, so only its outer edge
          shows. The half body is open on the midline, so no seam shows there. */}
      <g className="stroke-figure-outline" fill="none" strokeWidth={2.4} strokeLinejoin="round">
        <path d={HEAD} />
        <Mirrored>
          <path d={BODY} />
        </Mirrored>
      </g>
      <path d={HEAD} className="fill-figure-body" />
      <Mirrored>
        <path d={`${BODY} Z`} className="fill-figure-body" />
      </Mirrored>
      <Mirrored>
        {MUSCLE_GROUPS.flatMap((group) =>
          regionsOf(side, group.id).map((d) => (
            <path
              key={d}
              d={d}
              data-muscle={group.id}
              fill={avoided.includes(group.id) ? `url(#${hatch})` : undefined}
              className={`stroke-surface ${avoided.includes(group.id) ? "" : REGION_FILL[involvementOf(worked, group.id)]} ${onPick ? "cursor-pointer hover:brightness-80" : ""}`}
              onClick={onPick && (() => onPick(group.id))}
              strokeWidth={1.8}
              strokeLinejoin="round"
            >
              <title>{group.name}</title>
            </path>
          )),
        )}
      </Mirrored>
    </svg>
  );
}

/** The front and back figures side by side, each named under it. */
export function FigurePair({
  size,
  ...figure
}: {
  size: "exercise" | "panel" | "sheet";
  worked: MusclesWorked;
  avoided?: readonly string[];
  onPick?: OnPick;
}) {
  const say = useTrainingText();
  return (
    <div className={`flex ${PAIR[size]}`} aria-hidden>
      {(["front", "back"] as const).map((side) => (
        <div key={side} className="flex min-w-0 flex-col items-center gap-1">
          <MuscleFigure side={side} size={size} {...figure} />
          <span className="text-text-muted text-xs">{say(SIDE_LABEL[side])}</span>
        </div>
      ))}
    </div>
  );
}

const PAIR = { exercise: "gap-3", panel: "justify-center gap-3", sheet: "justify-center gap-5" };

const THUMBNAIL = {
  row: "h-21 w-8.75",
  group: "h-18 w-7.5",
  member: "h-12 w-5",
  library: "h-10.75 w-4.5",
};

/**
 * The front and back of the body at a list row's size, only the `primary` groups drawn on it: at
 * this size a second tint and the lines between groups can't be told apart. `sought` are groups
 * the user looks for that aren't primary: the one other tint. Hidden from assistive technology, as
 * `MuscleFigure` is.
 */
export function MuscleThumbnail({
  primary,
  sought = [],
  size = "row",
}: {
  primary: readonly string[];
  sought?: readonly string[];
  /**
   * Beside a routine in a list, or smaller: one of several on a group of routines (`group`), or
   * beside each where the group is edited (`member`), or in the list to add from (`library`).
   */
  size?: keyof typeof THUMBNAIL;
}) {
  const drawn = [
    ...sought.map((id) => ({ id, look: "fill-figure-secondary stroke-figure-secondary" })),
    ...primary.map((id) => ({ id, look: "fill-figure-primary stroke-figure-primary" })),
  ];
  return (
    <span data-testid="muscle-thumbnail" aria-hidden className="inline-flex shrink-0 gap-1">
      {(["front", "back"] as const).map((side) => (
        <svg key={side} viewBox="8 0 184 440" className={`shrink-0 ${THUMBNAIL[size]}`}>
          <g
            className="fill-figure-body stroke-figure-outline"
            strokeWidth={4}
            strokeLinejoin="round"
          >
            <path d={HEAD} />
            <Mirrored>
              <path d={BODY} />
            </Mirrored>
          </g>
          <Mirrored>
            {drawn.flatMap(({ id, look }) =>
              regionsOf(side, id).map((d) => (
                <path key={d} d={d} className={look} strokeWidth={3} strokeLinejoin="round" />
              )),
            )}
          </Mirrored>
        </svg>
      ))}
    </span>
  );
}

/**
 * A routine as one of a group's: its primary muscles, or without any its secondary ones, which are
 * then all there is to shade.
 */
export const RoutineThumbnail = ({
  muscles,
  size,
}: {
  muscles: { primary: readonly { id: string }[]; secondary: readonly string[] };
  size: "group" | "member" | "library";
}) => (
  <MuscleThumbnail
    size={size}
    primary={muscles.primary.map(({ id }) => id)}
    sought={muscles.primary.length > 0 ? [] : muscles.secondary}
  />
);

/** The colour that `kind` is drawn in, beside its name in a legend. */
export const Swatch = ({ kind }: { kind: "primary" | "secondary" }) => (
  <svg viewBox="0 0 12 12" aria-hidden className="size-3 shrink-0">
    <rect width="12" height="12" rx="2" className={REGION_FILL[kind]} />
  </svg>
);

/** The names of the groups in `ids`, head to foot, as one phrase. */
const namesOf = (ids: readonly string[]): string =>
  listOf(MUSCLE_GROUPS.filter((group) => ids.includes(group.id)).map((group) => group.name));

/**
 * The muscle groups an exercise works: the front and back figure with a Primary/Secondary legend
 * that lists them, beside it when wide and below it when narrow. Nothing at all without muscle
 * information, rather than an all-neutral body.
 */
export function MusclesPanel({
  worked,
  legend: legendSize = "small",
}: {
  worked: MusclesWorked;
  /** The names' size: small beside the exercise's facts, or the text's own among prose. */
  legend?: "small" | "text";
}) {
  const say = useTrainingText();
  if (worked.primary.length === 0 && worked.secondary.length === 0) return null;
  const legend = (["primary", "secondary"] as const).filter((kind) => worked[kind].length > 0);
  return (
    <div
      role="group"
      aria-label={say({ key: "modules.training.muscles.title" })}
      className="flex flex-col items-start gap-5 @2xl:flex-row @2xl:items-center"
    >
      <FigurePair size="exercise" worked={worked} />
      <dl className={`flex max-w-60 flex-col gap-3 ${legendSize === "small" ? "text-sm" : ""}`}>
        {legend.map((kind) => (
          <div key={kind}>
            <dt
              className={`flex items-center gap-2 ${legendSize === "small" ? "font-medium" : "font-semibold"}`}
            >
              <Swatch kind={kind} />
              {say(LEGEND_LABEL[kind])}
            </dt>
            <dd className="pl-5">{namesOf(worked[kind])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
