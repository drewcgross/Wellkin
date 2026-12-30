/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// @ts-nocheck -- PROTOTYPE (#296): the canvas's untyped logic, ported as written.
import { EU, EX, HAVE, MN, NB, NS } from "./data";
import { R } from "./routines";
import { cap, clk, copyOf, dur, estOf, low, pl, rg } from "./derive";
// PROTOTYPE (#296). The open routine's view (`D`), split out of the canvas's view() as written.
export function detailOf(L) {
  const { col, es, figOf, go, min, o, set, setState, st, starOf } = L;
  const vals = (y) =>
    [
      y.dist ? y.dist[0].toLocaleString("en") + NB + y.dist[1] : "",
      y.hold
        ? clk(y.hold)
        : y.dur
          ? Array.isArray(y.dur) || y.dur >= 300
            ? dur(y.dur)
            : clk(y.dur)
          : "",
      y.fail ? "To failure" : y.reps ? y.reps + " reps" : "",
      y.load ? y.load + NB + "kg" : "",
      y.pace ? rg(y.pace, clk) + NB + (y.per ? "min/" + y.per + NB + "m" : EU) : "",
    ]
      .filter(Boolean)
      .join(" · ");
  const val = vals;
  const extra = (y) => ({
    side: !!EX[y.e].uni,
    est: estOf(y),
    hasEst: !!estOf(y),
    gone: !!y.gone,
    link: !y.gone,
    warnA: y.retired || y.gone,
    warnU: !!y.upd,
    canRep: !!o.mine && !!(y.retired || y.gone),
    warn: y.retired
      ? "Retired from the library. " +
        (o.mine ? "It stays here until you replace it." : "Make a copy to replace it.")
      : y.gone
        ? "This exercise was removed. Its targets are kept."
        : y.upd || "",
    hasWarn: !!(y.retired || y.gone || y.upd),
    need: (() => {
      const e = EX[y.e],
        m = st.noeq || !e.eq ? [] : e.eq.filter((a) => !a.some((z) => HAVE.includes(z)));
      return m.length
        ? "You haven’t listed: " +
            cap(
              m.map((a) =>
                a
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
                  .join(", ")
                  .replace(/, ([^,]*)$/, " or $1"),
              ),
            )
        : "";
    })(),
    hasNeed: !st.noeq && !!EX[y.e].eq && EX[y.e].eq.some((a) => !a.some((z) => HAVE.includes(z))),
  });
  const tipOf = (t, k) => {
    const long = (t || "").length > 100,
      op = !!st.tips[o.id + k];
    return {
      tip: !t
        ? ""
        : long && !op
          ? t
              .slice(0, 80)
              .replace(/[\s,.]+\S*$/, "")
              .replace(/[.,]$/, "") + "…"
          : t,
      hasTip: !!t,
      longTip: long,
      tipT: op ? "Show less" : "Show more",
      tipGo: () => setState({ tips: Object.assign({}, st.tips, { [o.id + k]: !op }) }),
    };
  };
  let num = 0;
  const steps = o.steps.map((y, ix) => {
    if (y.k)
      return {
        isSup: true,
        label: y.k,
        icon: y.k,
        v: y.k === "Instruction" ? y.t || "Not written yet" : dur(y.d),
        vink: y.k === "Instruction" && !y.t ? "var(--wk-text-muted)" : "var(--wk-text)",
        ...tipOf(y.tip, "k" + ix),
      };
    num++;
    if (y.ser)
      return {
        ...tipOf(y.tip, "k" + ix),
        manyM: y.m.length > 6,
        closeT: y.rec
          ? "Then recover for " + dur(y.rec) + " and start the next round."
          : "Then start the next round.",
        isSer: true,
        num: num + "",
        name: y.ser,
        label: num + " " + y.ser,
        rounds: y.rounds,
        hint:
          y.m.length > 1
            ? y.ser === "Superset"
              ? "Go straight from one to the other."
              : y.ser === "Intervals"
                ? "Alternate these each round."
                : "Do these in order each round."
            : "",
        hasHint: y.m.length > 1,
        rec: dur(y.rec),
        hasRec: !!y.rec,
        noM: !y.m.length,
        m: y.m.map((z, i) =>
          Object.assign(extra(z), tipOf(z.tip, "k" + ix + "m" + i), {
            num: num + String.fromCharCode(97 + i),
            name: EX[z.e].name,
            v: z.by ? "" : val(z),
            hasBy: !!z.by,
            by: (z.by || []).map((q, n) => ({ r: "Round " + (n + 1), v: val(q) })),
          }),
        ),
      };
    const open = !!st.seto[o.id + num],
      runs = [];
    if (y.rows)
      y.rows
        .filter((z) => !/Warm/.test(z[0]))
        .forEach((z) => {
          const t =
              (z[1] > 0 ? z[1] + " reps" : z[1]) +
              " · " +
              z[2] +
              NB +
              "kg" +
              (z[3] > 0 ? " · " + z[3] + NB + "RIR" : ""),
            a = runs[runs.length - 1];
          if (a && a.t === t) a.n++;
          else runs.push({ t, n: 1 });
        });
    else if (y.sets) runs.push({ n: y.sets, t: val(y) });
    else if (val(y)) runs.push({ n: 0, t: val(y) });
    const ky = o.id + num;
    const warm = y.rows ? y.rows.filter((z) => /Warm/.test(z[0])).length : 0;
    const nn = y.notes ? Object.keys(y.notes).length : 0;
    return Object.assign(extra(y), tipOf(y.tip, "k" + ix), {
      isEx: true,
      num: num + "",
      name: EX[y.e].name,
      label: num + " " + EX[y.e].name,
      retired: !!y.retired,
      sub: y.rows ? pl(warm, "warm-up set") + " · " + pl(y.sets, "working set") : "",
      hasSub: !!y.rows,
      runs: runs.map((z) => ({ t: (z.n ? z.n + " × " : "") + z.t })),
      noTargets: !runs.length,
      shut: !open,
      recT: y.rows
        ? "Recovery varies by set"
        : y.sets > 1 && y.rec
          ? "Recovery " + dur(y.rec) + " between sets"
          : "",
      noteT: pl(nn, "note"),
      hasNoteT: nn > 0 && !open,
      hasFoot: !open && !!(y.rows || (y.sets > 1 && y.rec)),
      custom: !!y.rows,
      act: open ? "Hide sets" : "View sets",
      actLabel: (open ? "Hide sets for " : "View sets for ") + EX[y.e].name,
      exp: open ? "true" : "false",
      toggle: () => setState({ seto: Object.assign({}, st.seto, { [ky]: !open }) }),
      hasRows: !!y.rows && open,
      rows: (y.rows || []).map((z, i, a) => {
        const nt = y.notes && y.notes[z[0]],
          ln =
            i === a.length - 1
              ? "0"
              : /Warm/.test(z[0]) && !/Warm/.test(a[i + 1][0])
                ? "1px solid var(--wk-border-strong)"
                : "1px solid var(--wk-border)";
        return {
          a: z[0],
          b: z[1],
          c: z[2],
          d: z[3],
          e: dur(z[4]),
          ink: /Warm/.test(z[0]) ? "var(--wk-text-muted)" : "var(--wk-text)",
          ln: nt ? "0" : ln,
          nln: ln,
          nt: nt || "",
          hasNt: !!nt,
        };
      }),
    });
  });
  let kn = 0;
  const keys = [];
  o.steps.forEach((y) => {
    if (y.k) return;
    kn++;
    if (y.rows) keys.push(o.id + kn);
  });
  const allOpen = keys.length > 0 && keys.every((z) => st.seto[z]);
  const cut = st.phone ? 90 : 200;
  const D = Object.assign(
    {
      name: o.name,
      by: [o.mine ? "Your routine" : "Wellkin routine", o.level === NS ? "" : o.level]
        .filter(Boolean)
        .join(" · "),
      desc: o.desc || "",
      hasDesc: !!o.desc,
      mine: !!o.mine,
      inCol: !!o.inCol && !o.mine && !col,
      colName: o.inCol ? o.inCol.name : "",
      goCol: o.inCol ? go({ col: o.inCol.id, open: null, work: [], avoid: [] }) : null,
      f: figOf(o.p, o.also, true),
      hasFig: o.main.length > 0,
      noFig: !o.main.length && o.n > 0,
      mt: o.mob ? "Stretches" : "Main muscles",
      counts: o.main.map((m) => ({ name: MN[m], n: o.mob ? "" : pl(o.p[m], "set") })),
      also: cap(o.also.map((m, i) => (i ? low(MN[m]) : MN[m]))),
      hasAlso: o.also.length > 0,
      unk: o.unk && o.main.length > 0,
      unkT:
        o.unkN.length +
        " of " +
        pl(o.n, "exercise") +
        (o.unkN.length === 1 ? " doesn’t" : " don’t") +
        " say which muscles " +
        (o.unkN.length === 1 ? "it works: " : "they work: ") +
        cap(o.unkN.map((z, i) => (i ? low(z) : z))) +
        ".",
      count: pl(o.n, "exercise"),
      eqs: es(o),
      isFit: o.fit === "yes" && !st.noeq,
      notFit: o.fit !== "yes" || st.noeq,
      prim: cap(o.main.map((m, i) => (i ? low(MN[m]) : MN[m]))),
      eqItems: o.eqs.length
        ? o.eqs.map((z) => ({
            t: z.charAt(0) + z.slice(1).toLowerCase(),
            miss: o.miss.includes(z) && !st.noeq,
            sub: st.noeq
              ? ""
              : o.miss.includes(z)
                ? "Not in your equipment. Needed for " + cap(o.eqFor[z].map(low)) + "."
                : o.eqHave[z].length
                  ? "In your equipment: " + cap(o.eqHave[z]) + "."
                  : "",
            hasSub: !st.noeq && (o.miss.includes(z) || o.eqHave[z].length > 0),
          }))
        : o.unkE
          ? []
          : [{ t: "No equipment", miss: false }],
      by1: o.mob ? "Stretches" : "Primary",
      any0: true,
      canCount: !o.mob && o.main.length > 0,
      bym: st.bym,
      bymT: st.bym ? "Hide sets by muscle" : "Sets by muscle",
      bymE: st.bym ? "true" : "false",
      bymGo: () => setState({ bym: !st.bym }),
      toAside: () => {
        const z = document.getElementById("support");
        if (z) z.scrollIntoView({ block: "start" });
      },
      anyCustom: o.steps.filter((y) => y.rows).length > 1,
      allT: allOpen ? "Hide all sets" : "View all sets",
      allGo: () =>
        setState({
          seto: Object.assign({}, st.seto, Object.fromEntries(keys.map((z) => [z, !allOpen]))),
        }),
      time: min(o) || "No time estimate",
      hasMiss: !st.noeq && o.miss.length > 0,
      goFits: go({
        open: null,
        seq: null,
        col: null,
        work: [],
        avoid: [],
        q: "",
        show: "all",
        on: { fits: true },
      }),
      hasRetEx: /Includes/.test(o.flag || ""),
      hasActs: o.acts.length > 0,
      note: o.rnote
        ? st.noteo || o.rnote.length <= cut
          ? o.rnote
          : o.rnote
              .slice(0, cut - 15)
              .replace(/\s\S*$/, "")
              .replace(/[.,]$/, "") + "…"
        : "",
      hasNote: !!o.rnote,
      longNote: !!o.rnote && o.rnote.length > cut,
      noteMore: st.noteo ? "Show less" : "Show more",
      noteGo: () => setState({ noteo: !st.noteo }),
      notReady: o.todo.length > 0 && !!o.mine,
      todoN: pl(o.todo.length, "thing") + " to finish",
      todo: o.todo.map((t) => ({ t })),
      isRet: !!o.retired,
      canEdit: !!o.mine && !o.retired,
      copyGo: () => {
        const id = copyOf(o);
        setState({ open: id, copied: id, seq: null, col: null });
        window.scrollTo(0, 0);
      },
      wasCopied:
        !!st.copied && o.id === (st.copied.endsWith("-copy") ? st.copied : st.copied + "-copy"),
      copyOff: set({ copied: null }),
      canCopy: o.steps.length > 0,
      hasSteps: o.steps.length > 0,
      act: cap(o.acts.map((a, i) => (i ? low(a) : a))),
      foot: o.n > 0 && (!!o.mine || (!o.mob && o.main.length > 0)),
      eqLine: o.eqs.length
        ? cap(o.eqs.map((z, i) => (i ? z.toLowerCase() : z.charAt(0) + z.slice(1).toLowerCase())))
        : o.unkE
          ? ""
          : "No equipment",
      eq: o.eqs.length ? o.eqs : [o.unkE ? "" : "No equipment"].filter(Boolean),
      unkE: o.unkE,
      fits: o.fit === "yes" && o.eqs.length > 0,
      needs: o.fit === "no" ? "You haven’t listed " + low(cap(o.miss)) : "",
      hasNeeds: o.fit === "no",
      any: o.n > 0,
      none: !o.n,
      sibs: col
        ? col.of.map((id) => {
            const q = R.find((z) => z.id === id);
            return {
              t: q.name,
              cur: q.id === o.id ? "page" : undefined,
              go: go({ open: q.id }),
              bg: q.id === o.id ? "var(--wk-accent-surface)" : "transparent",
              bd: q.id === o.id ? "var(--wk-primary)" : "var(--wk-border-strong)",
              wt: q.id === o.id ? 600 : 400,
            };
          })
        : [],
      hasSibs: !!col,
      colT: col ? col.name : "",
      others: !o.mob && o.main.length > 0,
      goMuscle: go({
        ctx: o.id,
        work: [],
        avoid: [],
        open: null,
        seq: null,
        col: null,
        q: "",
        show: "all",
        on: {},
        sheet: st.phone ? "muscles" : null,
      }),
      tags: o.tags,
      steps,
    },
    starOf(o),
  );
  return D;
}
