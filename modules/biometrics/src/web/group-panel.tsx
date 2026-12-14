import { ActionMenu, type ActionMenuItem, ConfirmDialog } from "@wellkin/core/web";
import type { TextDescriptor } from "@wellkin/core";
import { type ReactNode, useId, useRef, useState } from "react";

interface GroupPanelProps {
  /** The panel's mark beside its title, decorative. */
  icon: ReactNode;
  /** The mark's tile: mint for recording, a cool tint for review. */
  tone: "record" | "review";
  title: string;
  /** What the panel's items are for ("What I record together"). */
  purpose: string;
  /** Creates a new item, at the panel header's end. */
  create: ReactNode;
  /** Explains the panel's items, under the panel. */
  intro: string;
  children: ReactNode;
}

/**
 * One of the Check-ins & tracking groups tab's two panels: a header naming what its items are
 * for, then the items. Desktop shows the two side by side; a phone stacks them.
 */
export function GroupPanel({
  icon,
  tone,
  title,
  purpose,
  create,
  intro,
  children,
}: GroupPanelProps) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className="flex min-w-0 flex-col gap-3">
      <div className="card flex flex-col px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="border-border flex flex-wrap items-center gap-3 border-b pb-4">
          <span
            aria-hidden
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
              tone === "record" ? "bg-accent-surface text-primary" : "bg-info-subtle text-info"
            }`}
          >
            {icon}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id={`${id}-title`} className="text-text-strong text-2xl">
              {title}
            </h2>
            <p className="text-text-muted">{purpose}</p>
          </div>
          {create}
        </div>
        {children}
      </div>
      <p className="text-text-muted text-sm">{intro}</p>
    </section>
  );
}

/** A panel's items, each set apart by a rule. */
export function GroupList({ children }: { children: ReactNode }) {
  return <ul className="divide-border flex flex-col divide-y">{children}</ul>;
}

/** Shown in a panel without items. */
export function GroupEmpty({ children }: { children: ReactNode }) {
  return <p className="py-4">{children}</p>;
}

interface GroupRowProps {
  name: string;
  /** The item's measures, in its order. */
  members: readonly { key: string; name: string }[];
  /** The members list's accessible name ("Measures in Daily check-in"). */
  membersLabel: string;
  /** Shown in place of an empty members list. */
  noMembers: string;
  /** The item's one main action, full width under its members. */
  action: ReactNode;
  /** The ⋯ button's accessible name ("Actions for Daily check-in"). */
  menuLabel: TextDescriptor;
  /** The ⋯ menu's items before Delete. */
  items: readonly ActionMenuItem[];
  /** Delete, last in the menu; it asks first, and cancelling returns focus to the ⋯ button. */
  remove: {
    label: TextDescriptor;
    title: TextDescriptor;
    description: TextDescriptor;
    onConfirm: () => void;
  };
}

/** An item in a panel: its name and ⋯ menu, its measures as a list, then its main action. */
export function GroupRow({
  name,
  members,
  membersLabel,
  noMembers,
  action,
  menuLabel,
  items,
  remove,
}: GroupRowProps) {
  const menuButton = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-text-strong text-lg">{name}</h3>
        <ActionMenu
          ref={menuButton}
          label={menuLabel}
          className="-my-2 -mr-2 shrink-0"
          items={[...items, { label: remove.label, onSelect: () => setConfirming(true) }]}
        />
      </div>
      {members.length === 0 ? (
        <p className="text-text-muted">{noMembers}</p>
      ) : (
        <ul aria-label={membersLabel} className="divide-border flex flex-col divide-y">
          {members.map((member) => (
            <li key={member.key} className="flex items-center gap-3 py-2">
              <span aria-hidden className="bg-primary size-2 shrink-0 rounded-full" />
              {member.name}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-col">{action}</div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        returnFocusTo={menuButton}
        title={remove.title}
        description={remove.description}
        confirmLabel={remove.label}
        onConfirm={remove.onConfirm}
      />
    </li>
  );
}
