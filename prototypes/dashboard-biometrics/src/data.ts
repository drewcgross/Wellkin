// PROTOTYPE, throwaway. In-memory mock of what the capabilities would return.
// Reload = fresh data. Values are stored canonically (kg, %, cm), converted for display per unit system.
import { useSyncExternalStore } from "react";

export type MeasureId = "weight" | "body-fat" | "waist";
export type UnitSystem = "metric" | "imperial";

export interface Measure {
  id: MeasureId;
  name: string;
  canonicalUnit: "kg" | "%" | "cm";
  min: number; // canonical
  max: number; // canonical
}

export const MEASURES: Measure[] = [
  { id: "weight", name: "Weight", canonicalUnit: "kg", min: 20, max: 400 },
  { id: "body-fat", name: "Body fat", canonicalUnit: "%", min: 2, max: 75 },
  { id: "waist", name: "Waist", canonicalUnit: "cm", min: 40, max: 250 },
];
export const measureById = (id: string) => MEASURES.find((m) => m.id === id);

export interface Reading {
  id: string;
  measureId: MeasureId;
  value: number; // canonical
  takenAt: number; // epoch ms
  note?: string;
}

export interface Goal {
  id: string;
  measureId: string; // metric id; may point at a metric whose module went dark
  metricName?: string; // last known name, for unavailable metrics
  target: number; // canonical
  direction: "<=" | ">=";
  deadline?: number;
  status: "active" | "closed";
  createdAt: number;
  closedAt?: number;
  closeNote?: string;
  version: number;
  history: { at: number; field: "target" | "deadline" | "direction"; from?: string; to?: string }[];
}
type SeedGoal = Pick<Goal, "measureId" | "target" | "direction" | "deadline"> & Partial<Goal>;
export interface Prefs { unitSystem: UnitSystem; timeZone: string }

export interface Persona {
  key: string;
  displayName: string;
  purpose: string;
  tags: string[];
  unitSystem: UnitSystem;
  timeZone: string;
}

export const PERSONAS: Persona[] = [
  { key: "new", displayName: "Nadia", purpose: "Brand-new user, no data: empty states", tags: [], unitSystem: "metric", timeZone: "Europe/London" },
  { key: "sparse", displayName: "Sam", purpose: "A few readings over 2 weeks, no goals", tags: [], unitSystem: "metric", timeZone: "Europe/London" },
  { key: "long", displayName: "Lena", purpose: "~3 years, gaps, several per day, goals", tags: [], unitSystem: "metric", timeZone: "America/New_York" },
  { key: "imperial", displayName: "Ike", purpose: "Imperial units, Pacific/Auckland", tags: [], unitSystem: "imperial", timeZone: "Pacific/Auckland" },
  { key: "edge", displayName: "Edie", purpose: "Values at limits, day boundaries, long notes", tags: ["edge"], unitSystem: "metric", timeZone: "UTC" },
];

// ---------- units ----------
const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

export function displayUnit(m: Measure, sys: UnitSystem): string {
  if (m.canonicalUnit === "%") return "%";
  if (m.canonicalUnit === "kg") return sys === "imperial" ? "lb" : "kg";
  return sys === "imperial" ? "in" : "cm";
}
export function toDisplay(m: Measure, sys: UnitSystem, v: number): number {
  if (sys === "metric" || m.canonicalUnit === "%") return v;
  return m.canonicalUnit === "kg" ? v / KG_PER_LB : v / CM_PER_IN;
}
export function fromDisplay(m: Measure, sys: UnitSystem, v: number): number {
  if (sys === "metric" || m.canonicalUnit === "%") return v;
  return m.canonicalUnit === "kg" ? v * KG_PER_LB : v * CM_PER_IN;
}
function step(m: Measure, sys: UnitSystem) {
  return m.id === "waist" && sys === "imperial" ? 0.25 : 0.1;
}
export function fmtNumber(m: Measure, sys: UnitSystem, canonical: number): string {
  const s = step(m, sys);
  const v = Math.round(toDisplay(m, sys, canonical) / s) * s;
  return v.toLocaleString(undefined, { minimumFractionDigits: s === 0.25 ? 2 : 1, maximumFractionDigits: s === 0.25 ? 2 : 1 });
}
export function fmt(m: Measure, sys: UnitSystem, canonical: number): string {
  const u = displayUnit(m, sys);
  return u === "%" ? `${fmtNumber(m, sys, canonical)}%` : `${fmtNumber(m, sys, canonical)} ${u}`;
}

