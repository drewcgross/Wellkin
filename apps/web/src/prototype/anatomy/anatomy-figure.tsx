/* oxlint-disable -- PROTOTYPE (#242): throwaway, never merged. */
// PROTOTYPE (#242 Anatomy illustration). Throwaway: never merged.
// Agent-drawn front and back figures, light silhouette. A muscle group maps to any number of
// paths on either view, wherever it is visible from that side. Only the figure's right half is
// drawn; the left is the same paths mirrored about x = 100. The silhouette has no stroke, so the
// halves meet without a seam; the gaps between regions on the midline read as the linea alba and
// the spine.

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

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "neck",
  "traps",
  "shoulders",
  "chest",
  "biceps",
  "triceps",
  "forearms",
  "abdominals",
  "obliques",
  "upper back",
  "lats",
  "lower back",
  "glutes",
  "hip flexors",
  "abductors",
  "adductors",
  "quadriceps",
  "hamstrings",
  "calves",
];

export type Involvement = "primary" | "secondary";
export type Worked = Partial<Record<MuscleGroup, Involvement>>;

type Regions = Partial<Record<MuscleGroup, string[]>>;

// viewBox 0 0 200 440, figure's right half (viewer's right on the front view).
const FRONT: Regions = {
  neck: ["M103,50 L109,50 C111,57 113,63 116,69 L108,73 C106,64 104,57 103,50 Z"],
  traps: ["M111,59 C114,65 121,69 131,71 C126,74 120,75 116,74 C113,70 111,65 111,59 Z"],
  shoulders: [
    "M134,76 C146,75 156,83 158,97 C159,107 157,115 153,121 C148,109 142,98 133,90 C130,85 130,79 134,76 Z",
  ],
  chest: [
    "M102,79 C112,76 124,76 131,83 C137,90 140,99 139,107 C134,117 122,121 110,120 C105,119 102,116 102,112 Z",
  ],
  biceps: [
    "M142,106 C149,104 155,110 158,123 C161,137 161,150 158,159 C154,162 150,160 148,154 C145,140 142,124 142,106 Z",
  ],
  forearms: [
    "M152,169 C158,165 166,165 170,171 C175,187 178,209 179,229 L172,231 C166,213 160,195 153,177 Z",
  ],
  abdominals: [
    "M103,124 C108,123 113,123 117,125 L117,144 C112,146 107,146 103,145 Z",
    "M103,149 L117,148 L117,168 L103,169 Z",
    "M103,173 L117,172 L116,191 C112,198 108,206 103,213 Z",
  ],
  obliques: [
    "M121,124 C127,121 132,119 135,119 C135,140 133,165 130,188 C128,198 124,203 120,206 C120,180 121,150 121,124 Z",
  ],
  "hip flexors": [
    "M107,222 C112,215 119,211 125,212 C124,222 118,231 112,239 C110,233 108,228 107,222 Z",
  ],
  abductors: [
    "M130,211 C134,215 137,223 138,232 C137,240 134,245 131,247 C130,235 129,222 130,211 Z",
  ],
  adductors: [
    "M105,247 C108,243 111,243 114,245 C116,262 116,281 114,297 C111,299 108,292 106,281 C105,268 104,256 105,247 Z",
  ],
  quadriceps: [
    "M118,244 C123,233 131,230 135,237 C140,261 139,291 134,317 C130,325 124,327 120,325 C118,300 117,270 118,244 Z",
    "M110,303 C114,299 118,301 118,312 C118,322 116,329 111,330 C107,326 106,313 110,303 Z",
  ],
  calves: [
    "M109,344 C112,340 116,343 117,352 C118,366 116,380 112,390 C109,380 108,360 109,344 Z",
    "M130,350 C134,356 136,370 133,384 C130,378 128,364 130,350 Z",
  ],
};

const BACK: Regions = {
  neck: ["M102,50 L108,50 C108,54 109,57 110,60 L102,60 Z"],
  traps: ["M101,62 L110,62 C113,67 120,70 133,73 C128,79 122,85 118,92 C112,104 106,116 101,128 Z"],
  shoulders: [
    "M136,77 C148,76 157,85 158,99 C158,109 156,115 153,120 C148,106 141,94 132,86 C131,82 132,78 136,77 Z",
  ],
  "upper back": [
    "M121,96 C126,89 133,89 138,96 C139,105 136,112 129,117 C125,111 122,104 121,96 Z",
  ],
  lats: [
    "M104,133 C112,127 121,123 131,120 C136,119 138,120 138,124 C137,146 133,167 127,183 C120,180 112,177 104,173 Z",
  ],
  "lower back": [
    "M102,177 C108,179 114,181 118,184 C119,195 119,205 117,213 C112,215 106,215 102,215 Z",
  ],
  obliques: [
    "M121,188 C125,185 128,183 131,183 C130,194 130,203 131,210 C127,208 123,204 121,198 Z",
  ],
  triceps: [
    "M141,104 C150,100 160,106 163,124 C165,138 165,150 163,159 L156,161 C152,150 148,136 145,124 C143,116 142,110 141,104 Z",
  ],
  forearms: [
    "M154,171 C162,165 170,167 173,177 C177,195 179,214 180,229 L172,231 C167,213 161,195 154,179 Z",
  ],
  abductors: [
    "M119,214 C124,207 132,206 135,213 C137,221 136,227 134,231 C127,228 122,222 119,214 Z",
  ],
  glutes: [
    "M102,222 C110,218 120,221 128,227 C136,233 139,246 137,258 C132,266 122,268 112,266 C106,264 102,260 102,254 Z",
  ],
  adductors: [
    "M105,268 C107,268 108,272 108,276 C108,288 107,298 106,305 C105,293 104,280 105,268 Z",
  ],
  hamstrings: [
    "M110,272 C113,271 115,271 118,272 C118,292 118,311 119,329 L113,330 C111,312 110,292 110,272 Z",
    "M121,272 C128,271 134,272 137,274 C137,296 135,315 130,329 L123,330 C122,310 121,290 121,272 Z",
  ],
  calves: [
    "M110,346 C112,339 116,338 119,344 L119,385 C116,391 112,388 111,380 C109,370 109,356 110,346 Z",
    "M121,344 C124,338 132,340 135,350 C137,364 134,378 128,388 C124,390 121,388 121,384 Z",
  ],
};

