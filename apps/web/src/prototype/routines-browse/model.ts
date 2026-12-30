/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// @ts-nocheck -- PROTOTYPE (#296 Routines browse and detail composition). Throwaway: never merged.
import { EX, MN, MUS, NB, NS } from "./data";
import { COLS, R } from "./routines";
import { FOCUS, cap, copyOf, key, low, pl } from "./derive";
import { detailOf } from "./detail";
// The approved canvas's data and view model, ported as written so the build shows what the
// boards show: the exercise catalogue, the routines and groups, each routine's derived muscles,
// time, focus and equipment, and `view(state)`, every value the screens render. In memory only.
export const DEFAULTS = {
  q: "",
  show: "all",
  open: null,
  col: null,
  work: [],
  avoid: [],
  mode: "work",
  on: {},
  closed: {},
  fold: {},
  eqo: {},
  seto: {},
  thumbs: true,
  phone: false,
  load: "",
  noeq: false,
  empty: false,
  ctx: null,
  seq: null,
  noteo: false,
  tips: {},
  copied: null,
  missing: false,
  copying: false,
  bym: false,
  fopen: false,
  names: false,
  sheet: null,
  fav: { u: 1, ri: 1, f1: 1 },
};
/** The first state of a board: the canvas starts a copied routine open on its copy. */
export function initialState(over) {
  const s = Object.assign({}, DEFAULTS, over);
  if (s.copied) s.open = copyOf(R.find((q) => q.id === s.copied));
  return s;
}
export function retire(id, v) {
  const q = R.find((z) => z.id === id);
  if (q) {
    q.retired = v ? 1 : 0;
    q.flag = v ? "Retired" : q.todo.length ? "Not ready to use" : "";
  }
}
export const mem = { y: 0, order: [] };
export { R, COLS, EX, MUS, MN };
export function view(state, setState) {
  const st = state,
    set = (o) => () => {
      setState(o);
    };
  const go = (o) => () => {
    setState(o);
    if (window.scrollTo) window.scrollTo(0, 0);
  };
  const { work, avoid, on } = st,
    mus = work.length + avoid.length > 0;
  const flip = (z) => () => setState({ on: Object.assign({}, on, { [z]: !on[z] }) });
  const box = (z, label) => ({ label, on: !!on[z], toggle: flip(z) });
  const timeOf = (q) =>
    !q.mins
      ? "No time estimate"
      : q.mins <= 30
        ? "Up to 30 min"
        : q.mins <= 60
          ? "30 to 60 min"
          : "Over 60 min";
  const F = [
    [
      "Time",
      ["Up to 30 min", "30 to 60 min", "Over 60 min", "No time estimate"],
      (q) => [timeOf(q)],
    ],
    ["Level", ["Beginner", "Intermediate", "Advanced", NS], (q) => [q.level]],
    ["Activity", ["Strength", "Cardio", "Mobility", "Balance", "Martial arts"], (q) => q.acts],
    ["Your tags", ["Gym", "Weekend"], (q) => q.tags],
  ];
  const col = COLS.find((z) => z.id === st.col);
  const base = R.filter(
    (q) =>
      !st.empty &&
      (on.ret || !q.retired) &&
      (!on.inc || /Includes/.test(q.flag || "")) &&
      (st.show === "all" || (st.show === "mine" ? q.mine : st.fav[q.id])) &&
      (!col || col.of.includes(q.id)) &&
      (q.name + " " + (q.inCol ? q.inCol.name : ""))
        .toLowerCase()
        .includes(st.q.trim().toLowerCase()) &&
      F.every(([g, , get]) => {
        const h = Object.keys(on)
          .filter((z) => on[z] && z.startsWith(g + ":"))
          .map((z) => z.slice(g.length + 1));
        return !h.length || h.some((z) => get(q).includes(z));
      }),
  );
  const sets = (q) => work.reduce((z, m) => z + (q.p[m] || 0), 0);
  const works = (q) => !work.length || (!q.mob && work.some((m) => q.p[m] || q.also.includes(m)));
  const clear2 = (q) => !avoid.length || q.mob || !avoid.some((m) => q.p[m]);
  const m1 = base.filter((q) => !mus || (q.n && works(q) && clear2(q)));
  const mUnk = mus
    ? m1.filter((q) => q.unk && avoid.length).length +
      base.filter((q) => q.unk && work.length && !works(q)).length
    : 0;
  const m2 = m1.filter((q) => !(q.unk && avoid.length));
  const found = m2.filter((q) => !on.fits || q.fit === "yes");
  const eUnk = on.fits ? m2.filter((q) => q.fit === "unknown").length : 0;
  const starOf = (q) => {
    const v = !!st.fav[q.id];
    return {
      fav: v ? "true" : "false",
      favLabel: "Favourite " + q.name,
      starFill: v ? "var(--wk-primary)" : "none",
      starInk: v ? "var(--wk-primary)" : "var(--wk-text-muted)",
      toggle: () => setState({ fav: Object.assign({}, st.fav, { [q.id]: v ? 0 : 1 }) }),
    };
  };
  const figOf = (p, also, all) =>
    Object.fromEntries(
      MUS.map(([m]) => [
        key(m),
        p[m]
          ? "var(--wk-figure-primary)"
          : also.includes(m) && (all || work.includes(m) || avoid.includes(m))
            ? "var(--wk-figure-secondary)"
            : "var(--wk-figure-neutral)",
      ]),
    );
  const tfOf = (p, also) =>
    Object.fromEntries(
      MUS.map(([m]) => [
        key(m),
        p[m]
          ? "var(--wk-figure-primary)"
          : also.includes(m) && work.includes(m)
            ? "var(--wk-figure-secondary)"
            : "none",
      ]),
    );
  const min = (q) => q.time;
  const mtext = (q, n) => {
    if (!q.main.length) return q.n ? "Muscles not specified" : "";
    const a = q.main.map((m, i) => (i ? low(MN[m]) : MN[m]));
    const t = a.length > n ? a.slice(0, n).join(", ") + NB + "+" + (a.length - n) : cap(a);
    return (q.mob ? "Stretches " + low(t) : t) + (q.unk ? "\u00a0· some not specified" : "");
  };
  const es = (q) =>
    !st.noeq || !q.n
      ? q.eqStatus
      : q.eqs.length
        ? "Equipment needed"
        : q.unkE
          ? "Equipment not fully specified"
          : "No equipment";
  const row = (q) => {
    const cur = st.open === q.id,
      a = q.mob ? [] : avoid.filter((m) => q.also.includes(m)),
      sw = sets(q);
    return Object.assign(
      {
        id: q.id,
        name: q.name,
        hasFig: q.main.length > 0,
        noFig: !q.main.length,
        f: figOf(q.p, q.also),
        tf: tfOf(q.p, q.also),
        acts: cap(q.acts.map((z, i) => (i ? low(z) : z))),
        hasActs: q.acts.length > 1,
        tcol: [q.time, q.level === NS ? "" : q.level].filter(Boolean).join(" · "),
        meta: [
          q.level === NS ? "" : q.level,
          q.n ? pl(q.n, "exercise") : "No exercises yet",
          min(q),
        ]
          .filter(Boolean)
          .join(" · "),
        meta1: [q.level === NS ? "" : q.level, q.n ? pl(q.n, "exercise") : "No exercises yet"]
          .filter(Boolean)
          .join(" · "),
        short:
          [min(q), q.level === NS ? "" : q.level].filter(Boolean).join(" · ") ||
          (q.n ? "No time estimate" : "No exercises yet"),
        ink: cur ? "var(--wk-text)" : "var(--wk-text-muted)",
        time: min(q) || (q.n ? "No time estimate" : ""),
        mus: mtext(q, 4),
        musS: mtext(q, 3),
        hit:
          work.length && sw
            ? pl(sw, "set") + " for " + (work.length === 1 ? low(MN[work[0]]) : "these muscles")
            : "",
        hasHit: !!(work.length && sw),
        uses: a.length ? "Secondarily works " + low(cap(a.map((m) => low(MN[m])))) : "",
        hasUses: a.length > 0,
        fit:
          q.fit === "no"
            ? "Needs " + low(cap(q.miss))
            : q.fit === "unknown"
              ? "Some equipment not specified"
              : q.fit === "yes"
                ? q.eqs.length
                  ? "Fits your equipment"
                  : "No equipment"
                : "",
        needs: q.fit === "no" ? "Needs " + low(cap(q.miss)) : "",
        hasNeeds: q.fit === "no",
        mark: [q.mine && st.show !== "mine" ? "Yours" : "", q.flag || ""]
          .filter(Boolean)
          .join(" · "),
        eqs: es(q),
        plainEq: !!q.n && !(q.eqs.length || q.unkE),
        hasEq: !!(q.eqs.length || q.unkE),
        eqOpen: !!st.eqo[q.id],
        eqTurn: st.eqo[q.id] ? "rotate(90deg)" : "none",
        eqToggle: () => setState({ eqo: Object.assign({}, st.eqo, { [q.id]: !st.eqo[q.id] }) }),
        eqNeed:
          q.miss.length && !st.noeq
            ? "Not in your equipment: " + cap(q.miss.map((z) => z.toLowerCase()))
            : "",
        hasNeed: q.miss.length > 0 && !st.noeq,
        eqHave:
          cap(
            q.eqs
              .filter((z) => st.noeq || !q.miss.includes(z))
              .map((z, i) => (i ? z.toLowerCase() : z.charAt(0) + z.slice(1).toLowerCase())),
          ) +
          (q.unkE ? (q.eqs.length ? ". " : "") + "Some exercises don’t say what they need." : ""),
        shortm: [q.time, q.level === NS ? "" : q.level].filter(Boolean).join(" · "),
        lev: q.level === NS ? "" : q.level,
        hasMark: !!((q.mine && st.show !== "mine") || q.flag),
        current: cur ? "true" : undefined,
        bg: cur ? "var(--wk-accent-surface)" : "transparent",
        weight: cur ? 700 : 600,
        go: () => {
          mem.y = window.scrollY;
          setState({ open: q.id, seq: mem.order });
          window.scrollTo(0, 0);
        },
      },
      starOf(q),
    );
  };
  const nm = (a) => (a.length === 1 ? low(MN[a[0]]) : "these muscles");
  const byName = (a) => a.slice().sort((y, z) => sets(z) - sets(y) || y.name.localeCompare(z.name));
  let gs = col
    ? [["", found.slice().sort((y, z) => col.of.indexOf(y.id) - col.of.indexOf(z.id))]]
    : work.length
      ? [
          ["Primarily works " + nm(work), found.filter((q) => sets(q))],
          ["Secondarily works " + nm(work), found.filter((q) => !sets(q))],
        ]
      : FOCUS.map((g) => [g, found.filter((q) => q.focus === g)]);
  gs = gs
    .filter((g) => g[1].length)
    .map(([t, a]) => {
      const op = !st.closed[t];
      return {
        title: t,
        titled: !!t,
        label: t || (col ? col.name : "Routines"),
        n: a.length,
        open: op,
        turn: op ? "rotate(90deg)" : "none",
        toggle: () => setState({ closed: Object.assign({}, st.closed, { [t]: op }) }),
        rows: (col ? a : byName(a)).map(row),
      };
    });
  const order = gs.flatMap((g) => g.rows.map((z) => z.id));
  mem.order = order;
  const seq = st.seq && st.seq.includes(st.open) ? st.seq : order;
  const plain =
    !st.empty && !col && !mus && !st.q && st.show === "all" && !Object.keys(on).some((z) => on[z]);
  const colV = (z) => {
    const rs = z.of.map((i) => R.find((q) => q.id === i)),
      p = {};
    rs.forEach((q) =>
      q.main.forEach((m) => {
        p[m] = (p[m] || 0) + q.p[m];
      }),
    );
    const al = [...new Set(rs.flatMap((q) => q.also))];
    const mm = rs.map((q) => q.mins);
    return {
      name: z.name,
      desc: z.desc,
      meta: [z.level, pl(rs.length, "routine")].join(" · "),
      names: rs.map((q) => q.name).join(" · "),
      time:
        "About " +
        (Math.min(...mm) === Math.max(...mm) ? mm[0] : Math.min(...mm) + "⁠–⁠" + Math.max(...mm)) +
        NB +
        "min each",
      days: rs.map((q, i) => ({
        n: i + 1,
        name: q.name,
        f: figOf(q.p, q.also),
        tf: tfOf(q.p, []),
      })),
      f: figOf(p, al, true),
      counts: Object.keys(p)
        .sort((a, b) => p[b] - p[a])
        .map((m) => ({ name: MN[m], n: pl(p[m], "set") })),
      go: go({ col: z.id, open: null }),
    };
  };
  const pick = (m) => () => {
    const other = st.mode === "work" ? "avoid" : "work",
      cur = st[st.mode];
    setState({
      [st.mode]: cur.includes(m) ? cur.filter((z) => z !== m) : cur.concat(m),
      [other]: st[other].filter((z) => z !== m),
      col: null,
    });
  };
  const drop = (m) => () =>
    setState({ work: work.filter((z) => z !== m), avoid: avoid.filter((z) => z !== m) });
  const ctx = R.find((q) => q.id === st.ctx);
  const o = R.find((q) => q.id === st.open) || R[0],
    at = seq.indexOf(o.id);
  const nOn = Object.keys(on).filter((z) => on[z]).length;
  const D = detailOf({ col, es, figOf, go, min, o, set, setState, st, starOf });
  const mv = (m) => (work.includes(m) ? "work" : avoid.includes(m) ? "avoid" : "");
  const shown = found.length;
  return Object.assign({
    q: st.q,
    setQ: (q) => setState({ q }),
    show: st.show,
    setShow: (show) => setState({ show, col: null }),
    mode: st.mode,
    setMode: (mode) => setState({ mode }),
    rowCols2: (st.thumbs ? "74px " : "") + "minmax(0, 1fr) 208px 44px",
    rowCols: (st.thumbs ? "74px " : "") + "minmax(0, 1fr) 124px 214px 44px",
    showTh: false,
    showNm: false,
    thumbs: st.thumbs,
    noThumbs: !st.thumbs,
    finding: !st.open && !st.missing && !st.load,
    reading: !!st.open && !st.missing && !st.load,
    inCol: !!col && !st.open,
    colOn: !!col,
    notCol: !col,
    listing: !st.open && !st.sheet && !st.load && !st.missing,
    colv: col ? colV(col) : colV(COLS[0]),
    closeCol: go({ col: null }),
    cols: COLS.map(colV),
    showCols: plain,
    D,
    back: () => {
      const was = st.open,
        y = mem.y || 0;
      setState({ open: null, seq: null, missing: false });
      setTimeout(() => {
        window.scrollTo(0, y);
        const b = document.querySelector('[data-id="' + was + '"]');
        if (b) b.focus({ preventScroll: true });
      }, 60);
    },
    backT: col ? col.name : plain ? "All routines" : "Back to " + pl(seq.length, "result"),
    pos: at < 0 ? "" : at + 1 + " of " + seq.length,
    hasPos: at >= 0 && seq.length > 1,
    hasNext: at >= 0 && at < seq.length - 1,
    nextT: at >= 0 && at < seq.length - 1 ? R.find((q) => q.id === seq[at + 1]).name : "",
    noPrev: at <= 0,
    noNext: at >= seq.length - 1,
    prev: () => {
      setState({ open: seq[at - 1], noteo: false });
      window.scrollTo(0, 0);
    },
    next: () => {
      setState({ open: seq[at + 1], noteo: false });
      window.scrollTo(0, 0);
    },
    hasLoad: !!st.load,
    noLoad: !st.load,
    loadq: { status: st.load || "pending", refetch: () => setState({ load: "" }) },
    missing: st.missing,
    noeq: st.noeq,
    hasEqs: !st.noeq,
    isEmpty: st.empty,
    notEmpty: !st.empty,
    noneT:
      st.show === "favourites" && !st.q && !mus && !nOn && !Object.values(st.fav).some(Boolean)
        ? "No favourites yet. Choose the star on a routine to add it."
        : "No matching routines.",
    ctxOn: !!ctx,
    ctxName: ctx ? ctx.name : "",
    ctxVerb: ctx && ctx.mob ? "Stretches" : "Primary muscles in",
    ctxM: ctx ? cap(ctx.main.map((m, i) => (i ? low(MN[m]) : MN[m]))) : "",
    ctxWork: ctx ? go({ work: ctx.main.slice(), avoid: [], ctx: null, mode: "work" }) : null,
    ctxAvoid: ctx ? go({ avoid: ctx.main.slice(), work: [], ctx: null, mode: "avoid" }) : null,
    ctxOff: set({ ctx: null }),
    ctxOpen: ctx ? go({ open: ctx.id, sheet: null }) : null,
    fopen: st.fopen,
    fclosed: !st.fopen,
    toggleF: set({ fopen: !st.fopen }),
    fcount: nOn + work.length + avoid.length ? " (" + (nOn + work.length + avoid.length) + ")" : "",
    f1: nOn ? NB + "(" + nOn + ")" : "",
    f2: work.length + avoid.length ? NB + "(" + (work.length + avoid.length) + ")" : "",
    shM: st.sheet === "muscles",
    shF: st.sheet === "filters",
    openM: go({ sheet: "muscles" }),
    openF: go({ sheet: "filters" }),
    done: go({ sheet: null }),
    doneText: "Show " + pl(shown, "routine"),
    fits: box("fits", "Fits my equipment"),
    incRetired: box("inc", "Includes a retired exercise"),
    showRetired: box("ret", "Show retired routines"),
    facets: F.map(([g, items]) => {
      const n = items.filter((z) => on[g + ":" + z]).length,
        op = st.fold[g] === undefined ? g === "Time" || g === "Level" : st.fold[g];
      return {
        legend: g,
        n: n ? "(" + n + ")" : "",
        open: op,
        turn: op ? "rotate(90deg)" : "none",
        toggle: () => setState({ fold: Object.assign({}, st.fold, { [g]: !op }) }),
        items: items.map((z) => box(g + ":" + z, z)),
      };
    }),
    pf: Object.fromEntries(
      MUS.map(([m]) => [
        key(m),
        mv(m) === "work"
          ? "var(--wk-figure-primary)"
          : mv(m) === "avoid"
            ? "url(#hatch)"
            : ctx && ctx.p[m]
              ? "var(--wk-figure-secondary)"
              : "var(--wk-figure-neutral)",
      ]),
    ),
    pk: Object.fromEntries(MUS.map(([m]) => [key(m), pick(m)])),
    names: st.names,
    namesTurn: st.names ? "rotate(90deg)" : "none",
    toggleNames: set({ names: !st.names }),
    mhint:
      st.mode === "work"
        ? "Choose the muscles you want to work."
        : "Choose muscles to leave out. Routines that primarily work them are hidden.",
    mp: MUS.map(([m, t]) => ({
      t,
      v: mv(m) ? "true" : "false",
      label: t + (mv(m) === "work" ? ", to work" : mv(m) === "avoid" ? ", to avoid" : ""),
      isW: mv(m) === "work",
      isA: mv(m) === "avoid",
      bg: mv(m) ? "var(--wk-accent-surface)" : "transparent",
      bd: mv(m) ? "var(--wk-primary)" : "var(--wk-border-strong)",
      pick: pick(m),
    })),
    hasChips: mus,
    chips: work
      .map((m) => ({ t: "Work: " + low(MN[m]), label: "Remove work " + low(MN[m]), drop: drop(m) }))
      .concat(
        avoid.map((m) => ({
          t: "Avoid: " + low(MN[m]),
          label: "Remove avoid " + low(MN[m]),
          drop: drop(m),
        })),
      ),
    count:
      pl(shown, "routine") +
      (mUnk ? " · " + mUnk + " hidden because their muscles aren’t all specified" : "") +
      (eUnk ? " · " + eUnk + " hidden because some equipment isn’t specified" : ""),
    none: !shown,
    canClear: !!(st.q || mus || Object.keys(on).some((z) => on[z])),
    clear: go({ q: "", on: {}, show: "all", work: [], avoid: [], col: null }),
    groups: gs,
  });
}
