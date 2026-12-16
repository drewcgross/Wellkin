import { QueryClient, useQueryClient } from "@tanstack/react-query";

export const NOVA = "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0001";
export const IKE = "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004";

/** The persona list `/api/dev/users` answers with in stories. */
export const devUsers = [
  {
    id: NOVA,
    displayName: "Nova New",
    persona: "new",
    purpose: "First run: no data anywhere, every empty state.",
    tags: ["empty"],
    unitSystem: "metric",
  },
  {
    id: IKE,
    displayName: "Ike Imperial",
    persona: "imperial-far-tz",
    purpose: "Imperial units in a timezone far from UTC.",
    tags: ["far timezone"],
    unitSystem: "imperial",
  },
];

export const appQueryClient = new QueryClient();

/** Stands in for the app; it must see the app's cache, never the toolbar's own. */
export function App() {
  return <p>{useQueryClient() === appQueryClient ? "The app" : "The app on the wrong cache"}</p>;
}
