# Wellkin — My account requirements

**Version:** 0.2  
**Status:** V1 requirements, reconciled with `GLOSSARY.md` and ADR 0011  
**Date:** 2026-12-16

Vocabulary follows `GLOSSARY.md`: **user**, **account**, **personal details**, **avatar**, **preferences**, **unit system**, **administrator**, **reading**, **recording**. Placement follows ADR 0011.

## 1. Purpose and scope

"My account" is where a user maintains their personal details and avatar, reviews their account, and sets their preferences. It is a core shell that modules add tabs to:

| Tab | Route | Owner |
| --- | --- | --- |
| Personal details | `/account/personal` | `system.account` |
| Preferences | `/account/preferences` | core |

`/account` opens the first available tab. `/settings` redirects to `/account/preferences`.

V1 has no sign-in. Development authentication stays as it is. These are deferred to the backlog: the Security page, the appearance preference, Gravatar, sign-out, onboarding, account lifecycle, privacy management and companion customization.

The built tabs' stories are the record of their layout. The original design concept was an unvetted starting point, refined over several rounds during implementation; where the build looks different from the concept, the build is the decision. Those worth naming:

- Personal details puts identity and the avatar first, and the username and email in their own read-only card at the bottom. The avatar is chosen in a dialog.
- Labels follow `GLOSSARY.md`: "Personal details", not "Profile"; "Unit system", not "Measurement system"; "Avatar", not "Profile picture" ("Change avatar", "Save avatar").
- The user menu shows the avatar and full name, then "Personal details" and "Preferences". It has no email line.
- Each tab saves with the shared save bar, which shows saving, saved or why a save failed, in place of a "Save changes" button and toasts (`UI_COMPOSITION_BEHAVIOUR.md` Saving).
- Controls are sized to their content: date of birth is a short field with Age beside it, and selects fit their options (`UI_COMPOSITION.md` §4 Width and density).
- Preferences is one card with headed sections, so its one save bar plainly covers the whole form (`UI_COMPOSITION.md` §4 Cards).
- Content is capped in width rather than filling the page (`UI_COMPOSITION.md` §4 Width and density).
- Every field is a labelled control of the shared form styles: First day of week is a select like the others, all labels share one weight, selects keep the native chevron, and "Change avatar" is the shared outline button.
- The selected unit system is a radio card with a Soft Mint fill.

The unbuilt Security page and Appearance section are drawn in `docs/reference/user-account-design/`.

## 2. Principles

- **The user owns it.** Every personal detail is optional. Nothing is verified.
- **Clear ownership.** Personal details and the account belong to `system.account`, and preferences belong to core. Wellness data, such as height and weight readings and goals, stays in its wellness module.
- **Private by default.** Initials are the default avatar. Nothing is fetched from outside Wellkin.
- **Consistent presentation.** Preferences change how things are shown everywhere, never what is recorded.
- **Honest capability.** Nothing on screen suggests a feature that doesn't exist. There are no version or status labels.
- **Survives going dark.** If `system.account` is unavailable, the frame shows a neutral avatar, the greeting drops the name, and Preferences keeps working.

## 3. V1 requirements

### 3.1. Navigation

**ACC-001: Open My account**

As a user, I open My account from the avatar button in the banner.

- The avatar button replaces the Settings gear. Its menu shows my avatar and full name, then "Personal details" and "Preferences". Modules contribute these menu items.
- There is no sign-out until sign-in exists.
- The Administration menu stays separate and is shown only to administrators.
- Any user, administrator or not, maintains only their own details and preferences.

**ACC-002: Review my account**

As a user, I can see my username and email address, read-only, on Personal details.

- Both are required and unique, ignoring case. The email is stored lowercase. The username keeps the case it was given.
- Usernames are 3–32 characters from `a–z 0–9 . _ -`. The email gets a basic format check.
- Only the seed and the migration set them in V1. No capability changes them.

### 3.2. Personal details

**ACC-003: My name**

As a user, I can enter, edit or clear my first name, last name and preferred name.

- Every field is optional and up to 100 characters. They are never verified as a legal identity.
- The **short name** (greeting) is the preferred name, else the first name, else nothing. The greeting then reads "Hello".
- The **full name** (user menu) is first and last name, else the short name.

**ACC-004: My pronouns**

As a user, I can enter, edit or clear my pronouns as free text, up to 40 characters. Pronouns are never inferred.

**ACC-005: My date of birth**

