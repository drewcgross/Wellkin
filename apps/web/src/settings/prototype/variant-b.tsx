/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. Variant B, "Section rail": a sub-nav of sections, one panel at a time.
// Photo applies instantly; profile fields save per panel; settings is the real form.
import { useQuery } from "@tanstack/react-query";
import { Button, PageLoad } from "@wellkin/core/web";
import { Camera, LogOut, SlidersHorizontal, UserRound } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { prefsQuery } from "../../prefs-query.ts";
import { SettingsForm } from "../settings.tsx";
import { PhotoChooser, TextInput } from "./profile-controls.tsx";
import { Avatar, type ProtoProfile, setProfile, useProtoProfile } from "./profile-store.tsx";

const SECTIONS = [
  { key: "profile", label: "Profile", icon: UserRound },
  { key: "photo", label: "Photo", icon: Camera },
  { key: "settings", label: "Preferences", icon: SlidersHorizontal },
  { key: "account", label: "Account", icon: LogOut },
] as const;
type Section = (typeof SECTIONS)[number]["key"];

export function VariantB() {
  const { profile, administrator } = useProtoProfile();
  const [params, setParams] = useSearchParams();
  const wanted = params.get("section");
  const section: Section = SECTIONS.some((s) => s.key === wanted) ? (wanted as Section) : "profile";
  const select = (key: Section) => {
    const next = new URLSearchParams(params);
    next.set("section", key);
    setParams(next, { replace: true });
  };

  if (!profile) return null;
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <h1 className="text-3xl">Your account</h1>
      <div className="grid gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="flex flex-col gap-4">
          <div className="border-border bg-surface flex items-center gap-3 rounded-lg border p-4">
            <Avatar profile={profile} size={56} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{profile.displayName}</p>
              <p className="text-text-muted truncate text-sm">
                {administrator ? "Administrator" : profile.email}
              </p>
            </div>
          </div>
          <nav aria-label="Account sections">
            <ul className="flex flex-col gap-1">
              {SECTIONS.map(({ key, label, icon: Icon }) => (
                <li key={key}>
                  <button
                    type="button"
                    aria-current={section === key ? "page" : undefined}
                    onClick={() => select(key)}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-md border-s-3 px-3 text-start ${
                      section === key
                        ? "border-primary bg-selected/50 text-primary font-bold"
                        : "text-text hover:bg-selected/50 border-transparent"
                    }`}
                  >
                    <Icon aria-hidden size={20} />
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
        <div className="min-w-0">
          {section === "profile" && <ProfilePanel key={JSON.stringify(profile)} saved={profile} />}
          {section === "photo" && <PhotoPanel profile={profile} />}
          {section === "settings" && <SettingsPanel />}
          {section === "account" && <AccountPanel />}
        </div>
      </div>
    </div>
  );
}

function Panel({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby="b-panel" className="flex flex-col gap-4">
      <div>
        <h2 id="b-panel" className="text-2xl">
          {title}
        </h2>
        <p className="text-text-muted">{intro}</p>
      </div>
      {children}
    </section>
  );
}

function ProfilePanel({ saved }: { saved: ProtoProfile }) {
  const [draft, setDraft] = useState(saved);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  return (
    <Panel title="Profile" intro="How you appear in Wellkin.">
      <form
        className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setProfile(draft);
        }}
      >
        <TextInput
          label="Display name"
          hint="How Wellkin greets you."
          value={draft.displayName}
          onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
        />
        <TextInput
          label="Full name"
          value={draft.fullName}
          onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
        />
        <TextInput
          label="Email"
          type="email"
          value={draft.email}
          onChange={(e) => setDraft({ ...draft, email: e.target.value })}
        />
        <TextInput
          label="Pronouns (optional)"
          placeholder="e.g. they/them"
          value={draft.pronouns}
          onChange={(e) => setDraft({ ...draft, pronouns: e.target.value })}
        />
        <div className="flex justify-end gap-3">
          <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(saved)}>
            Discard
          </Button>
          <Button type="submit" disabled={!dirty}>
            Save
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function PhotoPanel({ profile }: { profile: ProtoProfile }) {
  return (
    <Panel title="Photo" intro="Changes show straight away, here and in the top bar.">
      <div className="border-border bg-surface flex flex-wrap items-center gap-8 rounded-lg border p-6">
        <div className="flex items-end gap-4">
          <Avatar profile={profile} size={128} />
          <Avatar profile={profile} size={40} />
        </div>
        <div className="min-w-64 flex-1">
          <PhotoChooser profile={profile} onChange={setProfile} />
        </div>
      </div>
    </Panel>
  );
}

function SettingsPanel() {
  const prefs = useQuery(prefsQuery());
  return (
    <Panel title="Preferences" intro="How Wellkin shows your measurements and times.">
      <PageLoad query={prefs}>{(saved) => <SettingsForm saved={saved} />}</PageLoad>
    </Panel>
  );
}

function AccountPanel() {
  return (
    <Panel title="Account" intro="Signing in and out.">
      <div className="border-border bg-surface divide-border divide-y rounded-lg border">
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="font-semibold">Signed in with a dev persona</p>
            <p className="text-text-muted text-sm">Real sign-in comes later.</p>
          </div>
          <Button variant="secondary">Sign out</Button>
        </div>
      </div>
    </Panel>
  );
}
