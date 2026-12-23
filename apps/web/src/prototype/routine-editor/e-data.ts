/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's extra scenarios: several series in one routine, and exercises with
// long names. Two catalogue entries are added for them, and Variant E's duration formatting and
// derived reading of a routine (simple or customized sets, the prescribed duration) live here.
import {
  clock,
  EXERCISES,
  type Exercise,
  exercise,
  FIELD_ORDER,
  newId,
  parseTarget,
  type Routine,
  type SetP,
  type Step,
  type Target,
  targetText,
  type Field,
} from "./data.ts";

(EXERCISES as Exercise[]).push(
  {
    id: "landmine",
    name: "Half-kneeling single-arm landmine press with rotation",
    activity: "Strength",
    fields: ["repetitions", "load", "rir"],
    laterality: "unilateral",
    loadBasis: "total",
    equipment: "Barbell, Landmine",
  },
  {
    id: "face-pull",
    name: "Cable face pull with external rotation",
    activity: "Strength",
    fields: ["repetitions", "setting"],
    laterality: "bilateral",
    loadBasis: null,
    equipment: "Cable machine",
  },
);

const fixed = (value: number): Target => ({ kind: "fixed", value });
const range = (low: number, high: number): Target => ({ kind: "range", low, high });
const one = (
  exerciseId: string,
  targets: SetP["targets"],
  sets = 1,
  recovery: Target | null = null,
): Step => ({
  kind: "exercise",
  id: newId(),
  exerciseId,
  sets: Array.from({ length: sets }, () => ({ id: newId(), warmUp: false, targets, note: "" })),
  recovery,
  recoveryNote: "",
  note: "",
});

export function extraRoutines(): Routine[] {
  const member = (id: string, targets: SetP["targets"]) =>
    one(id, targets) as Step & { kind: "exercise" };
  return [
    {
      id: "push-pull",
      name: "Push and pull supersets",
      description: "Three pairs, each pushing then pulling.",
      note: "",
      level: "Intermediate",
      steps: [
        {
          kind: "warmup",
          id: newId(),
          duration: fixed(300),
          note: "Band pull-aparts and arm circles.",
        },
        {
          kind: "series",
          id: newId(),
          rounds: 3,
          steps: [
            member("bench", { repetitions: fixed(8), load: fixed(60), rir: fixed(2) }),
            member("row", { repetitions: fixed(8), load: fixed(50) }),
          ],
          recovery: fixed(90),
          recoveryNote: "",
          note: "Go straight from one to the other.",
        },
        { kind: "rest", id: newId(), duration: range(120, 180), note: "" },
        {
          kind: "series",
          id: newId(),
          rounds: 3,
          steps: [
            member("landmine", { repetitions: range(8, 10), load: fixed(20) }),
            member("face-pull", {
              repetitions: fixed(15),
              setting: { kind: "text", value: "Pin 6" },
            }),
          ],
          recovery: range(60, 90),
          recoveryNote: "",
          note: "",
        },
        {
          kind: "series",
          id: newId(),
          rounds: 2,
          steps: [
            member("band-pull-up", { repetitions: range(6, 8), assistance: fixed(25) }),
            member("push-up", { repetitions: { kind: "failure" } }),
          ],
          recovery: null,
          recoveryNote: "",
          note: "",
        },
        { kind: "cooldown", id: newId(), duration: null, note: "" },
      ],
    },
  ];
}

// ---------- durations as read: "5 min", "1:30", "2–3 min", "1:00–1:30"

export function dur(seconds: number): string {
  if (seconds % 60 !== 0) return clock(seconds);
  const min = seconds / 60;
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 === 0 ? `${h} h` : `${h} h ${min % 60} min`;
}

export function durText(t: Target | null | undefined): string {
  if (!t) return "";
  if (t.kind === "fixed") return dur(t.value);
  if (t.kind === "range") {
    const whole = t.low % 60 === 0 && t.high % 60 === 0 && t.high < 3600;
    return whole ? `${t.low / 60}–${t.high / 60} min` : `${clock(t.low)}–${clock(t.high)}`;
  }
  return t.kind === "failure" ? "To failure" : t.value;
}

/**
 * A duration as typed: "5", "5 min", "90 s", "1:30", "2-3", "2–3 min", "1:00-1:30", "1 h".
 * A bare number is in `bare` (minutes for steps and recovery, seconds for a hold).
 */
export function parseDur(
  raw: string,
  bare: "min" | "s",
  failure = false,
): { target: Target | null } | { error: string } {
  const text = raw.trim().toLowerCase();
  if (text === "") return { target: null };
  if (/^(to )?fail(ure)?$/.test(text))
    return failure ? { target: { kind: "failure" } } : { error: "Only a hold can be to failure." };
  const unitOf = (s: string) =>
    /h(ours?)?$/.test(s)
      ? "h"
      : /m(in(utes?)?)?$/.test(s)
        ? "min"
        : /s(ec(onds?)?)?$/.test(s)
          ? "s"
          : null;
  const parts = text.split(/\s*(?:-|–|to)\s*/);
  if (parts.length > 2) return { error: "Use a time or a range, like 2 min or 2–3 min." };
  const shared = unitOf(parts[parts.length - 1] as string);
  const seconds = parts.map((p) => {
    const clockMatch = /^(\d+):([0-5]\d)$/.exec(p);
    if (clockMatch) return Number(clockMatch[1]) * 60 + Number(clockMatch[2]);
    const m = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/.exec(p);
    if (!m) return null;
    const unit = unitOf(m[2] as string) ?? shared ?? bare;
    return Math.round(Number(m[1]) * (unit === "h" ? 3600 : unit === "min" ? 60 : 1));
  });
  if (seconds.some((s) => s === null))
    return { error: "Use a time or a range, like 2 min, 1:30 or 2–3 min." };
  const [low, high] = seconds as number[];
  if (high === undefined || low === high) return { target: fixed(low as number) };
  if ((low as number) > high) return { error: "Put the shorter time first." };
  return { target: range(low as number, high) };
}

