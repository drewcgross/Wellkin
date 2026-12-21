/* oxlint-disable -- PROTOTYPE (#242): throwaway, never merged. */
// PROTOTYPE (#242 Anatomy illustration). Throwaway: never merged.
// Run `pnpm storybook` and open Prototype/Anatomy illustration. Each story is one look
// (dark silhouette, light silhouette, outline) through the same exercises, the neutral state,
// a region map and the small size meant for routine and session summaries.
import preview from "../../../../../.storybook/preview.tsx";
import {
  AnatomyPanel,
  BACK_GROUPS,
  Figure,
  FRONT_GROUPS,
  type Look,
  type Worked,
} from "./anatomy-figure.tsx";

const EXAMPLES: { name: string; worked: Worked }[] = [
  {
    name: "Push-up",
    worked: {
      chest: "primary",
      triceps: "primary",
      shoulders: "secondary",
      abdominals: "secondary",
    },
  },
  {
    name: "Pull-up",
    worked: {
      lats: "primary",
      "upper back": "primary",
      biceps: "secondary",
      forearms: "secondary",
    },
  },
  {
    name: "Back squat",
    worked: {
      quadriceps: "primary",
      glutes: "primary",
      adductors: "secondary",
      hamstrings: "secondary",
      "lower back": "secondary",
    },
  },
  { name: "Running (no muscle information)", worked: {} },
];

const everything = (groups: typeof FRONT_GROUPS, every: number): Worked =>
  Object.fromEntries(groups.map((g, i) => [g, i % every === 0 ? "primary" : "secondary"]));

function Gallery({ look }: { look: Look }) {
  return (
    <div className="flex flex-col gap-10 p-8">
      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-lg">Exercise detail size</h2>
        <div className="grid gap-10 lg:grid-cols-2">
          {EXAMPLES.map(({ name, worked }) => (
            <div key={name} className="flex flex-col gap-2">
              <h3 className="text-text-muted text-sm font-medium">{name}</h3>
              <AnatomyPanel worked={worked} look={look} />
            </div>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-lg">Region map (alternating primary / secondary)</h2>
        <div className="flex flex-wrap gap-10">
          <AnatomyPanel
            worked={{ ...everything(FRONT_GROUPS, 2), ...everything(BACK_GROUPS, 2) }}
            look={look}
            height={360}
          />
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-lg">Summary size (64 px)</h2>
        <div className="flex flex-wrap gap-8">
          {EXAMPLES.map(({ name, worked }) => (
            <div key={name} className="flex flex-col gap-1">
              <div className="flex gap-1">
                <Figure side="front" worked={worked} look={look} height={64} />
                <Figure side="back" worked={worked} look={look} height={64} />
              </div>
              <span className="text-text-muted text-xs">{name}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const meta = preview.meta({
  title: "Prototype/Anatomy illustration",
  parameters: { layout: "fullscreen" },
});

export const DarkSilhouette = meta.story({ render: () => <Gallery look="dark" /> });
export const LightSilhouette = meta.story({ render: () => <Gallery look="light" /> });
export const Outline = meta.story({ render: () => <Gallery look="outline" /> });
