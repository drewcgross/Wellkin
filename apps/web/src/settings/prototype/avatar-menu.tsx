/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. The header's circle avatar and its account menu, replacing the gear.
import { LogOut, Settings, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Avatar, useProtoProfile } from "./profile-store.tsx";

export function AvatarMenu() {
  const { profile } = useProtoProfile();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  // Keep the variant being judged when jumping to the page.
  const variant = params.get("variant");
  const to = (section: string) =>
    `/settings?${new URLSearchParams({ ...(variant ? { variant } : {}), section })}`;

  useEffect(() => setOpen(false), [pathname, params]);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!profile) return <span className="bg-bg size-11 rounded-full" />;
  const item =
    "hover:bg-selected/50 flex min-h-11 items-center gap-3 rounded-md px-3 text-text no-underline";
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`Your account, ${profile.displayName}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((was) => !was)}
        className="hover:ring-selected aria-expanded:ring-primary inline-flex size-11 items-center justify-center rounded-full hover:ring-2 aria-expanded:ring-2"
      >
        <Avatar profile={profile} size={40} />
      </button>
      {open && (
        <div
          id={menuId}
          className="border-border bg-surface text-text absolute top-full right-0 z-20 mt-1 flex w-72 flex-col rounded-lg border p-1 shadow-lg"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar profile={profile} size={48} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{profile.displayName}</p>
              <p className="text-text-muted truncate text-sm">{profile.email}</p>
            </div>
          </div>
          <div className="border-border my-1 border-t" />
          <Link to={to("profile")} className={item}>
            <UserRound aria-hidden size={20} /> Your profile
          </Link>
          <Link to={to("settings")} className={item}>
            <Settings aria-hidden size={20} /> Settings
          </Link>
          <div className="border-border my-1 border-t" />
          <button
            type="button"
            className={`${item} text-text-muted`}
            onClick={() => setOpen(false)}
          >
            <LogOut aria-hidden size={20} /> Sign out
            <span className="ms-auto text-xs">(stub)</span>
          </button>
        </div>
      )}
    </div>
  );
}
