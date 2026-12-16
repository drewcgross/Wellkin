import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CoreCatalogue, DescriptorOf, ErrorCode } from "@wellkin/core";
import { Button, errorToastText, PageLoad, toast, useClock, useText } from "@wellkin/core/web";
import type { Capabilities } from "@wellkin/client";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { client, FailedResult, valueOf } from "../api.ts";
import { prefsQuery } from "../prefs-query.ts";
import { DateTimeFields } from "./date-time-fields.tsx";
import { TimeZoneField } from "./time-zone-field.tsx";
import { UnitSystemField } from "./unit-system-field.tsx";

type Prefs = Capabilities["core.prefs.get"]["output"];
type Draft = Omit<Prefs, "version">;
type CoreText = DescriptorOf<CoreCatalogue>;

const DRAFT_FIELDS = [
  "unitSystem",
  "timeZone",
  "dateFormat",
  "timeFormat",
  "firstDayOfWeek",
] as const satisfies readonly (keyof Draft)[];

/** Core's Preferences tab in My account. */
export function Preferences() {
  const text = useText();
  const prefs = useQuery(prefsQuery());
  return (
    <div className="max-w-3xl">
      <PageLoad query={prefs}>
        {(saved) => (
          <>
            <h2 className="mb-6 text-3xl">
              {text({ key: "core.preferences.title" } satisfies CoreText)}
            </h2>
            <SettingsForm saved={saved} />
          </>
        )}
      </PageLoad>
    </div>
  );
}

/**
 * One form over the saved prefs. Edits live in a draft until Save; with no draft the form shows
 * the saved values, so a refetch is reflected unless the user is mid-edit.
 */
function SettingsForm({ saved }: { saved: Prefs }) {
  const text = useText();
  const say = (descriptor: CoreText) => text(descriptor);
  const queryClient = useQueryClient();
  const clock = useClock();
  const [draft, setDraft] = useState<Draft | null>(null);
  // Read once per visit: labels and the device shortcut need not track the clock live.
  const [{ now, deviceTimeZone }] = useState(() => ({
    now: clock.now(),
    deviceTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }));
  const { version: _, ...savedDraft } = saved;
  const shown: Draft = draft ?? savedDraft;
  const dirty = DRAFT_FIELDS.some((field) => shown[field] !== saved[field]);

  const reload = () => {
    setDraft(null);
    void queryClient.invalidateQueries({ queryKey: prefsQuery().queryKey });
  };

  const save = useMutation({
    mutationFn: (prefs: Draft) =>
      valueOf(client.invoke("core.prefs.update", { ...prefs, expectedVersion: saved.version })),
    onSuccess: async (updated) => {
      queryClient.setQueryData(prefsQuery().queryKey, updated);
      setDraft(null);
      toast.success({ key: "core.preferences.saved" } satisfies CoreText);
      // Every cached value was shaped by the old preferences; refetch them all.
      await queryClient.invalidateQueries();
    },
    onError: (error, prefs) => {
      const code: ErrorCode = error instanceof FailedResult ? error.failure.code : "internal";
      if (code === "conflict") toast.error(errorToastText(code), { onReload: reload });
      else toast.error(errorToastText(code), { onRetry: () => save.mutate(prefs) });
    },
  });
  const saving = save.isPending;

  return (
    <form
      className="border-border bg-surface divide-border divide-y rounded-lg border"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(shown);
      }}
    >
      <fieldset disabled={saving} className="divide-border min-w-0 divide-y">
        <div className="p-6">
          <UnitSystemField
            value={shown.unitSystem}
            onChange={(unitSystem) => setDraft({ ...shown, unitSystem })}
          />
        </div>
        <div className="p-6">
          <TimeZoneField
            value={shown.timeZone}
            onChange={(timeZone) => setDraft({ ...shown, timeZone })}
            deviceTimeZone={deviceTimeZone}
            now={now}
          />
        </div>
        <div className="p-6">
          <DateTimeFields
            value={shown}
            onChange={(formats) => setDraft({ ...shown, ...formats })}
            timeZone={shown.timeZone}
            now={now}
          />
        </div>
      </fieldset>
      <div
        className={`flex items-center justify-end gap-3 rounded-b-lg p-4 ${dirty ? "bg-warning-subtle" : "bg-bg"}`}
      >
        <p role="status" className="mr-auto font-semibold">
          {dirty && say({ key: "core.preferences.unsaved" })}
        </p>
        <Button variant="secondary" disabled={!dirty || saving} onClick={() => setDraft(null)}>
          {say({ key: "core.actions.discard" })}
        </Button>
        <Button type="submit" disabled={!dirty || saving}>
          {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
          {say({ key: saving ? "core.actions.saving" : "core.actions.save" })}
        </Button>
      </div>
    </form>
  );
}
