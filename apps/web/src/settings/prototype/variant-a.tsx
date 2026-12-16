/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. Variant A, "One page": profile card then the real settings form, stacked.
import { useQuery } from "@tanstack/react-query";
import { Button, PageLoad } from "@wellkin/core/web";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { prefsQuery } from "../../prefs-query.ts";
import { SettingsForm } from "../settings.tsx";
import { PhotoChooser, TextInput } from "./profile-controls.tsx";
import { Avatar, type ProtoProfile, setProfile, useProtoProfile } from "./profile-store.tsx";

export function VariantA() {
  const { profile } = useProtoProfile();
  const prefs = useQuery(prefsQuery());
  const [params] = useSearchParams();
  const section = params.get("section");
  useEffect(() => {
    if (section) document.getElementById(`a-${section}`)?.scrollIntoView({ block: "start" });
  }, [section]);

  if (!profile) return null;
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <h1 className="text-3xl">Profile and settings</h1>
      <section
        id="a-profile"
        aria-labelledby="a-profile-h"
        className="flex scroll-mt-4 flex-col gap-4"
      >
        <h2 id="a-profile-h" className="text-2xl">
          Profile
        </h2>
        <ProfileForm saved={profile} />
      </section>
      <section
        id="a-settings"
        aria-labelledby="a-settings-h"
        className="flex scroll-mt-4 flex-col gap-4"
      >
        <h2 id="a-settings-h" className="text-2xl">
          Settings
        </h2>
        <PageLoad query={prefs}>{(saved) => <SettingsForm saved={saved} />}</PageLoad>
      </section>
    </div>
  );
}

/** Same draft → Save/Discard bar pattern as the settings form, so both halves behave alike. */
function ProfileForm({ saved }: { saved: ProtoProfile }) {
  const [draft, setDraft] = useState<ProtoProfile | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const shown = draft ?? saved;
  const dirty = JSON.stringify(shown) !== JSON.stringify(saved);
  const edit = (patch: Partial<ProtoProfile>) => {
    setJustSaved(false);
    setDraft({ ...shown, ...patch });
  };

  return (
    <form
      className="border-border bg-surface divide-border divide-y rounded-lg border"
      onSubmit={(event) => {
        event.preventDefault();
        setProfile(shown);
        setDraft(null);
        setJustSaved(true);
      }}
    >
      <div className="flex flex-wrap items-start gap-6 p-6">
        <Avatar profile={shown} size={96} />
        <div className="min-w-64 flex-1">
          <PhotoChooser profile={shown} onChange={edit} />
        </div>
      </div>
      <div className="grid gap-4 p-6 sm:grid-cols-2">
        <TextInput
          label="Display name"
          hint="How Wellkin greets you."
          value={shown.displayName}
          onChange={(e) => edit({ displayName: e.target.value })}
        />
        <TextInput
          label="Full name"
          value={shown.fullName}
          onChange={(e) => edit({ fullName: e.target.value })}
        />
        <TextInput
          label="Email"
          type="email"
          hint="Also finds your Gravatar."
          value={shown.email}
          onChange={(e) => edit({ email: e.target.value })}
        />
        <TextInput
          label="Pronouns (optional)"
          placeholder="e.g. they/them"
          value={shown.pronouns}
          onChange={(e) => edit({ pronouns: e.target.value })}
        />
      </div>
      <div
        className={`flex items-center justify-end gap-3 rounded-b-lg p-4 ${dirty ? "bg-warning-subtle" : "bg-bg"}`}
      >
        <p role="status" className="mr-auto font-semibold">
          {dirty ? "Unsaved changes" : justSaved ? "Profile saved" : ""}
        </p>
        <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(null)}>
          Discard
        </Button>
        <Button type="submit" disabled={!dirty}>
          Save
        </Button>
      </div>
    </form>
  );
}
