/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. Small controls the variants share; each variant owns its own layout.
import { type ComponentProps, useId } from "react";
import { type PhotoSource, type ProtoProfile, useGravatar } from "./profile-store.tsx";

/** Matches FormField's look without needing catalogue keys. */
export function TextInput({
  label,
  hint,
  ...input
}: { label: string; hint?: string | undefined } & Omit<ComponentProps<"input">, "id">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="border-border-strong bg-surface text-text placeholder:text-text-muted min-h-11 w-full min-w-0 rounded-lg border px-3"
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {hint}
        </p>
      )}
    </div>
  );
}

const SOURCES: { value: PhotoSource; label: string }[] = [
  { value: "initials", label: "Initials" },
  { value: "gravatar", label: "Gravatar" },
  { value: "upload", label: "Your own photo" },
];

/** Radio cards in the UnitSystemField style, plus what each choice will show. */
export function PhotoChooser({
  profile,
  onChange,
}: {
  profile: ProtoProfile;
  onChange: (patch: Partial<ProtoProfile>) => void;
}) {
  const name = useId();
  const gravatar = useGravatar(profile.email, 48);
  const note: Record<PhotoSource, string> = {
    initials: `Shows ${profile.displayName ? "your initials" : "a placeholder"} on a Wellkin green circle.`,
    gravatar:
      gravatar.status === "found"
        ? `Uses the Gravatar for ${profile.email}.`
        : gravatar.status === "checking"
          ? "Looking for a Gravatar…"
          : `No Gravatar for ${profile.email || "your email"}, so your initials show until there is one.`,
    upload: profile.upload ? "Uses the photo you chose." : "Choose a photo to use.",
  };
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold">Photo</legend>
      <div className="flex flex-wrap gap-2">
        {SOURCES.map((source) => (
          <label
            key={source.value}
            className="border-border-strong has-checked:border-primary has-checked:ring-primary flex min-w-36 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 has-checked:ring-1"
          >
            <input
              type="radio"
              name={name}
              checked={profile.photo === source.value}
              onChange={() => onChange({ photo: source.value })}
              className="accent-primary size-4"
            />
            <span className="font-semibold">{source.label}</span>
          </label>
        ))}
      </div>
      {profile.photo === "upload" && (
        <input
          type="file"
          accept="image/*"
          aria-label="Choose a photo"
          className="file:border-border-strong file:bg-surface file:text-text text-sm file:me-3 file:min-h-11 file:rounded-lg file:border file:px-4 file:font-semibold"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => onChange({ upload: String(reader.result) });
            reader.readAsDataURL(file);
          }}
        />
      )}
      <p className="text-text-muted text-sm">{note[profile.photo]}</p>
    </fieldset>
  );
}
