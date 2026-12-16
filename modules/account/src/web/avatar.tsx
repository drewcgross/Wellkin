import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type AvatarPlacement, AvatarCircle, NeutralAvatar } from "@wellkin/core/web";
import { avatarQuery, personalDetailsQuery } from "./avatar-queries.ts";

/**
 * The user's initials, or the neutral avatar when they have none or the read fails (the module
 * dark). An empty circle while loading, so the neutral figure never flashes before the initials.
 * A picture choice shows the initials until pictures can be uploaded.
 */
function UserAvatar({ decorative }: { decorative: boolean }) {
  const avatar = useQuery(avatarQuery(useClient()));
  if (avatar.status === "pending") return <AvatarCircle decorative={decorative} />;
  const initials = avatar.status === "success" ? avatar.data.initials : null;
  return initials === null ? (
    <NeutralAvatar decorative={decorative} />
  ) : (
    <AvatarCircle decorative={decorative} initials={initials} />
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
