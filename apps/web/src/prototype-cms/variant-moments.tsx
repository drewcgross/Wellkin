// PROTOTYPE (CMS, throwaway). Variant C, "Moments": organised by when text appears, not by key.
// Pick a module, then see its text as it looks: success and error toasts drawn as toasts, dialogs
// as dialogs, field errors under a real field, spoken text as speech, then each screen's text
// grouped by the component that shows it. Click any of it to edit it right there.
import { FormField } from "@wellkin/core/web";
import { CircleAlert, CircleCheck, Volume2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { checkDraft, ENTRIES, type Entry, OWNERS } from "./cms-model.ts";
import { useCms } from "./cms-store.tsx";
import { EditBox, currentText } from "./shared.tsx";

export const name = "Moments (by when it shows, drawn as it looks)";

const ERROR_TOAST = /^core\.toast\.(conflict|unavailable|internal|failed)$|tooMany$/;

export function VariantMoments() {
  const [owner, setOwner] = useState("biometrics");
  const [editing, setEditing] = useState<string | null>(null);
  const entries = ENTRIES.filter((e) => e.owner === owner);
  const of = (test: (e: Entry) => boolean) => entries.filter(test);

  const successToasts = of(
    (e) => e.surface === "toast" && !ERROR_TOAST.test(e.key) && e.key !== "core.toast.region",
  );
  const errorToasts = of((e) => e.surface === "toast" && ERROR_TOAST.test(e.key));
  const dialogs = of((e) => e.surface === "dialog");
  const validation = of((e) => e.surface === "validation");
  const spoken = of((e) => e.surface === "spoken");
  const runtime = of((e) => e.surface === "runtime");
  const page = of((e) => e.surface === "page");
  const byComponent = Map.groupBy(page, (e) => e.uses[0]?.component ?? "?");

  const edit = (e: Entry, children: ReactNode) => (
    <Editable key={e.key} entry={e} open={editing === e.key} onToggle={setEditing}>
      {children}
    </Editable>
  );

  return (
    <div>
      <h1 className="mb-2 text-3xl">Text, moment by moment</h1>
      <div className="border-border mb-8 flex gap-1 border-b">
        {OWNERS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setOwner(o.id)}
            className={`-mb-px border-b-4 px-4 py-2 ${owner === o.id ? "border-primary font-bold" : "border-transparent"}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <Moment title="After something saves" note="Success toast, top right, gone after 5s">
        <div className="flex flex-wrap gap-3">
          {successToasts.map((e) => edit(e, <ToastMock entry={e} kind="success" />))}
        </div>
      </Moment>
      <Moment title="When a save fails" note="Error toast, stays until dismissed">
        <div className="flex flex-wrap gap-3">
          {errorToasts.map((e) => edit(e, <ToastMock entry={e} kind="error" />))}
        </div>
      </Moment>
      <Moment title="Before something is removed or closed" note="Confirm dialog">
        <div className="flex flex-wrap gap-3">
          {[
            ...Map.groupBy(dialogs, (e) => e.uses.find((u) => u.surface === "dialog")?.component),
          ].map(([component, keys]) => (
            <div
              key={component}
              className="border-border-strong bg-surface w-96 rounded-xl border p-5 shadow-lg"
            >
              <div className="text-text-muted mb-2 text-xs">{component}</div>
              {keys.map((e) => edit(e, <DialogPart entry={e} />))}
            </div>
          ))}
        </div>
      </Moment>
      <Moment title="When an entry is wrong" note="Under the field, read with it">
        <div className="grid grid-cols-2 gap-4">
          {validation.map((e) =>
            edit(
              e,
              <FormField
                label={{ key: "core.settings.units" }}
                labelInside
                readOnly
                tabIndex={-1}
                value="…"
                error={{ key: e.key, values: sample(e) }}
              />,
            ),
          )}
        </div>
      </Moment>
      <Moment title="Only heard" note="aria-labels and screen-reader text; never on screen">
        <div className="flex flex-col gap-2">
          {spoken.map((e) =>
            edit(
              e,
              <div className="bg-info-subtle inline-flex items-center gap-2 rounded-full px-4 py-2 italic">
                <Volume2 className="size-4" aria-hidden />“<T entry={e} />”
              </div>,
            ),
          )}
        </div>
      </Moment>
      <Moment title="On screen" note="Grouped by the component that shows it">
        <div className="columns-2 gap-6">
          {[...byComponent].map(([component, keys]) => (
            <section
              key={component}
              className="border-border bg-surface mb-6 break-inside-avoid rounded-lg border p-4"
            >
              <h3 className="text-text-muted mb-2 font-mono text-xs">{component}</h3>
              {keys.map((e) =>
                edit(
                  e,
                  <p className="py-0.5">
                    <T entry={e} />
                  </p>,
                ),
              )}
            </section>
          ))}
        </div>
      </Moment>
      <Moment
        title="Names and labels chosen in code"
        note="Keys built from data, e.g. each measurement's name by its id. Not tied to one screen."
      >
        <div className="flex flex-wrap gap-2">
          {runtime.map((e) =>
            edit(
              e,
              <span className="border-border bg-surface inline-block rounded-md border px-2 py-1">
                <T entry={e} />
              </span>,
            ),
          )}
        </div>
      </Moment>
    </div>
  );
}

function sample(e: Entry) {
  return Object.fromEntries(e.args.map((a) => [a.name, a.plural ? 3 : `‹${a.name}›`]));
}

/** The text with sample values, as the app would show it with the current overrides. */
function T({ entry }: { entry: Entry }) {
  const check = checkDraft(entry, currentText(entry, useCms().overrides));
  return <>{check.ok ? check.preview : entry.english}</>;
}

function Moment({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-xl">{title}</h2>
      <p className="text-text-muted mb-3 text-sm">{note}</p>
      {children}
    </section>
  );
}

function Editable({
  entry,
  open,
  onToggle,
  children,
}: {
  entry: Entry;
  open: boolean;
  onToggle: (key: string | null) => void;
  children: ReactNode;
}) {
  const changed = entry.key in useCms().overrides;
  return (
    <div className={open ? "basis-full" : ""}>
      <div
        role="button"
        tabIndex={0}
        title={entry.key}
        onClick={() => onToggle(open ? null : entry.key)}
        onKeyDown={(event) => event.key === "Enter" && onToggle(open ? null : entry.key)}
        className={`cursor-pointer rounded-lg outline-offset-2 hover:outline-2 hover:outline-dashed ${changed ? "outline-warning outline-2" : ""}`}
      >
        {children}
      </div>
      {open && (
        <div className="border-border bg-bg mt-2 mb-4 rounded-lg border p-3">
          <div className="text-text-muted mb-2 font-mono text-xs">{entry.key}</div>
          <EditBox entry={entry} />
        </div>
      )}
    </div>
  );
}

function ToastMock({ entry, kind }: { entry: Entry; kind: "success" | "error" }) {
  const Icon = kind === "success" ? CircleCheck : CircleAlert;
  return (
    <div
      className={`text-text flex w-80 items-start gap-3 rounded-lg border p-3 shadow-md ${kind === "success" ? "border-success bg-success-subtle" : "border-error bg-error-subtle"}`}
    >
      <Icon
        aria-hidden
        className={`mt-0.5 size-6 shrink-0 ${kind === "success" ? "text-success" : "text-error"}`}
      />
      <p className="flex-1">
        <T entry={entry} />
      </p>
    </div>
  );
}

function DialogPart({ entry }: { entry: Entry }) {
  if (/[Tt]itle$/.test(entry.key))
    return (
      <h3 className="mb-2 text-lg">
        <T entry={entry} />
      </h3>
    );
  if (/[Dd]escription$/.test(entry.key))
    return (
      <p className="mb-3">
        <T entry={entry} />
      </p>
    );
  return (
    <span className="bg-primary text-on-primary mt-1 inline-block rounded-lg px-4 py-2 font-semibold">
      <T entry={entry} />
    </span>
  );
}
