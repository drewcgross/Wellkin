import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Ellipsis } from "lucide-react";
import { Fragment, type Ref, useRef } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface ActionMenuItem {
  label: TextDescriptor;
  onSelect: () => void;
  /** It deletes or discards: shown apart, after a separator, in the error colour. Put it last. */
  destructive?: boolean | undefined;
  /** It moves focus itself, such as to a field it adds, so focus doesn't return to the button. */
  movesFocus?: boolean | undefined;
}

export interface ActionMenuProps {
  /** The button's accessible name, naming what the actions apply to ("Actions for 81.6 kg"). */
  label: TextDescriptor;
  items: readonly ActionMenuItem[];
  /** The ⋯ button, so a caller can return focus to it after an action it opened. */
  ref?: Ref<HTMLButtonElement>;
  className?: string;
}

/**
 * A ⋯ button opening a menu of actions on one thing. Enter, Space or ↓ opens it on the first
 * item, arrows move, Enter chooses, and Esc closes it with focus back on the button. The menu
 * renders in place (not in a portal), so it stays inside the page's landmarks, stacked above
 * the positioned content around it (a table row's stretched link and later rows' ⋯ buttons).
 * It keeps the page's colours (`.surface-page`) inside a part that remaps them, such as a dark card.
 */
export function ActionMenu({ label, items, ref, className }: ActionMenuProps) {
  const text = useText();
  // Run once the menu has closed: moving focus out of an open one counts as leaving it, and its
  // button wouldn't take focus back the next time.
  const movingFocus = useRef<(() => void) | null>(null);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        ref={ref}
        aria-label={text(label)}
        className={cn(
          "text-text-muted hover:bg-bg hover:text-text inline-flex size-11 items-center justify-center rounded-lg",
          className,
        )}
      >
        <Ellipsis aria-hidden className="size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        align="end"
        sideOffset={4}
        onCloseAutoFocus={(event) => {
          if (movingFocus.current === null) return;
          event.preventDefault();
          movingFocus.current();
          movingFocus.current = null;
        }}
        className="surface-page border-border bg-surface text-text z-10 flex min-w-55 flex-col rounded-lg border p-1 shadow-lg"
      >
        {items.map((item, index) => (
          <Fragment key={item.label.key}>
            {item.destructive && !items[index - 1]?.destructive && index > 0 && (
              <DropdownMenu.Separator className="bg-border my-1 h-px" />
            )}
            <DropdownMenu.Item
              onSelect={() => {
                if (item.movesFocus) movingFocus.current = item.onSelect;
                else item.onSelect();
              }}
              className={cn(
                "data-highlighted:bg-selected/50 flex min-h-11 cursor-pointer items-center rounded-md px-3",
                item.destructive && "text-error",
              )}
            >
              {text(item.label)}
            </DropdownMenu.Item>
          </Fragment>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
