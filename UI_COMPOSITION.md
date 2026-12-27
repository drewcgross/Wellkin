# UI composition

How Wellkin's screens are composed: hierarchy, navigation, layout, interaction and feedback. Every screen, in every wellness module and system module, follows it. Vocabulary follows `GLOSSARY.md`.

## 1. Purpose and scope

Each document owns one concern:

| Document | Owns |
| --- | --- |
| Brand and style guide (`docs/reference/Wellkin_Brand_Style_Guide_v0.1.pdf`) | Visual identity: colour, typography, iconography, styling |
| This guide | Hierarchy, navigation, layout, interaction, feedback |
| Requirements | User capabilities, scope, outcomes |
| `CODING_STANDARDS.md` | Engineering quality and implementation |
| `COPY_VOICE.md` | On-screen text |

This guide governs how defined capabilities are presented and used. It sets no functional requirement, and an example never requires building what it mentions: requirements own what a screen does.

This guide says what a good outcome is, never how to build it. It names no framework, component or class, and no pixel value or breakpoint: a screen is "narrow" or "wide", and the widths to screenshot live in `docs/agents/visual-check.md`. It holds no rule for one wellness module; Biometrics, Goals and the Content Studio use the same patterns. Short **Administration** notes mark where administration screens differ.

### How to use it

1. Read section 2 before building or reviewing any screen.
2. Pick the page pattern (section 5) the screen uses and name it in the ticket or PR.
3. For each interaction, read its pattern in section 6; for states, section 7; for wellness data, section 8. All three are in `UI_COMPOSITION_BEHAVIOUR.md`, which holds how screens behave; this file holds their layout and composition.
4. If no page pattern fits, or a design conflicts with this guide, follow section 10.
5. See the relevant examples in the companion, `docs/reference/ui-composition/`. It adds no rules; the text wins.

Binding strength:

- **Enforced at review**: the principles in section 2, the rules in sections 3, 4, 7, 8 and 9, the governance requirements in section 10, and every **Avoid** item. Breaking one is a finding, like breaking a coding standard.
- **Guidance**: **Use when**, **Don't use when**, **Composition**, **Interaction**, and the criteria in Choosing an edit interaction (section 6). Depart from them with a reason stated in the PR.
- **Explanatory**: **Purpose** and **Examples** give context and bind nothing. An example illustrates a pattern; it adds no requirement and doesn't specify the screen it names.

Every page and interaction pattern uses the same headings: Purpose / Use when / Don't use when / Composition (including narrow screens) / Interaction / Avoid / Examples. Examples name real Wellkin screens, plus at most one planned screen.

## 2. Foundational principles

1. **User intent determines hierarchy.** The task the user came to do leads the screen; everything else supports it.
2. **Progressive disclosure.** Show what most users need now; reveal the rest on demand, one step away.
3. **Minimize interaction burden.** A common task takes few steps, little scrolling and no needless confirmation.
4. **Consistent interactions.** A similar action looks and behaves the same in every module.
5. **Intentional use of space.** Group related things and size each element to its content. Empty space separates meaning; it never pads a sparse page.
6. **User autonomy.** Recording is the user's choice. Optional stays optional, and the user decides what matters to them.
7. **Nonjudgmental presentation.** A gap in recording or a change is shown as a fact, never as a failure or a fault. **Administration**: applies to wellness data only.
8. **Honest representation.** Show what is known, and how recent and how certain it is. Never fill a gap with a guess or imply more precision than the data has.
9. **Accessibility by design.** Every pattern works on narrow and wide screens, by keyboard and with assistive technology (section 9).

Where principles compete, use judgment and state the trade-off in the PR.

## 3. App frame and navigation

The **app frame** is what surrounds the pages a signed-in user works in: global navigation and user access. It looks and behaves the same on each of them. A dedicated experience, such as signing in or recording a workout in progress on a phone, may reduce the frame where its task needs the user's full attention.

