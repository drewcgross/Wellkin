# 3. App frame and navigation

Part of the [UI composition companion](README.md).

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
