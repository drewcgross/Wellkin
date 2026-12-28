// Owned: every Sheet story opens the sheet in play() (click "Open"); previews never run play, so
// they showed only the trigger. This renders the story's Opener with the sheet already open, as
// each story's args set it (Sheet is open while rendered).
import * as React from "react";
import { Button, FormField, Sheet } from "@wellkin/core-web";
import { demo, withDemoText } from "@ds-stories/.storybook/demo-text";

const withText = (render: () => React.ReactElement) => () =>
  withDemoText(render as any, {} as any) as any;

const opened = (
  props: {
    description?: string;
    unsaved?: boolean;
    placement?: "side" | "bottom";
    fullScreenBelow?: 640 | 1280;
    footer?: boolean;
    rows?: number;
  } = {},
) =>
  withText(() => (
    <>
      <Button>Open</Button>
      <Sheet
        title="New recording"
        description={props.description}
        unsaved={props.unsaved}
        {...((props.placement === "bottom"
          ? { placement: "bottom" }
          : { fullScreenBelow: props.fullScreenBelow }) as any)}
        footer={props.footer && <Button>Done</Button>}
        onClose={() => {}}
      >
        {props.rows ? (
          <>
            <div className="bg-surface border-border sticky top-0 border-b py-3">
              <FormField label={demo({ key: "demo.weight" })} />
            </div>
            <ul>
              {Array.from({ length: props.rows }, (_, row) => (
                <li key={row} className="flex min-h-12 items-center">
                  Reading {row + 1}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <FormField label={demo({ key: "demo.weight" })} />
        )}
      </Sheet>
    </>
  ));

export const Default = opened();
export const Described = opened({ description: "Record whichever measurements you have today." });
export const Closing = Default;
export const AskingBeforeClosing = opened({ unsaved: true });
export const Phone = Default;
export const Wide = Default;
export const FullScreenOnTablet = opened({ fullScreenBelow: 1280, footer: true, rows: 30 });
export const BottomOnPhone = opened({ placement: "bottom", footer: true, rows: 30 });
export const BottomShort = opened({ placement: "bottom", footer: true });
export const FooterOnPhone = opened({ footer: true });
export const CloseRingClear = opened({ rows: 30 });
