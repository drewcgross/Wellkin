/* oxlint-disable -- PROTOTYPE (#242): throwaway, never merged. */
// PROTOTYPE (#242 Anatomy illustration). Throwaway: never merged.
// Agent-drawn front and back figures. Each muscle group is one or more original shapes on a
// flat silhouette; gaps in the page colour separate the shapes. Only the right half of the body
// is drawn: the left half is the same shapes mirrored about x = 100.

export type MuscleGroup =
  | "neck"
  | "traps"
  | "shoulders"
  | "chest"
  | "biceps"
  | "triceps"
  | "forearms"
  | "abdominals"
  | "obliques"
  | "upper back"
  | "lats"
  | "lower back"
  | "glutes"
  | "hip flexors"
  | "abductors"
  | "adductors"
  | "quadriceps"
  | "hamstrings"
  | "calves";

export type Involvement = "primary" | "secondary";
export type Worked = Partial<Record<MuscleGroup, Involvement>>;

export const FRONT_GROUPS: MuscleGroup[] = [
  "neck",
  "shoulders",
  "chest",
  "biceps",
  "forearms",
  "abdominals",
  "obliques",
  "hip flexors",
  "adductors",
  "quadriceps",
];
export const BACK_GROUPS: MuscleGroup[] = [
  "traps",
  "upper back",
  "lats",
  "lower back",
  "triceps",
  "glutes",
  "abductors",
  "hamstrings",
  "calves",
];

// Right-half shapes, viewBox 0 0 200 440.
const FRONT: Partial<Record<MuscleGroup, string[]>> = {
  neck: ["M101,56 L110,55 C111,61 113,66 116,69 L101,72 Z"],
  shoulders: ["M130,72 C144,69 156,77 157,94 L154,110 C149,100 141,92 131,88 Z"],
  chest: ["M102,76 L127,74 C133,82 137,92 139,101 C133,114 118,120 102,117 Z"],
  biceps: ["M142,104 C151,103 157,113 157,129 L155,160 C151,166 145,165 143,160 L140,121 Z"],
  forearms: ["M145,172 C153,168 162,172 165,185 L168,238 L157,242 L149,206 Z"],
  abdominals: [
    "M102,121 L116,121 L116,146 L102,146 Z",
    "M102,150 L116,150 L116,174 L102,174 Z",
    "M102,178 L116,178 L116,198 C111,206 106,210 102,211 Z",
  ],
  obliques: ["M120,121 L135,116 C138,140 137,168 132,194 L120,202 Z"],
  "hip flexors": ["M104,217 L123,206 L130,220 L113,238 Z"],
  adductors: ["M103,242 L113,239 L117,292 C111,298 106,292 104,282 Z"],
  quadriceps: ["M120,236 L133,224 C141,250 141,290 135,322 C129,331 122,331 118,323 L121,292 Z"],
};

const BACK: Partial<Record<MuscleGroup, string[]>> = {
  traps: ["M101,56 L109,57 C114,66 122,70 130,72 L116,84 L101,122 Z"],
  "upper back": ["M104,120 L118,86 L131,79 L139,96 L122,117 Z"],
  lats: ["M121,121 L140,101 C141,131 135,160 125,186 L110,178 Z"],
  "lower back": ["M102,182 L119,187 L122,209 L102,213 Z"],
  triceps: ["M143,96 C153,96 159,108 159,124 L155,162 L145,160 L141,116 Z"],
  glutes: ["M102,218 L131,211 C142,229 140,257 125,262 C113,263 104,257 102,248 Z"],
  abductors: ["M131,203 L136,201 C140,210 141,220 140,228 C138,222 135,215 131,210 Z"],
  hamstrings: ["M104,268 L132,266 C137,290 135,316 129,330 L112,330 C106,311 104,291 104,268 Z"],
  calves: [
    "M108,345 C116,338 130,338 134,351 C136,373 130,392 124,401 L114,401 C108,391 104,368 108,345 Z",
  ],
};

// Right-half silhouette: torso, arm, leg, foot. Head and neck are centred.
const BODY = [
  "M100,52 L112,52 C113,62 118,67 128,70 C146,68 158,78 160,96 L162,168 L170,238 L172,272 C168,282 158,282 155,272 L150,240 L141,172 L139,120 C138,150 136,180 136,204 C140,222 142,240 141,270 C140,300 138,320 134,336 C138,360 137,390 128,420 L130,434 L110,436 L112,420 C104,390 104,360 108,336 C104,300 102,262 100,246 Z",
];

export type Look = "dark" | "light" | "outline";

const LOOKS: Record<
  Look,
  {
    body: string;
    region: string;
    gap: string;
    gapWidth: number;
    primary: string;
    secondary: string;
  }
