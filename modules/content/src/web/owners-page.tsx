import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Identifier, PageLoad, useText } from "@wellkin/core/web";
import { ChevronRight, FilePen } from "lucide-react";
import { Link } from "react-router";
import { ownersQuery } from "./owners-query.ts";
import { useContentText } from "./content-text.ts";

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
  const say = useContentText();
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
            className="flex flex-col gap-3"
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
  const say = useContentText();
  const name = text({ key: owner.name });
  return (
    // The name is the link; it covers the whole card, so the card is one target with a short name.
    <li className="border-border bg-surface hover:border-primary has-focus-visible:outline-focus relative flex flex-col gap-2 rounded-xl border px-5 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-lg font-bold">
            <Link
              to={`/system/content/${encodeURIComponent(owner.owner)}`}
              className="text-text no-underline outline-none after:absolute after:inset-0 after:rounded-xl"
            >
              {name}
            </Link>
          </h2>
          {/* The count stays whole; where the line is short, the id goes under it. */}
          <p className="text-text-muted text-sm">
            <span className="whitespace-nowrap">
              {say({ key: "system.content.owners.entries", values: { count: owner.entries } })}
              <span aria-hidden className="mx-1.5">
                ·
              </span>
            </span>
            <wbr />
            <Identifier>{owner.owner}</Identifier>
          </p>
        </div>
        <ChevronRight aria-hidden className="text-primary ms-auto size-5 shrink-0" />
      </div>
      <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm">
        <p>
          {owner.liveVersion === null
            ? say({ key: "system.content.owners.noLive" })
            : say({
                key: "system.content.owners.live",
                values: { number: String(owner.liveVersion) },
              })}
        </p>
        <p
          className={
            owner.drafts === 0
              ? "text-text-muted"
              : "bg-warning-subtle text-text-strong inline-flex min-h-7 items-center gap-1.5 rounded-md px-2 font-semibold"
          }
        >
          {owner.drafts > 0 && <FilePen aria-hidden className="size-4" />}
          {say({ key: "system.content.owners.drafts", values: { count: owner.drafts } })}
        </p>
      </div>
    </li>
  );
}
