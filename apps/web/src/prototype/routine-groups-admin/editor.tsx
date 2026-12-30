/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). A group on its own page: name, level, description, its routines and who sees
// it, with the library or a routine's preview beside it. One page for a new group and a saved one.
import {
  ActionMenu,
  AddAction,
  Breadcrumb,
  Button,
  ConfirmDialog,
  LEAVE_ON_PURPOSE,
  SaveBar,
  type SaveBarProps,
  TextAreaField,
  toast,
  UnsavedChangesGuard,
  useText,
} from "@wellkin/core/web";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import type { Group } from "./data.ts";
import { Coverage } from "./coverage.tsx";
import { RetireDialog, SaveFirstDialog } from "./dialogs.tsx";
import { by, DESCRIPTION_MAX, NAME_MAX, rowFacts, statusOf } from "./derive.ts";
import { type Draft, type Errors, load, moved, NO_ERRORS, startOf } from "./draft.ts";
import { GroupStatus } from "./group-status.tsx";
import { LibraryAside, LibrarySheet, PreviewAside, PreviewSheet } from "./side.tsx";
import { groupPath, GROUPS_PATH, scroller, useStore } from "./store.tsx";
import { t, useWidth } from "./text.tsx";
import { Icon, Thumbs } from "./ui.tsx";
import { useReorder } from "./use-reorder.ts";

const SAVE_MS = 500;
type Side = { show: "lib" } | { show: "prev"; id: string; fromLibrary: boolean } | null;
/** What waits for unsaved changes to be saved or discarded. */
type Asking = "discard" | "retire" | { first: "retire" | "restore" } | null;

export function GroupPage() {
  const { id = "" } = useParams();
  const { groups } = useStore();
  const navigate = useNavigate();
  const base = groups.find((g) => g.id === id) ?? null;
  if (id === "new" || base) return <GroupEditor id={id} base={base} />;
  return (
    <div className="page gone">
      <h1 className="h2">This group isn’t available</h1>
      <p className="mu">Check the link, or find the group in the list.</p>
      <Button variant="secondary" onClick={() => void navigate(GROUPS_PATH)}>
        Go to Routine groups
      </Button>
    </div>
  );
}

