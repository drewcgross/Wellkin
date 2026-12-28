/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The text a collapsed exercise or a by-round member shows in place of its fields.
import type { ExerciseStep, Prescription, Series, SeriesMember, WorkSet } from "./model.ts";
import { parseTime, formatTime } from "./time.ts";

/** One prescription as text: "8 reps · 60 kg · 2 RIR", "To failure · 70 kg", "100 m". */
export function prescriptionText(p: Prescription, loadUnit = "kg"): string {
  const parts: string[] = [];
  if (p.target === "failure") parts.push("To failure");
  else if (p.target === "time" && p.time) parts.push(p.time);
  else if (p.target === "reps" && p.reps) parts.push(`${p.reps} reps`);
  if (p.distance) parts.push(`${p.distance} m`);
  if (p.duration) parts.push(p.duration);
  if (p.load) parts.push(`${p.load} ${loadUnit}`);
  if (p.rir) parts.push(`${p.rir} RIR`);
  return parts.join(" · ");
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2 warm-up sets · 3 working sets", or "4 sets · 100 m each" when every set is the same distance. */
export function setsHeading(sets: WorkSet[]): string {
  const warm = sets.filter((s) => s.warmUp).length;
  const working = sets.length - warm;
  const distances = new Set(sets.map((s) => s.distance));
  if (!warm && distances.size === 1 && sets[0]?.distance)
    return `${plural(sets.length, "set")} · ${sets[0].distance} m each`;
  return warm
    ? `${plural(warm, "warm-up set")} · ${plural(working, "working set")}`
    : plural(working, "set");
}

/** Runs of identical sets, as "2 × 5 reps · 80 kg · 2 RIR". */
const runs = (sets: WorkSet[], loadUnit: string) => {
  const out: { text: string; count: number }[] = [];
  for (const s of sets) {
    const text = prescriptionText(s, loadUnit);
    const last = out.at(-1);
    if (last?.text === text) last.count++;
    else out.push({ text, count: 1 });
  }
  return out.map((r) => `${r.count} × ${r.text}`);
};

/**
 * A collapsed exercise's lines: up to two runs of sets (working sets first, a warm-up run when
 * there is room), then recovery, then how many notes.
 */
export function setsSummary(step: ExerciseStep, loadUnit = "kg"): string[] {
  const sets = step.sets ?? [];
  const working = runs(
    sets.filter((s) => !s.warmUp),
    loadUnit,
  );
  const warm = runs(
    sets.filter((s) => s.warmUp),
    loadUnit,
  );
  const lines = working.length >= 2 ? working.slice(0, 2) : [...warm.slice(0, 1), ...working];
  const recoveries = sets.slice(0, -1).map((s) => {
    const r = parseTime(s.recovery);
    return r ? formatTime(r) : s.recovery;
  });
  const distinct = new Set(recoveries);
  if (distinct.size === 1 && recoveries[0]) lines.push(`Recovery ${recoveries[0]} between sets`);
  else if (distinct.size > 1) lines.push("Recovery varies by set");
  const notes = sets.filter((s) => s.note).length + (step.note ? 1 : 0);
  if (notes) lines.push(plural(notes, "note"));
  return lines;
}

/** A by-round member's lines: "Rounds 1–2 · 8 reps · 60 kg", "Round 3 · 8 reps · 65 kg". */
export function roundsSummary(s: Series, m: SeriesMember, loadUnit = "kg"): string[] {
  void s;
  const rounds = m.byRound ?? [];
  const out: { from: number; to: number; text: string }[] = [];
  rounds.forEach((p, i) => {
    const text = prescriptionText(p, loadUnit);
    const last = out.at(-1);
    if (last?.text === text) last.to = i + 1;
    else out.push({ from: i + 1, to: i + 1, text });
  });
  return out.map((r) =>
    r.from === r.to ? `Round ${r.from} · ${r.text}` : `Rounds ${r.from}–${r.to} · ${r.text}`,
  );
}
