# CMS mockups

These are the pages of `../Wellkin_CMS_UI_UX_Design_Concept.pdf`, rendered as images for reference during implementation. Follow them as closely as you can, except where the decisions below differ. If they conflict, the decisions win, then `GLOSSARY.md`, then `ADMIN_COPY_VOICE.md`.

| Image | Shows |
|---|---|
| `01-overview-administration-menu.png` | The Content Studio and page editor; the Administration menu in the banner |
| `02-content-studio-owners.png` | The list of content owners |
| `03-content-studio-versions.png` | An owner's versions |
| `04-content-studio-catalogue.png` | Content entries in a version: search and filters |
| `05-edit-content-entry.png` | The shared editor: default, live and draft wording |
| `06-page-editor-dock.png` | The in-place dock |
| `07-preview-and-publish.png` | Preview mode with its banner |
| `08-show-hidden-states.png` | Showing a notification, dialog or validation message |
| `09-lifecycle-and-visual-system.png` | Version lifecycle, allowed actions, colours and type |

## Known deviations

These come from `docs/requirements/content/CMS_REQUIREMENTS.md` v0.2 and the spec issue.

- **Terms**: the mockups say "module" where they mean content owner. "Working version" is "draft". "Active" is "live". "Historical" is "past version". "Restore" is "Make live".
- **Filters (04)**: "All pages" becomes a key group filter.
- **Dock (06)**:
  - It stays open while you move between the owner's pages and closes when you move to another owner's page.
  - Other owners' text on the page is listed read-only, with "Switch to…".
- **Publish (07, 09)**:
  - A preview is not required before publishing. The asterisk in 09 no longer applies.
  - Publishing confirms against a summary (the version, the live version it replaces, how many entries change), not a list of changed entries.
- **Parameters (05)**: in scope for V1. Parameters are shown as tokens with a description and sample value.
