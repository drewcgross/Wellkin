/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295 Routine editor composition). Throwaway: never merged.
// The routine model as decided in #290/#293/#294, a small exercise catalogue, the acceptance
// routines, and the text helpers every variant reads them through. Values are held in the
// units shown (kg, km, seconds) to keep the prototype small; real targets are canonical.

export type Field =
  | "repetitions"
  | "load"
  | "assistance"
  | "setting"
  | "hold"
  | "duration"
  | "distance"
  | "rir";

export const FIELD_NAME: Record<Field, string> = {
  repetitions: "Repetitions",
  load: "Load",
  assistance: "Assistance",
  setting: "Setting",
  hold: "Hold",
  duration: "Duration",
  distance: "Distance",
  rir: "Reps in reserve",
};
export const FIELD_SHORT: Record<Field, string> = {
  repetitions: "Reps",
  load: "Load",
  assistance: "Assistance",
  setting: "Setting",
  hold: "Hold",
  duration: "Duration",
  distance: "Distance",
  rir: "RIR",
};
/** Catalogue order: the order an exercise's fields always show in. */
export const FIELD_ORDER: readonly Field[] = [
  "repetitions",
  "load",
  "assistance",
  "setting",
  "hold",
  "duration",
  "distance",
  "rir",
];

export type Target =
  | { kind: "fixed"; value: number }
  | { kind: "text"; value: string }
  | { kind: "range"; low: number; high: number }
  | { kind: "failure" };

export type Activity = "Strength" | "Cardio" | "Mobility" | "Balance" | "Sport" | "Martial arts";

export interface Exercise {
  id: string;
  name: string;
  activity: Activity;
  fields: readonly Field[];
  laterality: "bilateral" | "unilateral" | "alternating";
  loadBasis: "total" | "perImplement" | null;
  equipment: string;
  retired?: boolean;
  /** Adopted meaning differs from current (#294): one field gained since adoption. */
  changed?: { before: string; now: string };
}

export const EXERCISES: readonly Exercise[] = [
  ex(
    "back-squat",
    "Barbell back squat",
    "Strength",
    ["repetitions", "load", "rir"],
    "Barbell, Squat rack",
  ),
  ex("rdl", "Barbell Romanian deadlift", "Strength", ["repetitions", "load", "rir"], "Barbell", {
    retired: true,
  }),
  ex("bench", "Barbell bench press", "Strength", ["repetitions", "load", "rir"], "Barbell, Bench"),
  ex("row", "Barbell bent-over row", "Strength", ["repetitions", "load", "rir"], "Barbell"),
  ex("push-up", "Push-up", "Strength", ["repetitions", "rir"], "None", { loadBasis: null }),
  ex("goblet", "Goblet squat", "Strength", ["repetitions", "load"], "Dumbbell or Kettlebell"),
  ex("swing", "Kettlebell swing", "Strength", ["repetitions", "load", "duration"], "Kettlebell"),
  ex("plank", "Plank", "Strength", ["hold"], "None", { loadBasis: null }),
  ex(
    "band-pull-up",
    "Band-assisted pull-up",
    "Strength",
    ["repetitions", "assistance", "setting"],
    "Pull-up bar, Resistance band",
    { loadBasis: null },
  ),
  ex(
    "split-squat",
    "Dumbbell Bulgarian split squat",
    "Strength",
    ["repetitions", "load"],
    "Dumbbell, Bench",
    { laterality: "unilateral", loadBasis: "perImplement" },
  ),
  ex("jumping-jack", "Jumping jack", "Cardio", ["repetitions", "duration"], "None", {
    loadBasis: null,
  }),
  ex("running", "Running", "Cardio", ["duration", "distance"], "None", { loadBasis: null }),
  ex("walking", "Walking", "Cardio", ["duration", "distance"], "None", { loadBasis: null }),
  ex("hiking", "Hiking", "Cardio", ["duration", "distance"], "Not specified", { loadBasis: null }),
  ex("couch", "Couch stretch", "Mobility", ["hold"], "None", {
    laterality: "unilateral",
    loadBasis: null,
  }),
  ex("pigeon", "Pigeon pose", "Mobility", ["hold"], "None", {
    laterality: "unilateral",
    loadBasis: null,
  }),
  ex("dead-hang", "Dead hang", "Strength", ["hold", "load"], "Pull-up bar", {
    changed: { before: "Records: Hold", now: "Records: Hold, Load" },
  }),
  ex("cat-cow", "Cat-cow", "Mobility", ["repetitions"], "None", { loadBasis: null }),
  ex("single-leg-stand", "Single-leg stand", "Balance", ["hold"], "None", {
    laterality: "unilateral",
    loadBasis: null,
  }),
  ex("pad-rounds", "Pad work rounds", "Martial arts", ["duration"], "Not specified", {
    loadBasis: null,
  }),
  ex("shadow", "Shadowboxing", "Martial arts", ["duration"], "None", { loadBasis: null }),
];

