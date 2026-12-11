// PROTOTYPE, throwaway. Dev user-switcher: floating, own dev styling, outside the shell
// (Dev user-switcher and seed data decision). Personas come from GET /api/dev/users in the real thing.
import { ChevronDown, Wrench } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { PERSONAS, switchUser, useStore } from "./data";

export function DevToolbar() {
  const { persona } = useStore();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const { search, pathname } = useLocation();
  return (
    <div className="fixed right-3 bottom-3 z-[90] flex flex-col-reverse items-end text-[13px]" style={{ fontFamily: "ui-monospace, monospace" }}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md border-2 border-dashed border-amber-500 bg-zinc-900 px-2.5 py-1.5 text-zinc-100 shadow-lg"
      >
        <span className="rounded bg-amber-500 px-1 text-[11px] font-bold text-zinc-900">DEV</span>
        <Wrench className="size-3.5" />
        {persona.displayName} · {persona.key}
        <ChevronDown className="size-3.5" />
      </button>
      {open && (
        <ul className="mb-1 w-80 overflow-hidden rounded-md border-2 border-dashed border-amber-500 bg-zinc-900 text-zinc-100 shadow-xl">
          {PERSONAS.map((p) => (
            <li key={p.key}>
              <button
                onClick={() => {
                  switchUser(p.key); // real: localStorage + queryClient.clear()
                  setOpen(false);
                  // Prototype-only: stay in Goals/Settings so variants stay comparable (real app returns Home, per #12).
                  const section = pathname.match(/^\/(goals|settings)/)?.[0] ?? "";
                  nav(`${section || "/"}${search.replace(/&?tab=past/, "")}`);
                }}
                className={`block w-full px-3 py-2 text-left hover:bg-zinc-800 ${p.key === persona.key ? "bg-zinc-800" : ""}`}
              >
                <div className="flex justify-between">
                  <span className="font-bold">{p.displayName} · {p.key}</span>
                  <span className="text-zinc-400">{p.unitSystem}{p.tags.length ? ` · ${p.tags.join(",")}` : ""}</span>
                </div>
                <div className="text-zinc-400">{p.purpose}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
