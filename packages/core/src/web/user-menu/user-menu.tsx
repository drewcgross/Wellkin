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

export interface AvatarCircleProps {
  /** The user's initials, drawn as part of the image. */
  initials?: string;
  /** The user's picture, as a URL, drawn filling the circle as part of the image, like initials. */
  picture?: string;
  /** Anything else the circle shows: the neutral figure. Empty while loading. */
  children?: ReactNode;
  /** Drawn large, as where the user chooses their avatar; otherwise banner-sized. */
  large?: boolean;
  /**
   * Hidden from assistive technology, beside text that already names the user (the menu header).
   * Otherwise it is an image named "Your avatar".
   */
  decorative?: boolean;
}

/**
 * The circle every avatar is drawn in: Evergreen on Soft Mint. Shared, so a module's avatar and the
 * neutral one look and read alike. Initials and pictures are drawn by CSS, not written as text or
 * an image element: they are part of the image, so the button around it is named by its label
 * alone (WCAG 2.5.3, label in name).
 */
export function AvatarCircle({
  initials,
  picture,
  children,
  decorative = false,
  large = false,
}: AvatarCircleProps) {
  const text = useText();
  const naming = decorative
    ? { "aria-hidden": true }
    : { role: "img", "aria-label": text({ key: "core.userMenu.avatar" }) };
  return (
    <span
      {...naming}
      data-initials={initials}
      style={picture === undefined ? undefined : { backgroundImage: `url("${picture}")` }}
      className={`bg-accent-surface text-text-strong font-heading inline-flex shrink-0 items-center justify-center rounded-full bg-cover bg-center font-bold before:content-[attr(data-initials)] ${large ? "size-24 text-4xl" : "size-10 text-base"}`}
    >
      {children}
    </span>
  );
}

/** The avatar shown when no module supplies one, or the user has nothing to show: no initials. */
export function NeutralAvatar({
  decorative = false,
  large = false,
}: Pick<AvatarCircleProps, "decorative" | "large">) {
  return (
    <AvatarCircle decorative={decorative} large={large}>
      <UserRound aria-hidden className={large ? "size-12" : "size-6"} />
    </AvatarCircle>
  );
}
