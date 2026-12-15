import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { useState } from "react";
import type { ContentMessages } from "../../messages.ts";
import { ownersQuery } from "./owners-query.ts";
import { type PreviewTarget, usePreview, versionWordingQuery } from "./preview.tsx";
import { PublishSheet } from "./publish-sheet.tsx";
import { VersionStateLabel } from "./version-state-label.tsx";

type ContentText = DescriptorOf<ContentMessages>;

// Exiting removes the banner and the button with it; the page's main region takes focus.
const focusMain = () => document.querySelector<HTMLElement>("main")?.focus();

/**
 * The banner over a preview: which owner, version and state the page shows, Publish for a
 * draft, and Exit preview. It holds no editing controls.
 */
export function PreviewBanner({ target }: { target: PreviewTarget }) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const client = useClient();
  const { end } = usePreview();
  const wording = useQuery(versionWordingQuery(client, target.version));
  const owners = useQuery(ownersQuery(client));
  const [publishing, setPublishing] = useState(false);
  const ownerKey = owners.data?.items.find(({ owner }) => owner === target.owner)?.name;
  const ownerName = ownerKey ? text({ key: ownerKey }) : target.owner;
  const version = wording.data?.version;
  const exit = () => {
    end();
    focusMain();
  };

  return (
    <section
      aria-label={say({ key: "system.content.preview.banner" })}
      className="surface-brand bg-brand-surface text-on-brand-surface flex shrink-0 flex-wrap items-center justify-between gap-4 px-6 py-3"
    >
      {wording.isPending && (
        <div role="status" aria-label={say({ key: "system.content.preview.loading" })}>
          <LoaderCircle aria-hidden className="size-6 animate-spin" />
        </div>
      )}
      {wording.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <CircleAlert aria-hidden className="size-5" />
          <span>{say({ key: "system.content.preview.loadFailed" })}</span>
          <Button variant="secondary" onClick={() => void wording.refetch()}>
            <RefreshCw aria-hidden className="size-5" />
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
      )}
      {version && (
        <div className="flex flex-col gap-1">
          <p className="font-heading text-xl font-bold">
            {say({
              key: "system.content.preview.title",
              values: { number: String(version.number) },
            })}
          </p>
          <p className="flex flex-wrap items-center gap-3">
            {ownerName}
            <VersionStateLabel state={version.state} />
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {version?.state === "draft" && (
          <Button onClick={() => setPublishing(true)}>
            {say({ key: "system.content.publish.action" })}
          </Button>
        )}
        <Button variant="secondary" onClick={exit}>
          {say({ key: "system.content.preview.exit" })}
        </Button>
      </div>
      {publishing && version && (
        <PublishSheet
          draft={version}
          ownerName={ownerName}
          onClose={() => setPublishing(false)}
          onPublished={exit}
        />
      )}
    </section>
  );
}
