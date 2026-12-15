// PROTOTYPE (CMS, throwaway): pieces every variant uses. The edit box (draft, ICU check, preview,
// reset) and "Show it", which raises text that is not always on screen: fires the real toast,
// opens a real dialog, shows a real field error, or speaks screen-reader text.
import { ConfirmDialog, FormField, toast } from "@wellkin/core/web";
import { Eye, RotateCcw, Volume2 } from "lucide-react";
import { useState } from "react";
import {
  type Entry,
  ENTRIES,
  SURFACES,
  type Surface,
  checkDraft,
  sampleValues,
} from "./cms-model.ts";
import { cms, useCms } from "./cms-store.tsx";

export const SURFACE_STYLE: Record<Surface, string> = {
  page: "bg-bg text-text-muted border-border",
  toast: "bg-success-subtle text-text border-success",
  dialog: "bg-warning-subtle text-text border-warning",
  validation: "bg-error-subtle text-text border-error",
  spoken: "bg-info-subtle text-text border-info",
  runtime: "bg-bg text-text-muted border-dashed border-border-strong",
};

export function SurfaceBadge({ surface }: { surface: Surface }) {
  return (
    <span
      title={SURFACES[surface].when}
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${SURFACE_STYLE[surface]}`}
    >
      {SURFACES[surface].label}
    </span>
  );
}

/** The text as the app would render it now: override if there is one, else bundled English. */
export function currentText(entry: Entry, overrides: Record<string, string>): string {
  return overrides[entry.key] ?? entry.english;
}

export function EditBox({ entry, compact = false }: { entry: Entry; compact?: boolean }) {
  const { overrides } = useCms();
  const saved = overrides[entry.key];
  const [draft, setDraft] = useState(saved ?? entry.english);
  const check = checkDraft(entry, draft);
  const changed = draft !== (saved ?? entry.english);

  return (
    <div className="flex flex-col gap-2">
      {!compact && (
        <div className="text-text-muted text-sm">
          Original: <span className="text-text">{entry.english}</span>
        </div>
      )}
      <textarea
        className="border-border-strong bg-surface min-h-16 rounded-md border p-2 font-mono text-sm"
        value={draft}
        rows={Math.min(6, Math.ceil(draft.length / 60) + 1)}
        onChange={(event) => setDraft(event.target.value)}
      />
      {entry.args.length > 0 && (
        <div className="text-text-muted flex flex-wrap gap-1 text-xs">
          Can use:
          {entry.args.map((arg) => (
            <button
              key={arg.name}
              type="button"
              className="border-border bg-bg rounded border px-1 font-mono"
              onClick={() =>
                setDraft(
                  (d) =>
                    `${d}${arg.plural ? `{${arg.name}, plural, one {# thing} other {# things}}` : `{${arg.name}}`}`,
                )
              }
            >
              {`{${arg.name}}`}
              {arg.plural ? " (count)" : ""}
            </button>
          ))}
        </div>
      )}
      {check.ok ? (
        <div className="bg-bg rounded-md p-2 text-sm">
          <span className="text-text-muted">Preview: </span>
          {check.preview}
          {check.previewOne !== null && (
            <div>
              <span className="text-text-muted">With 1: </span>
              {check.previewOne}
            </div>
          )}
          {check.dropped.length > 0 && (
            <div className="text-warning text-xs">
              Leaves out {check.dropped.map((d) => `{${d}}`).join(", ")}. Allowed, but check it
              still makes sense.
            </div>
          )}
        </div>
      ) : (
        <div className="bg-error-subtle border-error rounded-md border p-2 text-sm">
          {check.problem}
          <div className="text-xs">The app keeps showing the original until this is fixed.</div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!changed || !check.ok}
          className="bg-primary text-on-primary rounded-md px-3 py-1 text-sm font-semibold disabled:opacity-40"
          onClick={() => cms.setOverride(entry.key, draft === entry.english ? null : draft)}
        >
          Apply
        </button>
        {saved !== undefined && (
          <button
            type="button"
            className="text-text-muted inline-flex items-center gap-1 text-sm underline"
            onClick={() => {
              cms.setOverride(entry.key, null);
              setDraft(entry.english);
            }}
          >
            <RotateCcw className="size-3" aria-hidden /> Back to original
          </button>
        )}
        <ShowIt entry={entry} />
      </div>
    </div>
  );
}

/** The keys of one dialog: the other dialog keys the same component uses. */
function dialogKeys(entry: Entry): { title: string; description: string; confirm: string } {
  const component = entry.uses.find((use) => use.surface === "dialog")?.component;
  const siblings = ENTRIES.filter(
    (e) =>
      e.owner === entry.owner &&
      e.uses.some((use) => use.component === component && use.surface === "dialog"),
  ).map((e) => e.key);
  const all = [...new Set([entry.key, ...siblings])];
  const pick = (pattern: RegExp) => all.find((key) => pattern.test(key));
  const prefix = entry.key.slice(0, entry.key.lastIndexOf("."));
  return {
    title: pick(/[Tt]itle$/) ?? entry.key,
    description:
      pick(/[Dd]escription$/) ??
      ENTRIES.find((e) => e.key.startsWith(prefix) && /escription$/.test(e.key))?.key ??
      entry.key,
    confirm: pick(/(Confirm|action|remove)$/) ?? "core.actions.close",
  };
}

const ERROR_TOAST = /^core\.toast\.(conflict|unavailable|internal|failed)$|tooMany$/;

export function ShowIt({ entry, label = "Show it" }: { entry: Entry; label?: string }) {
  const [open, setOpen] = useState(false);
  const { overrides } = useCms();
  if (!SURFACES[entry.surface].hidden) return null;
  const values = sampleValues(entry.args);
  const descriptor = { key: entry.key, values };

  const button = (onClick: () => void, icon = <Eye className="size-4" aria-hidden />) => (
    <button
      type="button"
      className="border-border-strong bg-surface inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm"
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );

  switch (entry.surface) {
    case "toast":
      if (entry.key === "core.toast.region") return null;
      return button(() =>
        ERROR_TOAST.test(entry.key)
          ? toast.error(descriptor, { onRetry: () => {} })
          : toast.success(descriptor),
      );
    case "spoken":
      return button(
        () => speechSynthesis.speak(new SpeechSynthesisUtterance(currentText(entry, overrides))),
        <Volume2 className="size-4" aria-hidden />,
      );
    case "dialog": {
      const keys = dialogKeys(entry);
      return (
        <>
          {button(() => setOpen(true))}
          <ConfirmDialog
            open={open}
            onOpenChange={setOpen}
            returnFocusTo={{ current: null }}
            title={{ key: keys.title, values }}
            description={{ key: keys.description, values }}
            confirmLabel={{ key: keys.confirm, values }}
            onConfirm={() => setOpen(false)}
          />
        </>
      );
    }
    case "validation":
      return open ? (
        <div className="border-border w-full rounded-md border p-2">
          <FormField
            label={{ key: "core.fieldErrors.invalid" }}
            labelInside
            defaultValue="oops"
            error={descriptor}
          />
          <button type="button" className="text-sm underline" onClick={() => setOpen(false)}>
            Hide
          </button>
        </div>
      ) : (
        button(() => setOpen(true))
      );
    default:
      return null;
  }
}

export function OverrideCount() {
  const { overrides } = useCms();
  const n = Object.keys(overrides).length;
  return <span>{n === 1 ? "1 change" : `${n} changes`}</span>;
}
