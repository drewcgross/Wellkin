// PROTOTYPE (CMS, throwaway): the chosen shape. A thin admin banner above the app frame with a
// Tools menu: "Edit text on this page" opens the in-place dock (variant B) over whatever page is
// showing; "All text" opens the catalogue page (variant A). Wellkin has no roles yet, so in the
// prototype everyone is an admin.
import { ChevronDown, PencilLine, Table2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { cms, useCms } from "./cms-store.tsx";
import { OverrideCount } from "./shared.tsx";

export function AdminBanner() {
  const { dockOpen } = useCms();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  return (
    <div
      data-cms-ui
      className="bg-text-strong text-surface flex min-h-9 shrink-0 items-center gap-4 px-6 text-sm"
    >
      <span className="font-semibold">Admin</span>
      <span className="opacity-80">
        Prototype: everyone is an admin · <OverrideCount />
      </span>
      <div ref={menu} className="relative ml-auto">
        <button
          type="button"
          aria-expanded={open}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold hover:underline"
          onClick={() => setOpen(!open)}
        >
          Tools <ChevronDown className="size-4" aria-hidden />
        </button>
        {open && (
          <ul className="border-border bg-surface text-text absolute top-full right-0 z-50 mt-1 w-64 rounded-lg border p-1 shadow-xl">
            <li>
              <button
                type="button"
                className="hover:bg-bg flex w-full items-center gap-2 rounded-md px-3 py-2 text-left"
                onClick={() => {
                  cms.setDockOpen(!dockOpen);
                  setOpen(false);
                }}
              >
                <PencilLine className="size-4" aria-hidden />
                {dockOpen ? "Stop editing text" : "Edit text on this page"}
              </button>
            </li>
            <li>
              <Link
                to="/prototype/cms?variant=A"
                className="hover:bg-bg flex items-center gap-2 rounded-md px-3 py-2 no-underline"
                onClick={() => setOpen(false)}
              >
                <Table2 className="size-4" aria-hidden />
                All text
              </Link>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