- **Global navigation** lists Home, then each wellness module, labelled by what the user comes to do there, never by how Wellkin is built. The current destination is marked by more than colour.
- **User access**: the user menu, behind the user's avatar, reaches My account and Preferences from every page. **Administration**: administrators also get the administration menu beside it; administration tools live there, never in global navigation.
- **Within a module**, tabs name its sections (Biometrics: Overview, Measurements, History, Groups). The module's name is the page heading with the tabs under it, and the module's main action, such as Record, sits beside the heading on every tab.
- **Every view has an address**: back, reload and opening the address directly return to the same destination: the open tab and a chosen item, whether it shows as a page, a pane or a drawer. A transient interaction, such as a confirmation, is not a destination and never enters the address; nor does the user's sensitive information.
- **Orientation**: moving from a list to an item and back keeps the user's place: the list's search, filters and scroll position survive, and the module and tab stay marked while the item shows. Search, filters, sorting and paging enter the address when nothing in them is sensitive and reload or a shared link benefits; an unrestricted search of personal data stays out of it.
- **Narrow screens**: global navigation adapts to stay reachable without crowding the content, and every page below a module's top level shows a visible way back: a back link to its one parent, or a breadcrumb when returning straight to an earlier level of a nested list helps.

## 4. Information hierarchy and layout

### Headings

- One page heading names what the page is about: the module, the item or the task. Section headings divide the page by meaning and nest in order, never skipping a level.
- A heading names its content ("Your name", "Readings"). It never repeats the page heading or duplicates a control's label. A section containing a single choice may use the choice's label as its visual heading.

### Actions

- Each interaction context (a page, a form, a dialog, a panel) has at most one primary action: what the user most likely came to do there. A form's submit action sits at the end of the form.
- A page or collection header has two regions: the heading and any description, then the main action at the top right, at its own width. The description wraps before the action, so equivalent pages place it alike; where both don't fit comfortably, the action goes under it. Content follows at section spacing.
- Application and module actions keep their placement, appearance and emphasis across ordinary views; contextual actions take their hierarchy from the content they serve. A focused task may set surrounding actions back or remove them.
- Secondary actions sit beside the primary action or their subject, with less emphasis. An item's rarely used actions go behind a menu on it.
- An action sits next to what it acts on: edit beside the item, never in a distant toolbar.
- A destructive action is never the primary action nor where a common action is expected; in a menu it comes last, set apart. Section 6 covers confirmation.

### Supporting information

Help, units, limits and status sit beside their subject: a hint under its field, a unit with its value, a date with its reading, never in a separate block the user matches back.

### Read-only and editable

- Editable information looks editable: a visible field, or an edit action beside it. Read-only information reads as text, with nothing that looks like a field.
- When the user can't change something and the reason isn't obvious, say why or where it can be changed.

### Cards

- A card is one meaningful unit that could stand alone: a dashboard card, a measurement, a goal, a content owner.
- A container earns its border by adding meaning: one card holding a page's primary content, or a summary holding the cards of its parts, is fine. Avoid containers that add a boundary without meaning: a card around each field, a nested card that repeats its parent, a container that duplicates the page structure. Group fields under a section heading instead; space and headings separate meaning without a border.
- No limit on cards or fields: the information decides how many a page holds.
- When a card represents an item and has one navigational destination, the card's surface opens that destination. Its interactive state is visually apparent. Independent controls within the card retain their own behaviour.
- A list's rows share one neutral surface, not a card each. A row that opens its item and has its own action, such as a favourite, is two areas: one opens it, holding the name, facts and a closing chevron; the action follows a divider. Each has its own hover, pressed and focus.

### Width and density

- The information sets the content width: text to a reading measure, a table to its columns, a dashboard to its cards. Content never stretches to fill a wide screen.
- A control is sized to its expected content, the layout around it and how it is used: a short field for a year or a number; full width where the interaction needs it, such as free text, a search or a long picker. Avoid a full-width control where a smaller one is enough.
- Controls read together, such as first and last name, sit side by side on a wide screen. A simple task fits without needless scrolling.

**Administration**: screens may be denser, such as a long list of content entries, and may show identifiers as secondary text after the readable wording (`ADMIN_COPY_VOICE.md`).

