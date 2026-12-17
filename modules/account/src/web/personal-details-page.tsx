import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Lock } from "lucide-react";
import { useSearchParams } from "react-router";
import {
  type Account,
  type Avatar,
  accountQuery,
  avatarQuery,
  type PersonalDetails,
  personalDetailsQuery,
  prefsQuery,
} from "./account-queries.ts";
import type { AccountText } from "./account-text.ts";
import { AvatarImage } from "./avatar.tsx";
import { AvatarDialog } from "./avatar-dialog.tsx";
import { PersonalDetailsForm } from "./personal-details-form.tsx";

/** The search parameter that opens the avatar dialog: `/account/personal?avatar`. */
const AVATAR_DIALOG = "avatar";

interface PageData {
  account: Account;
  details: PersonalDetails;
  avatar: Avatar;
  timeZone: string;
}

/**
 * The Personal details tab of My account (ADR 0011): how the user identifies themselves first (their
 * avatar, name and the details they may change), then the account Wellkin knows them by, read-only.
 * The avatar is changed in a dialog, open while the URL says so, so a link can open it.
 */
export function PersonalDetailsPage() {
  const text = useText();
  const client = useClient();
  const [search, setSearch] = useSearchParams();
  const page = useQueries({
    queries: [
      accountQuery(client),
      personalDetailsQuery(client),
      avatarQuery(client),
      prefsQuery(client),
    ],
    combine: ([account, details, avatar, prefs]): PageQuery<PageData> => {
      const all = [account, details, avatar, prefs];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      if (account.isSuccess && details.isSuccess && avatar.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: {
            account: account.data,
            details: details.data,
            avatar: avatar.data,
            timeZone: prefs.data.timeZone,
          },
          refetch,
        };
      }
      return { status: all.some((query) => query.isError) ? "error" : "pending", refetch };
    },
  });
  const avatarDialog = (open: boolean) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (open) next.set(AVATAR_DIALOG, "");
        else next.delete(AVATAR_DIALOG);
        return next;
      },
      { replace: true },
    );

  return (
    <div className="max-w-3xl">
      <PageLoad query={page}>
        {({ account, details, avatar, timeZone }) => (
          <>
            <h2 className="mb-6 text-3xl">
              {text({ key: "system.account.personalDetails.title" } satisfies AccountText)}
            </h2>
            <div className="flex flex-col gap-6">
              {/* A saved change (another version) opens a fresh draft from it. */}
              <PersonalDetailsForm
                key={details.version}
                saved={details}
                timeZone={timeZone}
                header={
                  <Identity
                    avatar={avatar}
                    fullName={details.fullName}
                    onChangeAvatar={() => avatarDialog(true)}
                  />
                }
              />
              <AccountCard account={account} />
            </div>
            {search.has(AVATAR_DIALOG) && <AvatarDialog onClose={() => avatarDialog(false)} />}
          </>
        )}
      </PageLoad>
    </div>
  );
}

interface IdentityProps {
  avatar: Avatar;
  fullName: string | null;
  onChangeAvatar: () => void;
}

/** The user as Wellkin shows them: their avatar and full name, and where to change the avatar. */
function Identity({ avatar, fullName, onChangeAvatar }: IdentityProps) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-6">
      <AvatarImage avatar={avatar} large />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {fullName !== null && (
          <p className="text-text-strong text-xl font-bold wrap-break-word">{fullName}</p>
        )}
        <p className="text-text-muted">{say({ key: "system.account.avatar.title" })}</p>
      </div>
      <Button variant="secondary" onClick={onChangeAvatar}>
        {say({ key: "system.account.avatar.change" })}
      </Button>
    </div>
  );
}

/** The user's username and email: shown as text, never changed here. */
function AccountCard({ account }: { account: Account }) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  const rows: [AccountText, string][] = [
    [{ key: "system.account.account.username" }, account.username],
    [{ key: "system.account.account.email" }, account.email],
  ];
  return (
    <section
      aria-labelledby="account-details"
      className="border-border bg-surface flex flex-col rounded-lg border px-6 pt-6 pb-2"
    >
      <h3 id="account-details" className="text-xl">
        {say({ key: "system.account.account.title" })}
      </h3>
      <dl className="divide-border divide-y">
        {rows.map(([label, value]) => (
          <div key={label.key} className="flex flex-col gap-1 py-4">
            {/* The lock sits on the label's line, leaving the value the row's full width. */}
            <dt className="text-text-muted flex items-center justify-between gap-4">
              {say(label)}
              <Lock
                role="img"
                aria-label={say({ key: "system.account.account.locked" })}
                className="size-4 shrink-0"
              />
            </dt>
            <dd className="wrap-break-word">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
