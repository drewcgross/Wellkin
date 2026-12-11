// PROTOTYPE, throwaway. Floating variant switcher; not part of any design being evaluated.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";
import { type Sim, setSim, sim, useStore } from "./data";
import { useLocation, useSearchParams } from "react-router";

export function PrototypeSwitcher({ variants, current }: { variants: { key: string; name: string }[]; current: string }) {
  useStore(); // re-render on sim change
  const [sp, setSp] = useSearchParams();
  const { pathname } = useLocation();
  const shared = !/^\/(goals|settings)/.test(pathname);
  const i = variants.findIndex((v) => v.key === current);
  const go = (d: number) => {
    const next = new URLSearchParams(sp);
    next.set("variant", variants[(i + d + variants.length) % variants.length].key);
    setSp(next, { replace: true });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-1 rounded-full bg-black px-2 py-1.5 text-sm text-white shadow-2xl ring-1 ring-white/20" style={{ fontFamily: "ui-monospace, monospace" }}>
      <button onClick={() => go(-1)} aria-label="Previous variant" className="rounded-full p-1.5 hover:bg-white/15"><ChevronLeft className="size-4" /></button>
      <span className="min-w-48 text-center">{current} ({variants[i].name}){shared && <span className="block text-[11px] text-amber-300">same in all variants: open Goals or Settings</span>}</span>
      <button onClick={() => go(1)} aria-label="Next variant" className="rounded-full p-1.5 hover:bg-white/15"><ChevronRight className="size-4" /></button>
      <span className="mx-1 h-4 w-px bg-white/30" />
      <label className="flex items-center gap-1 pr-1">sim
        <select value={sim} onChange={(e) => setSim(e.target.value as Sim)} className="rounded bg-white/15 px-1 py-0.5 text-white">
          {["normal", "slow", "read-unavailable", "write-conflict", "write-rule", "write-internal"].map((s) => <option key={s} value={s} className="text-black">{s}</option>)}
        </select>
      </label>
    </div>
  );
}
