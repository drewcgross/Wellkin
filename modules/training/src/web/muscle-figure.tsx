import { LOCALE } from "@wellkin/core";
import { type BodySide, MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import { BODY, HEAD, regionsOf } from "./anatomy-regions.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/** The muscle group ids an exercise works, each primary or secondary. */
export interface MusclesWorked {
  primary: readonly string[];
  secondary: readonly string[];
}

type Involvement = "primary" | "secondary" | "neutral";

const REGION_FILL: Record<Involvement, string> = {
  primary: "fill-figure-primary",
  secondary: "fill-figure-secondary",
  neutral: "fill-figure-neutral",
};

/** The sizes the approved boards draw one view of the body at. */
const SIZE = {
  /** On an exercise's page: 192 px tall when the space is narrow and 224 px when wide. */
  exercise: "aspect-[200/440] h-48 w-auto @2xl:h-56",
  /** Beside a routine's steps. */
  routine: "h-50 w-22.75",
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
 */
export function MuscleFigure({
  side,
  worked,
  size = "exercise",
}: {
  side: BodySide;
  worked: MusclesWorked;
  size?: keyof typeof SIZE;
}) {
  return (
    <svg data-testid="muscle-figure" viewBox="0 0 200 440" aria-hidden className={SIZE[size]}>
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
              className={`stroke-surface ${REGION_FILL[involvementOf(worked, group.id)]}`}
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

/**
 * The front and back of the body at a list row's size, only the `primary` groups drawn on it: at
 * this size a second tint and the lines between groups can't be told apart. Hidden from assistive
 * technology, as `MuscleFigure` is.
 */
export function MuscleThumbnail({ primary }: { primary: readonly string[] }) {
  return (
    <span data-testid="muscle-thumbnail" aria-hidden className="inline-flex shrink-0 gap-1">
      {(["front", "back"] as const).map((side) => (
        <svg key={side} viewBox="8 0 184 440" className="h-21 w-8.75 shrink-0">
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
            {primary.flatMap((id) =>
              regionsOf(side, id).map((d) => (
                <path
                  key={d}
                  d={d}
                  className="fill-figure-primary stroke-figure-primary"
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
              )),
            )}
          </Mirrored>
        </svg>
      ))}
    </span>
  );
}

/** The colour that `kind` is drawn in, beside its name in a legend. */
export const Swatch = ({ kind }: { kind: "primary" | "secondary" }) => (
  <svg viewBox="0 0 12 12" aria-hidden className="size-3 shrink-0">
    <rect width="12" height="12" rx="2" className={REGION_FILL[kind]} />
  </svg>
);

/** The names of the groups in `ids`, head to foot, as one list. */
const namesOf = (ids: readonly string[]): string =>
  new Intl.ListFormat(LOCALE, { type: "conjunction" }).format(
    MUSCLE_GROUPS.filter((group) => ids.includes(group.id)).map((group) => group.name),
  );

/**
 * The muscle groups an exercise works: the front and back figure with a Primary/Secondary legend
 * that lists them, beside it when wide and below it when narrow. Nothing at all without muscle
 * information, rather than an all-neutral body.
 */
export function MusclesPanel({ worked }: { worked: MusclesWorked }) {
  const say = useTrainingText();
  if (worked.primary.length === 0 && worked.secondary.length === 0) return null;
  const legend = (["primary", "secondary"] as const).filter((kind) => worked[kind].length > 0);
  return (
    <div
      role="group"
      aria-label={say({ key: "modules.training.muscles.title" })}
      className="flex flex-col items-start gap-5 @2xl:flex-row @2xl:items-center"
    >
      <div className="flex gap-3" aria-hidden>
        {(["front", "back"] as const).map((side) => (
          <div key={side} className="flex flex-col items-center gap-1">
            <MuscleFigure side={side} worked={worked} />
            <span className="text-text-muted text-xs">{say(SIDE_LABEL[side])}</span>
          </div>
        ))}
      </div>
      <dl className="flex max-w-60 flex-col gap-3 text-sm">
        {legend.map((kind) => (
          <div key={kind}>
            <dt className="flex items-center gap-2 font-medium">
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
