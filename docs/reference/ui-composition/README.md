# UI composition companion

Images that illustrate the UI composition guide, `UI_COMPOSITION.md` and `UI_COMPOSITION_BEHAVIOUR.md`, for people and for agents that read images. Each pattern with a visible outcome shows its **Correct** composition and its most likely **Avoid** item.

- **The guide text wins.** The companion illustrates the guide and adds no rules. Where an image and the text differ, follow the text and fix the image.
- **Not a mockup.** Screens aren't compared against these images, and the companion has no row in the mockup table in `docs/agents/visual-check.md`.
- **Never copy an Avoid image.** It shows what the guide rules out.

## How images are made

Every image is shot from a Storybook story under `Guide/` with `pnpm shoot --story`, which needs no Docker. Its row below gives the command, and running it again reproduces the image. Images are never edited, cropped, renamed or otherwise processed after the shot. To change an image, change its story and shoot it again.

A reshoot can differ from the committed file by a few anti-aliased pixels at rounded corners, so compare reshoots by eye, not by checksum.

Shoot at 1440 wide by default, and also at 390 wherever the narrow composition differs. `pnpm shoot` shoots both widths unless `--width` is given.

## Conventions

These keep stories, images and this index in step. Follow them for every new illustration.

### Stories

- **Title**: `Guide/<section number> <section heading>/<pattern>`.
  - The section heading is the guide's `##` heading, word for word, such as `5 Page composition patterns`.
  - The pattern is the guide's `###` heading under it, without any bracketed part, such as `Dashboard` or `Contextual interaction`. Where a section has no `###` headings (sections 3, 7 and 8), the pattern is the guide's own lead term for it, such as `Global navigation` or `Temporal comparison`.
- **Export name**, one story for each image:
  - `Correct`: the pattern done right. When a pattern needs more than one Correct image, name what each shows: `CorrectDialog`, `CorrectDrawer`.
  - `Avoid<Item>`: an Avoid item, named after the guide's wording: `AvoidCardThatOnlyLinks`.
  - `Frame<N><State>`: one frame of a change over time, numbered from 1: `Frame1Unsaved`, `Frame2Saving`, `Frame3Saved`. Prefix `Avoid` for an Avoid series: `AvoidFrame1…`.
  - Add `Narrow` only when the narrow image needs its own story, such as panes taking turns after a tap. Give that story `globals: { viewport: { value: "mobile1" } }` and shoot it with `--width 390` alone.
- **Story id**: Storybook makes it from the title and export name, in kebab case: `Guide/5 Page composition patterns/Dashboard` with `AvoidCardThatOnlyLinks` is `guide-5-page-composition-patterns-dashboard--avoid-card-that-only-links`.
- **Play function**: it leaves the screen in the state the image shows (a menu open, the save bar saving) and asserts that state through what the user sees, so the shot can't be the wrong frame.
- **Comment**: each story has a short comment saying what it shows and, for an Avoid story, which Avoid item it is and why it's ruled out.

### Where stories live

- One file per pattern, named `<section number>-<pattern in kebab case>.stories.tsx`, such as `5-dashboard.stories.tsx`. Keep each file under the repo's size limit; split a large pattern by Correct and Avoid.
- A pattern shown in the app frame, or composed of core components: `apps/web/src/guide/`. `GuideApp` in `guide.fixtures.tsx` there renders the real app frame and routes on the story clock, with your own page in place of the app's when an illustration needs one.
- A pattern drawn from a module's own components, such as measurement presentation or goal presentation: `modules/<module>/src/web/guide/`, since other packages can't import a module's components.
- Use fictional data: Ada and the seed builders, never real people. On-screen text follows `GLOSSARY.md` and `COPY_VOICE.md`, and `ADMIN_COPY_VOICE.md` on administration screens.

### Avoid stories

An Avoid story passes `pnpm check`, including Storybook's accessibility check, like any other story. If an Avoid item can't be drawn without failing a check, leave it out and list it under **Left out** in its section. Never weaken a check to fit one.

### Images

`pnpm shoot` names each image `<story id>-<width>.png`. Shoot into this folder:

```sh
pnpm shoot --story <story id> --out docs/reference/ui-composition
```

### Index

