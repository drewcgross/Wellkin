import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { UserRound } from "lucide-react";
import type { ReactNode } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export interface UserMenuEntry {
  label: TextDescriptor;
  onSelect: () => void;
}

export interface UserMenuProps {
  /** Shown in the banner button: the user's avatar. */
  avatar: ReactNode;
  /** Heads the open menu: the user's avatar and name. */
  header: ReactNode;
  /** The pages the menu opens, in order. */
  items: readonly UserMenuEntry[];
}

/**
 * The banner's user menu (ADR 0011): an avatar button that opens the user's own pages, apart from
 * the Administration menu. It renders in place (not in a portal), so it stays inside the banner
 * landmark.
 */
export function UserMenu({ avatar, header, items }: UserMenuProps) {
  const text = useText();
  const label = text({ key: "core.userMenu.label" });
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={label}
        className="hover:bg-selected/50 data-[state=open]:bg-selected/50 inline-flex size-11 items-center justify-center rounded-full"
      >
        {avatar}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        aria-label={label}
        align="end"
        sideOffset={4}
        className="border-border bg-surface text-text flex min-w-64 flex-col rounded-lg border p-2 shadow-lg"
      >
        <div className="border-border mb-1 flex items-center gap-3 border-b px-2 pt-1 pb-3">
          {header}
        </div>
        {items.map((item) => (
          <DropdownMenu.Item
            key={item.label.key}
            onSelect={item.onSelect}
            className="data-highlighted:bg-selected/50 flex min-h-11 cursor-pointer items-center rounded-md px-3"
          >
            {text(item.label)}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/** The avatar shown when no module supplies one, or the user has nothing to show: no initials. */
export function NeutralAvatar() {
  return (
    <span className="bg-selected text-primary inline-flex size-10 shrink-0 items-center justify-center rounded-full">
      <UserRound aria-hidden className="size-6" />
    </span>
  );
}
