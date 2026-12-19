import type { ContentMetadata } from "@wellkin/core";
import type { ContentMessages } from "../messages.ts";

/** Metadata for the Content Studio's own content entries, beside `contentMessages`. Every parameter is described. */
export const contentMetadata: ContentMetadata<keyof ContentMessages> = {
  entries: {
    "system.content.owners.list": { presentation: "screen-reader-text" },
    "system.content.owners.entries": {
      parameters: { count: { description: "How many content entries the owner has", sample: 60 } },
    },
    "system.content.owners.live": {
      parameters: { number: { description: "The live version's number", sample: "3" } },
    },
    "system.content.owners.drafts": {
      parameters: { count: { description: "How many drafts the owner has", sample: 2 } },
    },
    "system.content.breadcrumb": { presentation: "screen-reader-text" },
    "system.content.versions.title": {
      parameters: {
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.versions.liveNumber": {
      parameters: { number: { description: "The live version's number", sample: "5" } },
    },
    "system.content.versions.list": { presentation: "screen-reader-text" },
    "system.content.versions.versionNumber": {
      parameters: { number: { description: "The version's number", sample: "7" } },
    },
    "system.content.versions.actions": {
      presentation: "screen-reader-text",
      parameters: { number: { description: "The version's number", sample: "7" } },
    },
    "system.content.draft.descriptionTooLong": {
      presentation: "validation-message",
      parameters: {
        max: { description: "The most characters a description may have", sample: "200" },
      },
    },
    "system.content.newDraft.title": {
      parameters: {
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.newDraft.created": {
      presentation: "notification",
      parameters: { number: { description: "The new draft's version number", sample: "7" } },
    },
    "system.content.describe.title": {
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.describe.saved": {
      presentation: "notification",
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.discard.title": {
      presentation: "dialog",
      dialog: { group: "discard-draft", part: "title" },
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.discard.description": {
      presentation: "dialog",
      dialog: { group: "discard-draft", part: "description" },
    },
    // Also the draft's menu item; declared as the dialog's action.
    "system.content.discard.action": {
      presentation: "dialog",
      dialog: { group: "discard-draft", part: "action" },
    },
    "system.content.discard.discarded": {
      presentation: "notification",
      parameters: { number: { description: "The discarded draft's version number", sample: "7" } },
    },
    "system.content.entries.title": {
      parameters: { number: { description: "The version's number", sample: "7" } },
    },
    "system.content.entries.list": { presentation: "screen-reader-text" },
    "system.content.entries.shown": {
      parameters: {
        count: { description: "How many content entries the search and filters show", sample: 12 },
      },
    },
    "system.content.editor.newTab": { presentation: "screen-reader-text" },
    "system.content.editor.liveWording": {
      parameters: { number: { description: "The live version's number", sample: "5" } },
    },
    "system.content.publish.title": {
      parameters: {
        number: { description: "The draft's version number", sample: "7" },
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.publish.check": {
      parameters: {
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.publish.version": {
      parameters: { number: { description: "The version's number", sample: "7" } },
    },
    "system.content.publish.liveVersion": {
      parameters: { number: { description: "The live version's number", sample: "5" } },
    },
    "system.content.publish.loading": { presentation: "screen-reader-text" },
    "system.content.publish.published": {
      presentation: "notification",
      parameters: {
        number: { description: "The published version's number", sample: "7" },
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.entries.viewOnly": {
      parameters: { number: { description: "The published version's number", sample: "5" } },
    },
    "system.content.makeLive.check": {
      parameters: {
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.makeLive.title": {
      parameters: {
        number: { description: "The past version's number", sample: "4" },
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.makeLive.done": {
      presentation: "notification",
      parameters: {
        number: { description: "The version made live", sample: "4" },
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.preview.banner": { presentation: "screen-reader-text" },
    "system.content.preview.title": {
      parameters: { number: { description: "The previewed version's number", sample: "7" } },
    },
    "system.content.preview.loading": { presentation: "screen-reader-text" },
    "system.content.editor.sample": {
      parameters: {
        sample: { description: "The value previews give the parameter", sample: "7" },
      },
    },
    "system.content.runtime": {
      parameters: {
        description: {
          description:
            "Where a key the application builds at runtime shows, as its owner explains it",
          sample: "A measurement's name, by its id",
        },
      },
    },
    "system.content.presentation.pageText": {
      runtime: { description: "A presentation type: text on a page" },
    },
    "system.content.presentation.notification": {
      runtime: { description: "A presentation type: a notification" },
    },
    "system.content.presentation.dialog": {
      runtime: { description: "A presentation type: a confirm dialog" },
    },
    "system.content.presentation.validationMessage": {
      runtime: { description: "A presentation type: a field's validation message" },
    },
    "system.content.presentation.screenReaderText": {
      runtime: { description: "A presentation type: text only screen readers announce" },
    },
    "system.content.entries.keyGroup": { presentation: "screen-reader-text" },
    "system.content.entries.presentation": { presentation: "screen-reader-text" },
    "system.content.editor.wording": {
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.editor.saved": {
      presentation: "notification",
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.editor.removed": { presentation: "notification" },
    "system.content.editor.empty": { presentation: "validation-message" },
    "system.content.editor.invalidIcu": { presentation: "validation-message" },
    "system.content.editor.unknownParameter": {
      presentation: "validation-message",
      parameters: {
        parameters: {
          description: "The parameters the wording uses that the entry is never given, in braces",
          sample: "{place}",
        },
      },
    },
    "system.content.editor.dropped": {
      presentation: "validation-message",
      parameters: {
        parameters: {
          description:
            "The parameters the default wording uses that the wording leaves out, in braces",
          sample: "{count}",
        },
      },
    },
    "system.content.dock.close": { presentation: "screen-reader-text" },
    "system.content.dock.back": { presentation: "screen-reader-text" },
    "system.content.dock.owner": {
      parameters: {
        owner: { description: "The content owner's display name", sample: "Biometrics" },
      },
    },
    "system.content.dock.draftOption": {
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.dock.draftOptionDescribed": {
      parameters: {
        number: { description: "The draft's version number", sample: "7" },
        description: { description: "The draft's description", sample: "Friendlier headings" },
      },
    },
    "system.content.dock.editing": {
      parameters: { number: { description: "The draft's version number", sample: "7" } },
    },
    "system.content.dock.loading": { presentation: "screen-reader-text" },
    "system.content.dock.unsavedTitle": {
      presentation: "dialog",
      dialog: { group: "discard-unsaved-edit", part: "title" },
    },
    "system.content.dock.unsavedDescription": {
      presentation: "dialog",
      dialog: { group: "discard-unsaved-edit", part: "description" },
    },
    "system.content.dock.discard": {
      presentation: "dialog",
      dialog: { group: "discard-unsaved-edit", part: "action" },
    },
    "system.content.dock.keepEditing": {
      presentation: "dialog",
      dialog: { group: "discard-unsaved-edit", part: "action" },
    },
    "system.content.versionState.draft": { runtime: { description: "A version's state: a draft" } },
    "system.content.versionState.live": { runtime: { description: "A version's state: live" } },
    "system.content.versionState.past": {
      runtime: { description: "A version's state: published before, not live now" },
    },
  },
};
