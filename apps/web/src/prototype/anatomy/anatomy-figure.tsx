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

// viewBox 0 0 200 440, figure's right half (viewer's right on the front view). Proportions
// and placement follow docs/research/242-anatomy-references.md: an 8-head figure, crown y 4,
// chin 58, nipple 112, navel 166, pubis 222, crotch 232, patella 316-336, ankle 416.
const FRONT: Regions = {
  // Sternocleidomastoid: from behind the ear down and in to the sternum, the two meeting in a V.
  neck: ["M111,50 C112,53 112,56 111,59 C108,64 106,69 105,74 L102,74 C103,67 106,58 111,50 Z"],
  traps: ["M114,61 C117,65 124,70 133,76 C127,77 121,76 117,72 C115,69 114,65 114,61 Z"],
  shoulders: [
    "M137,80 C148,80 156,88 157,99 C158,110 156,118 152,124 C148,112 142,101 134,94 C132,88 133,83 137,80 Z",
  ],
  chest: [
    "M102,82 C112,80 124,80 132,88 C137,95 139,104 138,112 C133,121 121,124 110,123 C105,122 102,119 102,115 Z",
  ],
  biceps: [
    "M142,111 C148,109 154,115 157,127 C160,140 160,150 158,158 C154,161 150,159 148,153 C145,140 143,126 142,111 Z",
  ],
  forearms: [
    "M152,166 C158,162 166,163 169,170 C173,186 175,206 176,224 L169,226 C164,208 159,191 152,174 Z",
  ],
  // Rectus abdominis: three short bellies above the navel, one long one down to the pubis.
  abdominals: [
    "M103,127 C107,125 112,125 116,126 C117,131 117,136 117,140 C112,138 107,138 103,139 Z",
    "M103,142 C108,141 113,141 117,143 C118,147 118,151 118,155 C113,153 108,153 103,154 Z",
    "M103,157 C108,156 113,156 118,158 C118,162 118,166 118,169 C113,168 108,168 103,169 Z",
    "M103,172 C108,171 113,171 118,172 C118,186 116,200 112,212 C110,217 108,220 104,222 L103,222 Z",
  ],
  obliques: [
    "M121,126 C127,123 133,120 137,121 C137,140 135,160 132,178 C131,188 130,195 128,200 C125,196 122,190 121,184 Z",
  ],
  // Femoral triangle: the only surface window of iliopsoas.
  "hip flexors": [
    "M126,207 C120,214 113,220 108,226 C110,235 113,244 116,251 C119,238 122,222 126,207 Z",
  ],
  // Tensor fasciae latae.
  abductors: [
    "M131,205 C135,211 138,221 139,232 C139,238 138,243 137,246 C134,236 131,222 131,205 Z",
  ],
  adductors: [
    "M106,230 C109,236 112,244 114,254 C114,266 113,276 110,284 C107,278 106,268 106,256 Z",
  ],
  quadriceps: [
    "M128,214 C131,226 134,240 137,250 C139,266 137,288 132,304 C129,311 125,315 121,315 C118,300 117,280 118,262 C121,246 125,230 128,214 Z",
    "M112,287 C115,295 118,303 119,312 C118,320 114,324 110,322 C106,318 106,308 108,298 C109,293 110,290 112,287 Z",
  ],
};

