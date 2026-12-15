// PROTOTYPE (CMS, throwaway): "Three variants of a text CMS for Wellkin, switchable via
// `?variant=`, on the throwaway route /prototype/cms." Question: what would managing every
// module's UI text look like, including text that is not always on screen (toasts, dialogs,
// field errors, screen-reader text)? Overrides live in memory and feed the real TextProvider,
// so every edit shows across the whole app until reload.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { cms, useCms } from "./cms-store.tsx";
import { OverrideCount } from "./shared.tsx";
import * as A from "./variant-catalogue.tsx";
import * as B from "./variant-in-place.tsx";
import * as C from "./variant-moments.tsx";

const VARIANTS = {
  A: { name: A.name, Component: A.VariantCatalogue },
  B: { name: B.name, Component: B.VariantInPlace },
  C: { name: C.name, Component: C.VariantMoments },
} as const;
type Key = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as Key[];

export function PrototypeCmsPage() {
  const [params] = useSearchParams();
  const raw = params.get("variant") ?? "A";
  const variant: Key = raw in VARIANTS ? (raw as Key) : "A";
  const { Component } = VARIANTS[variant];
  // Only B docks the editor; leaving B closes it.
  useEffect(() => {
    if (variant !== "B") cms.setDockOpen(false);
  }, [variant]);
  return (
    <>
      <Component />
      <PrototypeSwitcher current={variant} />
    </>
  );
}

function PrototypeSwitcher({ current }: { current: Key }) {
  const [, setParams] = useSearchParams();
  const { overrides } = useCms();
  const [showState, setShowState] = useState(false);
  const go = (step: number) => {
    const next = KEYS[(KEYS.indexOf(current) + step + KEYS.length) % KEYS.length] ?? "A";
    setParams({ variant: next }, { replace: true });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = document.activeElement;
      if (el?.matches("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;
  return (
    <div
      data-cms-ui
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2"
    >
      {showState && (
        <pre className="max-h-72 w-[32rem] overflow-auto rounded-lg bg-black/90 p-3 text-xs text-white shadow-xl">
          {`// The CMS's TextSource: what it would store and serve.\n${JSON.stringify(
            { id: "prototype-cms", messages: overrides },
            null,
            2,
          )}`}
        </pre>
      )}
      <div className="flex items-center gap-3 rounded-full bg-black px-3 py-2 text-sm text-white shadow-xl">
        <button type="button" aria-label="Previous variant" onClick={() => go(-1)}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <span className="font-semibold">
          {current} ({VARIANTS[current].name})
        </span>
        <button type="button" aria-label="Next variant" onClick={() => go(1)}>
          <ChevronRight className="size-5" aria-hidden />
        </button>
        <span className="text-white">|</span>
        <button type="button" className="underline" onClick={() => setShowState(!showState)}>
          <OverrideCount />
        </button>
        {Object.keys(overrides).length > 0 && (
          <button type="button" className="text-white underline" onClick={cms.resetAll}>
            reset
          </button>
        )}
      </div>
    </div>
  );
}