function ex(
  id: string,
  name: string,
  activity: Activity,
  fields: readonly Field[],
  equipment: string,
  more: Partial<Exercise> = {},
): Exercise {
  return {
    id,
    name,
    activity,
    fields,
    laterality: "bilateral",
    loadBasis: "total",
    equipment,
    ...more,
  };
}

export const exercise = (id: string): Exercise => {
  const found = EXERCISES.find((each) => each.id === id);
  if (!found) throw new Error(id);
  return found;
};

// ---------- the routine model (#290)

export interface SetP {
  id: string;
  warmUp: boolean;
  targets: Partial<Record<Field, Target>>;
  note: string;
}
export interface ExerciseStep {
  kind: "exercise";
  id: string;
  exerciseId: string;
  /** In a series: exactly one, the prescription for every round. */
  sets: SetP[];
  /** Between sets; never in a series. */
  recovery: Target | null;
  recoveryNote: string;
  note: string;
}
export interface TimedStep {
  kind: "warmup" | "cooldown" | "rest";
  id: string;
  duration: Target | null;
  note: string;
}
export interface NoteStep {
  kind: "note";
  id: string;
  note: string;
}
export type MemberStep = ExerciseStep | (TimedStep & { kind: "rest" }) | NoteStep;
export interface SeriesStep {
  kind: "series";
  id: string;
  rounds: number;
  steps: MemberStep[];
  recovery: Target | null;
  recoveryNote: string;
  note: string;
}
export type Step = ExerciseStep | TimedStep | NoteStep | SeriesStep;

export type Level = "" | "Beginner" | "Intermediate" | "Advanced";
export interface Routine {
  id: string;
  name: string;
  description: string;
  note: string;
  level: Level;
  steps: Step[];
}

let seq = 0;
export const newId = () => `n${++seq}`;

const fixed = (value: number): Target => ({ kind: "fixed", value });
const range = (low: number, high: number): Target => ({ kind: "range", low, high });
const FAIL: Target = { kind: "failure" };

const set = (targets: SetP["targets"], more: Partial<SetP> = {}): SetP => ({
  id: newId(),
  warmUp: false,
  targets,
  note: "",
  ...more,
});
const step = (
  exerciseId: string,
  sets: SetP[],
  more: Partial<ExerciseStep> = {},
): ExerciseStep => ({
  kind: "exercise",
  id: newId(),
  exerciseId,
  sets,
  recovery: null,
  recoveryNote: "",
  note: "",
  ...more,
});
const timed = (kind: TimedStep["kind"], duration: Target | null, note = ""): TimedStep => ({
  kind,
  id: newId(),
  duration,
  note,
});
const rest = (duration: Target | null, note = ""): TimedStep & { kind: "rest" } => ({
  kind: "rest",
  id: newId(),
  duration,
  note,
});
const noteStep = (note: string): NoteStep => ({ kind: "note", id: newId(), note });
const series = (
  rounds: number,
  steps: MemberStep[],
  more: Partial<SeriesStep> = {},
): SeriesStep => ({
  kind: "series",
  id: newId(),
  rounds,
  steps,
  recovery: null,
  recoveryNote: "",
  note: "",
  ...more,
});

const MIN = 60;

