/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. In-memory profile shared by the header avatar and every variant; gone on
// reload. Only displayName is seeded from the real `core.user.get`; nothing is persisted.
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useEffect, useState, useSyncExternalStore } from "react";
import { currentUserQuery } from "../../user-query.ts";

export type PhotoSource = "initials" | "gravatar" | "upload";

export interface ProtoProfile {
  displayName: string;
  fullName: string;
  email: string;
  pronouns: string;
  photo: PhotoSource;
  /** Data URL of an uploaded image. */
  upload: string | null;
}

let state: ProtoProfile | null = null;
const listeners = new Set<() => void>();

export function setProfile(patch: Partial<ProtoProfile>) {
  if (!state) return;
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

const seed = (displayName: string): ProtoProfile => ({
  displayName,
  fullName: displayName,
  email: `${displayName.split(" ")[0]?.toLowerCase() ?? "you"}@wellkin.test`,
  pronouns: "",
  photo: "gravatar",
  upload: null,
});

/** The prototype profile plus whether the user is an administrator, or null while loading. */
export function useProtoProfile() {
  const user = useQuery(currentUserQuery()).data;
  if (user && state === null) state = seed(user.displayName);
  const profile = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
  // main has no administrator flag yet; the badge shows once core.user.get carries one.
  const administrator =
    user !== undefined && "administrator" in user && user.administrator === true;
  return { profile, administrator };
}

/** "Alex Admin" → "AA", "Nova" → "N". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "?";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export type GravatarStatus = "none" | "checking" | "found" | "missing";

/** Probes Gravatar for the email (SHA-256, `d=404`), so a missing one falls back to initials. */
export function useGravatar(
  email: string,
  size: number,
): { url: string | null; status: GravatarStatus } {
  const [result, setResult] = useState<{
    email: string;
    url: string | null;
    found: boolean;
  } | null>(null);
  const normalized = email.trim().toLowerCase();
  useEffect(() => {
    if (!normalized.includes("@")) return;
    let live = true;
    void crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized)).then((buffer) => {
      const hash = [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
      const url = `https://gravatar.com/avatar/${hash}?s=${size * 2}&d=404`;
      const probe = new Image();
      probe.onload = () => live && setResult({ email: normalized, url, found: true });
      probe.onerror = () => live && setResult({ email: normalized, url: null, found: false });
      probe.src = url;
    });
    return () => {
      live = false;
    };
  }, [normalized, size]);
  if (!normalized.includes("@")) return { url: null, status: "none" };
  if (result?.email !== normalized) return { url: null, status: "checking" };
  return { url: result.url, status: result.found ? "found" : "missing" };
}

/** The circle: uploaded photo, else Gravatar if chosen and found, else initials. */
export function Avatar({ profile, size }: { profile: ProtoProfile; size: number }) {
  const gravatar = useGravatar(profile.photo === "gravatar" ? profile.email : "", size);
  const src =
    profile.photo === "upload"
      ? profile.upload
      : profile.photo === "gravatar"
        ? gravatar.url
        : null;
  const box: CSSProperties = { width: size, height: size };
  if (src)
    return <img src={src} alt="" style={box} className="shrink-0 rounded-full object-cover" />;
  return (
    <span
      aria-hidden
      style={{ ...box, fontSize: size * 0.4 }}
      className="bg-brand-surface text-on-brand-surface font-heading inline-flex shrink-0 items-center justify-center rounded-full font-bold select-none"
    >
      {initialsOf(profile.displayName)}
    </span>
  );
}
