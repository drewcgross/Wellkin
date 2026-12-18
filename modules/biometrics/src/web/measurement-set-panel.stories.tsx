import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { Button, TextProvider } from "@wellkin/core/web";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import {
  MeasurementSetEmpty,
  MeasurementSetList,
  MeasurementSetPanel,
  MeasurementSetRow,
} from "./measurement-set-panel.tsx";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

interface PanelProps {
  sets: readonly {
    name: string;
    description?: string;
    members: readonly { id: string; name: string }[];
  }[];
  busy?: boolean;
  onMove: (index: number, by: -1 | 1) => void;
  onEdit: (name: string) => void;
  onDelete: (name: string) => void;
}

/** A panel of check-ins as the Check-ins & tracking groups tab lays it out, with stand-in copy. */
function Panel({ sets, busy = false, onMove, onEdit, onDelete }: PanelProps) {
  return (
    <TextProvider render={renderText}>
      <div style={{ width: 480 }}>
        <MeasurementSetPanel
          title="Check-ins"
          purpose="What I record together"
          create={<Button variant="secondary">New check-in</Button>}
          intro="A check-in is a set of measurements you record together."
        >
          {sets.length === 0 ? (
            <MeasurementSetEmpty>No check-ins yet.</MeasurementSetEmpty>
          ) : (
            <MeasurementSetList>
              {sets.map((set, index) => (
                <MeasurementSetRow
                  key={set.name}
                  kind="checkIn"
                  name={set.name}
                  description={set.description ?? null}
                  members={set.members}
                  renderPrimaryAction={(nameId) => <Button aria-describedby={nameId}>Start</Button>}
                  order={{ index, count: sets.length, onMove, busy }}
                  onEdit={() => onEdit(set.name)}
                  onDelete={() => onDelete(set.name)}
                />
              ))}
            </MeasurementSetList>
          )}
        </MeasurementSetPanel>
      </div>
    </TextProvider>
  );
}

const meta = preview.meta({
  title: "Biometrics/Measurement set panel",
  component: Panel,
  args: {
    sets: [
      {
        name: "Daily",
        members: [
          { id: "weight", name: "Weight" },
          { id: "resting-heart-rate", name: "Resting heart rate" },
        ],
      },
      { name: "Weekly", members: [{ id: "waist", name: "Waist" }] },
    ],
    onMove: fn(),
    onEdit: fn(),
    onDelete: fn(),
  },
});

const menuItemsOf = async (name: string) => {
  await userEvent.click(screen.getByRole("button", { name: `Actions for ${name}` }));
  const menu = await screen.findByRole("menu");
  const items = within(menu)
    .getAllByRole("menuitem")
    .map((item) => item.textContent);
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  return items;
};

// Each set: its name, its measurements as a list, then its main action. The ⋯ menu offers moves only
// where there is somewhere to move to.
export const Default = meta.story({
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("heading", { level: 2, name: "Check-ins" })).toBeVisible();
    const daily = canvas.getByRole("list", { name: "Measurements in Daily" });
    await expect(
      within(daily)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Weight", "Resting heart rate"]);
    // Compact: the measurements sit side by side as tags, not a row each.
    const [weight, heartRate] = within(daily).getAllByRole("listitem");
    await expect(weight?.getBoundingClientRect().top).toBe(heartRate?.getBoundingClientRect().top);
    await expect(canvas.getAllByRole("button", { name: "Start" })).toHaveLength(2);

    await expect(await menuItemsOf("Daily")).toEqual(["Edit", "Move down", "Delete"]);
    await expect(await menuItemsOf("Weekly")).toEqual(["Edit", "Move up", "Delete"]);

    await userEvent.click(canvas.getByRole("button", { name: "Actions for Weekly" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Move up" }));
    await expect(args.onMove).toHaveBeenCalledWith(1, -1);

    await userEvent.click(canvas.getByRole("button", { name: "Actions for Daily" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    await expect(args.onEdit).toHaveBeenCalledWith("Daily");
  },
});

// Delete asks first; confirming deletes, cancelling returns focus to the ⋯ button.
export const Delete = meta.story({
  play: async ({ canvas, args }) => {
    const actions = canvas.getByRole("button", { name: "Actions for Weekly" });
    await userEvent.click(actions);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await screen.findByRole("alertdialog", { name: "Delete Weekly?" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(actions).toHaveFocus());
    await expect(args.onDelete).not.toHaveBeenCalled();

    await userEvent.click(actions);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete Weekly?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await expect(args.onDelete).toHaveBeenCalledWith("Weekly");
  },
});

// While a change to the list is saving, nothing moves.
export const Busy = meta.story({
  args: { busy: true },
  play: async () => {
    await expect(await menuItemsOf("Daily")).toEqual(["Edit", "Delete"]);
  },
});

// A set without measurements says so in place of its list.
export const NoMembers = meta.story({
  args: { sets: [{ name: "Recovery", members: [] }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No measurements yet")).toBeVisible();
    await expect(canvas.queryByRole("list", { name: "Measurements in Recovery" })).toBeNull();
  },
});

// A set's description sits above its list of measurements; both show.
export const Described = meta.story({
  args: {
    sets: [
      {
        name: "Daily",
        description: "Everyday measurements",
        members: [{ id: "weight", name: "Weight" }],
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Everyday measurements")).toBeVisible();
    const daily = canvas.getByRole("list", { name: "Measurements in Daily" });
    await expect(
      within(daily)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Weight"]);
  },
});

// A panel without sets.
export const Empty = meta.story({
  args: { sets: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No check-ins yet.")).toBeVisible();
    await expect(canvas.queryByRole("listitem")).toBeNull();
  },
});
