/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. Variant C, "Identity card": a brand hero with the big avatar, then tabs.
// Profile reads as rows, each with its own Change that edits just that row in place.
import { useQuery } from "@tanstack/react-query";
import { Button, PageLoad } from "@wellkin/core/web";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { prefsQuery } from "../../prefs-query.ts";
import { SettingsForm } from "../settings.tsx";
import { PhotoChooser, TextInput } from "./profile-controls.tsx";
import { Avatar, type ProtoProfile, setProfile, useProtoProfile } from "./profile-store.tsx";

type Tab = "profile" | "settings";
type Row = "photo" | "displayName" | "fullName" | "email" | "pronouns";

const TEXT_ROWS: { field: Exclude<Row, "photo">; label: string; hint?: string }[] = [
  { field: "displayName", label: "Display name", hint: "How Wellkin greets you." },
  { field: "fullName", label: "Full name" },
  { field: "email", label: "Email", hint: "Also finds your Gravatar." },
  { field: "pronouns", label: "Pronouns" },
];

export function VariantC() {
  const { profile, administrator } = useProtoProfile();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("section") === "settings" ? "settings" : "profile";
  const select = (next: Tab) => {
    const updated = new URLSearchParams(params);
    updated.set("section", next);
    setParams(updated, { replace: true });
  };

  if (!profile) return null;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header className="bg-brand-surface text-on-brand-surface flex flex-wrap items-center gap-6 rounded-lg p-6 sm:p-8">
        <div className="ring-surface rounded-full ring-4">
          <Avatar profile={profile} size={112} />
        </div>
        <div className="min-w-0">
          <h1 className="text-on-brand-surface text-4xl">{profile.displayName}</h1>
          <p>
            {profile.email}
            {profile.pronouns && ` · ${profile.pronouns}`}
          </p>
          {administrator && (
            <p className="border-on-brand-surface mt-2 inline-block rounded-full border px-3 text-sm font-semibold">
              Administrator
            </p>
          )}
        </div>
      </header>

      <div role="tablist" aria-label="Your account" className="border-border flex border-b px-1">
        {(["profile", "settings"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => select(key)}
            className={`inline-flex min-h-11 items-center border-b-3 px-4 ${
              tab === key
                ? "border-primary text-primary font-bold"
                : "text-text-muted hover:text-text border-transparent"
            }`}
          >
            {key === "profile" ? "Profile" : "Settings"}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "profile" ? <ProfileRows profile={profile} /> : <SettingsTab />}
      </div>
    </div>
  );
}

function ProfileRows({ profile }: { profile: ProtoProfile }) {
  const [editing, setEditing] = useState<Row | null>(null);
  return (
    <dl className="border-border bg-surface divide-border divide-y rounded-lg border">
      <RowShell
        label="Photo"
        open={editing === "photo"}
        onChange={() => setEditing("photo")}
        value={
          <span className="flex items-center gap-3">
            <Avatar profile={profile} size={40} />
            {
              { initials: "Initials", gravatar: "Gravatar", upload: "Your own photo" }[
                profile.photo
              ]
            }
          </span>
        }
      >
        <PhotoChooser profile={profile} onChange={setProfile} />
        <div className="flex justify-end">
          <Button onClick={() => setEditing(null)}>Done</Button>
        </div>
      </RowShell>
      {TEXT_ROWS.map((row) => (
        <TextRow
          key={row.field}
          {...row}
          value={profile[row.field]}
          open={editing === row.field}
          onOpen={() => setEditing(row.field)}
          onClose={() => setEditing(null)}
        />
      ))}
    </dl>
  );
}

function RowShell({
  label,
  value,
  open,
  onChange,
  children,
}: {
  label: string;
  value: React.ReactNode;
  open: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-4 px-6 py-4 ${open ? "bg-bg" : ""}`}>
      <div className="grid items-center gap-x-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
        <dt className="font-semibold">{label}</dt>
        <dd className="min-w-0 truncate">{value}</dd>
        {!open && (
          <Button variant="link" onClick={onChange} aria-label={`Change ${label.toLowerCase()}`}>
            Change
          </Button>
        )}
      </div>
      {open && children}
    </div>
  );
}

function TextRow({
  field,
  label,
  hint,
  value,
  open,
  onOpen,
  onClose,
}: {
  field: Exclude<Row, "photo">;
  label: string;
  hint?: string | undefined;
  value: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <RowShell
      label={label}
      open={open}
      onChange={() => {
        setDraft(value);
        onOpen();
      }}
      value={value || <span className="text-text-muted">Not set</span>}
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setProfile({ [field]: draft });
          onClose();
        }}
      >
        <TextInput
          label={`New ${label.toLowerCase()}`}
          hint={hint}
          value={draft}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </RowShell>
  );
}

function SettingsTab() {
  const prefs = useQuery(prefsQuery());
  return <PageLoad query={prefs}>{(saved) => <SettingsForm saved={saved} />}</PageLoad>;
}