/** The acceptance scenarios (ROUTINE_ACCEPTANCE 1-4), one routine each. */
export function sampleRoutines(): Routine[] {
  return [
    {
      id: "lower-strength",
      name: "Lower body strength",
      description: "Heavy squats, then hinge work.",
      note: "Leave a rep or two in the tank on everything except the last squat set.",
      level: "Intermediate",
      steps: [
        timed("warmup", range(5 * MIN, 10 * MIN), "Easy bike or brisk walk."),
        step(
          "back-squat",
          [
            set({ repetitions: fixed(10) }, { warmUp: true, note: "Empty bar." }),
            set({ repetitions: fixed(5), load: fixed(60) }, { warmUp: true }),
            set({ repetitions: fixed(5), load: fixed(100) }),
            set({ repetitions: fixed(5), load: fixed(100) }),
            set({ repetitions: FAIL, load: fixed(90) }, { note: "Back-off set." }),
          ],
          { recovery: range(2 * MIN, 3 * MIN) },
        ),
        rest(fixed(3 * MIN), "Hydrate and set up for deadlifts."),
        step(
          "rdl",
          [1, 2, 3].map(() => set({ repetitions: range(8, 10), load: fixed(70), rir: fixed(2) })),
          { recovery: fixed(90) },
        ),
        step(
          "split-squat",
          [1, 2].map(() => set({ repetitions: range(8, 12), load: fixed(16) })),
          {
            recovery: fixed(MIN),
          },
        ),
        timed("cooldown", null),
      ],
    },
    {
      id: "upper-superset",
      name: "Upper body superset",
      description: "",
      note: "",
      level: "",
      steps: [
        series(
          3,
          [
            step("bench", [set({ repetitions: fixed(8), load: fixed(60) })]),
            step("row", [set({ repetitions: fixed(8), load: fixed(50) })]),
          ],
          { recovery: fixed(90), note: "Superset: go straight from one to the other." },
        ),
        step("push-up", [set({ repetitions: FAIL })]),
      ],
    },
    {
      id: "circuit",
      name: "Bodyweight circuit",
      description: "A quick full-body circuit with one kettlebell.",
      note: "",
      level: "Beginner",
      steps: [
        timed("warmup", fixed(5 * MIN)),
        series(
          4,
          [
            step("push-up", [set({ repetitions: range(10, 15) })]),
            step("goblet", [set({ repetitions: fixed(15), load: fixed(12) })]),
            rest(fixed(15)),
            step("swing", [set({ duration: fixed(30) })]),
            step("plank", [set({ hold: fixed(45) })]),
          ],
          { recovery: fixed(MIN) },
        ),
        step("plank", [set({ hold: FAIL })], { note: "Finisher." }),
      ],
    },
    {
      id: "run-walk",
      name: "Run/walk intervals",
      description: "",
      note: "",
      level: "Beginner",
      steps: [
        timed("warmup", fixed(5 * MIN), "Walk briskly."),
        series(6, [
          step("running", [set({ duration: fixed(MIN) })]),
          step("walking", [set({ duration: fixed(90) })], { note: "Active recovery." }),
        ]),
        timed("cooldown", fixed(5 * MIN), "Easy walk."),
      ],
    },
    {
      id: "mobility",
      name: "Hip mobility",
      description: "",
      note: "",
      level: "",
      steps: [
        step("cat-cow", [set({ repetitions: fixed(10) })]),
        step(
          "couch",
          [1, 2].map(() => set({ hold: fixed(MIN) })),
          { recovery: fixed(15) },
        ),
        noteStep("Breathe slowly and stay relaxed through the next stretch."),
        step(
          "pigeon",
          [1, 2].map(() => set({ hold: range(45, 60) })),
        ),
        step("dead-hang", [set({ hold: FAIL })]),
      ],
    },
    {
      id: "hike",
      name: "Saturday hike",
      description: "",
      note: "",
      level: "",
      steps: [step("hiking", [set({})])],
    },
    { id: "empty", name: "Ideas for Sunday", description: "", note: "", level: "", steps: [] },
  ];
}

// ---------- reading a routine

export function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const isTime = (field: Field | "time") =>
  field === "hold" || field === "duration" || field === "time";
const unitOf = (field: Field | "time") =>
  field === "load" || field === "assistance" ? " kg" : field === "distance" ? " km" : "";

function valueText(field: Field | "time", value: number): string {
  return isTime(field) ? clock(value) : `${value}${unitOf(field)}`;
}

/** A target as typed in a field: "8", "8-12", "failure", "1:30", "1:00-1:30". */
export function targetInput(field: Field | "time", target: Target | undefined | null): string {
  if (!target) return "";
  if (target.kind === "failure") return "To failure";
  if (target.kind === "text") return target.value;
  const value = (n: number) => (isTime(field) ? clock(n) : String(n));
  return target.kind === "fixed"
    ? value(target.value)
    : `${value(target.low)}–${value(target.high)}`;
}

/** A target read in a sentence: "8–12 reps", "100 kg", "hold to failure". */
export function targetText(field: Field | "time", target: Target, perSide = false): string {
  const side = perSide && (field === "repetitions" || field === "hold") ? " per side" : "";
  if (target.kind === "failure")
    return field === "hold" ? `Hold to failure${side}` : `To failure${side}`;
  if (target.kind === "text") return `Setting ${target.value}`;
  const v =
    target.kind === "fixed"
      ? valueText(field, target.value)
      : isTime(field)
        ? `${clock(target.low)}–${clock(target.high)}`
        : `${target.low}–${target.high}${unitOf(field)}`;
  switch (field) {
    case "repetitions":
      return `${v} reps${side}`;
    case "hold":
      return `${v} hold${side}`;
    case "assistance":
      return `${v} assistance`;
    case "rir":
      return `${v} RIR`;
    default:
      return v;
  }
}

