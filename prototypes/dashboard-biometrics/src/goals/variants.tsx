// PROTOTYPE, throwaway. Goals + Settings variants, all inside the winning variant-E chrome (Home/Biometrics unchanged).
import { Route, Routes } from "react-router";
import { Biometrics, Dashboard } from "../variants/B";
import { Chrome } from "../variants/D";
import { Goals1, Settings1, Toaster1 } from "./V1";
import { Goals2, Settings2, Toaster2 } from "./V2";
import { Goals3, Settings3 } from "./V3";

function Shell({ goals, settings, toaster }: { goals: React.ReactNode; settings: React.ReactNode; toaster?: React.ReactNode }) {
  return (
    <Chrome>
      <Routes>
        <Route path="/" element={<Dashboard start />} />
        <Route path="/biometrics/:measure?" element={<Biometrics start />} />
        <Route path="/goals/:id?/:action?" element={goals} />
        <Route path="/settings" element={settings} />
      </Routes>
      {toaster}
    </Chrome>
  );
}
export const VariantG1 = () => <Shell goals={<Goals1 />} settings={<Settings1 />} toaster={<Toaster1 />} />;
export const VariantG2 = () => <Shell goals={<Goals2 />} settings={<Settings2 />} toaster={<Toaster2 />} />;
export const VariantG3 = () => <Shell goals={<Goals3 />} settings={<Settings3 />} />;
