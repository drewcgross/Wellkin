import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CoreCatalogue, DescriptorOf, ErrorCode } from "@wellkin/core";
import {
  PageLoad,
  SaveBar,
  saveFailure,
  SettingsCard,
  SettingsChoiceSection,
  SettingsPage,
  SettingsSection,
  UnsavedChangesGuard,
  useClock,
  useText,
} from "@wellkin/core/web";
import type { Capabilities } from "@wellkin/client";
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

const TITLE = { key: "core.preferences.title" } satisfies CoreText;

/** Core's Preferences tab in My account: the unit system, then date and time. */
export function Preferences() {
  const prefs = useQuery(prefsQuery());
  return (
    <SettingsPage heading={TITLE}>
      <PageLoad query={prefs}>{(saved) => <PreferencesForm saved={saved} />}</PageLoad>
    </SettingsPage>
  );
}

/**
 * One form over the saved prefs. Edits live in a draft until Save; with no draft the form shows
 * the saved values, so a refetch is reflected unless the user is mid-edit.
 */
function PreferencesForm({ saved }: { saved: Prefs }) {
  const text = useText();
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
    save.reset();
    void queryClient.invalidateQueries({ queryKey: prefsQuery().queryKey });
  };

  const save = useMutation({
    mutationFn: (prefs: Draft) =>
      valueOf(client.invoke("core.prefs.update", { ...prefs, expectedVersion: saved.version })),
    onSuccess: async (updated) => {
      queryClient.setQueryData(prefsQuery().queryKey, updated);
      setDraft(null);
      // Every cached value was shaped by the old preferences; refetch them all.
      await queryClient.invalidateQueries();
    },
  });
  // The outcome shows in the save bar, beside Save: Try again resubmits; after a conflict, Discard
  // and reload drops the draft for the latest prefs.
  const failure = save.isError
    ? saveFailure(
        save.error instanceof FailedResult
          ? save.error.failure.code
          : ("internal" satisfies ErrorCode),
        reload,
      )
    : null;
  const saving = save.isPending;

  return (
    <form
      aria-label={text(TITLE)}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(shown);
      }}
    >
      <SettingsCard>
        <fieldset disabled={saving}>
          <SettingsChoiceSection
            heading={{ key: "core.preferences.unitSystem" } satisfies CoreText}
          >
            <UnitSystemField
              value={shown.unitSystem}
              onChange={(unitSystem) => setDraft({ ...shown, unitSystem })}
            />
          </SettingsChoiceSection>
          <SettingsSection heading={{ key: "core.preferences.dateAndTime" } satisfies CoreText}>
            <TimeZoneField
              value={shown.timeZone}
              onChange={(timeZone) => setDraft({ ...shown, timeZone })}
              deviceTimeZone={deviceTimeZone}
              now={now}
            />
            <DateTimeFields
              value={shown}
              onChange={(formats) => setDraft({ ...shown, ...formats })}
              timeZone={shown.timeZone}
              now={now}
            />
          </SettingsSection>
        </fieldset>
        <SaveBar
          dirty={dirty}
          saving={saving}
          saved={save.isSuccess ? ({ key: "core.preferences.saved" } satisfies CoreText) : null}
          failure={failure}
          onDiscard={() => {
            setDraft(null);
            save.reset();
          }}
        />
      </SettingsCard>
      <UnsavedChangesGuard dirty={dirty} page={TITLE} />
    </form>
  );
}
