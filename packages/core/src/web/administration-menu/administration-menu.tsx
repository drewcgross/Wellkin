import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export interface AdministrationMenuItem {
  label: TextDescriptor;
  onSelect: () => void;
}

export interface AdministrationMenuProps {
  /** Administration tools, in order. With none, the menu says so. */
  items: readonly AdministrationMenuItem[];
}

const itemClass = "flex min-h-11 items-center rounded-md px-3";

/**
 * The banner's Administration menu (ADR 0008). Core's frame renders it for administrators only;
 * that is cosmetic, as each administration capability enforces access itself. It renders in
 * place (not in a portal), so it stays inside the banner landmark, stacked above the page and any
 * contextual panel beside or over it.
 */
export function AdministrationMenu({ items }: AdministrationMenuProps) {
  const text = useText();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="border-border-strong text-primary hover:bg-selected/50 hover:text-primary-hover data-[state=open]:bg-selected/50 data-[state=open]:text-primary-hover inline-flex min-h-11 items-center gap-1 rounded-md border px-4 font-bold">
        {text({ key: "core.administration.menu" })}
        <ChevronDown aria-hidden className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        align="end"
        sideOffset={4}
        className="border-border bg-surface text-text z-20 flex min-w-56 flex-col rounded-lg border p-1 shadow-lg"
      >
        {items.length === 0 ? (
          <DropdownMenu.Item disabled className={`${itemClass} text-text-muted`}>
            {text({ key: "core.administration.noTools" })}
          </DropdownMenu.Item>
        ) : (
          items.map((item) => (
            <DropdownMenu.Item
              key={item.label.key}
              onSelect={item.onSelect}
              className={`${itemClass} data-highlighted:bg-selected/50 cursor-pointer`}
            >
              {text(item.label)}
            </DropdownMenu.Item>
          ))
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
