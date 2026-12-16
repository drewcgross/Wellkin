import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type AvatarPlacement, AvatarCircle, NeutralAvatar } from "@wellkin/core/web";
import { AvatarChoice } from "../account-terms.ts";
import { avatarQuery, personalDetailsQuery } from "./avatar-queries.ts";

export interface AvatarImageProps {
  /** What the avatar shows: a choice, the user's initials and their picture as a data URL. */
  avatar: { choice: AvatarChoice; initials: string | null; picture: string | null } | null;
  decorative?: boolean;
  large?: boolean;
}

/**
 * The user's picture when they chose it, else their initials, else (with no name, or no avatar to
 * show) the neutral one.
 */
export function AvatarImage({ avatar, decorative = false, large = false }: AvatarImageProps) {
  if (avatar?.choice === AvatarChoice.Picture && avatar.picture !== null) {
    return <AvatarCircle decorative={decorative} large={large} picture={avatar.picture} />;
  }
  const initials = avatar?.initials ?? null;
  return initials === null ? (
    <NeutralAvatar decorative={decorative} large={large} />
  ) : (
    <AvatarCircle decorative={decorative} large={large} initials={initials} />
  );
}

/**
 * The user's avatar, or the neutral one when the read fails (the module dark). An empty circle
 * while loading, so the neutral figure never flashes before the initials or picture.
 */
function UserAvatar({ decorative }: { decorative: boolean }) {
  const avatar = useQuery(avatarQuery(useClient()));
  if (avatar.status === "pending") return <AvatarCircle decorative={decorative} />;
  return (
    <AvatarImage
      avatar={avatar.status === "success" ? avatar.data : null}
      decorative={decorative}
    />
  );
}

/** The user's full name; nothing when they gave none or the read fails. */
function FullName() {
  const details = useQuery(personalDetailsQuery(useClient()));
  const name = details.status === "success" ? details.data.fullName : null;
  return name === null ? null : <span className="font-bold wrap-break-word">{name}</span>;
}

/**
 * The frame's avatar: alone in the banner's button, and beside the full name in the user menu,
 * where the name speaks for it.
 */
export function Avatar({ placement }: { placement: AvatarPlacement }) {
  return (
    <>
      <UserAvatar decorative={placement === "menu"} />
      {placement === "menu" && <FullName />}
    </>
  );
}
