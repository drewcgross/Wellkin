// PROTOTYPE, throwaway. Three variants of the Goals + Settings pages in the E shell, switched by ?variant=1|2|3.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useSearchParams } from "react-router";
import { DevToolbar } from "./DevToolbar";
import "./index.css";
import { PrototypeSwitcher } from "./PrototypeSwitcher";
import { VariantG1, VariantG2, VariantG3 } from "./goals/variants";

// Goals + Settings prototype (Wellkin#18). The earlier A–E shell variants live on prototype/dashboard-biometrics.
const VARIANTS = [
  { key: "1", name: "Master-detail, in place", C: VariantG1 },
  { key: "2", name: "Separate pages", C: VariantG2 },
  { key: "3", name: "Board by measure", C: VariantG3 },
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