// ---------- time ----------
export function dayKey(t: number, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
}
export function fmtDate(t: number, tz: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat(undefined, { timeZone: tz, ...opts }).format(t);
}
export function fmtTime(t: number, tz: string) {
  return new Intl.DateTimeFormat(undefined, { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(t);
}
function tzOffsetMs(t: number, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(t)
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
}
/** "2026-12-01" + optional "07:30" in tz -> instant. Date only = 12:00 local (Measurement data model). */
export function zonedInstant(date: string, time: string | undefined, tz: string) {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = (time || "12:00").split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  return guess - tzOffsetMs(guess - tzOffsetMs(guess, tz), tz);
}
/** "When" label: time only when that day has more than one reading. */
export function whenLabel(r: Reading, all: Reading[], tz: string, opts?: Intl.DateTimeFormatOptions) {
  const k = dayKey(r.takenAt, tz);
  const multi = all.filter((x) => x.measureId === r.measureId && dayKey(x.takenAt, tz) === k).length > 1;
  return multi ? `${fmtDate(r.takenAt, tz, opts)}, ${fmtTime(r.takenAt, tz)}` : fmtDate(r.takenAt, tz, opts);
}

// ---------- seed generation (deterministic per persona) ----------
function prng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const DAY = 86_400_000;
let idSeq = 0;
const nid = () => `r${++idSeq}`;

function series(rand: () => number, measureId: MeasureId, opts: { days: number; every: number; gaps: number; from: number; to: number; noise: number; multi?: number }, anchor: number): Reading[] {
  const out: Reading[] = [];
  for (let d = opts.days; d >= 0; d -= opts.every) {
    if (rand() < opts.gaps) continue;
    const n = opts.multi && rand() < opts.multi ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const p = 1 - d / opts.days;
      const v = opts.from + (opts.to - opts.from) * p + (rand() - 0.5) * opts.noise;
      out.push({ id: nid(), measureId, value: v, takenAt: anchor - d * DAY - (7 + i * 11) * 3_600_000 + Math.floor(rand() * 3_600_000) });
    }
  }
  return out.filter((r) => r.takenAt <= anchor);
}

const LONG_NOTE =
  "Measured after a long-haul flight, so probably some fluid retention. Scale was on the bathroom tiles rather than the usual spot, and I'd had a large dinner the night before. Writing this down so future me doesn't read too much into a single number. Also trying the new tape measure which seems to sit slightly differently on the hips than the old one did, so waist readings may shift a little from here on. ".repeat(
    2,
  ).slice(0, 500);

function seed(p: Persona, anchor: number): { readings: Reading[]; goals: SeedGoal[] } {
  const rand = prng(p.key.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  switch (p.key) {
    case "sparse":
      return {
        readings: [
          ...series(rand, "weight", { days: 14, every: 3, gaps: 0, from: 77.2, to: 76.4, noise: 0.6 }, anchor),
          { id: nid(), measureId: "waist", value: 86.5, takenAt: anchor - 10 * DAY, note: "First time measuring" },
        ],
        goals: [],
      };
    case "long":
      return {
        readings: [
          ...series(rand, "weight", { days: 1095, every: 1, gaps: 0.35, from: 92.5, to: 84.1, noise: 1.6, multi: 0.08 }, anchor),
          ...series(rand, "body-fat", { days: 1095, every: 7, gaps: 0.25, from: 27.5, to: 22.4, noise: 1.2 }, anchor),
          ...series(rand, "waist", { days: 1095, every: 30, gaps: 0.2, from: 99, to: 91.5, noise: 1.5 }, anchor),
        ],
        goals: [
          { measureId: "weight", target: 82, direction: "<=", deadline: anchor + 90 * DAY },
          { measureId: "waist", target: 90, direction: "<=", deadline: anchor - 20 * DAY, createdAt: anchor - 200 * DAY },
          { measureId: "weight", target: 88, direction: "<=", status: "closed", createdAt: anchor - 720 * DAY, closedAt: anchor - 420 * DAY, closeNote: "Reached it, setting a new target." },
          { measureId: "body-fat", target: 24, direction: "<=", deadline: anchor - 200 * DAY, status: "closed", createdAt: anchor - 400 * DAY, closedAt: anchor - 150 * DAY },
          { measureId: "sleep-hours", metricName: "Sleep", target: 7.5, direction: ">=", createdAt: anchor - 300 * DAY },
        ],
      };
    case "imperial":
      return {
        readings: [
          ...series(rand, "weight", { days: 180, every: 1, gaps: 0.2, from: 104, to: 99.5, noise: 1.2 }, anchor),
          ...series(rand, "waist", { days: 180, every: 7, gaps: 0.1, from: 107, to: 103, noise: 1.2 }, anchor),
        ],
        goals: [{ measureId: "weight", target: 95.25, direction: "<=" }],
      };
    case "edge": {
      const midnight = zonedInstant(dayKey(anchor, "UTC"), "00:00", "UTC");
      return {
        readings: [
          { id: nid(), measureId: "weight", value: 20, takenAt: midnight - 3 * DAY, note: "Lower limit" },
          { id: nid(), measureId: "weight", value: 400, takenAt: midnight - 2 * DAY, note: "Upper limit" },
          { id: nid(), measureId: "weight", value: 71.3, takenAt: midnight - 1, note: "23:59:59.999" },
          { id: nid(), measureId: "weight", value: 71.1, takenAt: midnight, note: LONG_NOTE },
          { id: nid(), measureId: "body-fat", value: 2, takenAt: midnight - 5 * DAY },
          { id: nid(), measureId: "body-fat", value: 75, takenAt: midnight - 4 * DAY },
          { id: nid(), measureId: "waist", value: 249.9, takenAt: midnight - DAY },
        ],
        goals: [{ measureId: "body-fat", target: 2, direction: ">=" }],
      };
    }
    default:
      return { readings: [], goals: [] };
  }
}

// ---------- store ----------
const ANCHOR = Date.now();
type DB = Record<string, { readings: Reading[]; goals: Goal[]; prefs: Prefs }>;
let gid = 0;
const db: DB = Object.fromEntries(
  PERSONAS.map((p) => {
    const s = seed(p, ANCHOR);
    const goals: Goal[] = s.goals.map((g) => ({ id: `g${++gid}`, status: "active", createdAt: ANCHOR - 60 * DAY, version: 1, history: [], ...g }));
    const t = goals.find((g) => g.measureId === "weight" && g.status === "active");
    if (t && p.key === "long") t.history = [{ at: ANCHOR - 30 * DAY, field: "target", from: "83.0 kg", to: "82.0 kg" }, { at: ANCHOR - 30 * DAY, field: "deadline", from: "None", to: "set" }];
    return [p.key, { readings: s.readings, goals, prefs: { unitSystem: p.unitSystem, timeZone: p.timeZone } }];
  }),
);

// ---------- prototype failure simulation (set from the floating bar) ----------
export type Sim = "normal" | "slow" | "write-conflict" | "write-rule" | "write-internal" | "read-unavailable";
export let sim: Sim = (sessionStorage.getItem("wk-sim") as Sim) ?? "normal";
export function setSim(s: Sim) { sim = s; sessionStorage.setItem("wk-sim", s); emit(); }
export class CapError extends Error { constructor(public code: "conflict" | "rule_violation" | "internal" | "unavailable", public details?: Record<string, unknown>) { super(code); } }
let currentKey = localStorage.getItem("wk-dev-user") ?? PERSONAS[0].key;
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version++;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useStore() {
  useSyncExternalStore(subscribe, () => version);
  const persona = PERSONAS.find((p) => p.key === currentKey) ?? PERSONAS[0];
  const data = db[persona.key];
  return {
    persona,
    sys: data.prefs.unitSystem,
    tz: data.prefs.timeZone,
    prefs: data.prefs,
    goals: data.goals.filter((g) => g.status === "active"),
    allGoals: data.goals,
    readings: (measureId?: MeasureId) =>
      data.readings.filter((r) => !measureId || r.measureId === measureId).sort((a, b) => b.takenAt - a.takenAt),
    latest: (measureId: MeasureId) => data.readings.filter((r) => r.measureId === measureId).sort((a, b) => b.takenAt - a.takenAt)[0],
  };
}

export function switchUser(key: string) {
  currentKey = key;
  localStorage.setItem("wk-dev-user", key);
  emit();
}

// Fake latency so loading/success states are visible ("do not imply a save succeeded until confirmed").
const delay = () => new Promise((r) => setTimeout(r, sim === "slow" ? 2500 : 450));
async function write() {
  await delay();
  if (sim === "write-conflict") throw new CapError("conflict");
  if (sim === "write-internal") throw new CapError("internal");
  if (sim === "write-rule") throw new CapError("rule_violation", { field: "target" });
}

export async function createGoal(g: Pick<Goal, "measureId" | "target" | "direction" | "deadline">) {
  await write();
  const goal: Goal = { ...g, id: `g${++gid}`, status: "active", createdAt: NOW(), version: 1, history: [] };
  db[currentKey].goals.push(goal);
  emit();
  return goal;
}
export async function editGoal(id: string, patch: Partial<Pick<Goal, "target" | "direction" | "deadline">>, hist: Goal["history"]) {
  await write();
  const g = db[currentKey].goals.find((x) => x.id === id)!;
  Object.assign(g, patch, { version: g.version + 1, history: [...g.history, ...hist] });
  emit();
}
export async function closeGoal(id: string, note?: string) {
  await write();
  const g = db[currentKey].goals.find((x) => x.id === id)!;
  Object.assign(g, { status: "closed", closedAt: NOW(), closeNote: note, version: g.version + 1 });
  emit();
}
export async function setPrefs(p: Partial<Prefs>) {
  await write();
  Object.assign(db[currentKey].prefs, p);
  emit();
}

export async function logReading(r: Omit<Reading, "id">) {
  await delay();
  db[currentKey].readings.push({ ...r, id: nid() });
  emit();
}
export async function editReading(id: string, patch: Partial<Omit<Reading, "id" | "measureId">>) {
  await delay();
  const list = db[currentKey].readings;
  const i = list.findIndex((r) => r.id === id);
  if (i >= 0) list[i] = { ...list[i], ...patch };
  emit();
}
export async function deleteReading(id: string) {
  await delay();
  db[currentKey].readings = db[currentKey].readings.filter((r) => r.id !== id);
  emit();
}
export const NOW = () => Date.now();
