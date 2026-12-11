// PROTOTYPE, throwaway. Three variants of the whole v1 site on the same routes, switched by ?variant=.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useSearchParams } from "react-router";
import { DevToolbar } from "./DevToolbar";
import "./index.css";
import { PrototypeSwitcher } from "./PrototypeSwitcher";
import { VariantA } from "./variants/A";
import { VariantB } from "./variants/B";
import { VariantC } from "./variants/C";
import { VariantD, VariantE } from "./variants/D";

const VARIANTS = [
  { key: "A", name: "Sidebar workspace", C: VariantA },
  { key: "B", name: "Master-detail", C: VariantB },
  { key: "C", name: "Log-first", C: VariantC },
  { key: "D", name: "C rail + B top bar, C pages", C: VariantD },
  { key: "E", name: "C rail + B top bar, B pages", C: VariantE },
];

function App() {
  const [sp] = useSearchParams();
  const v = VARIANTS.find((x) => x.key === sp.get("variant")) ?? VARIANTS[0];
  return (
    <>
      <v.C />
      <DevToolbar />
      {import.meta.env.DEV && <PrototypeSwitcher variants={VARIANTS} current={v.key} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
