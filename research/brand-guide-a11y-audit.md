# Brand guide and palette accessibility audit (issue #16)

Date checked: 2026-12-11. Parent map: #2. Feeds #17 and #19.
Inputs: `docs/reference/Wellkin_Brand_Style_Guide_v0.1.pdf` (v0.1, Nov 2026, provisional) and the prototype CSS/TSX on branch `prototype/dashboard-biometrics` (`prototypes/dashboard-biometrics/src`).
Scope: light theme only (v1 has no dark mode). This file reports findings and proposes values. It does not decide anything.

Every ratio below comes from a script using the WCAG 2.x relative-luminance formula ([WCAG 2.2 definitions: contrast ratio, relative luminance](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio)). Alpha colours (for example Tailwind `bg-mint/50`, `text-white/50`) were composited onto their real backdrop before measuring. The script is in the appendix.

Thresholds used:
- **1.4.3 Contrast (Minimum), AA.** Text needs 4.5:1. Large text needs 3:1. Large means at least 18pt (24px) regular, or 14pt (about 18.66px) bold. Inactive components and incidental text are exempt. [SC 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum)
- **1.4.11 Non-text Contrast, AA.** UI components and their states, plus graphical objects needed for understanding, need 3:1 against adjacent colours. Inactive components are exempt. Text buttons need no visible boundary. A text input's border must meet 3:1 when it is what identifies the input. Chart lines need 3:1 against their background, but not against each other. [SC 1.4.11](https://www.w3.org/TR/WCAG22/#non-text-contrast), [Understanding 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- **1.4.1 Use of Color, A.** [SC 1.4.1](https://www.w3.org/TR/WCAG22/#use-of-color)
- **2.4.7 Focus Visible (AA).** [SC 2.4.7](https://www.w3.org/TR/WCAG22/#focus-visible)
- **2.4.11 Focus Not Obscured (Minimum), AA.** [SC 2.4.11](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)
- **2.4.13 Focus Appearance, AAA.** The indicator area must be at least a 2 CSS px perimeter. Those pixels need 3:1 contrast between the focused and unfocused states. [SC 2.4.13](https://www.w3.org/TR/WCAG22/#focus-appearance), [Understanding 2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)
- **1.4.12 Text Spacing, AA.** Content must survive these user overrides: line-height 1.5, paragraph spacing 2em, letter spacing 0.12em, word spacing 0.16em. [SC 1.4.12](https://www.w3.org/TR/WCAG22/#text-spacing)
- **2.5.8 Target Size (Minimum), AA.** Targets must be at least 24x24 CSS px. [SC 2.5.8](https://www.w3.org/TR/WCAG22/#target-size-minimum)

## 1. Overall verdict

The guide is a sound direction document. Its accessibility intent is correct: it targets WCAG 2.2 AA, requires non-colour status indicators, reduced motion and 44px targets, and says to test real pairs. It is not yet an implementable accessible system. The core neutrals and the primary green pass. Gaps:

1. **Every supporting and agent accent fails as a foreground on light surfaces.** Coral, amber, sky, mint and all four non-assistant agent accents measure 1.3 to 3.0:1, so none can be used for text, icons, borders or chart lines. They work only as fills behind dark text.
2. **The border token (#DDE5DF) is 1.28:1 on surface.** The prototype's input fields are identified by that border alone, which fails 1.4.11.
3. **The guide has no state, focus, chart, selected-state or line-height tokens.** It lists them under "Open decisions". The prototype has already improvised `--wk-error`, and that value passes.
4. **Type scale:** 12-13px labels sit at the floor of good practice. The prototype goes down to 11px. No line heights are specified anywhere.

## 2. Extracted palette and type scale

Palette (light):

| Token / name | Hex | Guide role |
|---|---|---|
| Evergreen `--wk-evergreen` | #163B38 | Brand moments, nav, dark surfaces |
| Wellkin Green `--wk-primary` | #247A65 | Primary action, active states |
| Soft Mint `--wk-mint` | #B8E6CE | Gentle highlight |
| Warm Cream / Background `--wk-bg` | #F7F8F3 | Page canvas |
| Surface `--wk-surface` | #FFFFFF | Cards, panels |
| Text `--wk-text` | #20332F | Primary text |
| Muted text / Slate `--wk-text-muted` | #60736F | Secondary text |
| Border `--wk-border` | #DDE5DF | Dividers, outlines |
| Coral `--wk-coral` | #E98A79 | Supporting accent |
| Amber `--wk-amber` | #E9B65B | Supporting accent |
| Sky `--wk-sky` | #83BBD5 | Supporting accent |
| Agent: assistant / coach / nutrition / chef / future | #247A65 / #D97D68 / #7BAF7D / #D6A044 / #739EBD | Agent identity accents (not in CSS tokens) |
| Prototype-only `--wk-error` | #B3412E | Error text and invalid border |

Type scale. Headings use Nunito Sans 600-800; UI and body use Inter 400-600.

| Role | Size | Weight | WCAG "large"? |
|---|---|---|---|
| Hero | 36-44px | 700 | yes |
| Page title | 28-32px | 700 | yes |
| Section | 20-24px | 600 | only at 24px (600 is not reliably "bold"; treat 20-23px as normal text) |
| Body | 16px | 400 | no |
| Secondary | 14px | 400 | no |
| Labels | 12-13px | 600 | no |
| Key metrics | 28-40px | 700 | yes |

The guide sets no line heights, no letter spacing for uppercase labels, and no minimum size.

## 3. Contrast results

### 3a. Text on light surfaces (need 4.5:1; 3:1 only for large text)

| Foreground | on bg #F7F8F3 | on surface #FFF | on mint #B8E6CE | on mint/50 over bg (#D8EFE0) | on mint/20 over surface (#F1FAF5) |
|---|---|---|---|---|---|
| text #20332F | 12.48 | 13.32 | 9.68 | 11.00 | 12.52 |
| evergreen #163B38 | 11.46 | 12.23 | 8.88 | 10.10 | 11.49 |
| muted #60736F | 4.71 | 5.02 | **3.65** | **4.15** | 4.72 |
| primary #247A65 | 4.86 | 5.19 | **3.77** | **4.29** | 4.88 |
| error (proto) #B3412E | 5.30 | 5.66 | **4.11** | 4.67 | 5.32 |
| coral #E98A79 | **2.35** | **2.51** | **1.82** | **2.07** | **2.36** |
| amber #E9B65B | **1.74** | **1.86** | **1.35** | **1.53** | **1.75** |
| sky #83BBD5 | **1.96** | **2.09** | **1.52** | **1.73** | **1.97** |
| coach #D97D68 | **2.78** | **2.96** | **2.15** | **2.45** | **2.79** |
| nutrition #7BAF7D | **2.38** | **2.54** | **1.84** | **2.10** | **2.39** |
| chef #D6A044 | **2.19** | **2.34** | **1.70** | **1.93** | **2.20** |
| future #739EBD | **2.68** | **2.86** | **2.07** | **2.36** | **2.68** |

Bold = fails AA for normal text. Muted, primary and error on solid mint pass only for large text (3:1).

### 3b. Light text on dark/coloured fills

| Pair | Ratio | Result |
|---|---|---|
| white on primary #247A65 | 5.19 | pass |
| white on primary hover (`brightness(1.08)`, about #27846D) | 4.56 | pass, barely |
| white on evergreen | 12.23 | pass |
| white on error #B3412E | 5.66 | pass |
| white on coral / amber / sky | 2.51 / 1.86 / 2.09 | **fail** |
| white on coach / nutrition / chef / future | 2.96 / 2.54 / 2.34 / 2.86 | **fail** |
| text #20332F on coral / amber / sky | 5.31 / 7.17 / 6.37 | pass (the only safe way to use these accents) |
| evergreen on mint | 8.88 | pass |
| mint on evergreen | 8.88 | pass |
| white/80, /75, /60 on evergreen (prototype nav) | 8.44 / 7.62 / 5.50 | pass |
| **white/50 on evergreen** (Variant A "Modules" 12px label) | **4.30** | **fail** |
| **primary at opacity 0.6 on surface** (Variant C row "Edit" at rest) | **2.47** | **fail** |
| primary at opacity 0.7 (disabled `btn-primary`) | n/a | exempt (inactive) |

### 3c. Non-text: UI components, states, focus, graphics (need 3:1)

| Element | Pair | Ratio | Result |
|---|---|---|---|
| **Input field border** (`.field`, sole boundary) | #DDE5DF on surface / bg | **1.28 / 1.20** | **fail 1.4.11** |
| Secondary button border | #DDE5DF on surface | 1.28 | OK. The text label identifies the button, so no boundary is required. |
| Card border, dividers, chart gridlines | #DDE5DF | 1.28 | OK. Decorative; gridlines are not needed to read values because the axes carry the ticks. |
| Invalid field border | error on surface | 5.66 | pass |
| Focus ring `btn-primary` / `.field` (2px primary, offset) | primary on bg / surface | 4.86 / 5.19 | pass. The offset gap places the ring against the page, not the button. |
| Focus ring on evergreen surfaces (Variant A sidebar, Variant C hero radios and toast) | primary on evergreen | **2.36** | **fail** if `--wk-primary` is reused there. Those elements currently fall back to the UA default ring, which is unverified. |
| **Selected nav item** (Variant B list `bg-mint/50`, Variant C rail `bg-mint/60`) | tint vs bg | **1.13 / 1.17** | **fail 1.4.11** if the tint is the only state cue. Variant C also changes text colour, which is weak. |
| Chart data line + dots | primary on surface | 5.19 | pass |
| **Chart goal line** (`--wk-amber`, dashed) | amber on surface | **1.86** | **fail 1.4.11** (needed to understand the goal) |
| Sparkline | primary on surface | 5.19 | pass |
| Mint, coral, amber, sky or agent accents as icons, borders or lines | on surface | 1.38 to 2.96 | **fail** |
| Active-nav dot (Variant A) | mint on white/12 over evergreen | 6.13 | pass |

### 3d. Chart series

The guide marks the chart palette as open. Using the brand accents as series colours fails. Each is 1.9 to 3.0:1 against the surface, and against each other they reach as low as 1.01:1 (coral vs nutrition) and 1.04:1 (coach vs future). Darkened hues can each clear 3:1 on the surface (see section 5). But no 4-5 hue palette at light-surface contrast can also be 3:1 apart pairwise: the best pairs here are 1.02 to 2.8:1. Understanding 1.4.11 does not require series to contrast with each other. 1.4.1 still applies, so series identity needs a non-colour cue.

## 4. Gaps against the WCAG 2.2 criteria named in the ticket

- **State colours (1.4.1, 1.4.3, 1.4.11).** Only error exists, and only in the prototype. No success, warning or info token exists. Coral and amber are the intuitive candidates but fail as foregrounds. The guide rightly says accents are not status signals. The prototype's error messages pass: they are text, not colour-only, linked by `aria-describedby`, and the field sets `aria-invalid`. It has no error icon, which would be a good extra cue.
- **Focus.**
  - No focus token exists.
  - Only `.field` and `.btn-primary` style `:focus-visible`. Links, nav items, the radio pills, the row "Edit" buttons, `btn-secondary` and the switcher buttons rely on the browser default, which is unverified on evergreen.
  - Variant C's row "Edit" is shown at 60% opacity until hover or focus. Its resting state fails 1.4.3.
  - 2.4.11 risk: Variant C has a fixed bottom toast (`fixed bottom-20`) and Variant A a sticky sidebar. Fixed or sticky UI can cover the focused element. Use `scroll-padding` or keep the toast away from content.
  - 2.4.13 (AAA) is met by the existing 2px rings on light surfaces. It is worth adopting as the house standard because it costs nothing here.
- **Type sizes and line height (1.4.4, 1.4.12; best practice).**
  - WCAG sets no minimum font size. Still, the prototype uses 11px text (Variant B "90 days" in muted, Variant C rail labels), below the guide's own 12px floor.
  - The 12px uppercase label in white/50 (Variant A) both fails contrast and is small.
  - No line heights are specified. Tailwind defaults happen to be about 1.4-1.5, but the guide should set them, and layouts must not clip under 1.4.12 overrides.
- **Colour-only meaning (1.4.1).**
  - The selected states in Variants B and C lean on a faint tint.
  - Agent identity uses accent colour. The guide already says not to rely on it solely; keep the name and icon.
  - The goal line is dashed and labelled "Goal", so it is not colour-only, but it fails contrast.
- **Target size (2.5.8).** The guide's 44px buttons exceed AA (24px). The prototype's small icon buttons (`p-1.5 size-4`, 28px) and row "Edit" (about 32px tall) pass AA.
- **Reduced motion.** The guide requires it and the prototype honours it.

## 5. Proposed tokens (all verified by script)

These are additions. The existing passing tokens (text, evergreen, muted, primary, bg, surface) stay as they are. Each "text" value passes 4.5:1 on bg, surface and mint/20; each "ui" value passes 3:1.

```css
:root {
  /* boundaries */
  --wk-border-strong: #7E8F8A;   /* input/checkbox boundaries: 3.18 bg, 3.40 surface */

  /* focus (two tokens: light vs evergreen surfaces) */
  --wk-focus: #247A65;           /* 2px solid, 2px offset: 4.86 bg, 5.19 surface */
  --wk-focus-on-dark: #B8E6CE;   /* on evergreen: 8.88 */

  /* status: foreground text/icon + tint background (tint is decorative, never the only cue) */
  --wk-error: #B3412E;      --wk-error-bg: #FBEBE7;    /* 5.30 bg, 5.66 surf, 4.89 on tint */
  --wk-success: #1F6E4E;    --wk-success-bg: #E3F3EA;  /* 5.79 / 6.18 / 5.38 */
  --wk-warning: #8A5A0B;    --wk-warning-bg: #FCF1DC;  /* 5.55 / 5.92 / 5.29 */
  --wk-info: #2E6C8C;       --wk-info-bg: #E5F1F7;     /* 5.41 / 5.77 / 5.02 */
  /* --wk-text on each tint: 11.5-11.9 */

  /* agent accents for text/icons/avatar rings (white on each also passes 4.5) */
  --wk-agent-assistant: #247A65; /* 4.86 bg */
  --wk-agent-coach: #BF4E36;     /* 4.51 bg, 4.82 surface */
  --wk-agent-nutrition: #4A7A4C; /* 4.71 / 5.02 */
  --wk-agent-chef: #8F6618;      /* 4.82 / 5.14 */
  --wk-agent-future: #43739A;    /* 4.73 / 5.05 */
  /* the original pastel accents stay usable as fills behind --wk-text only */

  /* chart series (each >= 3:1 on bg and surface); always pair with markers/dashes/direct labels */
  --wk-series-1: #247A65;  /* 4.86 bg */
  --wk-series-2: #C8553D;  /* 4.08 */
  --wk-series-3: #A06E12;  /* 4.16 */
  --wk-series-4: #2F78A0;  /* 4.56 */
  --wk-series-5: #163B38;  /* 11.46 */
  --wk-chart-goal: #8A5A0B; /* goal/reference line: 5.92 surface (replaces amber 1.86) */

  /* selected-state helper */
  --wk-text-muted-on-tint: #5B6D6A; /* 4.52 on mint/50 over bg */
}
```

Minimum-contrast variants of the brand hues (the darkest change needed, same HLS hue and saturation) are below, for anyone who wants to stay closer to the pastels:

| Hue | text (4.5) | ui (3.0) |
|---|---|---|
| coral | #D03C22 | #E36C57 |
| amber | #986914 | #C0841A |
| sky | #347999 | #4498C0 |
| mint | #2D8055 | #39A26B |
| coach | #C24C31 | #D6745D |
| nutrition | #4C7D4E | #5F9D62 |
| chef | #956A21 | #BB8529 |
| future | #487698 | #6695B7 |

Rules to add to the guide:

1. **Inputs.** Use `--wk-border-strong` for the `.field` border. `--wk-border` remains for cards and dividers.
2. **Focus.** Add one global rule, `:focus-visible { outline: 2px solid var(--wk-focus); outline-offset: 2px }`, and override it to `--wk-focus-on-dark` inside evergreen regions. This meets 1.4.11 and 2.4.13 on every surface measured. For mixed backgrounds, Understanding 2.4.13 suggests a two-colour ring (technique C40).
3. **Selected state.** Do not signal selection by tint alone. Add a non-colour cue, such as a 3px `--wk-primary` bar (4.29 on mint/50), a bold weight, or an icon. Keep `aria-current`. In selected rows, use `--wk-text`, not muted or primary (muted 4.15 and primary 4.29 fail there).
4. **Text on mint.** Only `--wk-text` or `--wk-evergreen` may sit on solid mint or mint tints. Primary, muted and error fail there.
5. **No resting opacity on actionable text.** Drop Variant C's `opacity-60` on "Edit". Raise Variant A's `white/50` label to at least `white/60` (5.50).
6. **Type.**
   - Minimum text size 12px; prefer 14px for anything a user must read. Remove the 11px usages.
   - Line height 1.5 for body and secondary text; 1.2-1.3 for headings and metrics.
   - Uppercase labels get +0.02-0.05em tracking.
   - Treat 20-23px semibold section headings as normal text for contrast.
7. **Charts.**
   - Each series is at least 3:1 on the surface.
   - Distinguish series by marker shape or dash pattern plus a direct label or legend text, not by colour.
   - Keep the existing text summary (`ChartSummary`), which matches the guide's "text alternatives" rule.
8. **Status.**
   - Every status message gets an icon and text.
   - Tints are decoration only.
   - Toasts use `role="status"` (already done) and must not obscure focus (2.4.11).

## 6. Open / not verified

- **Colour-vision deficiency.** Not simulated. The proposed series and agent hues should be checked under protan, deutan and tritan simulation. Coral and nutrition-green are the likeliest confusions.
- **Hover filter.** The `brightness(1.08)` result was approximated per channel in sRGB. White on the hovered button measures 4.56, a thin margin. A fixed hover token such as darkening to evergreen would be safer.
- **Browser default focus rings.** The UA default ring on evergreen was not measured in a browser.
- **APCA / WCAG 3.** Out of scope. WCAG 3 is still a draft; AA conformance is judged by the WCAG 2.2 ratio.

## Appendix: contrast script (Python)

```python
def h2r(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def r2h(c): return '#'+''.join(f'{round(max(0,min(1,x))*255):02X}' for x in c)
def lin(c): return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def L(h): r,g,b=[lin(x) for x in h2r(h)]; return 0.2126*r+0.7152*g+0.0722*b
def cr(a,b): la,lb=sorted([L(a),L(b)],reverse=True); return (la+0.05)/(lb+0.05)
def over(fg,alpha,bg):  # composite an alpha colour onto its backdrop (sRGB, as browsers do)
    f,b=h2r(fg),h2r(bg); return r2h(tuple(alpha*x+(1-alpha)*y for x,y in zip(f,b)))
# fixes: reduce HLS lightness (same hue/sat) in 0.002 steps until cr >= target on bg, surface and mint/20
```
