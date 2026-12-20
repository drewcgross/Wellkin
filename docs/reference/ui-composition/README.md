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
| Search and filtering | **Correct**: Biometrics Measurements searched for "arm" in Body circumference: search and Recorded or All above the list, results updated as Ada types, the category behind Filters, which, closed, says 1 filter on | `guide-6-interaction-patterns-search-and-filtering--correct-1440.png`, `guide-6-interaction-patterns-search-and-filtering--correct-390.png` | `pnpm shoot --story guide-6-interaction-patterns-search-and-filtering--correct --out docs/reference/ui-composition` |
| Search and filtering | **Correct**, no results: nothing matches "weight" in Body circumference; the list says so, with Clear search and filters above it | `guide-6-interaction-patterns-search-and-filtering--correct-no-results-1440.png`, `guide-6-interaction-patterns-search-and-filtering--correct-no-results-390.png` | `pnpm shoot --story guide-6-interaction-patterns-search-and-filtering--correct-no-results --out docs/reference/ui-composition` |
| Search and filtering | **Avoid**: hiding that a list is filtered: the list narrowed to Body circumference behind closed Filters, with nothing saying a filter is on | `guide-6-interaction-patterns-search-and-filtering--avoid-hiding-that-the-list-is-filtered-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-search-and-filtering--avoid-hiding-that-the-list-is-filtered --width 1440 --out docs/reference/ui-composition` |
| Search and filtering | **Avoid**: a search button where results could update as the user types: "arm" typed, every measurement still listed until Search is pressed | `guide-6-interaction-patterns-search-and-filtering--avoid-search-button-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-search-and-filtering--avoid-search-button --width 1440 --out docs/reference/ui-composition` |

**Left out**

- Search and filtering: the search and filters surviving a trip to an item and back, and its Avoid item, resetting filters when the user returns, happen over time, not on one screen.
- The Search and filtering Avoid images show the app's own screen with one thing changed by the story's play, such as a line hidden or a button added, since the app can't draw them itself. Each story's comment says what it changed.

## 7. Application states and feedback

In [7-application-states-and-feedback.md](7-application-states-and-feedback.md), for the repo's file-size limit.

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