## 5. Page composition patterns

Every page uses one of these. Contextual interaction (a dialog, drawer or panel over or beside a page) is an interaction pattern, in section 6.

### Dashboard

- **Purpose**: a glanceable summary of what matters now, with a way into each area.
- **Use when**: the page is a starting point gathering summaries from several sources, and the user's next step varies.
- **Don't use when**: the user edits, or browses many items of one kind (List and detail).
- **Composition**: a heading, then cards, each a summary with its latest values and one way in, the most used first and related cards together. Cards sit in columns on wide screens and stack in the same order on narrow screens.
- **Interaction**: a card leads to its full page; a quick action on a card, such as starting a check-in, opens the task in place. A failing card shows its own error while the rest still work. A card summarizing a collection keeps an ordinary heading with a separate View all link beside it; each of its rows that opens its own item ends in a chevron.
- **Avoid**: full lists or editing on the dashboard; a card that only links, with no summary; ranking or scoring the user's data.
- **Examples**: Home, with each module's dashboard cards; Biometrics Overview.

### Sectioned settings

- **Purpose**: view and change a set of related details or choices, edited occasionally.
- **Use when**: the page holds several independent details or choices that fall into a few sections.
- **Don't use when**: the fields form one task done in order (Focused task), or there are many items of one kind (List and detail).
- **Composition**: sections under headings, each grouping related fields, the most personal or most changed first. Read-only details sit in their own section as text. When an area has several such pages, their list sits beside the open page on wide screens and above it on narrow screens.
- **Interaction**: save behaviour follows section 6, and the user can always tell what is saved.
- **Avoid**: a card around every field; a page for each small detail; one long unbroken form.
- **Examples**: My account's Personal details and Preferences.

### List and detail

- **Purpose**: find an item among many, then see or act on it.
- **Use when**: there are many items of one kind, and the user browses, searches or compares before choosing one.
- **Don't use when**: there are only a few unrelated things (Dashboard or Sectioned settings).
- **Composition**: each list item shows enough to choose it: its name and its most useful fact, such as a latest reading or a status. Common filters sit above the list (section 6). On wide screens, when the user moves between items often, the detail sits beside the list; otherwise it is its own page. On narrow screens they take turns (section 9).
- **Interaction**: choosing an item opens its detail (section 3). The list's main action, such as creating an item, sits in its header (section 4).
- **Avoid**: choosing an item for the user unasked; losing the list's place on return; a detail that doesn't say which item it shows.
- **Examples**: Biometrics Measurements, with a measurement's detail beside the catalogue; Goals and a goal's page; Groups. **Administration**: the Content Studio nests it: owners, then an owner's versions, then a version's content entries.

### Focused task

- **Purpose**: complete one bigger task, such as creating or editing an item, without distraction.
- **Use when**: the task needs more fields or steps than fit inline or in a dialog (section 6).
- **Don't use when**: the change is a field or two (section 6), or the user is browsing (List and detail).
- **Composition**: a heading naming the task ("New goal", "Edit measurement"), then the fields in the order the user thinks of them, grouped under section headings when there are many, and the primary action with a way to cancel at the end. On narrow screens fields stack in one column and the actions stay easy to reach.
- **Interaction**: saving leads to the destination most relevant to the completed task, with its result visible: back where the user started after an edit, or the new item's page after creating it. Cancelling returns the user to where they started. Unsaved changes are protected (section 6); a failed save keeps the input (section 7).
- **Avoid**: navigation or information competing with the task; asking for more than the user chose to record; a dead end after saving.
- **Examples**: New goal and Edit goal; New measurement; editing a check-in or a tracking group. Planned: recording a workout in progress on a phone.

## 6. Interaction patterns

In `UI_COMPOSITION_BEHAVIOUR.md`: choosing an edit interaction, inline editing, adding to an optional collection, contextual interaction, saving, destructive and consequential actions, unsaved changes, search and filtering.

## 7. Application states and feedback

In `UI_COMPOSITION_BEHAVIOUR.md`: empty, loading, success, recoverable error, changed elsewhere.