As a user, I can enter, edit or clear my date of birth and see my age.

- The date is not in the future and not more than 130 years ago.
- Age is worked out from today's date in my time zone. It is never stored, and there is no age without a date.

**ACC-006: Where personal details are used**

In V1, personal details are shown on Personal details, the short name in the greeting, and the full name and initials in the user menu. No other feature reads pronouns or date of birth yet.

### 3.3. Avatar

**ACC-007: Choose my avatar**

As a user, I choose between my initials (the default) and a picture I upload. The choice is stored explicitly.

- Initials are the first letter of my first name plus the first letter of my last name, or one letter if I have only one name. My preferred name never changes them.
- With no name, or if `system.account` is unavailable, the avatar is a neutral one.

**ACC-008: Upload, replace or remove my picture**

- Any image the browser can decode is centre-cropped and resized to 256×256 WebP before upload.
- The server accepts only WebP up to 200 KB with a valid file signature.
- Uploading selects the picture. Removing it returns the avatar to initials.
- In the avatar dialog, "Upload a picture" (or "Replace picture") is its own button beside the two options, and "Use a picture" can't be chosen until there is a picture.
- A rejected upload explains why and leaves the previous picture in place.
- Pictures are soft-deleted and have history.

### 3.4. Preferences

**ACC-010: Unit system**

As a user, I choose Metric or Imperial, as today. Changing it never changes the meaning or precision of any reading.

**ACC-012: Time zone**

As a user, I choose my time zone, as today. It changes which day a reading falls on and how times are shown, never when anything happened.

**ACC-013: Date and time formats**

As a user, I choose a date format and a time format. Each option is shown as an example.

- The date formats are month first ("Dec 16, 2026" / "Dec 16"), the default; day first ("16 Dec 2026" / "16 Dec"); and ISO ("2026-12-16", which always shows the year).
- COPY_VOICE's date rules still apply: drop the year in the current year, and show no time in lists.
- The time formats are 12-hour, the default, and 24-hour.
- Every screen that shows dates or times uses these formats.

**ACC-014: First day of week**

As a user, I choose the day my week starts, Monday through Sunday. Monday is the default. The helper text says it's for future weekly views. Nothing uses it in V1, and the screen doesn't suggest otherwise.

**ACC-015: Save and come back**

As a user, I save my changes and see them when I return.

- Each tab keeps the existing Save/Discard bar, "Unsaved changes" status and conflict handling.
- A failed save says so and leaves the saved values untouched.
- Existing unit system and time zone values carry over unchanged.

## 4. Text input rules

These apply to every user-entered text field: names, pronouns, username and email.

- Normalize to Unicode NFC and trim.
- Reject C0 and C1 control characters (including newlines and tabs in these single-line fields) and bidirectional override and isolate characters (U+202A–U+202E, U+2066–U+2069). Allow zero-width joiners and non-joiners, which some scripts and emoji need.
- Treat whitespace-only input as blank, and store blank as absent.
- Validate at the capability boundary, with the same rules in the form for immediate feedback.
- Always render as text, never as HTML.

## 5. Data and history

- `core.user` drops `display_name`. The migration copies it into first name, and the seed personas get explicit first and last names, usernames and emails.
- History is turned on for `core.user` and every `system.account` table.
- Agents stay denied, as today (ADR 0003).

## 6. Deferred (backlog)

- Security page.
- Appearance preference (Light / Dark / System) and dark mode rendering.
- Gravatar avatar. This waits on sign-in.
- Sign-in, sign-out, changing username or email, and account lifecycle.
- Onboarding, privacy, data export, connected services, agents and companion customization.

## 7. Acceptance scenarios

1. Any user opens My account from the avatar menu and sees Personal details and Preferences, with no status labels.
2. A user edits and clears their first, last and preferred name and pronouns. The changes persist, and the greeting and menu follow the short-name and full-name rules.
3. A valid date of birth shows an age. Clearing it removes the age. A future date is rejected.
4. A new user sees initials. A user with no name sees the neutral avatar.
5. Uploading a picture selects it. A bad file is rejected and the previous picture stays. Removing the picture returns to initials.
6. Switching unit system never changes the meaning of a reading.
7. Date format, time format and time zone are applied consistently, and no recording is rewritten.
8. First day of week is saved and claims no effect.
9. Username and email are shown read-only.
10. Text containing control or bidi-override characters is rejected with a clear message.
11. With `system.account` dark, Preferences still works and the avatar is neutral.
