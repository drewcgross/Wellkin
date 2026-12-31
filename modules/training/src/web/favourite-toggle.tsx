import type { ItemKind } from "./item-kind.ts";
import { Tooltip } from "@wellkin/core/web";
import { Star } from "lucide-react";
import { type FavouriteSubject, useFavourite, useLastKeptFavourite } from "./favourites-query.ts";
import { useTrainingText } from "./training-text.ts";

// Favourite is a toggle button: pressed is a filled star, so it shows by shape as well as colour,
// and assistive technology hears it as pressed. Its label stays the same either way. One star
// everywhere, the lists, a variation's row and an exercise's or a routine's page, so they all match.

const starClass = (on: boolean) => `size-5 ${on ? "text-primary fill-current" : ""}`;

// Beside a row's link or a page's name: a rounded target of its own, with no border. Set
// apart: the row's full height behind a divider, its own tint on hover and when pressed, as a
// variation's row is two areas.
const BESIDE = "hover:bg-accent-surface active:bg-selected min-w-11 rounded-lg";
const APART =
  "border-border w-14 self-stretch border-s hover:bg-selected/50 active:bg-selected focus-visible:-outline-offset-2";

/**
 * An exercise's or a routine's favourite star: beside a list row's link, which it never opens, or
 * beside the name on its own page. Icon-only, its name names the item, and Favourite shows as a
 * tooltip on hover and keyboard focus.
 */
export function FavouriteStar({
  kind,
  item,
  apart = false,
}: {
  kind: ItemKind;
  item: FavouriteSubject;
  /** Sets the star apart from the row's link as its own area, the row's height. */
  apart?: boolean;
}) {
  const say = useTrainingText();
  const { on, pending, toggle } = useFavourite(kind, item);
  return (
    <Tooltip
      text={say({ key: "modules.training.favourite" })}
      className={apart ? "self-stretch" : "shrink-0"}
    >
      <button
        type="button"
        aria-pressed={on}
        aria-disabled={pending}
        aria-label={say({
          key: "modules.training.favourite.named",
          values: { name: item.name },
        })}
        onClick={toggle}
        className={`text-text-muted hover:text-text inline-flex min-h-11 shrink-0 items-center justify-center ${apart ? APART : BESIDE}`}
      >
        <Star aria-hidden className={starClass(on)} />
      </button>
    </Tooltip>
  );
}

/**
 * Says, to assistive technology, each favourite of `kind` once Wellkin has kept it: the star changes
 * in place, and in the Favourites view an unmarked one leaves the list.
 */
export function FavouriteAnnouncer({ kind }: { kind: ItemKind }) {
  const say = useTrainingText();
  const kept = useLastKeptFavourite(kind);
  return (
    <p role="status" className="sr-only">
      {kept &&
        say({
          key: kept.favourite
            ? "modules.training.favourite.added"
            : "modules.training.favourite.removed",
          values: { name: kept.name },
        })}
    </p>
  );
}