## 8. Wellkin-specific patterns

In `UI_COMPOSITION_BEHAVIOUR.md`: measurement presentation, temporal comparisons, data collection, goal presentation, missing information, notes the user writes, trend direction in context.

## 9. Responsive design and accessibility

Each page pattern states its narrow composition; these hold on every screen. Semantics, accessible names, keyboard support, visible focus and not relying on colour alone follow `docs/coding-standards/frontend.md`; below is what that means for composition.

### Narrow and wide

- A narrow screen gets a reflowed layout, never a shrunken wide one: columns stack in reading order, and side-by-side panes take turns, the second showing a visible way back to the first. A contextual panel may instead sit above or below the page, if both stay usable and neither permanently covers the other.
- On a narrow screen the primary content and action lead.
- Nothing scrolls sideways except a wide table or a row of tabs, which scroll within themselves.
- Touch targets are big and far enough apart to hit reliably.
- Enlarged or respaced text never gets cut off or overlaps.
- A wide screen shows more side by side; it never stretches content (section 4).

### Keyboard and assistive technology

- Keyboard order follows reading order.
- A keyboard or screen-reader user can skip the app frame to the main content and move between the frame's areas directly.
- A modal interaction (a dialog or modal drawer) takes focus when it opens, keeps it while open, and returns it to what opened it on closing. A non-modal panel lets focus move freely between it and the page.
- A control's label makes sense on its own, out of context.
- Selection, the current destination and chart series show by text, shape or position as well as colour.
- A change that appears in place, such as a save confirmation or an error, is announced.
- A chart has an accessible description of what it shows, its units and range; its values are reachable another way, such as a table.
- Nothing depends on motion, and motion respects the user's reduced-motion setting.

## 10. Pattern evolution and governance

A new pattern enters when a screen needs it, never in advance. A change to an illustrated pattern updates or reshoots its image and story in the same change.

### A page with no pattern

Every UI ticket and PR names the page pattern it uses. When none fits, stop before building the page and file a pattern-proposal issue labelled `ready-for-human` that describes the need the existing patterns don't meet. Build the page once the guide has the new pattern. A few single-use patterns are an accepted cost.

### A new interaction

Inside a page, design a new interaction against the principles and record the decision, with its reason, in the PR. When the same need comes up again, evaluate the existing interaction for promotion into section 6. Promote a common pattern, in that change, only when both uses show a shared interaction that fits them; the first solution isn't the pattern by default.

### A design that conflicts with the guide

A conflict between a design (an artboard or mockup in `docs/reference/`) and this guide is always raised, and a human picks one outcome:

1. **Change the design** to follow the guide.
2. **Amend the guide** with a new pattern or variation, in the same change.
3. **Record an exception**, with its reason, in the feature's requirements doc.

A second exception of the same kind is not allowed: it forces outcome 1 or 2.

- **Building**: stop on that layout decision, raise the conflict on the issue and label it `needs-info`. Carry on with the rest of the work.
- **Reviewing**: a conflict nobody raised is a finding.
- **Designing**: check a new design against this guide before it is approved.

### Review prompts

Review every screen change against these, beside the principles and Avoid items:

- **Intent**: does the user's task lead the screen, and does the named page pattern fit it?
- **Consistency**: does each action look and behave as the same action does elsewhere?
- **Density and hierarchy**: is related information grouped, each control sized to its content, and the page free of needless scrolling?
- **States and access**: are empty, loading, success and error states designed, and does it all work by keyboard and screen reader on narrow and wide screens?
- **Scope and autonomy**: does it ask only for what the user chose to record, and present their data without judgment?

### Roadmap

Patterns are added when real work needs them:

| Stage | Needs |
| --- | --- |
| Current | App frame, settings, forms, catalogues, hierarchy, feedback |
| Workouts | Recording a workout in progress on a phone, building a workout, exercise selection |
| Nutrition | Recording several items, food discovery, meal composition |
| Agent integration | Conversations, recommendations, approvals, contextual help |
| Social | Sharing, privacy indicators, collaboration, positive engagement |
