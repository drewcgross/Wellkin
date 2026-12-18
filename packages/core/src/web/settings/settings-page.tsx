import { type ReactNode, useId } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export interface SettingsPageProps {
  heading: TextDescriptor;
  /** The page's cards, or its load state while they load. */
  children: ReactNode;
}

/**
 * One page of a `SettingsLayout`: its heading, an h2 under the area's h1, then its cards in one
 * column at a form's reading width, never stretched across a wide screen. The heading shows
 * before the content loads, so the page keeps its shape while it fills in.
 */
export function SettingsPage({ heading, children }: SettingsPageProps) {
  const text = useText();
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h2 className="text-3xl">{text(heading)}</h2>
      {children}
    </div>
  );
}

/**
 * One card of a settings page: a surface holding sections, divided by rules. A fieldset that
 * disables a form's sections while it saves divides its own sections the same way.
 */
export function SettingsCard({ children }: { children: ReactNode }) {
  return (
    <div className="border-border bg-surface divide-border [&>fieldset]:divide-border flex flex-col divide-y rounded-lg border [&>fieldset]:min-w-0 [&>fieldset]:divide-y">
      {children}
    </div>
  );
}

/** A part of a card with no heading of its own: its subject before its sections, such as an avatar. */
export function SettingsBlock({ children }: { children: ReactNode }) {
  return <div className="p-4 sm:p-5">{children}</div>;
}

export interface SettingsSectionProps {
  heading: TextDescriptor;
  /** The section's fields, laid out with `FieldGrid`, `FieldRow` and `Field`. */
  children: ReactNode;
}

/** Related fields under an h3 heading that names them, such as "Your name". */
export function SettingsSection({ heading, children }: SettingsSectionProps) {
  const text = useText();
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 p-4 sm:p-5">
      <h3 id={id} className="text-xl">
        {text(heading)}
      </h3>
      {children}
    </section>
  );
}

/**
 * A section that is one choice, such as a set of radio cards: the choice's label is the section's
 * heading, an h3 inside its legend, so it names the group without a second label repeating it.
 */
export function SettingsChoiceSection({ heading, children }: SettingsSectionProps) {
  const text = useText();
  return (
    <div className="p-4 sm:p-5">
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-3">
          <h3 className="text-xl">{text(heading)}</h3>
        </legend>
        {children}
      </fieldset>
    </div>
  );
}