The sections below follow the guide's sections and headings in guide order. Each image has a row giving its pattern, whether it's Correct or Avoid, what it shows, the image files, and the command that shoots it. Rows for one pattern sit together, Correct first. Sections 1, 2 and 10, and rules with no visible outcome (keyboard order, focus return, addresses, motion), have no images.

## 3. App frame and navigation

None yet.

## 4. Information hierarchy and layout

None yet.

## 5. Page composition patterns

| Pattern | Shows | Image | Command |
| --- | --- | --- | --- |
| Dashboard | **Correct**: Home, a heading, then each module's card with its latest values and View all beside its title; two to a row, stacked on a narrow screen | `guide-5-page-composition-patterns-dashboard--correct-1440.png`, `guide-5-page-composition-patterns-dashboard--correct-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-dashboard--correct --out docs/reference/ui-composition` |
| Dashboard | **Avoid**: a card that only links, with no summary | `guide-5-page-composition-patterns-dashboard--avoid-card-that-only-links-1440.png`, `guide-5-page-composition-patterns-dashboard--avoid-card-that-only-links-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-dashboard--avoid-card-that-only-links --out docs/reference/ui-composition` |
| Sectioned settings | **Correct**: My account's Personal details, its pages listed beside it (above it on a narrow screen), then Your name and Your age as sections, and the account details as text in their own section | `guide-5-page-composition-patterns-sectioned-settings--correct-1440.png`, `guide-5-page-composition-patterns-sectioned-settings--correct-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-sectioned-settings--correct --out docs/reference/ui-composition` |
| Sectioned settings | **Avoid**: one long unbroken form | `guide-5-page-composition-patterns-sectioned-settings--avoid-one-long-unbroken-form-1440.png`, `guide-5-page-composition-patterns-sectioned-settings--avoid-one-long-unbroken-form-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-sectioned-settings--avoid-one-long-unbroken-form --out docs/reference/ui-composition` |
| List and detail | **Correct**: Biometrics Measurements, each measurement listed with its latest value, and Weight's detail beside the list, named by its heading | `guide-5-page-composition-patterns-list-and-detail--correct-1440.png` | `pnpm shoot --story guide-5-page-composition-patterns-list-and-detail--correct --width 1440 --out docs/reference/ui-composition` |
| List and detail | **Correct**, narrow: list and detail take turns; Weight's detail alone, named by its heading, with the way back to the list above | `guide-5-page-composition-patterns-list-and-detail--correct-narrow-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-list-and-detail--correct-narrow --width 390 --out docs/reference/ui-composition` |
| List and detail | **Avoid**: a detail that doesn't say which item it shows | `guide-5-page-composition-patterns-list-and-detail--avoid-detail-that-does-not-say-which-item-1440.png`, `guide-5-page-composition-patterns-list-and-detail--avoid-detail-that-does-not-say-which-item-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-list-and-detail--avoid-detail-that-does-not-say-which-item --out docs/reference/ui-composition` |
| Focused task | **Correct**: New goal, part filled in: a way back, the task's heading, the fields in order, then Set goal with Cancel; the navigation recedes, and on a narrow screen the rail gives the task its width | `guide-5-page-composition-patterns-focused-task--correct-1440.png`, `guide-5-page-composition-patterns-focused-task--correct-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-focused-task--correct --out docs/reference/ui-composition` |
| Focused task | **Avoid**: navigation or information competing with the task | `guide-5-page-composition-patterns-focused-task--avoid-navigation-competing-with-the-task-1440.png`, `guide-5-page-composition-patterns-focused-task--avoid-navigation-competing-with-the-task-390.png` | `pnpm shoot --story guide-5-page-composition-patterns-focused-task--avoid-navigation-competing-with-the-task --out docs/reference/ui-composition` |

## 6. Interaction patterns

