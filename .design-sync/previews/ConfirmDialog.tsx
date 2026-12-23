// Owned: every ConfirmDialog story opens the dialog in play() (click "Delete"); previews never run
// play, so they showed only the trigger. This renders the trigger with the dialog already open
// (controlled `open`), as the story's args set it.
import * as React from "react";
import { Button, ConfirmDialog } from "@wellkin/core-web";
import { demo, withDemoText } from "@ds-stories/.storybook/demo-text";

const withText = (render: () => React.ReactElement) => () =>
  withDemoText(render as any, {} as any) as any;

const open = (confirmDisabled?: boolean) =>
  withText(() => (
    <>
      <Button variant="secondary">Delete</Button>
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title={demo({ key: "demo.deleteReading.title" })}
        description={demo({ key: "demo.deleteReading.body", values: { day: "12 Mar" } })}
        confirmLabel={demo({ key: "demo.deleteReading.confirm" })}
        confirmDisabled={confirmDisabled}
        onConfirm={() => {}}
      />
    </>
  ));

export const Default = open();
export const CancelReturnsFocus = Default;
export const EscapeCancels = Default;
export const KeyboardOnly = Default;
export const Disabled = open(true);
export const TargetAndTextSize = Default;

// Controlled: opened by the caller from "Open"; the trigger row is two buttons.
export const Controlled = withText(() => (
  <>
    <Button variant="secondary">Reading actions</Button>
    <Button variant="secondary">Open</Button>
    <ConfirmDialog
      open
      onOpenChange={() => {}}
      title={demo({ key: "demo.deleteReading.title" })}
      description={demo({ key: "demo.deleteReading.body", values: { day: "12 Mar" } })}
      confirmLabel={demo({ key: "demo.deleteReading.confirm" })}
      onConfirm={() => {}}
    />
  </>
));
