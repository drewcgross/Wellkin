// PROTOTYPE, throwaway. C's icon rail + B's top bar (wordmark + settings; nav lives in the rail).
// D = C's pages, E = B's pages, same chrome.
import { Flag, Settings, Sprout } from "lucide-react";
import { Route, Routes } from "react-router";
import { Empty, VLink } from "../shared";
import { Biometrics as BBiometrics, Dashboard as BDashboard } from "./B";
import { Dashboard as CDashboard, MeasurePage as CMeasurePage, Rail } from "./C";

// App frame: full-width header, full-height rail, only <main> scrolls (no sticky offsets to drift).
export function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-16 shrink-0 items-center border-b border-border bg-surface pr-4">
        <VLink to="/" className="flex items-center gap-2.5 pl-[26px] text-evergreen dark:text-mint">
          <Sprout className="size-7 text-primary" />
          <span className="font-heading text-[26px] leading-none font-extrabold tracking-tight">wellkin</span>
        </VLink>
        <VLink to="/settings" aria-label="Settings" className="ml-auto rounded-lg p-2.5 text-muted hover:bg-bg hover:text-text">
          <Settings className="size-6" strokeWidth={1.75} />
        </VLink>
      </header>
      <div className="flex min-h-0 flex-1">
        <Rail underTopBar />
        <main className="min-w-0 flex-1 overflow-y-auto pb-24">{children}</main>
      </div>
    </div>
  );
}
const NotHere = <div className="max-w-3xl p-8"><Empty icon={<Flag className="size-8" />} title="Not part of this prototype" /></div>;

export function VariantD() {
  return (
    <Chrome>
      <div className="px-6 py-6">
        <Routes>
          <Route path="/" element={<CDashboard />} />
          <Route path="/biometrics" element={<CDashboard />} />
          <Route path="/biometrics/:measure" element={<CMeasurePage />} />
          <Route path="*" element={NotHere} />
        </Routes>
      </div>
    </Chrome>
  );
}

export function VariantE() {
  return (
    <Chrome>
      <Routes>
        <Route path="/" element={<BDashboard start />} />
        <Route path="/biometrics/:measure?" element={<BBiometrics start />} />
        <Route path="*" element={NotHere} />
      </Routes>
    </Chrome>
  );
}
