import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, useText } from "@wellkin/core/web";
import { ChevronRight, FilePen } from "lucide-react";
import { Link } from "react-router";
import type { ContentMessages } from "../../messages.ts";
import { ownersQuery } from "./owners-query.ts";

type ContentText = DescriptorOf<ContentMessages>;

interface Owner {
  owner: string;
  name: string;
  entries: number;
  liveVersion: number | null;
  drafts: number;
}

/**
 * The Content Studio's owners overview at `/system/content`: every content owner, with how many
 * content entries it has, its live version and its drafts, so administrators get their bearings
 * before editing.
 */
export function OwnersPage() {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const owners = useQuery(ownersQuery(useClient()));

  return (
    <PageLoad query={owners}>
      {({ items }) => (
        <div className="flex max-w-3xl flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl">{say({ key: "system.content.studio" })}</h1>
            <p className="text-text-muted">{say({ key: "system.content.owners.description" })}</p>
          </div>
          <ul
            aria-label={say({ key: "system.content.owners.list" })}
            className="flex flex-col gap-4"
          >
            {items.map((owner) => (
              <OwnerCard key={owner.owner} owner={owner} />
            ))}
          </ul>
        </div>
      )}
    </PageLoad>
  );
}

function OwnerCard({ owner }: { owner: Owner }) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const name = text({ key: owner.name });
  return (
    // The name is the link; it covers the whole card, so the card is one target with a short name.
    <li className="border-border bg-surface hover:border-primary has-focus-visible:outline-focus relative flex flex-col rounded-xl border px-6 py-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
      <div className="flex items-center gap-4 pb-4">
        <span
          aria-hidden
          className="bg-selected text-primary grid size-14 shrink-0 place-items-center rounded-lg text-2xl font-bold"
        >
          {name.charAt(0)}
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 className="text-2xl">
            <Link
              to={`/system/content/${encodeURIComponent(owner.owner)}`}
              className="text-text no-underline outline-none after:absolute after:inset-0 after:rounded-xl"
            >
              {name}
            </Link>
          </h2>
          <p className="text-text-muted">
            {say({ key: "system.content.owners.entries", values: { count: owner.entries } })}
            <span className="ms-3 text-sm">{owner.owner}</span>
          </p>
        </div>
        <ChevronRight aria-hidden className="text-primary ms-auto size-6 shrink-0" />
      </div>
      <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="font-bold">
          {owner.liveVersion === null
            ? say({ key: "system.content.owners.noLive" })
            : say({
                key: "system.content.owners.live",
                values: { number: String(owner.liveVersion) },
              })}
        </p>
        <p
          className={`inline-flex min-h-8 items-center gap-2 rounded-md px-3 text-sm font-semibold ${owner.drafts === 0 ? "bg-bg text-text-muted" : "bg-warning-subtle text-text-strong"}`}
        >
          <FilePen aria-hidden className="size-4" />
          {say({ key: "system.content.owners.drafts", values: { count: owner.drafts } })}
        </p>
      </div>
    </li>
  );
}
