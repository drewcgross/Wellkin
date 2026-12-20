// UI_COMPOSITION.md section 4, Actions, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { ActionMenu, Button, ButtonLink, ModuleHeader, SettingsCard } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import {
  contentStudioHandlers,
  VERSIONS_PATH,
  weightHandlers,
} from "./4-information-hierarchy.fixtures.ts";
import { BIOMETRICS_TABS } from "./biometrics.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const WEIGHT_PATH = "/biometrics/measurements/weight";

const meta = preview.meta({
  title: "Guide/4 Information hierarchy and layout/Actions",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: WEIGHT_PATH },
  beforeEach: ({ msw }) => {
    msw.use(...weightHandlers(), ...frameHandlers());
  },
});

/** An element's computed background colour, to tell a primary action from the rest. */
const background = (element: HTMLElement) => getComputedStyle(element).backgroundColor;

/**
 * Weight's readings: Record reading, the view's one primary action, beside the measurement's
 * heading; the module's Record stays secondary; each reading's actions sit on its own row.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole(
      "region",
      { name: "Weight" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    const own = within(detail).getByRole("link", { name: "Record reading" });
    await expect(background(canvas.getByRole("link", { name: "Record" }))).not.toBe(
      background(own),
    );
    await expect(
      await within(detail).findAllByRole("button", { name: /^Actions for/ }),
    ).toHaveLength(4);
  },
});

/**
 * A draft's ⋯ menu in the Content Studio, open: its ordinary actions first, then Discard, set apart
 * below a rule in the error colour.
 */
