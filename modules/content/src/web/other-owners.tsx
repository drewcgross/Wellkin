import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, useText } from "@wellkin/core/web";
import { ChevronRight, MousePointerClick } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { ownersQuery } from "./owners-query.ts";
import { CONTENT_OWNER } from "./page-editor.tsx";
import { useContentText } from "./content-text.ts";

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
 * Other owners' content entries on the page, read-only, grouped by owner, each owner closed at
 * first and with a way to switch the dock to it. The Content Studio's own text is left out: the dock never edits it.
 */
export function OtherOwners({ owner, onPage, picked, onSwitch }: OtherOwnersProps) {
  const text = useText();
  const say = useContentText();
  const client = useClient();
  const owners = useQuery(ownersQuery(client));
  const headingId = useId();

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
      className="border-border flex flex-col gap-2 border-t pt-4"
    >
      <div className="flex flex-col gap-1">
        <h3 id={headingId} className="text-text-strong font-bold">
          {say({ key: "system.content.dock.otherOwners" })}
        </h3>
        <p className="text-text-muted text-sm">
          {say({ key: "system.content.dock.otherOwnersReadOnly" })}
        </p>
      </div>
      {groups.map((group) => (
        <OwnerGroup key={group.owner} {...group} picked={picked} onSwitch={onSwitch} />
      ))}
    </section>
  );
}

interface OwnerGroupProps {
  owner: string;
  /** The owner's display name, already rendered. */
  name: string;
  items: readonly { key: string; shown: string }[];
  picked: string | null;
  onSwitch: (owner: string) => void;
}

/** One other owner's entries on the page, closed at first; picking one of them opens it. */
function OwnerGroup({ owner, name, items, picked, onSwitch }: OwnerGroupProps) {
  const say = useContentText();
  const id = useId();
  const group = useRef<HTMLDetailsElement>(null);
  const pickedItem = useRef<HTMLLIElement>(null);
  const pickedHere = items.some(({ key }) => key === picked) ? picked : null;
  useEffect(() => {
    if (pickedHere === null || !group.current) return;
    group.current.open = true;
    pickedItem.current?.scrollIntoView({ block: "nearest" });
  }, [pickedHere]);

  return (
    <details ref={group} aria-labelledby={id} className="group">
      <summary className="hover:bg-selected/50 flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-1 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 transition-transform group-open:rotate-90"
        />
        <h4 id={id} className="text-text-strong font-bold">
          {name}
        </h4>
      </summary>
      <ul className="border-border ms-3 flex flex-col gap-1 border-s ps-2">
        {items.map(({ key, shown }) => (
          <li
            key={key}
            ref={key === picked ? pickedItem : undefined}
            aria-current={key === picked ? "true" : undefined}
            className={`flex min-w-0 flex-col rounded-md px-2 py-1 ${key === picked ? "bg-selected" : ""}`}
          >
            <span title={shown} className="line-clamp-2 text-sm">
              {shown}
            </span>
            <span title={key} className="text-text-muted truncate text-xs">
              {key}
            </span>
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
        className="ms-5 mt-2 self-start text-sm"
        aria-describedby={id}
        onClick={() => onSwitch(owner)}
      >
        {say({ key: "system.content.dock.switch" })}
      </Button>
    </details>
  );
}
