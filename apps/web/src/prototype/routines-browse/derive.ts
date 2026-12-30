/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// @ts-nocheck -- PROTOTYPE (#296): the canvas's untyped logic, ported as written.
import { CORE, EX, HAVE, MUS, NB, UP } from "./data";
import { COLS, R } from "./routines";
// PROTOTYPE (#296). The canvas's helpers: time, focus, equipment, copies and wording, as written.
export const clk = (s) => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");
export const rg = (v, f) =>
  Array.isArray(v) && f(v[0]) !== f(v[1])
    ? f(v[0]) + "⁠–⁠" + f(v[1])
    : f(Array.isArray(v) ? v[0] : v);
export const km = (y) => (y.dist[1] === "km" ? y.dist[0] * 1000 : y.dist[0]);
export const two2 = (v) => (Array.isArray(v) ? v : [v, v]);
export const estT = (y) => two2(y.pace).map((p) => (p * km(y)) / (y.per || 1000));
export const estOf = (y) =>
  !y.pace
    ? ""
    : y.dist
      ? "Estimated duration: " + rg(estT(y), clk)
      : y.dur
        ? "Estimated distance: " +
          (() => {
            const d = two2(y.dur),
              p = two2(y.pace),
              a = (d[0] / p[1]).toFixed(1),
              b = (d[1] / p[0]).toFixed(1);
            return (a === b ? a : a + "\u2060–\u2060" + b) + NB + "km";
          })()
        : "";
export const mid = (v) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v || 0);
export const one = (s) =>
  s % 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : s / 60 + "";
export const dur = (v) =>
  Array.isArray(v)
    ? one(v[0]) + "⁠–⁠" + one(v[1]) + NB + "min"
    : !v
      ? "–"
      : v % 60
        ? one(v)
        : v / 60 + NB + "min";
export const cap = (a) =>
  a.length < 2
    ? a.join("")
    : a.length === 2
      ? a.join(" and ")
      : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1];
