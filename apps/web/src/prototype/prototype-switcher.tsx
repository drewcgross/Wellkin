/* eslint-disable -- PROTOTYPE: throwaway; hard-coded copy, no catalogue keys. */
// PROTOTYPE: throwaway. Floating bar that cycles `?variant=` on the current route. Dev only.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";
import { useSearchParams } from "react-router";

export interface PrototypeVariant {
  key: string;
  name: string;
}

/** The current `?variant=` key, defaulting to the first. */
export function usePrototypeVariant(variants: readonly PrototypeVariant[]): string {
  const [params] = useSearchParams();
  const wanted = params.get("variant");
  return variants.some((v) => v.key === wanted) ? (wanted as string) : (variants[0]?.key ?? "");
}

export function PrototypeSwitcher({ variants }: { variants: readonly PrototypeVariant[] }) {
  const [params, setParams] = useSearchParams();
  const current = usePrototypeVariant(variants);
  const index = variants.findIndex((v) => v.key === current);

  const go = (step: number) => {
    const next = variants[(index + step + variants.length) % variants.length];
    if (!next) return;
    const updated = new URLSearchParams(params);
    updated.set("variant", next.key);
    setParams(updated, { replace: true });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;
  const variant = variants[index];
  return (
    // Off-theme on purpose (the theme clears Tailwind's palette), so it never reads as the design.
    <div
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full px-2 py-1 text-sm"
      style={{
        background: "#111",
        color: "#fff",
        boxShadow: "0 0 0 2px #e879f9, 0 10px 30px rgb(0 0 0 / 0.4)",
      }}
    >
      <button
        type="button"
        aria-label="Previous variant"
        onClick={() => go(-1)}
        className="inline-flex size-9 items-center justify-center rounded-full opacity-80 hover:opacity-100"
      >
        <ChevronLeft aria-hidden size={18} />
      </button>
      <span className="min-w-56 px-2 text-center font-mono">
        PROTOTYPE {variant?.key} ({variant?.name}) · {index + 1}/{variants.length}
      </span>
      <button
        type="button"
        aria-label="Next variant"
        onClick={() => go(1)}
        className="inline-flex size-9 items-center justify-center rounded-full opacity-80 hover:opacity-100"
      >
        <ChevronRight aria-hidden size={18} />
      </button>
    </div>
  );
}
