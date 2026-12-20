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

| Pattern | Shows | Image | Command |
| --- | --- | --- | --- |
| Global navigation | **Correct**: Home, then each wellness module in the rail; on a Biometrics page its entry is current, highlighted and in bold | `guide-3-app-frame-and-navigation-global-navigation--correct-1440.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-global-navigation--correct --width 1440 --out docs/reference/ui-composition` |
| Global navigation | **Avoid**: the current destination marked by colour alone | `guide-3-app-frame-and-navigation-global-navigation--avoid-colour-alone-1440.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-global-navigation--avoid-colour-alone --width 1440 --out docs/reference/ui-composition` |
| User access | **Correct**: the user menu open behind Ada's avatar on a Biometrics page, her name above Personal details and Preferences | `guide-3-app-frame-and-navigation-user-access--correct-1440.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-user-access--correct --width 1440 --out docs/reference/ui-composition` |
| User access | **Avoid**: Preferences in global navigation instead of the user menu | `guide-3-app-frame-and-navigation-user-access--avoid-preferences-in-global-navigation-1440.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-user-access--avoid-preferences-in-global-navigation --width 1440 --out docs/reference/ui-composition` |
| Administration | **Correct**: an administrator's Administration menu open beside the user menu; the rail is the same as every user's | `guide-3-app-frame-and-navigation-administration--correct-1440.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-administration--correct --width 1440 --out docs/reference/ui-composition` |
| Administration | **Avoid**: an administration tool, Content Studio, in global navigation | `guide-3-app-frame-and-navigation-administration--avoid-tool-in-global-navigation-1440.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-administration--avoid-tool-in-global-navigation --width 1440 --out docs/reference/ui-composition` |
| Within a module | **Correct**: Biometrics' name as the page heading, Record beside it, the tabs under it; on a narrow screen Record wraps under the name, still above the tabs | `guide-3-app-frame-and-navigation-within-a-module--correct-1440.png`, `guide-3-app-frame-and-navigation-within-a-module--correct-390.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-within-a-module--correct --out docs/reference/ui-composition` |
| Within a module | **Avoid**: the tabs above the module's name | `guide-3-app-frame-and-navigation-within-a-module--avoid-tabs-above-heading-1440.png`, `guide-3-app-frame-and-navigation-within-a-module--avoid-tabs-above-heading-390.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-within-a-module--avoid-tabs-above-heading --out docs/reference/ui-composition` |
| Narrow screens | **Correct**: a goal's page on a narrow screen: the rail still in reach, and a back link to Goals above the goal | `guide-3-app-frame-and-navigation-narrow-screens--correct-390.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-narrow-screens--correct --width 390 --out docs/reference/ui-composition` |
| Narrow screens | **Avoid**: a page below a module's top level with no visible way back | `guide-3-app-frame-and-navigation-narrow-screens--avoid-no-way-back-390.png` | `pnpm shoot --story guide-3-app-frame-and-navigation-narrow-screens--avoid-no-way-back --width 390 --out docs/reference/ui-composition` |

**Left out**

- Every view has an address, and Orientation: what they rule (back, reload, a kept search or scroll position) happens over time and in the address bar, not on one screen. The module and tab staying marked while an item shows can be seen in the Within a module and section 9 images.
- The section 3 Avoid images show the app's own screen with one thing changed by the story's play, such as an entry added to the rail, since the app can't draw them itself. Each story's comment says what it changed.

## 4. Information hierarchy and layout

Shot at 1440 only: these compositions are the same on a narrow screen apart from reflow, which section 9 shows.

