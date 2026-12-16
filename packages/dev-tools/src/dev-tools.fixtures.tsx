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

/** The tickets `/api/dev/tickets` answers with in stories: open first, then recently closed. */
export const tickets = [
  { number: 135, title: "Finding: link the ticket being tested", state: "open" },
  { number: 134, title: "Finding: report tab tracer bullet", state: "open" },
  { number: 120, title: "Weight chart shows the goal line", state: "closed" },
];

export const appQueryClient = new QueryClient();

/** Stands in for the app; it must see the app's cache, never the toolbar's own. */
export function App() {
  return <p>{useQueryClient() === appQueryClient ? "The app" : "The app on the wrong cache"}</p>;
}
