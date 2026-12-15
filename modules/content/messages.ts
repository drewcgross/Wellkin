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
} as const;

export type ContentMessages = typeof contentMessages;
