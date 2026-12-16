/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway, on branch prototype/profile-settings only.
// Question: what should the profile + settings page (and the header avatar) look like?
// Three variants of /settings, switchable via `?variant=A|B|C` and the floating bar (← / →).
// `?section=profile|settings|…` deep-links from the header avatar menu.
// Profile edits live in memory (reset on reload); the Settings form is the real one and saves.
import { PrototypeSwitcher, usePrototypeVariant } from "../../prototype/prototype-switcher.tsx";
import { VariantA } from "./variant-a.tsx";
import { VariantB } from "./variant-b.tsx";
import { VariantC } from "./variant-c.tsx";

const VARIANTS = [
  { key: "A", name: "One page" },
  { key: "B", name: "Section rail" },
  { key: "C", name: "Identity card + tabs" },
] as const;

export function SettingsPrototype() {
  const variant = usePrototypeVariant(VARIANTS);
  return (
    <>
      {variant === "A" && <VariantA />}
      {variant === "B" && <VariantB />}
      {variant === "C" && <VariantC />}
      <PrototypeSwitcher variants={VARIANTS} />
    </>
  );
}
