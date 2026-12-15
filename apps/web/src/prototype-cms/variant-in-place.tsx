// PROTOTYPE (CMS, throwaway). Variant B, "In place": edit text where it lives. A dock opens beside
// the real app and stays open while you browse it. It lists the text on the current screen, and
// the text that screen can raise but isn't showing (its toasts, dialogs, field errors, spoken
// text), each with "Show it". Click any text on the page to edit it.
import { Crosshair, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ENTRIES, ENTRY_BY_KEY, type Entry, SURFACES, type Surface } from "./cms-model.ts";
import { cms, rendered, useCms } from "./cms-store.tsx";
import { EditBox, OverrideCount, ShowIt, SurfaceBadge, currentText } from "./shared.tsx";

export const name = "In place (dock over the live app)";

export function VariantInPlace() {
  useEffect(() => cms.setDockOpen(true), []);
  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 text-3xl">Edit text in place</h1>
      <p className="mb-4">
        The editor is docked on the right and stays open as you move around the app. Go to any
        screen; the dock lists its text, and the toasts, dialogs and errors it can show.
      </p>
      <ul className="flex flex-wrap gap-3">
        {[
          ["/", "Home"],
          ["/biometrics", "Biometrics"],
          ["/goals", "Goals"],
          ["/settings", "Settings"],
        ].map(([to, label]) => (
          <li key={to}>
            <Link to={to ?? "/"} className="text-primary font-semibold underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function textNodes(): Text[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest("[data-cms-ui]")
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
}

/** Keys whose current output is in the page now, as text or as an aria-label. */
function keysOnScreen(): string[] {
  const text = textNodes()
    .map((n) => n.data)
    .join("\n");
  const labels = [...document.querySelectorAll("[aria-label]")]
    .filter((el) => !el.closest("[data-cms-ui]"))
    .map((el) => el.getAttribute("aria-label") ?? "")
    .join("\n");
  return [...rendered.entries()]
    .filter(([, out]) => out.trim().length > 0 && (text.includes(out) || labels.includes(out)))
    .map(([key]) => key);
}

function highlight(key: string | null) {
  const registry = CSS.highlights;
  registry.delete("cms");
  const out = key ? rendered.get(key) : undefined;
  if (!out) return;
  const ranges: Range[] = [];
  for (const node of textNodes()) {
    const at = node.data.indexOf(out);
    if (at < 0) continue;
    const range = new Range();
    range.setStart(node, at);
    range.setEnd(node, at + out.length);
    ranges.push(range);
  }
  if (ranges.length > 0) {
    registry.set("cms", new Highlight(...ranges));
    ranges[0]?.startContainer.parentElement?.scrollIntoView({ block: "nearest" });
  }
}

/** The key whose text is the clicked element's, preferring the closest (longest) match. */
function keyAt(element: Element): string | null {
  const label = element.closest("[aria-label]")?.getAttribute("aria-label");
  const own = (element as HTMLElement).innerText?.trim() ?? "";
  const candidates = [...rendered.entries()].filter(
    ([, out]) => out.trim() && (own.includes(out) || out === label),
  );
  candidates.sort((a, b) => b[1].length - a[1].length);
  return candidates[0]?.[0] ?? null;
}

/** Mounted at the app root, outside the router's outlet, so it survives navigation. */
export function InPlaceDock() {
  const { dockOpen, selected } = useCms();
  const [onScreen, setOnScreen] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!dockOpen) return;
    const tick = () => setOnScreen(keysOnScreen());
    tick();
    const id = setInterval(tick, 700);
    document.documentElement.style.paddingRight = "26rem";
    return () => {
      clearInterval(id);
      document.documentElement.style.paddingRight = "";
    };
  }, [dockOpen]);

  useEffect(() => highlight(selected), [selected, onScreen]);

  useEffect(() => {
    if (!picking) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest("[data-cms-ui]")) return;
      event.preventDefault();
      event.stopPropagation();
      cms.select(keyAt(target));
      setPicking(false);
    };
    document.addEventListener("click", onClick, true);
    document.body.style.cursor = "crosshair";
    return () => {
      document.removeEventListener("click", onClick, true);
      document.body.style.cursor = "";
    };
  }, [picking]);

  if (!dockOpen) return null;

  const visible = onScreen.map((k) => ENTRY_BY_KEY.get(k)).filter((e): e is Entry => !!e);
  // What this screen can raise: hidden text used by the same components as the visible text,
  // plus core's error toasts, which any screen that saves can show.
  const components = new Set(visible.flatMap((e) => e.uses.map((u) => u.component)));
  const canShow = ENTRIES.filter(
    (e) =>
      SURFACES[e.surface].hidden &&
      !onScreen.includes(e.key) &&
      (e.uses.some((u) => components.has(u.component)) || /^core\.toast\.(?!region)/.test(e.key)),
  );
  const selectedEntry = selected ? ENTRY_BY_KEY.get(selected) : undefined;

  return (
    <aside
      data-cms-ui
      className="border-border-strong bg-surface text-text fixed top-0 right-0 bottom-0 z-40 flex w-[26rem] flex-col border-l shadow-xl"
    >
      <style>{"::highlight(cms){background:#ffe066;color:#000}"}</style>
      <header className="border-border flex items-center gap-2 border-b p-3">
        <strong className="flex-1">
          Editing text · <OverrideCount />
        </strong>
        <button
          type="button"
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm ${picking ? "bg-primary text-on-primary" : "border-border-strong"}`}
          onClick={() => setPicking(!picking)}
        >
          <Crosshair className="size-4" aria-hidden />
          {picking ? "Click some text…" : "Pick from page"}
        </button>
        <button
          type="button"
          aria-label="Close editor"
          onClick={() => {
            cms.setDockOpen(false);
            cms.select(null);
            highlight(null);
          }}
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>

      {selectedEntry && (
        <div className="border-border bg-bg border-b p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-text-muted font-mono text-xs break-all">{selectedEntry.key}</span>
            <SurfaceBadge surface={selectedEntry.surface} />
          </div>
          <EditBox key={selectedEntry.key} entry={selectedEntry} compact />
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 text-sm">
        <DockList
          title={`On this screen (${visible.length})`}
          entries={visible}
          selected={selected}
        />
        <h3 className="mt-5 mb-1 font-semibold">This screen can also show ({canShow.length})</h3>
        <p className="text-text-muted mb-2 text-xs">
          Text that appears only after something happens. Show it to see it in place.
        </p>
        {(["toast", "dialog", "validation", "spoken"] as Surface[]).map((s) => {
          const list = canShow.filter((e) => e.surface === s);
          if (list.length === 0) return null;
          return (
            <div key={s} className="mb-3">
              <SurfaceBadge surface={s} />
              <DockList entries={list} selected={selected} showIt />
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function DockList({
  title,
  entries,
  selected,
  showIt = false,
}: {
  title?: string;
  entries: Entry[];
  selected: string | null;
  showIt?: boolean;
}) {
  const { overrides } = useCms();
  return (
    <>
      {title && <h3 className="mb-1 font-semibold">{title}</h3>}
      <ul className="flex flex-col">
        {entries.map((e) => (
          <li
            key={e.key}
            className={`flex items-center gap-2 rounded-md px-2 py-1 ${selected === e.key ? "bg-selected/60" : "hover:bg-bg"}`}
          >
            <button
              type="button"
              className="flex-1 truncate text-left"
              title={e.key}
              onClick={() => cms.select(e.key)}
            >
              {e.key in overrides && <span className="text-warning mr-1">●</span>}
              {e.surface === "spoken" && <span className="text-text-muted mr-1">🔊</span>}
              {rendered.get(e.key) ?? currentText(e, overrides)}
            </button>
            {showIt && <ShowIt entry={e} label="" />}
          </li>
        ))}
      </ul>
    </>
  );
}
