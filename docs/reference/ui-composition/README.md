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
| Saving | **Correct**, frame 1 of 4: Preferences with Imperial chosen; the save bar says Unsaved changes beside Discard and Save | `guide-6-interaction-patterns-saving--frame-1-unsaved-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-saving--frame-1-unsaved --width 1440 --out docs/reference/ui-composition` |
| Saving | **Correct**, frame 2 of 4: Save pressed; the bar says it is saving changes until Wellkin keeps them | `guide-6-interaction-patterns-saving--frame-2-saving-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-saving--frame-2-saving --width 1440 --out docs/reference/ui-composition` |
| Saving | **Correct**, frame 3 of 4: the bar confirms Preferences saved, until the form next changes | `guide-6-interaction-patterns-saving--frame-3-saved-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-saving--frame-3-saved --width 1440 --out docs/reference/ui-composition` |
| Saving | **Correct**, frame 4 of 4: the save failed; the bar says nothing was saved, the change stays, and Save reads Try again | `guide-6-interaction-patterns-saving--frame-4-save-failed-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-saving--frame-4-save-failed --width 1440 --out docs/reference/ui-composition` |
| Saving | **Correct**, immediate save: Biometrics Overview with Body composition chosen for the cards; Saving… shows quietly beside the choice until it is kept | `guide-6-interaction-patterns-saving--correct-immediate-save-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-saving--correct-immediate-save --width 1440 --out docs/reference/ui-composition` |
| Saving | **Avoid**: showing a change as kept before it is; the choice reads Saved while its cards are still loading | `guide-6-interaction-patterns-saving--avoid-showing-a-change-as-kept-before-it-is-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-saving--avoid-showing-a-change-as-kept-before-it-is --width 1440 --out docs/reference/ui-composition` |
| Destructive and consequential actions | **Correct**: closing a goal; the confirmation names the action and the goal, says it can't be reopened or changed, and Close goal repeats the action | `guide-6-interaction-patterns-destructive-and-consequential-actions--correct-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-destructive-and-consequential-actions--correct --width 1440 --out docs/reference/ui-composition` |
| Destructive and consequential actions | **Avoid**: a vague "Are you sure?" with OK | `guide-6-interaction-patterns-destructive-and-consequential-actions--avoid-vague-are-you-sure-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-destructive-and-consequential-actions--avoid-vague-are-you-sure --width 1440 --out docs/reference/ui-composition` |
| Unsaved changes | **Correct**: leaving Preferences with a change unsaved asks over the page, names Preferences, says what was saved stays, and offers Keep editing | `guide-6-interaction-patterns-unsaved-changes--correct-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-unsaved-changes--correct --width 1440 --out docs/reference/ui-composition` |
| Unsaved changes | **Avoid**: a warning that doesn't say what would be lost | `guide-6-interaction-patterns-unsaved-changes--avoid-warning-that-does-not-say-what-would-be-lost-1440.png` | `pnpm shoot --story guide-6-interaction-patterns-unsaved-changes--avoid-warning-that-does-not-say-what-would-be-lost --width 1440 --out docs/reference/ui-composition` |

## 7. Application states and feedback

None yet.

## 8. Wellkin-specific patterns

None yet.

## 9. Responsive design and accessibility

None yet.