| Pattern | Shows | Image | Command |
| --- | --- | --- | --- |
| Headings | **Correct**: Personal details, My account the one h1, the open page its h2, each section headed by what it holds ("Your name", "Your age", "Account details") | `guide-4-information-hierarchy-and-layout-headings--correct-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-headings--correct --width 1440 --out docs/reference/ui-composition` |
| Headings | **Avoid**: a heading that repeats the page heading ("Personal details") or a control's label ("Date of birth (optional)") | `guide-4-information-hierarchy-and-layout-headings--avoid-heading-that-repeats-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-headings--avoid-heading-that-repeats --width 1440 --out docs/reference/ui-composition` |
| Actions | **Correct**: Weight's readings, Record reading the one primary action beside the measurement's heading, the module's Record secondary, each reading's ⋯ menu on its own row | `guide-4-information-hierarchy-and-layout-actions--correct-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-actions--correct --width 1440 --out docs/reference/ui-composition` |
| Actions | **Correct**: a draft's ⋯ menu open in the Content Studio, Discard draft last, set apart below a rule | `guide-4-information-hierarchy-and-layout-actions--correct-destructive-in-menu-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-actions--correct-destructive-in-menu --width 1440 --out docs/reference/ui-composition` |
| Actions | **Avoid**: two primary actions in one context, the module's Record and Record reading | `guide-4-information-hierarchy-and-layout-actions--avoid-two-primary-actions-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-actions--avoid-two-primary-actions --width 1440 --out docs/reference/ui-composition` |
| Actions | **Avoid**: Correct and Remove in a toolbar above the readings, acting on the one chosen, rather than beside each reading | `guide-4-information-hierarchy-and-layout-actions--avoid-actions-in-a-distant-toolbar-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-actions--avoid-actions-in-a-distant-toolbar --width 1440 --out docs/reference/ui-composition` |
| Actions | **Avoid**: a destructive action, Remove readings, as the primary action where Record reading is expected | `guide-4-information-hierarchy-and-layout-actions--avoid-destructive-as-primary-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-actions--avoid-destructive-as-primary --width 1440 --out docs/reference/ui-composition` |
| Supporting information | **Correct**: Weight's readings, each value with its unit, each reading with its date, a note on the row it describes | `guide-4-information-hierarchy-and-layout-supporting-information--correct-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-supporting-information--correct --width 1440 --out docs/reference/ui-composition` |
| Supporting information | **Avoid**: bare numbers, their unit, dates and note in a separate block below | `guide-4-information-hierarchy-and-layout-supporting-information--avoid-separate-block-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-supporting-information--avoid-separate-block --width 1440 --out docs/reference/ui-composition` |
| Read-only and editable | **Correct**: Personal details, the details Ada may change as fields, the account she's known by as text below, each marked "Can't be changed" | `guide-4-information-hierarchy-and-layout-read-only-and-editable--correct-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-read-only-and-editable--correct --width 1440 --out docs/reference/ui-composition` |
| Read-only and editable | **Avoid**: the username and email in read-only fields that look editable, with no reason given | `guide-4-information-hierarchy-and-layout-read-only-and-editable--avoid-read-only-that-looks-editable-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-read-only-and-editable--avoid-read-only-that-looks-editable --width 1440 --out docs/reference/ui-composition` |
| Cards | **Correct**: Preferences, one card holding the page's form, its sections divided by headings and rules | `guide-4-information-hierarchy-and-layout-cards--correct-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-cards--correct --width 1440 --out docs/reference/ui-composition` |
| Cards | **Correct**: Biometrics Overview, each measurement a card whose whole surface opens it | `guide-4-information-hierarchy-and-layout-cards--correct-card-opens-item-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-cards--correct-card-opens-item --width 1440 --out docs/reference/ui-composition` |
| Cards | **Avoid**: a card around each field, with no heading grouping them | `guide-4-information-hierarchy-and-layout-cards--avoid-card-around-each-field-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-cards--avoid-card-around-each-field --width 1440 --out docs/reference/ui-composition` |
| Width and density | **Correct**: Personal details at a form's reading width, first and last name side by side, a short field for the date of birth | `guide-4-information-hierarchy-and-layout-width-and-density--correct-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-width-and-density--correct --width 1440 --out docs/reference/ui-composition` |
| Width and density | **Avoid**: content stretched across a wide screen, every control full width, first and last name one under the other | `guide-4-information-hierarchy-and-layout-width-and-density--avoid-content-stretched-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-width-and-density--avoid-content-stretched --width 1440 --out docs/reference/ui-composition` |
| Width and density | **Correct**, Administration: a Content Studio draft, denser, every entry one line with its key as secondary text after the wording | `guide-4-information-hierarchy-and-layout-width-and-density--correct-administration-1440.png` | `pnpm shoot --story guide-4-information-hierarchy-and-layout-width-and-density--correct-administration --width 1440 --out docs/reference/ui-composition` |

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

| Pattern | Shows | Image | Command |
| --- | --- | --- | --- |
| Narrow and wide | **Correct**: a wide screen shows more side by side: Biometrics' list of measurements beside the chosen one's detail | `guide-9-responsive-design-and-accessibility-narrow-and-wide--correct-1440.png` | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--correct --width 1440 --out docs/reference/ui-composition` |
| Narrow and wide | **Correct**: frame 1 of side-by-side panes taking turns on a narrow screen: the list alone, at the full width | `guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-1-list-narrow-390.png` | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-1-list-narrow --width 390 --out docs/reference/ui-composition` |
| Narrow and wide | **Correct**: frame 2, after a tap on Waist: its detail alone, a way back to the list above it, its content stacked in reading order | `guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-2-detail-narrow-390.png` | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-2-detail-narrow --width 390 --out docs/reference/ui-composition` |
| Narrow and wide | **Avoid**: a shrunken wide layout: the wide screen drawn whole at a quarter of its size | `guide-9-responsive-design-and-accessibility-narrow-and-wide--avoid-shrunken-wide-layout-390.png` | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--avoid-shrunken-wide-layout --width 390 --out docs/reference/ui-composition` |

**Left out**

- Touch targets, enlarged or respaced text, and Keyboard and assistive technology: these rule how a screen behaves under a finger, a zoom setting or a keyboard, which a still image doesn't show.
