# 9. Responsive design and accessibility

Part of the [UI composition companion](README.md).

| Pattern | Shows | Image | Command |
| --- | --- | --- | --- |
| Narrow and wide | **Correct**: a wide screen shows more side by side: Biometrics' list of measurements beside the chosen one's detail | [guide-9-responsive-design-and-accessibility-narrow-and-wide--correct-1440.png](guide-9-responsive-design-and-accessibility-narrow-and-wide--correct-1440.png) | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--correct --width 1440 --out docs/reference/ui-composition` |
| Narrow and wide | **Correct**: frame 1 of side-by-side panes taking turns on a narrow screen: the list alone, at the full width | [guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-1-list-narrow-390.png](guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-1-list-narrow-390.png) | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-1-list-narrow --width 390 --out docs/reference/ui-composition` |
| Narrow and wide | **Correct**: frame 2, after a tap on Waist: its detail alone, a way back to the list above it, its content stacked in reading order | [guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-2-detail-narrow-390.png](guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-2-detail-narrow-390.png) | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--frame-2-detail-narrow --width 390 --out docs/reference/ui-composition` |
| Narrow and wide | **Avoid**: a shrunken wide layout: the wide screen drawn whole at a quarter of its size | [guide-9-responsive-design-and-accessibility-narrow-and-wide--avoid-shrunken-wide-layout-390.png](guide-9-responsive-design-and-accessibility-narrow-and-wide--avoid-shrunken-wide-layout-390.png) | `pnpm shoot --story guide-9-responsive-design-and-accessibility-narrow-and-wide--avoid-shrunken-wide-layout --width 390 --out docs/reference/ui-composition` |

The narrow images show the app frame as it is today, with the permanent rail. They don't prescribe keeping the rail on a phone, and they are shot again when the narrow app frame changes.

**Left out**

- Touch targets, enlarged or respaced text, and Keyboard and assistive technology: these rule how a screen behaves under a finger, a zoom setting or a keyboard, which a still image doesn't show.
- The primary content and action first on a narrow screen, and a row of tabs scrolling within itself rather than the page sideways: both show in section 3's narrow Within a module image, so they have no image of their own.
- A contextual panel above or below the page on a narrow screen: `pnpm shoot` can't settle the page height around it (section 6).
