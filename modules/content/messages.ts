// Public entrypoint (@wellkin/content/messages): the module's UI text, shared by its server and
// web manifests. English is the source of truth and, through `as const`, the key type. Its
// wording follows ADMIN_COPY_VOICE.md.
export const contentMessages = {
  "system.content.name": "Content management",
  "system.content.studio": "Content Studio",
  "system.content.owners.description": "Manage application text by content owner.",
  "system.content.owners.list": "Content owners",
  "system.content.owners.entries":
    "{count, plural, one {# content entry} other {# content entries}}",
  "system.content.owners.live": "Live version: {number}",
  "system.content.owners.noLive": "Live version: none",
  "system.content.owners.drafts": "{count, plural, =0 {No drafts} one {# draft} other {# drafts}}",
  "system.content.breadcrumb": "Breadcrumb",
  "system.content.versions.title": "{owner} versions",
  "system.content.versions.liveHeading": "Live version",
  "system.content.versions.noLive": "No live version. Every content entry has its default wording.",
  "system.content.versions.list": "Versions",
  "system.content.versions.number": "Version",
  "system.content.versions.description": "Description",
  "system.content.versions.state": "State",
  "system.content.versions.versionNumber": "v{number}",
  "system.content.versions.noDescription": "No description",
  "system.content.versions.empty":
    "No versions yet. Create a draft to customize this owner's wording.",
  "system.content.versions.actions": "Actions for version {number}",
  "system.content.versions.showEarlier": "Show earlier versions",
  "system.content.versions.loadFailed": "Couldn't load earlier versions.",
  "system.content.versionState.draft": "Draft",
  "system.content.versionState.live": "Live",
  "system.content.versionState.past": "Past version",
  "system.content.draft.descriptionLabel": "Description (optional)",
  "system.content.draft.descriptionHint":
    "What the draft is for, such as Simpler recording labels.",
  "system.content.draft.descriptionTooLong": "Use {max} characters or fewer.",
  "system.content.newDraft.action": "New draft",
  "system.content.newDraft.title": "New draft for {owner}",
  "system.content.newDraft.description":
    "A new draft starts from the live version's customizations. With no live version, every content entry has its default wording.",
  "system.content.newDraft.create": "Create draft",
  "system.content.newDraft.created": "Version {number} created as a draft",
  "system.content.describe.action": "Edit description",
  "system.content.describe.title": "Edit the description of version {number}",
  "system.content.describe.save": "Save description",
  "system.content.describe.saved": "Description of version {number} saved",
  "system.content.discard.title": "Discard version {number}?",
  "system.content.discard.description":
    "The draft and its customizations are removed. Its number won't be used again.",
  "system.content.discard.action": "Discard draft",
  "system.content.discard.discarded": "Version {number} discarded",
  "system.content.publish.action": "Publish",
  "system.content.publish.title": "Publish version {number} for {owner}",
  "system.content.publish.description":
    "Its wording replaces the live version's for every user, all at once, from their next load. A published version can't be changed.",
  "system.content.publish.changes":
    "{count, plural, =0 {No content entries changed} one {# content entry changed} other {# content entries changed}}",
  "system.content.publish.noChanges":
    "This draft's wording matches the live version. Publishing it still makes it the live version.",
  "system.content.publish.liveWording": "Live",
  "system.content.publish.draftWording": "Version {number}",
  "system.content.publish.loading": "Loading the changes",
  "system.content.publish.loadFailed": "Couldn't load the changes.",
  "system.content.publish.published": "Version {number} is live for {owner}",
  "system.content.makeLive.action": "Make live",
  "system.content.makeLive.title": "Make version {number} live for {owner}",
  "system.content.makeLive.description":
    "Its wording replaces the live version's for every user, all at once, from their next load. Content entries it doesn't customize show today's default wording.",
  "system.content.makeLive.noChanges":
    "This version's wording matches the live version. Making it live still makes it the live version.",
  "system.content.makeLive.done": "Version {number} is live for {owner}",
  "system.content.entries.title": "Version {number}",
  "system.content.entries.viewOnly":
    "Version {number} is view-only, as it has been published. To change its wording, create a draft.",
  "system.content.entries.view": "Content entry",
  "system.content.entries.search": "Search by wording or key",
  "system.content.entries.keyGroup": "Key group",
  "system.content.entries.allKeyGroups": "All key groups",
  "system.content.entries.presentation": "Presentation type",
  "system.content.entries.allPresentations": "All presentation types",
  "system.content.entries.customizedOnly": "Customized only",
  "system.content.entries.list": "Content entries",
  "system.content.entries.content": "Content",
  "system.content.entries.status": "Type and status",
  "system.content.entries.shown":
    "{count, plural, one {# content entry shown} other {# content entries shown}}",
  "system.content.entries.noMatch": "No content entries match. Change the search or filters.",
  "system.content.entries.customized": "Customized",
  "system.content.entries.default": "Default wording",
  "system.content.entries.invalid": "Invalid",
  "system.content.unused.title": "No longer used",
  "system.content.unused.description":
    "This version customizes content entries Wellkin no longer has. The customizations are kept but have no effect.",
  "system.content.runtime": "Built at runtime: {description}",
  "system.content.presentation.pageText": "Page text",
  "system.content.presentation.notification": "Notification",
  "system.content.presentation.dialog": "Dialog",
  "system.content.presentation.validationMessage": "Validation message",
  "system.content.presentation.screenReaderText": "Screen-reader text",
  "system.content.editor.title": "Edit content entry",
  "system.content.editor.where": "{owner} · {group} · {presentation}",
  "system.content.editor.defaultWording": "Default wording",
  "system.content.editor.liveWording": "Currently live (version {number})",
  "system.content.editor.wording": "Wording in version {number}",
  "system.content.editor.parameters": "Parameters",
  "system.content.editor.parametersHint":
    "Insert a parameter at the cursor. Write plurals and selects as ICU in the wording.",
  "system.content.editor.insertParameter": "Insert {parameter}",
  "system.content.editor.sample": "Sample: {sample}",
  "system.content.editor.preview": "Preview",
  "system.content.editor.previewSamples": "Shown with sample values.",
  "system.content.editor.reset": "Reset to default",
  "system.content.editor.saved": "Content entry saved to version {number}",
  "system.content.editor.removed": "Customization removed; default wording applies",
  "system.content.editor.invalid":
    "This customization no longer fits the content entry, so the default wording currently applies. Change the wording or reset it to default.",
  "system.content.editor.empty": "Enter the wording.",
  "system.content.editor.invalidIcu":
    "This wording can't be shown. Check that every brace is closed, that plural and select options are complete, and that it holds no markup.",
  "system.content.editor.unknownParameter":
    "Uses {parameters}, which this content entry is never given.",
  "system.content.editor.dropped":
    "Leaves out {parameters}, which the default wording uses. You can still save it.",
} as const;

export type ContentMessages = typeof contentMessages;
