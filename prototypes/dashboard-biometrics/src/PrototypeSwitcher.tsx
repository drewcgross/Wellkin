// PROTOTYPE, throwaway. Floating variant switcher; not part of any design being evaluated.
import { ChevronLeft, ChevronRight, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

export function PrototypeSwitcher({ variants, current }: { variants: { key: string; name: string }[]; current: string }) {
  const [sp, setSp] = useSearchParams();
  const [dark, setDark] = useState(false);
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
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <div className="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-1 rounded-full bg-black px-2 py-1.5 text-sm text-white shadow-2xl ring-1 ring-white/20" style={{ fontFamily: "ui-monospace, monospace" }}>
      <button onClick={() => go(-1)} aria-label="Previous variant" className="rounded-full p-1.5 hover:bg-white/15"><ChevronLeft className="size-4" /></button>
      <span className="min-w-48 text-center">{current} ({variants[i].name})</span>
      <button onClick={() => go(1)} aria-label="Next variant" className="rounded-full p-1.5 hover:bg-white/15"><ChevronRight className="size-4" /></button>
      <span className="mx-1 h-4 w-px bg-white/30" />
      <button onClick={() => setDark(!dark)} aria-label="Toggle dark mode" className="rounded-full p-1.5 hover:bg-white/15">{dark ? <Sun className="size-4" /> : <Moon className="size-4" />}</button>
    </div>
  );
}