const BACK: Regions = {
  neck: ["M102,50 L110,50 C110,55 110,59 111,62 L102,62 Z"],
  traps: ["M101,65 L111,65 C114,70 123,75 136,79 C130,84 124,90 120,96 C114,112 107,138 101,165 Z"],
  shoulders: [
    "M139,81 C149,82 156,90 157,101 C158,111 156,118 153,123 C148,110 142,99 135,91 C134,86 135,82 139,81 Z",
  ],
  // Infraspinatus, teres and the rhomboids around the shoulder blade.
  "upper back": [
    "M124,98 C129,91 135,90 139,97 C141,106 140,116 137,124 C131,130 124,134 116,135 C116,124 119,110 124,98 Z",
  ],
  lats: [
    "M119,139 C126,138 132,135 138,129 C139,149 135,169 128,189 C124,187 120,185 117,183 C116,170 116,158 117,148 C117,144 118,141 119,139 Z",
  ],
  // Erector spinae columns either side of the spine.
  "lower back": [
    "M102,169 C106,168 110,168 113,169 C114,183 114,199 115,212 C111,215 106,216 102,216 Z",
  ],
  obliques: ["M119,190 L130,193 C130,197 131,201 132,205 C126,204 122,200 119,196 Z"],
  triceps: [
    "M141,108 C150,104 158,110 161,126 C163,140 163,150 162,158 L155,160 C152,148 148,134 145,124 C143,118 142,113 141,108 Z",
  ],
  forearms: [
    "M153,170 C160,164 167,166 170,174 C173,190 175,208 176,224 L169,226 C164,208 159,191 153,177 Z",
  ],
  // Gluteus medius, fanning under the iliac crest.
  abductors: [
    "M118,211 C124,206 131,205 134,207 C137,213 139,218 139,224 C131,222 123,217 118,213 Z",
  ],
  glutes: [
    "M102,220 C110,215 121,216 129,221 C136,227 139,240 137,252 C132,260 122,262 112,260 C107,258 104,254 104,246 C103,238 102,229 102,220 Z",
  ],
  adductors: [
    "M105,262 C108,264 110,268 110,274 C110,284 109,294 107,300 C105,290 105,276 105,262 Z",
  ],
  // One inverted Y: the two tails frame the back of the knee.
  hamstrings: [
    "M112,265 C118,264 126,264 133,266 C135,284 133,304 128,320 C127,326 126,331 125,335 C123,327 122,317 121,306 C119,318 117,327 115,335 C113,327 112,317 111,304 C110,290 111,277 112,265 Z",
  ],
  // Gastrocnemius: medial head larger and lower than the lateral one.
  calves: [
    "M109,345 C112,339 117,339 119,343 L119,382 C117,390 113,392 110,386 C107,376 106,360 109,345 Z",
    "M121,343 C125,338 132,340 134,349 C136,361 134,372 129,379 C125,381 122,379 121,375 Z",
  ],
};

// Right half of the body, neck to heel, arm held a little away from the torso, mitten hand
// with the thumb forward, wedge foot.
const BODY =
  "M100,48 L111,48 C111,57 113,63 118,66 C125,70 131,74 136,78 C147,79 155,86 157,97 " +
  "C160,110 162,128 163,145 C164,152 166,158 167,163 C172,180 176,204 177,226 " +
  "C181,236 183,250 182,260 C181,268 176,272 172,270 C168,268 167,262 166,256 " +
  "C163,252 162,246 164,240 C165,236 166,232 166,228 " +
  "C162,210 157,192 152,175 C151,170 150,166 149,162 C146,148 143,132 141,114 " +
  "C140,128 138,148 134,166 C132,176 131,186 132,192 C135,202 138,214 139,226 " +
  "C140,250 139,280 135,312 C133,322 133,330 134,336 C138,350 139,366 135,384 " +
  "C132,398 129,408 128,416 C131,422 135,428 134,433 C130,437 118,437 112,435 " +
  "C110,428 110,421 111,416 C108,400 106,380 107,360 C107,348 108,342 108,336 " +
  "C106,310 104,280 104,256 C104,246 102,238 100,234";

const HEAD =
  "M100,4 C112,4 119,14 119,29 C119,43 112,57 100,58 C88,57 81,43 81,29 C81,14 88,4 100,4 Z";

const COLOURS = {
  body: "color-mix(in oklab, var(--wk-text) 13%, var(--wk-surface))",
  outline: "color-mix(in oklab, var(--wk-text) 42%, var(--wk-surface))",
  neutral: "color-mix(in oklab, var(--wk-text) 22%, var(--wk-surface))",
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
  return (
    <svg viewBox="0 0 200 440" height={height} width={(height * 200) / 440} aria-hidden>
      {/* A faint outline: stroked first and half covered by the fill, so only the outer edge
          shows. The half-body path is left open on the midline, so no seam appears there. */}
      <g fill="none" stroke={COLOURS.outline} strokeWidth={2.4} strokeLinejoin="round">
        <path d={HEAD} />
        <Mirrored>
          <path d={BODY} />
        </Mirrored>
      </g>
      <path d={HEAD} fill={COLOURS.body} />
      <Mirrored>
        <path d={`${BODY} Z`} fill={COLOURS.body} />
      </Mirrored>
      <Mirrored>
        {(Object.entries(regions) as [MuscleGroup, string[]][]).map(([group, paths]) =>
          paths.map((d) => (
            <path
              key={d}
              d={d}
              fill={COLOURS[worked[group] ?? "neutral"]}
              stroke={COLOURS.gap}
              strokeWidth={1.8}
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
