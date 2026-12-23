# My account design

The PNGs are pages of `Wellkin_Account_UI_UX_Design_Concept.pdf`. Requirements: `docs/requirements/account/ACCOUNT_REQUIREMENTS.md`.

| Page | Screen |
| --- | --- |
| `1-design-direction.png` | Banner and user menu |
| `2-profile.png` | Personal details tab |
| `3-identifiers-and-picture.png` | Read-only account card and the avatar chooser |
| `4-preferences.png` | Preferences tab |
| `5-security.png` | Not built in V1 |
| `6-handoff.png` | Visual system |
| `personal-details-v2.png` | Personal details tab, revised |
| `avatar-dialog-v2.png` | The avatar dialog, revised |

`personal-details-v2.png` and `avatar-dialog-v2.png` supersede pages 2 and 3 for layout: identity and the avatar first, the username and email in their own card at the bottom, and the avatar chosen in a dialog.

## Where V1 deliberately differs

- Labels follow `GLOSSARY.md`. The tab is "Personal details", not "Profile", and the field is "Unit system", not "Measurement system".
- There is no Security tab (page 5) and no Appearance section (page 4). Both are on the backlog.
- There is no Gravatar option on page 3 or in the avatar dialog. The dialog offers initials or an uploaded picture.
- The user menu shows the avatar and full name, then "Personal details" and "Preferences". There is no email line and no "Sign out".
- Each tab keeps the existing Save/Discard bar instead of the page's "Save changes" button.
- The v2 mockups' "Profile picture" reads "Avatar" (`GLOSSARY.md`): "Change avatar", "Save avatar".
- Preferences adds date format examples and a first day of week field labelled for future weekly views.
- Controls are sized to their content, not to the mockups' half and full widths. Date of birth is a short field with Age beside it, and the selects are sized to their options (`UI_COMPOSITION.md` §4 Width and density).
- Preferences is one card with headed sections, not a card for each section, so its one save bar plainly covers the whole form (`UI_COMPOSITION.md` §4 Cards).
- The save bar shows where the form stands, saving, saved or why a save failed, in place of toasts (`UI_COMPOSITION_BEHAVIOUR.md` Saving).
