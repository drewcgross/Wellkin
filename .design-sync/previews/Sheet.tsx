// Owned: every Sheet story opens the sheet in play() (click "Open"); previews never run play, so
// they showed only the trigger. This renders the story's Opener with the sheet already open, as
// each story's args set it (Sheet is open while rendered).
import * as React from "react";
import { Button, FormField, Sheet } from "@wellkin/core-web";
import { demo, withDemoText } from "@ds-stories/.storybook/demo-text";

const withText = (render: () => React.ReactElement) => () =>
  withDemoText(render as any, {} as any) as any;

const opened = (props: { description?: string; unsaved?: boolean } = {}) =>
  withText(() => (
    <>
      <Button>Open</Button>
      <Sheet
        title="New recording"
        description={props.description}
        unsaved={props.unsaved}
        onClose={() => {}}
      >
        <FormField label={demo({ key: "demo.weight" })} />
      </Sheet>
    </>
  ));

export const Default = opened();
export const Described = opened({ description: "Record whichever measurements you have today." });
export const Closing = Default;
export const AskingBeforeClosing = opened({ unsaved: true });
export const Phone = Default;
export const Wide = Default;