> = {
  dark: {
    body: "#2e3440",
    region: "#2e3440",
    gap: "var(--wk-bg)",
    gapWidth: 1.8,
    primary: "var(--wk-primary)",
    secondary: "color-mix(in oklab, var(--wk-primary) 45%, var(--wk-bg))",
  },
  light: {
    body: "color-mix(in oklab, var(--wk-text) 14%, var(--wk-bg))",
    region: "color-mix(in oklab, var(--wk-text) 22%, var(--wk-bg))",
    gap: "var(--wk-bg)",
    gapWidth: 1.8,
    primary: "var(--wk-primary)",
    secondary: "color-mix(in oklab, var(--wk-primary) 40%, var(--wk-bg))",
  },
  outline: {
    body: "var(--wk-bg)",
    region: "var(--wk-bg)",
    gap: "var(--wk-text-muted)",
    gapWidth: 1.2,
    primary: "var(--wk-primary)",
    secondary: "color-mix(in oklab, var(--wk-primary) 35%, var(--wk-bg))",
  },
};

function Half({ children }: { children: React.ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform="translate(200,0) scale(-1,1)">{children}</g>
    </>
  );
}

export function Figure({
  side,
  worked,
  look = "dark",
  height = 224,
  showUnmapped = false,
}: {
  side: "front" | "back";
  worked: Worked;
  look?: Look;
  height?: number;
  showUnmapped?: boolean;
}) {
  const palette = LOOKS[look];
  const shapes = side === "front" ? FRONT : BACK;
  const outlineStroke = look === "outline" ? palette.gap : "none";
  return (
    <svg
      viewBox="0 0 200 440"
      height={height}
      width={(height * 200) / 440}
      aria-hidden
      style={{ overflow: "visible" }}
    >
      <ellipse
        cx={100}
        cy={32}
        rx={17}
        ry={21}
        fill={palette.body}
        stroke={outlineStroke}
        strokeWidth={palette.gapWidth}
      />
      <Half>
        {BODY.map((d) => (
          <path
            key={d}
            d={d}
            fill={palette.body}
            stroke={outlineStroke}
            strokeWidth={palette.gapWidth}
          />
        ))}
        {Object.entries(shapes).map(([group, paths]) => {
          const involvement = worked[group as MuscleGroup];
          const fill =
            involvement === "primary"
              ? palette.primary
              : involvement === "secondary"
                ? palette.secondary
                : showUnmapped
                  ? palette.region
                  : palette.region;
          return paths!.map((d) => (
            <path
              key={d}
              d={d}
              fill={fill}
              stroke={palette.gap}
              strokeWidth={palette.gapWidth}
              strokeLinejoin="round"
            >
              <title>{group}</title>
            </path>
          ));
        })}
      </Half>
    </svg>
  );
}

const label = (group: MuscleGroup) => group.charAt(0).toUpperCase() + group.slice(1);

export function AnatomyPanel({
  worked,
  look = "dark",
  height = 224,
  legend = "beside",
}: {
  worked: Worked;
  look?: Look;
  height?: number;
  legend?: "beside" | "below" | "none";
}) {
  const primary = (Object.keys(worked) as MuscleGroup[]).filter((g) => worked[g] === "primary");
  const secondary = (Object.keys(worked) as MuscleGroup[]).filter((g) => worked[g] === "secondary");
  const empty = primary.length === 0 && secondary.length === 0;
  const palette = LOOKS[look];
  const text = empty
    ? "Muscles not specified"
    : [
        primary.length ? `Primary: ${primary.map(label).join(", ")}` : null,
        secondary.length ? `Secondary: ${secondary.map(label).join(", ")}` : null,
      ]
        .filter(Boolean)
        .join(". ");
  return (
    <figure
      className={`flex gap-4 ${legend === "below" ? "flex-col items-start" : "flex-row items-center"}`}
    >
      <div
        className="flex gap-3"
        role="img"
        aria-label={empty ? "Muscles not specified" : `Muscles worked. ${text}`}
      >
        <div className="flex flex-col items-center gap-1">
          <Figure side="front" worked={worked} look={look} height={height} />
          {height >= 160 ? <span className="text-text-muted text-xs">Front</span> : null}
        </div>
        <div className="flex flex-col items-center gap-1">
          <Figure side="back" worked={worked} look={look} height={height} />
          {height >= 160 ? <span className="text-text-muted text-xs">Back</span> : null}
        </div>
      </div>
      {legend === "none" ? null : (
        <figcaption className="flex max-w-56 flex-col gap-2 text-sm" aria-hidden>
          {empty ? (
            <span className="text-text-muted">Muscles not specified</span>
          ) : (
            <>
              {primary.length ? (
                <div className="flex items-start gap-2">
                  <span
                    className="mt-1 size-3 shrink-0 rounded-sm"
                    style={{ background: palette.primary }}
                  />
                  <span>
                    <span className="font-medium">Primary</span>
                    <br />
                    {primary.map(label).join(", ")}
                  </span>
                </div>
              ) : null}
              {secondary.length ? (
                <div className="flex items-start gap-2">
                  <span
                    className="mt-1 size-3 shrink-0 rounded-sm"
                    style={{ background: palette.secondary }}
                  />
                  <span>
                    <span className="font-medium">Secondary</span>
                    <br />
                    {secondary.map(label).join(", ")}
                  </span>
                </div>
              ) : null}
            </>
          )}
        </figcaption>
      )}
    </figure>
  );
}
