// Owned: the Dialog stories open the dialog in play() (click "Open"); previews never run play, so
// they showed only the trigger. This renders the story's dialog already open (Opener's content).
import * as React from "react";
import { Button, Dialog, FormField } from "@wellkin/core-web";
import { demo, withDemoText } from "@ds-stories/.storybook/demo-text";

const withText = (render: () => React.ReactElement) => () =>
  withDemoText(render as any, {} as any) as any;

export const Default = withText(() => (
  <Dialog title="Change avatar" onClose={() => {}}>
    <FormField label={demo({ key: "demo.weight" })} />
    <Button variant="secondary" onClick={() => {}}>
      Cancel
    </Button>
  </Dialog>
));

// Every story opens the same dialog; they differ only in what play() does next (close, ask, cancel)
// or the viewport, so each renders the open dialog as its story's args set it.
const Unsaved = withText(() => (
  <Dialog title="Change avatar" unsaved onClose={() => {}}>
    <FormField label={demo({ key: "demo.weight" })} />
    <Button variant="secondary" onClick={() => {}}>
      Cancel
    </Button>
  </Dialog>
));
export const Closing = Default;
export const AskingBeforeClosing = Unsaved;
export const CancelDiscards = Unsaved;
export const Wide = Default;
export const Phone = Default;
