import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { MousePointerClick } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { ContentMessages } from "../../messages.ts";
import { ownersQuery } from "./owners-query.ts";
import { CONTENT_OWNER } from "./page-editor.tsx";

type ContentText = DescriptorOf<ContentMessages>;

export interface OtherOwnersProps {
  /** The owner the dock edits; its own content entries are listed elsewhere. */
  owner: string;
  /** Each content entry on the page, with the text it shows there. */
  onPage: ReadonlyMap<string, string>;
  /** The entry last picked from the page, when it is another owner's. */
  picked: string | null;
  onSwitch: (owner: string) => void;
}

/**
 * Other owners' content entries on the page, read-only, grouped by owner, each owner with a way to
 * switch the dock to it. The Content Studio's own text is left out: the dock never edits it.
 */
export function OtherOwners({ owner, onPage, picked, onSwitch }: OtherOwnersProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const client = useClient();
  const owners = useQuery(ownersQuery(client));
  const headingId = useId();
  const pickedItem = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (picked) pickedItem.current?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  const groups = (owners.data?.items ?? []).flatMap((other) => {
    if (other.owner === owner || other.owner === CONTENT_OWNER) return [];
    const items = [...onPage]
      .filter(([key]) => key.startsWith(`${other.owner}.`))
      .map(([key, shown]) => ({ key, shown }));
    return items.length === 0
      ? []
      : [{ owner: other.owner, name: text({ key: other.name }), items }];
  });
  if (groups.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="border-border flex flex-col gap-4 border-t pt-6"
    >
      <div className="flex flex-col gap-1">
        <h3 id={headingId} className="font-semibold">
          {say({ key: "system.content.dock.otherOwners" })}
        </h3>
        <p className="text-text-muted text-sm">
          {say({ key: "system.content.dock.otherOwnersReadOnly" })}
        </p>
      </div>
      {groups.map((group) => (
        <section
          key={group.owner}
          aria-labelledby={`${headingId}-${group.owner}`}
          className="flex flex-col gap-2"
        >
          <h4 id={`${headingId}-${group.owner}`} className="text-text-strong font-semibold">
            {group.name}
          </h4>
          <ul className="flex flex-col gap-1">
            {group.items.map(({ key, shown }) => (
              <li
                key={key}
                ref={key === picked ? pickedItem : undefined}
                aria-current={key === picked ? "true" : undefined}
                className={`flex flex-col rounded-md px-3 py-2 ${key === picked ? "bg-selected" : ""}`}
              >
                <span>{shown}</span>
                <span className="text-text-muted text-sm break-all">{key}</span>
                {key === picked && (
                  <span className="text-text-strong mt-1 flex items-center gap-2 text-sm font-semibold">
                    <MousePointerClick aria-hidden className="size-4" />
                    {say({ key: "system.content.dock.picked" })}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <Button
            variant="secondary"
            className="self-start"
            aria-describedby={`${headingId}-${group.owner}`}
            onClick={() => onSwitch(group.owner)}
          >
            {say({ key: "system.content.dock.switch" })}
          </Button>
        </section>
      ))}
    </section>
  );
}