function GroupEditor({ id, base }: { id: string; base: Group | null }) {
  const store = useStore();
  const text = useText();
  const navigate = useNavigate();
  const { phone, small } = useWidth();
  const isNew = !base;
  // The board's starting state is the first editor's only.
  const [init] = useState(() => store.init.current);
  useEffect(() => {
    store.init.current = {};
  }, [store.init]);

  const [draft, setDraftState] = useState(() => startOf(init, base));
  const latest = useRef(draft);
  const setDraft = (change: Partial<Draft>) => {
    latest.current = { ...latest.current, ...change };
    setDraftState(latest.current);
  };
  const [errors, setErrors] = useState(NO_ERRORS);
  const [undo, setUndo] = useState<SaveBarProps["undo"]>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(init.fail ?? null);
  const nextSave = useRef(init.nextSave);
  const [asking, setAsking] = useState<Asking>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const dirty =
    draft.name !== (base?.name ?? "") ||
    draft.level !== (base?.level ?? "") ||
    draft.desc !== (base?.desc ?? "") ||
    draft.rs.join() !== (base?.rs ?? []).join();

  // ---------- changes

  const undoable = (key: string, old: string[]) =>
    setUndo({
      message: t(key),
      onUndo: () => {
        setDraft({ rs: old });
        setUndo(null);
      },
    });
  const order = useRef(draft.rs);
  order.current = latest.current.rs;
  const reorder = useReorder({
    order,
    setOrder: (rs) => {
      setDraft({ rs });
      order.current = rs;
      setSaved(false);
    },
    onMoved: (r, at, old) => undoable(`${by(r).name} moved to position ${at}`, old),
    onLift: () => setUndo(null),
    initial: init.lift && !init.dropped ? { id: init.lift[0], old: [...(base?.rs ?? [])] } : null,
  });
  useEffect(() => {
    if (!init.lift || !init.dropped) return;
    undoable(`${by(init.lift[0]).name} moved to position ${init.lift[1]}`, [...(base?.rs ?? [])]);
    // Once, for the board that starts just after a move.
  }, []);

  const edit = (change: Partial<Draft>) => {
    reorder.clear();
    setDraft(change);
    setSaved(false);
    setUndo(null);
    setErrors(NO_ERRORS);
  };
  const add = (r: string) => {
    if (!latest.current.rs.includes(r)) edit({ rs: [...latest.current.rs, r] });
  };
  const move = (r: string, by_: number) => {
    const old = latest.current.rs;
    const at = old.indexOf(r) + by_ + 1;
    edit({ rs: moved(old, r, at) });
    undoable(`${by(r).name} moved to position ${at}`, old);
    reorder.setSaid(`${by(r).name}, position ${at} of ${old.length}`);
  };
  const remove = (r: string) => {
    const old = latest.current.rs;
    const rs = old.filter((z) => z !== r);
    edit({ rs });
    undoable(`${by(r).name} removed`, old);
    // Its menu goes with it: focus moves to the routine that took its place, or Add routines.
    const next = rs[Math.min(old.indexOf(r), rs.length - 1)];
    setTimeout(
      () =>
        (next
          ? document.getElementById(`row-${next}`)
          : document.querySelector<HTMLElement>("#addb button")
        )?.focus(),
      80,
    );
  };
  const reset = (g: Group | null) => {
    reorder.clear();
    setDraft(load(g));
    setUndo(null);
    setErrors(NO_ERRORS);
    setFailed(null);
    setSaved(false);
  };

  // ---------- saving

  const save = (then?: () => void) => {
    const { name, level, desc, rs } = latest.current;
    const trimmed = name.trim();
    const found: Errors = {
      name: !trimmed
        ? "Name the group to save it."
        : trimmed.length > NAME_MAX
          ? `Use ${NAME_MAX} characters or fewer.`
          : store.groups.some((g) => g.id !== id && g.name.toLowerCase() === trimmed.toLowerCase())
            ? "Another group has this name."
            : "",
      desc: desc.length > DESCRIPTION_MAX,
      routines: !rs.length,
    };
    reorder.clear();
    setUndo(null);
    setErrors(found);
    if (found.name || found.desc || found.routines) {
      if (found.name) document.getElementById("gname")?.focus();
      else if (found.desc) document.querySelector<HTMLElement>(".dsc textarea")?.focus();
      return;
    }
    setSaving(true);
    setFailed(null);
    const outcome = nextSave.current;
    nextSave.current = undefined;
    if (outcome === "hold") return;
    setTimeout(() => {
      setSaving(false);
      if (outcome) {
        setFailed(outcome);
        return;
      }
      const g: Group = {
        id: base?.id ?? `n${store.groups.length}`,
        name: trimmed,
        level,
        desc,
        rs,
        ...(base?.ret ? { ret: true } : {}),
      };
      store.setGroups((all) => [...all.filter((z) => z.id !== g.id), g]);
      setDraft(load(g));
      setSaved(true);
      // The same page, now at the group's own address.
      if (!base) void navigate(groupPath(g.id), { replace: true, state: LEAVE_ON_PURPOSE });
      then?.();
    }, SAVE_MS);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (dirty && !saving) save();
  };
  const discard = () => {
    if (isNew) void navigate(GROUPS_PATH, { state: LEAVE_ON_PURPOSE });
    else reset(base);
  };

  // ---------- retire and restore

  const setRetired = (ret: boolean) => {
    store.setGroups((all) => all.map((g) => (g.id === id ? { ...g, ret } : g)));
    toast.success(t(ret ? "Routine group retired" : "Routine group restored"), { render: text });
  };
  const proceed = (what: "retire" | "restore") => {
    if (what === "retire") setAsking("retire");
    else setRetired(false);
  };
  const askRetired = (what: "retire" | "restore") => {
    if (dirty) setAsking({ first: what });
    else proceed(what);
  };

  // ---------- beside the editor

  const [side, setSide] = useState<Side>(() => {
    if (init.side === "prev" && init.pid)
      return { show: "prev", id: init.pid, fromLibrary: init.from === "lib" };
    if (init.side === "lib" || (init.side === undefined && isNew && !small)) return { show: "lib" };
    return null;
  });
  const [q, setQ] = useState(init.q ?? "");
  // Where focus goes once the side has changed, and how far the library was scrolled.
  const focusNext = useRef<string | null>(null);
  const cameFrom = useRef<string | null>(
    init.side === "prev" ? `${init.from === "lib" ? "lib" : "row"}-${init.pid}` : null,
  );
  const libraryTop = useRef(0);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    const el = document.querySelector<HTMLElement>(target);
    if (target.startsWith("#lib-")) {
      const box = scroller(el);
      if (box) box.scrollTop = libraryTop.current;
    }
    el?.focus({ preventScroll: !target.startsWith("#row-") });
  }, [side]);

  const openLibrary = () => {
    setQ("");
    if (!small) focusNext.current = "#sideh";
    setSide({ show: "lib" });
  };
  const preview = (r: string, fromLibrary: boolean) => {
    if (fromLibrary)
      libraryTop.current = scroller(document.getElementById(`lib-${r}`))?.scrollTop ?? 0;
    cameFrom.current = `${fromLibrary ? "lib" : "row"}-${r}`;
    if (!small) focusNext.current = "#sideh";
    setSide({ show: "prev", id: r, fromLibrary });
  };
  const backToLibrary = () => {
    focusNext.current = `#${cameFrom.current}`;
    setSide({ show: "lib" });
  };
  const closeSide = () => {
    if (side?.show === "prev" && side.fromLibrary && small) {
      backToLibrary();
      return;
    }
    focusNext.current =
      side?.show === "prev" && !side.fromLibrary ? `#${cameFrom.current}` : "#addb button";
    setSide(null);
  };
  const libraryProps = {
    ids: draft.rs,
    q,
    onQ: setQ,
    onAdd: add,
    onPreview: (r: string) => preview(r, true),
    onClose: closeSide,
  };
  const previewProps = side?.show === "prev" && {
    id: side.id,
    ids: draft.rs,
    fromLibrary: side.fromLibrary,
    onAdd: add,
    onClose: closeSide,
    onLibrary: backToLibrary,
    onOpenRoutine: () => void navigate("/training/administration/routines"),
  };

  // ---------- what the page shows

  const status = statusOf(draft.rs, base);
  const last = !isNew && draft.rs.length === 1;
  const pageName = base?.name || draft.name || "this new group";
  const failure =
    failed === "conflict"
      ? { message: { key: "core.saveBar.conflict" }, onReload: () => reset(base) }
      : failed
        ? { message: t("The group wasn’t saved. Check your connection and try again.") }
        : null;
  const title = isNew ? "New group" : "Edit group";
  const first = typeof asking === "object" && asking ? asking.first : null;

  return (
    <div className="editor">
      <form className="cq" onSubmit={submit} noValidate>
        <h1 className="sr-only">{title}</h1>
        <div className="tp">
          <div className="wk-crumb">
            <Breadcrumb
              label={t("Where you are")}
              trail={[{ to: GROUPS_PATH, name: "Routine groups" }]}
              current={title}
            />
          </div>
          {base && !base.ret && (
            <ActionMenu
              ref={menu}
              label={t("Actions for this group")}
              items={[{ label: t("Retire"), onSelect: () => askRetired("retire") }]}
            />
          )}
          {base?.ret && (
            <Button variant="secondary" onClick={() => askRetired("restore")}>
              Restore
            </Button>
          )}
        </div>
        <div className="ng">
          <div>
            <label htmlFor="gname" className="lbl">
              Name
            </label>
            <textarea
              id="gname"
              className="wkf wkf-line nmt"
              rows={1}
              value={draft.name}
              placeholder="Name this group"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby="gerr"
              onChange={(e) => edit({ name: e.target.value.replace(/\n/g, " ") })}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
            />
            <p id="gerr" className="er">
              {errors.name}
            </p>
          </div>
          <div className="lv">
            <label htmlFor="glevel" className="lbl">
              Level
            </label>
            <select
              id="glevel"
              className="wkf wkf-line"
              value={draft.level}
              onChange={(e) => edit({ level: e.target.value })}
            >
              <option value="">Not specified</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
        </div>
        {draft.showDesc ? (
          <TextAreaField
            className="dsc"
            label={t("Description")}
            value={draft.desc}
            error={errors.desc ? t(`Use ${DESCRIPTION_MAX} characters or fewer.`) : undefined}
            onChange={(e) => edit({ desc: e.target.value })}
          />
        ) : (
          <div>
            <AddAction
              label={t("Add a description")}
              onClick={() => {
                edit({ showDesc: true });
                setTimeout(() => document.querySelector<HTMLElement>(".dsc textarea")?.focus(), 0);
              }}
            />
          </div>
        )}
        <section aria-labelledby="rh" className="sec">
          <div className="sh">
            <h2 id="rh" className="h2">
              Routines
            </h2>
            {(side?.show !== "lib" || small) && (
              <span id="addb">
                <Button variant="secondary" onClick={openLibrary}>
                  <Icon name="plus" />
                  Add routines
                </Button>
              </span>
            )}
          </div>
          <GroupStatus status={status} onReview={(rid) => preview(rid, false)} />
          {draft.rs.length > 0 ? (
            <>
              <Coverage ids={draft.rs} phone={phone} />
              <p id="how" className="sr-only">
                Drag to change the order. Or press Space to pick the routine up, the arrow keys to
                move it, and Space to put it down. Escape cancels.
              </p>
              <ol className="card list">
                {draft.rs.map((rid, i) => {
                  const r = by(rid);
                  const up = reorder.lift?.id === rid;
                  const current = !small && side?.show === "prev" && side.id === rid;
                  return (
                    <li
                      key={rid}
                      data-id={rid}
                      className={`rr ${up ? "up" : ""} ${current ? "cur" : ""}`}
                    >
                      <button
                        type="button"
                        className="gp"
                        id={`grip-${rid}`}
                        aria-label={`Reorder ${r.name}`}
                        aria-describedby="how"
                        aria-pressed={up}
                        onPointerDown={reorder.grab(rid)}
                        onKeyDown={reorder.keys(rid)}
                      >
                        <Icon name="grip" />
                      </button>
                      <span className="no">{i + 1}</span>
                      {!phone && <Thumbs r={r} w={20} h={48} gap={3} />}
                      <span className="gm">
                        <button
                          type="button"
                          className="pv"
                          id={`row-${rid}`}
                          aria-current={current ? true : undefined}
                          onClick={() => preview(rid, false)}
                        >
                          {r.name}
                        </button>
                        <span className="fs">{rowFacts(r, phone)}</span>
                        {r.st && (
                          <span className="st">
                            <span>
                              <strong>{r.st === "r" ? "Retired" : "Not ready"}</strong>
                              {r.st === "r" ? " · Users don’t see it" : " · Hides this group"}
                            </span>
                          </span>
                        )}
                      </span>
                      <ActionMenu
                        label={t(`Actions for ${r.name}`)}
                        items={[
                          ...(i ? [{ label: t("Move up"), onSelect: () => move(rid, -1) }] : []),
                          ...(i < draft.rs.length - 1
                            ? [{ label: t("Move down"), onSelect: () => move(rid, 1) }]
                            : []),
                          ...(last
                            ? []
                            : [
                                {
                                  label: t("Remove from group"),
                                  destructive: true,
                                  onSelect: () => remove(rid),
                                },
                              ]),
                        ]}
                      />
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            <p className={`em ${errors.routines ? "er" : "mu"}`}>
              {errors.routines
                ? "Add at least one routine to save this group."
                : "No routines yet. Add them from the routine library."}
            </p>
          )}
          {last && (
            <p className="fs">
              A group keeps at least one routine. To take this one out, add another first, or retire
              the group.
            </p>
          )}
        </section>
        <p className="sr-only" aria-live="assertive">
          {reorder.said}
        </p>
        <div style={{ height: 4 }} />
        <div className={`savebar ${dirty && !failed && !saving ? "changed" : ""}`}>
          <SaveBar
            dirty={dirty}
            saving={saving}
            saved={saved && base ? t("Group saved") : null}
            failure={failure}
            undo={undo}
            onDiscard={() => {
              opener.current = document.activeElement as HTMLElement | null;
              setAsking("discard");
            }}
          />
        </div>
      </form>

      {!small && side?.show === "lib" && <LibraryAside {...libraryProps} />}
      {small && side?.show === "lib" && <LibrarySheet {...libraryProps} />}
      {!small && previewProps && <PreviewAside {...previewProps} />}
      {small && previewProps && <PreviewSheet {...previewProps} />}

      <UnsavedChangesGuard dirty={dirty} page={t(pageName)} />
      <ConfirmDialog
        open={asking === "discard"}
        onOpenChange={(open) => !open && setAsking(null)}
        returnFocusTo={opener}
        title={{ key: "core.unsavedChanges.title" }}
        description={{ key: "core.unsavedChanges.description", values: { page: pageName } }}
        confirmLabel={{ key: "core.unsavedChanges.discard" }}
        cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
        onConfirm={discard}
      />
      <RetireDialog
        name={base?.name ?? ""}
        open={asking === "retire"}
        onClose={() => setAsking(null)}
        returnFocusTo={menu}
        onRetire={() => setRetired(true)}
      />
      <SaveFirstDialog
        first={first}
        onClose={() => setAsking(null)}
        returnFocusTo={menu}
        onSave={() => {
          if (first) save(() => proceed(first));
        }}
        onDiscard={() => {
          reset(base);
          setAsking(null);
          if (first) proceed(first);
        }}
      />
    </div>
  );
}
