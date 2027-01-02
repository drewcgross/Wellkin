import type { UseQueryResult } from "@tanstack/react-query";
import { Button, DelayedSpinner, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { type ReactNode, useId } from "react";
import { LineLink } from "./line-link.tsx";
import { type TrainingText, useTrainingText } from "./training-text.ts";

// What an item of Wellkin's is used in, for administrators: on its page, and again before a change
// to it reaches them.

interface Named {
  id: string;
  name: string;
}

interface UsedInProps<Item extends Named> {
  query: UseQueryResult<{ items: Item[] }>;
  title: TrainingText;
  /** Said when they can't be read. */
  failed: TrainingText;
  /** The administration page of one of them. */
  pathOf: (id: string) => string;
  /** What to say under one of them, if anything. */
  noteOf?: (item: Item) => TrainingText | null;
}

/** The section of the item's page: always there, so being used in none is said too. */
export function UsedInSection<Item extends Named>({
  query,
  title,
  none,
  className = "",
  ...links
}: UsedInProps<Item> & { none: TrainingText; className?: string }) {
  const say = useTrainingText();
  const id = useId();
  return (
    <section aria-labelledby={id} className={`flex max-w-prose flex-col gap-2 ${className}`}>
      <h3 id={id} className="text-xl">
        {say(title)}
      </h3>
      <Read query={query} failed={links.failed}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-text-muted">{say(none)}</p>
          ) : (
            <Links items={items} labelledBy={id} {...links} />
          )
        }
      </Read>
    </section>
  );
}

/** The same in the confirmation to retire the item: nothing when it is used in none. */
export function UsedInConfirmation<Item extends Named>({
  query,
  title,
  ...links
}: UsedInProps<Item>) {
  const say = useTrainingText();
  const id = useId();
  return (
    <Read query={query} failed={links.failed}>
      {(items) =>
        items.length > 0 && (
          <div className="flex min-h-0 flex-col gap-1">
            <p id={id} className="font-semibold">
              {say(title)}
            </p>
            <ScrolledInDialog>
              <Links items={items} labelledBy={id} {...links} />
            </ScrolledInDialog>
          </div>
        )
      }
    </Read>
  );
}

/** The same as names alone, under `title`, for those of them `only` keeps. */
export function NamesInConfirmation<Item extends Named>({
  query,
  title,
  failed,
  only,
}: Pick<UsedInProps<Item>, "query" | "title" | "failed"> & { only: (item: Item) => boolean }) {
  const say = useTrainingText();
  const id = useId();
  return (
    <Read query={query} failed={failed}>
      {(items) => {
        const kept = items.filter(only);
        if (kept.length === 0) return null;
        return (
          <div className="flex min-h-0 flex-col gap-1">
            <p id={id}>{say(title)}</p>
            <ScrolledInDialog>
              <ul aria-labelledby={id} className="list-inside list-disc">
                {kept.map((item) => (
                  <li key={item.id} className="break-words">
                    {item.name}
                  </li>
                ))}
              </ul>
            </ScrolledInDialog>
          </div>
        );
      }}
    </Read>
  );
}

/**
 * However many there are, the confirmation's actions stay in reach. A shadow lies along the foot
 * while there is more below, as a scrollbar may not show: it stays with the box, and the end of
 * the list brings a patch of the dialog's colour over it. The side padding leaves room for a link's
 * focus ring.
 */
const ScrolledInDialog = ({ children }: { children: ReactNode }) => (
  <div
    className="-mx-1 max-h-[40dvh] overflow-y-auto px-1"
    style={{
      background: [
        "linear-gradient(var(--color-surface), var(--color-surface)) bottom / 100% 0.75rem no-repeat local",
        "linear-gradient(to top, var(--color-border), transparent) bottom / 100% 0.75rem no-repeat scroll",
      ].join(", "),
    }}
  >
    {children}
  </div>
);

/** The items once they are read, or that they couldn't be, with another try. */
function Read<Item>({
  query,
  failed,
  children,
}: {
  query: UseQueryResult<{ items: Item[] }>;
  failed: TrainingText;
  children: (items: Item[]) => ReactNode;
}) {
  const say = useTrainingText();
  const text = useText();
  if (query.isSuccess) return children(query.data.items);
  if (!query.isError) return <DelayedSpinner className="min-h-12" />;
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="flex items-start gap-2">
        <CircleAlert aria-hidden className="text-error mt-0.5 size-5 shrink-0" />
        {say(failed)}
      </p>
      <Button variant="secondary" onClick={() => void query.refetch()}>
        {text({ key: "core.actions.tryAgain" })}
      </Button>
    </div>
  );
}

function Links<Item extends Named>({
  items,
  labelledBy,
  pathOf,
  noteOf,
}: Pick<UsedInProps<Item>, "pathOf" | "noteOf"> & { items: Item[]; labelledBy: string }) {
  const say = useTrainingText();
  return (
    <ul aria-labelledby={labelledBy} className="flex flex-col gap-5 py-2.5">
      {items.map((item) => {
        const note = noteOf?.(item);
        return (
          <li key={item.id}>
            <LineLink to={pathOf(item.id)}>{item.name}</LineLink>
            {note && <p className="text-text-muted text-sm">{say(note)}</p>}
          </li>
        );
      })}
    </ul>
  );
}
