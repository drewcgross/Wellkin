import { ActionMenu, type ActionMenuItem, ConfirmDialog } from "@wellkin/core/web";
import { type ReactNode, useId, useRef, useState } from "react";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

// A measurement set is either kind of named set of measurements the user keeps: a check-in (what they
// record together) or a tracking group (what they review together). The two stay independent;
// they only share how they are listed.

interface MeasurementSetPanelProps {
  title: string;
  /** What the section's measurement sets are for ("What I record together"). */
  purpose: string;
  /** Explains the measurement sets, under their purpose. */
  intro: string;
  /** Creates a new measurement set, beside the heading. */
  create: ReactNode;
  children: ReactNode;
}

/**
 * A section listing one kind of measurement set: its heading with what the sets are for and how
 * they work beneath it, New beside it, then the sets, each its own card.
 */
export function MeasurementSetPanel({
  title,
  purpose,
  intro,
  create,
  children,
}: MeasurementSetPanelProps) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
          <h2 id={`${id}-title`} className="text-text-strong text-2xl">
            {title}
          </h2>
          <p className="text-text-muted">{purpose}</p>
          <p className="text-text-muted text-sm">{intro}</p>
        </div>
        {create}
      </div>
      {children}
    </section>
  );
}

/** A section's measurement sets, a card each. */
export function MeasurementSetList({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col gap-3">{children}</ul>;
}

/** Shown in a section without measurement sets. */
export function MeasurementSetEmpty({ children }: { children: ReactNode }) {
  return <p className="text-text-muted">{children}</p>;
}

/** Which kind of measurement set a row is; it decides the row's wording. */
export type MeasurementSetKind = "checkIn" | "trackingGroup";

/** Each kind's wording for its rows; the keys taking `{name}` get the measurement set's name. */
const ROW_TEXT = {
  checkIn: {
    membersOf: "modules.biometrics.checkIns.membersOf",
    noMembers: "modules.biometrics.checkIns.noMembers",
    actions: "modules.biometrics.checkIns.actions",
    edit: "modules.biometrics.checkIns.edit",
    delete: "modules.biometrics.checkIns.delete",
    deleteTitle: "modules.biometrics.checkIns.deleteTitle",
    deleteDescription: "modules.biometrics.checkIns.deleteDescription",
  },
  trackingGroup: {
    membersOf: "modules.biometrics.trackingGroups.membersOf",
    noMembers: "modules.biometrics.trackingGroups.noMembers",
    actions: "modules.biometrics.trackingGroups.actions",
    edit: "modules.biometrics.trackingGroups.edit",
    delete: "modules.biometrics.trackingGroups.delete",
    deleteTitle: "modules.biometrics.trackingGroups.deleteTitle",
    deleteDescription: "modules.biometrics.trackingGroups.deleteDescription",
  },
} as const satisfies Record<MeasurementSetKind, Record<string, BiometricsText["key"]>>;

/** A measurement set's place in its list, for moving it up or down. */
export interface MeasurementSetOrder {
  index: number;
  count: number;
  /** Moves the set at `index` one place up (-1) or down (1). */
  onMove: (index: number, by: -1 | 1) => void;
  /** A change to the list is being saved; moving waits for it. */
  busy: boolean;
}

interface MeasurementSetRowProps {
  kind: MeasurementSetKind;
  name: string;
  /** What the set is for, in the user's words, shown above its measurements. */
  description: string | null;
  /** The set's measurements, in its order (`namedMembers`). */
  members: readonly { id: string; name: string }[];
  /**
   * The set's one main action, a link at the card's end. Its label stays fixed, so it takes the id
   * of the set's name to be described by.
   */
  renderPrimaryAction: (nameId: string) => ReactNode;
  order: MeasurementSetOrder;
  onEdit: () => void;
  /** Deletes the set once the user confirms. */
  onDelete: () => void;
}

/**
 * A measurement set's card: its name and ⋯ menu (Edit, Move up, Move down, Delete), its
 * description (if any), its measurements as compact tags, then its main action. Delete asks
 * first; cancelling returns focus to the ⋯ button.
 */
export function MeasurementSetRow({
  kind,
  name,
  description,
  members,
  renderPrimaryAction,
  order: { index, count, onMove, busy },
  onEdit,
  onDelete,
}: MeasurementSetRowProps) {
  const text = useBiometricsText();
  const nameId = useId();
  const keys = ROW_TEXT[kind];
  const menuButton = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);
  const items: ActionMenuItem[] = [
    { label: { key: keys.edit } satisfies BiometricsText, onSelect: onEdit },
  ];
  if (!busy && index > 0) {
    items.push({
      label: { key: "modules.biometrics.actions.moveUp" } satisfies BiometricsText,
      onSelect: () => onMove(index, -1),
    });
  }
  if (!busy && index < count - 1) {
    items.push({
      label: { key: "modules.biometrics.actions.moveDown" } satisfies BiometricsText,
      onSelect: () => onMove(index, 1),
    });
  }
  items.push({
    label: { key: keys.delete } satisfies BiometricsText,
    onSelect: () => setConfirming(true),
  });
  return (
    <li className="card flex flex-col gap-2 px-4 pt-3 pb-1">
      <div className="flex items-center justify-between gap-2">
        <h3 id={nameId} className="text-text-strong text-lg">
          {name}
        </h3>
        <ActionMenu
          ref={menuButton}
          label={{ key: keys.actions, values: { name } } satisfies BiometricsText}
          className="-my-2 -mr-2 shrink-0"
          items={items}
        />
      </div>
      {description !== null && <p className="text-text-muted">{description}</p>}
      {members.length === 0 ? (
        <p className="text-text-muted">{text({ key: keys.noMembers })}</p>
      ) : (
        <ul
          aria-label={text({ key: keys.membersOf, values: { name } })}
          className="flex flex-wrap gap-2"
        >
          {members.map((member) => (
            // Plain tags, not controls: no border or pointer, so nothing suggests pressing them.
            <li key={member.id} className="bg-selected/50 rounded-lg px-2.5 py-1 text-sm">
              {member.name}
            </li>
          ))}
        </ul>
      )}
      {/* Pulled up into the link's own 44px target, so the action sits close to the measurements. */}
      <div className="-mt-3 flex justify-end">{renderPrimaryAction(nameId)}</div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        returnFocusTo={menuButton}
        title={{ key: keys.deleteTitle, values: { name } } satisfies BiometricsText}
        description={{ key: keys.deleteDescription } satisfies BiometricsText}
        confirmLabel={{ key: keys.delete } satisfies BiometricsText}
        onConfirm={onDelete}
      />
    </li>
  );
}