| Pattern | Shows | Image | Command |
| --- | --- | --- | --- |
| Choosing an edit interaction | **Correct**: small: correcting one reading's value stays inline on the measurement's page | `guide-6-interaction-patterns-choosing-an-edit-interaction--correct-inline-1440.png`, `guide-6-interaction-patterns-choosing-an-edit-interaction--correct-inline-390.png` | `pnpm shoot --story guide-6-interaction-patterns-choosing-an-edit-interaction--correct-inline --out docs/reference/ui-composition` |
| Choosing an edit interaction | **Correct**: short and self-contained: changing the avatar takes a dialog over Personal details | `guide-6-interaction-patterns-choosing-an-edit-interaction--correct-dialog-1440.png`, `guide-6-interaction-patterns-choosing-an-edit-interaction--correct-dialog-390.png` | `pnpm shoot --story guide-6-interaction-patterns-choosing-an-edit-interaction--correct-dialog --out docs/reference/ui-composition` |
| Choosing an edit interaction | **Correct**: larger and a destination of its own: a new goal takes its own page | `guide-6-interaction-patterns-choosing-an-edit-interaction--correct-page-1440.png`, `guide-6-interaction-patterns-choosing-an-edit-interaction--correct-page-390.png` | `pnpm shoot --story guide-6-interaction-patterns-choosing-an-edit-interaction--correct-page --out docs/reference/ui-composition` |
| Inline editing | **Correct**: one reading in edit, its fields in place with Save and Cancel beside them; the other readings as they were | `guide-6-interaction-patterns-inline-editing--correct-1440.png`, `guide-6-interaction-patterns-inline-editing--correct-390.png` | `pnpm shoot --story guide-6-interaction-patterns-inline-editing--correct --out docs/reference/ui-composition` |
| Inline editing | **Avoid**: several items in edit at once | `guide-6-interaction-patterns-inline-editing--avoid-several-items-in-edit-1440.png`, `guide-6-interaction-patterns-inline-editing--avoid-several-items-in-edit-390.png` | `pnpm shoot --story guide-6-interaction-patterns-inline-editing--avoid-several-items-in-edit --out docs/reference/ui-composition` |
| Contextual interaction | **Correct**: modal dialog: closing a goal, a brief choice over the goal; the full width on a narrow screen | `guide-6-interaction-patterns-contextual-interaction--correct-dialog-1440.png`, `guide-6-interaction-patterns-contextual-interaction--correct-dialog-390.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--correct-dialog --out docs/reference/ui-composition` |
| Contextual interaction | **Correct**: modal drawer: a new recording in a sheet beside the Weight page still in view; the whole screen on a narrow one | `guide-6-interaction-patterns-contextual-interaction--correct-drawer-1440.png`, `guide-6-interaction-patterns-contextual-interaction--correct-drawer-390.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--correct-drawer --out docs/reference/ui-composition` |
| Contextual interaction | **Correct**: contextual panel: the page editor beside Home, editing Home's greeting, with Home still usable | `guide-6-interaction-patterns-contextual-interaction--correct-panel-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--correct-panel --width 1440 --out docs/reference/ui-composition` |
| Contextual interaction | **Avoid**: a dialog that only says something a message on the page could say | `guide-6-interaction-patterns-contextual-interaction--avoid-dialog-that-only-says-something-1440.png`, `guide-6-interaction-patterns-contextual-interaction--avoid-dialog-that-only-says-something-390.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--avoid-dialog-that-only-says-something --out docs/reference/ui-composition` |
| Contextual interaction | **Avoid**: a modal opening another modal: a dialog opened from a recording sheet, over it | `guide-6-interaction-patterns-contextual-interaction--avoid-modal-opening-another-modal-1440.png`, `guide-6-interaction-patterns-contextual-interaction--avoid-modal-opening-another-modal-390.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--avoid-modal-opening-another-modal --out docs/reference/ui-composition` |
| Contextual interaction | **Avoid**: closing on a stray click while it holds unsaved input, frame 1: new wording typed in the page editor, not saved | `guide-6-interaction-patterns-contextual-interaction--avoid-frame-1-unsaved-input-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--avoid-frame-1-unsaved-input --width 1440 --out docs/reference/ui-composition` |
| Contextual interaction | **Avoid**: closing on a stray click while it holds unsaved input, frame 2: a click on the banner closed the panel without asking, and the wording is gone | `guide-6-interaction-patterns-contextual-interaction--avoid-frame-2-closed-by-a-stray-click-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-contextual-interaction--avoid-frame-2-closed-by-a-stray-click --width 1440 --out docs/reference/ui-composition` |

The contextual panel images are wide only: on a narrow screen the panel sits along the bottom at a share of the screen's height, so `pnpm shoot` can't settle the page height around it.

## 7. Application states and feedback

None yet.

## 8. Wellkin-specific patterns

None yet.

## 9. Responsive design and accessibility

None yet.