// Right half of the body, neck to heel, arm held a little away from the torso, mitten hand
// with the thumb forward, simple foot.
const BODY =
  "M100,48 L108,48 C109,57 111,63 116,67 C122,70 130,71 138,74 C148,77 155,83 157,93 " +
  "C161,105 163,123 164,142 C166,151 168,158 170,165 C175,182 179,205 181,232 " +
  "C185,242 188,260 186,274 C185,281 180,285 176,284 C172,282 170,277 170,269 " +
  "C167,265 165,258 166,250 C167,245 168,240 168,236 " +
  "C163,214 158,196 153,177 C151,171 150,167 149,162 C145,148 142,132 140,114 " +
  "C139,127 136,150 132,180 C130,195 130,206 134,220 C139,240 141,262 140,288 " +
  "C139,306 136,321 134,333 C138,349 139,371 133,393 C130,403 128,409 128,415 " +
  "C131,421 136,427 135,432 C131,437 118,437 112,435 C110,428 110,420 111,414 " +
  "C110,398 107,376 107,356 C107,346 108,338 108,332 C106,312 104,290 104,270 C103,262 101,256 100,254 Z";

const COLOURS = {
  body: "color-mix(in oklab, var(--wk-text) 9%, var(--wk-surface))",
  neutral: "color-mix(in oklab, var(--wk-text) 17%, var(--wk-surface))",
  secondary: "color-mix(in oklab, var(--wk-primary) 60%, var(--wk-surface))",
  primary: "var(--wk-primary)",
  gap: "var(--wk-surface)",
};
export const SWATCH = COLOURS;

const label = (group: MuscleGroup) => group.charAt(0).toUpperCase() + group.slice(1);

function Mirrored({ children }: { children: React.ReactNode }) {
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
  height = 224,
}: {
  side: "front" | "back";
  worked: Worked;
  height?: number;
}) {
  const regions = side === "front" ? FRONT : BACK;
  const gapWidth = height < 120 ? 2.6 : 1.8;
  return (
    <svg viewBox="0 0 200 440" height={height} width={(height * 200) / 440} aria-hidden>
      <ellipse cx={100} cy={29} rx={16} ry={21} fill={COLOURS.body} />
      <Mirrored>
        <path d={BODY} fill={COLOURS.body} />
      </Mirrored>
      <Mirrored>
        {(Object.entries(regions) as [MuscleGroup, string[]][]).map(([group, paths]) =>
          paths.map((d) => (
            <path
              key={d}
              d={d}
              fill={COLOURS[worked[group] ?? "neutral"]}
              stroke={COLOURS.gap}
              strokeWidth={gapWidth}
              strokeLinejoin="round"
            >
              <title>{label(group)}</title>
            </path>
          )),
        )}
      </Mirrored>
    </svg>
  );
}

export function describe(worked: Worked) {
  const of = (kind: Involvement) => MUSCLE_GROUPS.filter((g) => worked[g] === kind).map(label);
  return { primary: of("primary"), secondary: of("secondary") };
}

// The figure plus visible text. Renders nothing without muscle information: the detail
// omits the illustration rather than showing an all-neutral body.
export function AnatomyPanel({
  worked,
  height = 224,
  stack = false,
}: {
  worked: Worked;
  height?: number;
  stack?: boolean;
}) {
  const { primary, secondary } = describe(worked);
  if (primary.length === 0 && secondary.length === 0) return null;
  return (
    <figure className={`flex gap-5 ${stack ? "flex-col items-start" : "flex-row items-center"}`}>
      <div className="flex gap-3">
        {(["front", "back"] as const).map((side) => (
          <div key={side} className="flex flex-col items-center gap-1">
            <Figure side={side} worked={worked} height={height} />
            <span className="text-text-muted text-xs">{side === "front" ? "Front" : "Back"}</span>
          </div>
        ))}
      </div>
      <figcaption className="flex max-w-60 flex-col gap-3 text-sm">
        {primary.length ? (
          <div className="flex items-start gap-2">
            <span
              className="mt-1 size-3 shrink-0 rounded-sm"
              style={{ background: COLOURS.primary }}
            />
            <span>
              <span className="font-medium">Primary</span>
              <br />
              {primary.join(", ")}
            </span>
          </div>
        ) : null}
        {secondary.length ? (
          <div className="flex items-start gap-2">
            <span
              className="mt-1 size-3 shrink-0 rounded-sm"
              style={{ background: COLOURS.secondary }}
            />
            <span>
              <span className="font-medium">Secondary</span>
              <br />
              {secondary.join(", ")}
            </span>
          </div>
        ) : null}
      </figcaption>
    </figure>
  );
}