export const isTimeField = (f: Field) => f === "hold" || f === "duration";

/** A target as shown in a field and in summaries. */
export function fieldText(f: Field, t: Target | null | undefined): string {
  if (!t) return "";
  if (isTimeField(f)) return durText(t);
  if (t.kind === "failure") return "To failure";
  if (t.kind === "text") return t.value;
  return t.kind === "fixed" ? String(t.value) : `${t.low}–${t.high}`;
}

export function parseField(f: Field, raw: string, cardio: boolean) {
  return isTimeField(f)
    ? parseDur(raw, f === "duration" && cardio ? "min" : "s", f === "hold")
    : parseTarget(f, raw);
}

export const UNIT: Partial<Record<Field, string>> = {
  load: "kg",
  assistance: "kg",
  distance: "km",
};
export const HEADING: Record<Field, string> = {
  repetitions: "Reps",
  load: "Load (kg)",
  assistance: "Assistance (kg)",
  setting: "Setting",
  hold: "Hold",
  duration: "Duration",
  distance: "Distance (km)",
  rir: "RIR",
};
export const fieldsOf = (ex: Exercise) => FIELD_ORDER.filter((f) => ex.fields.includes(f));

// ---------- reading sets

const sameTargets = (a: SetP, b: SetP) => JSON.stringify(a.targets) === JSON.stringify(b.targets);

/** Simple: working sets only, all alike, no set notes. Then the step is edited in one line. */
export function isSimple(sets: readonly SetP[]): boolean {
  return sets.every((s) => !s.warmUp && s.note === "" && sameTargets(s, sets[0] as SetP));
}

function setLine(ex: Exercise, s: SetP, n: number): string {
  const side = ex.laterality !== "bilateral";
  const failing = s.targets.repetitions?.kind === "failure" || s.targets.hold?.kind === "failure";
  const rest = fieldsOf(ex)
    .filter((f) => s.targets[f] && s.targets[f]?.kind !== "failure")
    .map((f) =>
      isTimeField(f)
        ? `${durText(s.targets[f])}${f === "hold" ? " hold" : ""}`
        : targetText(f, s.targets[f] as Target, side),
    );
  const head = failing ? `${n} ${n === 1 ? "set" : "sets"} to failure` : `${n} ×`;
  return failing
    ? [head, ...rest].join(" · ")
    : rest.length
      ? `${head} ${rest.join(" · ")}`
      : `${n} ${n === 1 ? "set" : "sets"}`;
}

/** The collapsed reading of customized sets: counts, then each run of identical working sets. */
export function customSummary(
  ex: Exercise,
  sets: readonly SetP[],
  recovery: Target | null,
): { head: string; lines: string[] } {
  const warm = sets.filter((s) => s.warmUp).length;
  const work = sets.filter((s) => !s.warmUp);
  const plural = (n: number, w: string) => `${n} ${w} ${n === 1 ? "set" : "sets"}`;
  const head = [warm ? plural(warm, "warm-up") : "", plural(work.length, "working")]
    .filter(Boolean)
    .join(" · ");
  const lines: string[] = [];
  for (let i = 0; i < work.length; ) {
    let n = 1;
    while (i + n < work.length && sameTargets(work[i] as SetP, work[i + n] as SetP)) n++;
    lines.push(setLine(ex, work[i] as SetP, n));
    i += n;
  }
  if (recovery && sets.length > 1) lines.push(`Recovery ${durText(recovery)} between sets`);
  const noted = sets.filter((s) => s.note).length;
  if (noted) lines.push(noted === 1 ? "1 set has a note" : `${noted} sets have notes`);
  return { head, lines };
}

// ---------- prescribed duration: only when every part of the routine states one

const span = (t: Target | null | undefined): [number, number] | null =>
  t?.kind === "fixed" ? [t.value, t.value] : t?.kind === "range" ? [t.low, t.high] : null;

function stepSpan(s: Step): [number, number] | null {
  if (s.kind === "note") return [0, 0];
  if (s.kind === "warmup" || s.kind === "cooldown" || s.kind === "rest") return span(s.duration);
  if (s.kind === "exercise") {
    const ex = exercise(s.exerciseId);
    if (!ex.fields.includes("duration") || s.sets.length !== 1) return null;
    return span(s.sets[0]?.targets.duration);
  }
  if (s.kind !== "series") return null;
  const parts = s.steps.map(stepSpan);
  if (parts.some((p) => !p)) return null;
  const round = (parts as [number, number][]).reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
  const rec: [number, number] | null = s.recovery ? span(s.recovery) : [0, 0];
  if (!rec) return null;
  return [
    round[0] * s.rounds + rec[0] * (s.rounds - 1),
    round[1] * s.rounds + rec[1] * (s.rounds - 1),
  ];
}

export function prescribedDuration(r: Routine): string | null {
  if (r.steps.length === 0) return null;
  const parts = r.steps.map(stepSpan);
  if (parts.some((p) => !p)) return null;
  const [a, b] = (parts as [number, number][]).reduce(([x, y], [c, d]) => [x + c, y + d], [0, 0]);
  return a === b ? dur(a) : durText({ kind: "range", low: a, high: b });
}