export const CorrectDestructiveInMenu = meta.story({
  args: { path: VERSIONS_PATH },
  beforeEach: ({ msw }) => {
    msw.use(...contentStudioHandlers());
  },
  play: async ({ canvas }) => {
    const actions = await canvas.findByRole(
      "button",
      { name: "Actions for version 3" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.click(actions);
    const menu = await canvas.findByRole("menu");
    const roles = [...menu.children].map((child) => child.getAttribute("role"));
    // Discard comes last, alone below the rule.
    await expect(roles.slice(-2)).toEqual(["separator", "menuitem"]);
    await expect(roles.filter((role) => role === "separator")).toHaveLength(1);
    await expect(menu.lastElementChild).toHaveTextContent("Discard");
  },
});

const READINGS = [
  { when: "Feb 27", note: "", value: "81.6 kg" },
  { when: "Feb 20", note: "After a week away", value: "82.2 kg" },
  { when: "Feb 8", note: "", value: "82.9 kg" },
  { when: "Jan 9", note: "", value: "83.4 kg" },
];

/** The ⋯ menu a reading's row has in the app. */
const readingMenu = (value: string, when: string) => (
  <ActionMenu
    label={{ key: "modules.biometrics.readingsTable.actions", values: { value, when } }}
    items={[
      { label: { key: "modules.biometrics.readingsTable.correct" }, onSelect: () => {} },
      { label: { key: "modules.biometrics.readingsTable.remove" }, onSelect: () => {} },
    ]}
  />
);

interface WeightProps {
  /** The module's own action, beside its name. */
  moduleAction: ReactNode;
  /** Beside the measurement's heading. */
  detailAction: ReactNode;
  /** Above the readings, acting on the one chosen. */
  toolbar?: ReactNode;
  /** At the end of each reading's row. */
  rowAction?: (value: string, when: string) => ReactNode;
  /** Each row has a radio to choose it, for the toolbar. */
  choosable?: boolean;
}

/** Weight's readings in Biometrics, drawn from core components, with its actions placed as given. */
function Weight({
  moduleAction,
  detailAction,
  toolbar,
  rowAction,
  choosable = false,
}: WeightProps) {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={{ key: "modules.biometrics.name" }}
        tabs={BIOMETRICS_TABS}
        action={moduleAction}
      />
      <section aria-labelledby="weight" className="flex max-w-4xl flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="weight" className="text-3xl">
              Weight
            </h2>
            <p className="text-text-muted">Your body weight.</p>
          </div>
          {detailAction}
        </div>
        <h3 className="text-xl">Readings</h3>
        {toolbar}
        <SettingsCard>
          <table aria-label="Readings" className="w-full">
            <tbody className="divide-border divide-y">
              {READINGS.map(({ when, note, value }) => (
                <tr key={when}>
                  {choosable && (
                    <td className="w-11 ps-4">
                      <input
                        type="radio"
                        name="reading"
                        aria-label={`${value} on ${when}`}
                        defaultChecked={when === "Feb 20"}
                        className="accent-primary size-5"
                      />
                    </td>
                  )}
                  <td className="px-4 py-3">{when}</td>
                  <td className="text-text-muted py-3 text-sm">{note}</td>
                  <td className="py-3 pe-4 text-right font-semibold">{value}</td>
                  {rowAction && <td className="w-11 pe-2 text-right">{rowAction(value, when)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </SettingsCard>
      </section>
    </div>
  );
}

const recordReading = (variant: "primary" | "secondary") => (
  <ButtonLink to={WEIGHT_PATH} variant={variant}>
    <Plus aria-hidden className="size-5" />
    Record reading
  </ButtonLink>
);

const record = (variant: "primary" | "secondary") => (
  <ButtonLink to={WEIGHT_PATH} variant={variant}>
    <Plus aria-hidden className="size-5" />
    Record
  </ButtonLink>
);

/**
 * Avoid: more than one primary action in one context. The module's Record takes the primary
 * emphasis too, so Record and Record reading compete and neither reads as what Ada came to do.
 */
export const AvoidTwoPrimaryActions = meta.story({
  args: {
    page: (
      <Weight
        moduleAction={record("primary")}
        detailAction={recordReading("primary")}
        rowAction={readingMenu}
      />
    ),
  },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Weight" });
    await expect(background(canvas.getByRole("link", { name: "Record" }))).toBe(
      background(within(detail).getByRole("link", { name: "Record reading" })),
    );
  },
});

/**
 * Avoid: actions in a distant toolbar. Correct and Remove sit above the readings and act on the
 * one chosen below, so Ada matches each action back to its reading instead of finding it there.
 */
export const AvoidActionsInADistantToolbar = meta.story({
  args: {
    page: (
      <Weight
        moduleAction={record("secondary")}
        detailAction={recordReading("primary")}
        choosable
        toolbar={
          <div role="toolbar" aria-label="Reading actions" className="flex gap-2">
            <Button variant="secondary">Correct</Button>
            <Button variant="secondary">Remove</Button>
          </div>
        }
      />
    ),
  },
  play: async ({ canvas }) => {
    const toolbar = await canvas.findByRole("toolbar", { name: "Reading actions" });
    await expect(within(toolbar).getAllByRole("button")).toHaveLength(2);
    // No reading carries its own actions.
    const readings = canvas.getByRole("table", { name: "Readings" });
    await expect(within(readings).queryAllByRole("button")).toHaveLength(0);
    await expect(within(readings).getByRole("radio", { name: "82.2 kg on Feb 20" })).toBeChecked();
  },
});

/**
 * Avoid: a destructive action as the primary action. Remove readings takes Record reading's place
 * and emphasis beside the heading, where Ada expects the action she came to do.
 */
export const AvoidDestructiveAsPrimary = meta.story({
  args: {
    page: (
      <Weight
        moduleAction={record("secondary")}
        detailAction={<Button>Remove readings</Button>}
        rowAction={readingMenu}
      />
    ),
  },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Weight" });
    const remove = within(detail).getByRole("button", { name: "Remove readings" });
    await expect(background(remove)).not.toBe(
      background(canvas.getByRole("link", { name: "Record" })),
    );
    await expect(within(detail).queryByRole("link", { name: "Record reading" })).toBeNull();
  },
});