/** Parse what was typed. `null` for empty; an error message when it can't be read. */
export function parseTarget(
  field: Field | "time",
  raw: string,
): { target: Target | null } | { error: string } {
  const text = raw.trim();
  if (text === "") return { target: null };
  if (field === "setting") return { target: { kind: "text", value: text } };
  if (/^(to )?fail(ure)?$/i.test(text) || text.toLowerCase() === "f") {
    if (field === "repetitions" || field === "hold") return { target: FAIL };
    return { error: "Only repetitions and hold can be to failure." };
  }
  const one = (part: string): number | null => {
    if (isTime(field)) {
      const m = /^(?:(\d+):)?(\d+):(\d{1,2})$|^(\d+)$/.exec(part.trim());
      if (!m) return null;
      if (m[4] !== undefined) return Number(m[4]); // bare seconds
      return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    }
    const n = Number(part.trim());
    if (!Number.isFinite(n) || part.trim() === "") return null;
    return n;
  };
  const parts = text.split(/\s*[-–]\s*/);
  const example = isTime(field)
    ? "1:30 or 1:00–1:30"
    : field === "repetitions"
      ? "8 or 8–12"
      : "60 or 60–70";
  if (parts.length > 2) return { error: `Use a value or a range, like ${example}.` };
  const values = parts.map(one);
  if (values.some((v) => v === null)) return { error: `Use a value or a range, like ${example}.` };
  const [low, high] = values as number[];
  if ((field === "repetitions" || field === "rir") && values.some((v) => !Number.isInteger(v)))
    return { error: "Use whole numbers." };
  if (field === "rir" && values.some((v) => (v as number) > 10)) return { error: "Use 0 to 10." };
  if (high === undefined) return { target: fixed(low as number) };
  if (low === high) return { target: fixed(low as number) };
  if ((low as number) > high) return { error: "Put the lower value first." };
  return { target: range(low as number, high) };
}

export function setText(exerciseOf: Exercise, set: SetP): string {
  const perSide = exerciseOf.laterality !== "bilateral";
  const parts = FIELD_ORDER.filter((f) => set.targets[f]).map((f) =>
    targetText(f, set.targets[f] as Target, perSide),
  );
  return parts.length > 0 ? parts.join(" · ") : "No targets";
}

/** "2 warm-up sets · 3 × 5 reps · 100 kg · 1 × To failure · 90 kg" */
export function setsSummary(exerciseOf: Exercise, sets: readonly SetP[]): string[] {
  const lines: string[] = [];
  let i = 0;
  while (i < sets.length) {
    const first = sets[i] as SetP;
    const text = setText(exerciseOf, first);
    let n = 1;
    while (
      i + n < sets.length &&
      (sets[i + n] as SetP).warmUp === first.warmUp &&
      setText(exerciseOf, sets[i + n] as SetP) === text
    )
      n++;
    lines.push(`${first.warmUp ? "Warm-up: " : ""}${n} × ${text}`);
    i += n;
  }
  return lines;
}

export const STEP_NAME: Record<Exclude<Step["kind"], "exercise">, string> = {
  warmup: "Warm-up",
  cooldown: "Cooldown",
  rest: "Rest",
  note: "Note",
  series: "Series",
};

export function durationText(target: Target | null): string {
  return target ? targetText("time", target) : "No duration";
}

// ---------- executable (#290): worked out from content, never stored

export function readiness(routine: Routine): { ready: true } | { ready: false; reason: string } {
  if (routine.name.trim() === "") return { ready: false, reason: "Give the routine a name." };
  const all = routine.steps.flatMap((s) => (s.kind === "series" ? s.steps : [s]));
  if (!all.some((s) => s.kind === "exercise"))
    return { ready: false, reason: "Add an exercise to make it ready to use." };
  const emptySeries = routine.steps.find(
    (s) => s.kind === "series" && !s.steps.some((m) => m.kind === "exercise"),
  );
  if (emptySeries) return { ready: false, reason: "A series has no exercise in it yet." };
  const conflict = all.some(
    (s) =>
      s.kind === "exercise" &&
      s.sets.some((set) => set.targets.repetitions?.kind === "failure" && set.targets.rir),
  );
  if (conflict) return { ready: false, reason: "A set is to failure and has reps in reserve." };
  return { ready: true };
}

export function exerciseCount(routine: Routine): number {
  return routine.steps
    .flatMap((s) => (s.kind === "series" ? s.steps : [s]))
    .filter((s) => s.kind === "exercise").length;
}