export const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
export const pl = (n, t) => n + NB + t + (n === 1 ? "" : "s");
export const area = (m) => (UP.includes(m) ? 0 : CORE.includes(m) ? 1 : 2);
R.forEach((q) => {
  const p = {},
    s = {},
    ar = [0, 0, 0],
    eq = {},
    acts = [];
  q.unkN = [];
  q.eqFor = {};
  q.todo = [];
  let unk = false,
    unkE = false,
    T = [0, 0],
    est = false,
    tk = q.steps.length > 0,
    n = 0,
    str = false;
  const take = (y, k) => {
    const e = EX[y.e];
    n++;
    if (e.act && !acts.includes(e.act)) acts.push(e.act);
    if (y.retired) q.flag = "Includes a retired exercise";
    if (e.eq === null) unkE = true;
    else
      e.eq.forEach((g) => {
        eq[g.join("|")] = g;
        const c = cap2(g);
        (q.eqFor[c] = q.eqFor[c] || []).includes(e.name) || q.eqFor[c].push(e.name);
      });
    if (!e.p.length && !e.s.length) {
      unk = true;
      if (!q.unkN.includes(e.name)) q.unkN.push(e.name);
    }
    if (e.act === "Strength") str = true;
    e.p.forEach((m) => {
      p[m] = (p[m] || 0) + k;
    });
    e.s.forEach((m) => {
      s[m] = 1;
    });
    new Set(e.p.map(area)).forEach((z) => {
      ar[z] += k;
    });
    if (y.fail || y.reps || y.rows || (y.dist && y.pace)) est = true;
    let each =
      y.dur || y.hold || (y.fail ? 60 : y.reps ? y.reps * 5 : y.dist && y.pace ? estT(y) : 0);
    if (each && e.uni) each = Array.isArray(each) ? each.map((z) => z * 2) : each * 2;
    if (!each && !y.rows) tk = false;
    return each;
  };
  q.steps.forEach((y) => {
    const add = (v, z) => {
      const a = Array.isArray(v) ? v : [v || 0, v || 0];
      T[0] += a[0] * z;
      T[1] += a[1] * z;
    };
    if (y.k) {
      add(y.d, 1);
      if (y.k === "Instruction") {
        if (!y.t) q.todo.push("Write the instruction");
      } else if (!y.d) tk = false;
    } else if (y.ser && !y.m.length) {
      q.todo.push("Add an exercise to series " + (q.steps.filter((z) => !z.k).indexOf(y) + 1));
      tk = false;
    } else if (y.ser) {
      y.m.forEach((a) => add(take(a, y.rounds), y.rounds));
      add(y.rec, y.rounds - 1);
    } else {
      const each = take(y, y.sets);
      if (y.rows)
        y.rows.forEach((a) => {
          add((a[1] > 0 ? a[1] * 5 : 60) * (EX[y.e].uni ? 2 : 1), 1);
          add(a[4], 1);
        });
      else {
        add(each, y.sets || 1);
        add(y.rec, Math.max(0, y.sets - 1));
      }
    }
  });
  const ord = Object.keys(p).sort(
    (a, b) => p[b] - p[a] || MUS.findIndex((z) => z[0] === a) - MUS.findIndex((z) => z[0] === b),
  );
  const tot = ar[0] + ar[1] + ar[2];
  q.p = p;
  q.main = ord;
  q.also = MUS.map((z) => z[0]).filter((m) => s[m] && !p[m]);
  q.unk = unk;
  q.acts = acts;
  q.n = new Set(q.steps.flatMap((y) => (y.ser ? y.m : y.k ? [] : [y])).map((y) => y.e)).size;
  q.mob = n > 0 && acts.every((a) => a === "Mobility");
  const mn = T.map((z) => Math.round(z / 60)),
    five = Math.max(5, Math.round((T[0] + T[1]) / 600) * 5);
  if (!n && !q.todo.length) q.todo.push("Add an exercise");
  if (q.todo.length) q.flag = "Not ready to use";
  if (q.retired) q.flag = "Retired";
  const f5 = T.map((z) => Math.max(5, Math.round(z / 300) * 5)),
    wide = f5[1] - f5[0] >= 10;
  q.mins = !tk ? 0 : est ? five : mn[1];
  q.time = !n
    ? ""
    : !tk
      ? "No time estimate"
      : est
        ? "About " + (wide ? f5[0] + "⁠–⁠" + f5[1] : five) + NB + "min"
        : (mn[0] === mn[1] ? mn[0] : mn[0] + "⁠–⁠" + mn[1]) + NB + "min";
  q.focus =
    !n || q.todo.length
      ? "Not ready to use"
      : !str
        ? q.mob
          ? "Mobility"
          : "Cardio"
        : acts.length > 1
          ? "Mixed activities"
          : ar[0] / tot >= 2 / 3
            ? "Upper body"
            : ar[2] / tot >= 2 / 3
              ? "Lower body"
              : ar[1] / tot >= 2 / 3 || !ar[0]
                ? "Core and hips"
                : "Full body";
  const all = Object.values(eq),
    gs = all.filter(
      (h) => !all.some((z) => z !== h && z.length < h.length && z.every((e) => h.includes(e))),
    );
  q.eqFor = {};
  q.eqHave = {};
  gs.forEach((g) => {
    const c = cap2(g);
    q.eqHave[c] =
      g.length > 1
        ? g
            .filter((z) => HAVE.includes(z))
            .map((z) =>
              low(
                {
                  barbell: "Barbell",
                  "squat-rack": "Squat rack",
                  "adjustable-squat-stand": "Adjustable squat stand",
                  dumbbells: "Dumbbells",
                  kettlebells: "Kettlebells",
                  bench: "Bench",
                  "adjustable-bench": "Adjustable bench",
                  "elevated-surface": "Elevated surface",
                  "pull-up-bar": "Pull-up bar",
                  "resistance-band": "Resistance band",
                  treadmill: "Treadmill",
                  pool: "Pool",
                  "balance-pad": "Balance pad",
                  "heavy-bag": "Heavy bag",
                  "boxing-gloves": "Boxing gloves",
                  "mma-gloves": "MMA gloves",
                  "weighted-backpack": "Weighted backpack",
                  bicycle: "Bicycle",
                  "stationary-bike": "Stationary bike",
                  "bike-trainer": "Bike trainer",
                  "rowing-machine": "Rowing machine",
                  "elliptical-trainer": "Elliptical trainer",
                  "jump-rope": "Jump rope",
                  "focus-mitts": "Focus mitts",
                  "thai-pads": "Thai pads",
                  "back-extension-bench": "Back extension bench",
                  "leg-press-machine": "Leg press machine",
                  "dip-station": "Dip station",
                  "cable-station": "Cable station",
                  "assisted-pull-up-machine": "Assisted pull-up machine",
                  "lat-pulldown-machine": "Lat pulldown machine",
                }[z],
              ),
            )
        : [];
    q.eqFor[c] = [
      ...new Set(
        stepsOf(q)
          .filter((e) => (e.eq || []).some((h) => g.every((z) => h.includes(z))))
          .map((e) => e.name),
      ),
    ];
  });
  q.eqs = gs.map((g) => cap2(g));
  q.unkE = unkE;
  q.miss = gs.filter((g) => !g.some((e) => HAVE.includes(e))).map(cap2);
  q.eqStatus = !n
    ? ""
    : q.miss.length
      ? "Additional equipment needed"
      : unkE
        ? "Equipment not fully specified"
        : !gs.length
          ? "No equipment"
          : "Fits your equipment";
  q.fit = !n ? "" : q.miss.length ? "no" : unkE ? "unknown" : "yes";
  q.inCol = COLS.find((z) => z.of.includes(q.id));
});
export function cap2(g) {
  return g
    .map(
      (e) =>
        ({
          barbell: "Barbell",
          "squat-rack": "Squat rack",
          "adjustable-squat-stand": "Adjustable squat stand",
          dumbbells: "Dumbbells",
          kettlebells: "Kettlebells",
          bench: "Bench",
          "adjustable-bench": "Adjustable bench",
          "elevated-surface": "Elevated surface",
          "pull-up-bar": "Pull-up bar",
          "resistance-band": "Resistance band",
          treadmill: "Treadmill",
          pool: "Pool",
          "balance-pad": "Balance pad",
          "heavy-bag": "Heavy bag",
          "boxing-gloves": "Boxing gloves",
          "mma-gloves": "MMA gloves",
          "weighted-backpack": "Weighted backpack",
          bicycle: "Bicycle",
          "stationary-bike": "Stationary bike",
          "bike-trainer": "Bike trainer",
          "rowing-machine": "Rowing machine",
          "elliptical-trainer": "Elliptical trainer",
          "jump-rope": "Jump rope",
          "focus-mitts": "Focus mitts",
          "thai-pads": "Thai pads",
          "back-extension-bench": "Back extension bench",
          "leg-press-machine": "Leg press machine",
          "dip-station": "Dip station",
          "cable-station": "Cable station",
          "assisted-pull-up-machine": "Assisted pull-up machine",
          "lat-pulldown-machine": "Lat pulldown machine",
        })[e],
    )
    .join(", ")
    .replace(/, ([^,]*)$/, " or $1");
}
export const FOCUS = [
  "Full body",
  "Upper body",
  "Lower body",
  "Core and hips",
  "Cardio",
  "Mobility",
  "Mixed activities",
  "Not ready to use",
];
export const key = (m) => m.replace(/-/g, "_");
export function stepsOf(q) {
  return q.steps
    .flatMap((y) => (y.ser ? y.m : y.e ? [y] : []))
    .map((y) => EX[y.e])
    .filter(Boolean);
}
export const copyOf = (o) => {
  const c = Object.assign({}, o, {
    id: o.id + "-copy",
    name: o.name + " (copy)",
    mine: 1,
    inCol: null,
    tags: [],
    retired: 0,
    flag: o.flag === "Retired" ? "" : o.flag,
  });
  if (!R.some((q) => q.id === c.id)) R.push(c);
  return c.id;
};
