import { useQueries } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { FormField, PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import type { AccountMessages } from "../../messages.ts";
import { accountQuery, personalDetailsQuery, prefsQuery } from "./account-queries.ts";
import { AvatarChooser } from "./avatar-chooser.tsx";
import type { Avatar } from "./avatar-draft.ts";
import { avatarQuery } from "./avatar-queries.ts";
import { PersonalDetailsForm } from "./personal-details-form.tsx";

type AccountText = DescriptorOf<AccountMessages>;
type Account = Capabilities["system.account.getAccount"]["output"];
type PersonalDetails = Capabilities["system.account.getPersonalDetails"]["output"];

interface PageData {
  account: Account;
  details: PersonalDetails;
  avatar: Avatar;
  timeZone: string;
}

/**
 * The Personal details tab of My account (ADR 0011): the user's account, read-only, their avatar,
 * then the personal details they may change.
 */
export function PersonalDetailsPage() {
  const text = useText();
  const client = useClient();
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
  return (
    <div className="max-w-3xl">
      <PageLoad query={page}>
        {({ account, details, avatar, timeZone }) => (
          <>
            <h2 className="mb-6 text-3xl">
              {text({ key: "system.account.personalDetails.title" } satisfies AccountText)}
            </h2>
            <div className="flex flex-col gap-6">
              <AccountCard account={account} />
              <AvatarChooser saved={avatar} />
              {/* A saved change (another version) opens a fresh draft from it. */}
              <PersonalDetailsForm key={details.version} saved={details} timeZone={timeZone} />
            </div>
          </>
        )}
      </PageLoad>
    </div>
  );
}

/** The user's username and email: shown, never changed here. */
function AccountCard({ account }: { account: Account }) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  return (
    <section
      aria-labelledby="account-details"
      className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-6"
    >
      <div className="flex flex-col gap-1">
        <h3 id="account-details" className="text-xl">
          {say({ key: "system.account.account.title" })}
        </h3>
        <p className="text-text-muted">{say({ key: "system.account.account.note" })}</p>
      </div>
      <div className="flex flex-col gap-4">
        <FormField
          label={{ key: "system.account.account.username" } satisfies AccountText}
          value={account.username}
          readOnly
        />
        <FormField
          type="email"
          label={{ key: "system.account.account.email" } satisfies AccountText}
          value={account.email}
          readOnly
        />
      </div>
    </section>
  );
}
