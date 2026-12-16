# Accounts are a system module; preferences and the administrator grant stay in core

The "My account" screens bring a user's account (username, email), personal details and avatar into Wellkin, with sign-in to follow. None of that is framework, so it goes in a new system module, `system.account` (ADR 0009), rather than growing `core.user`. `core.user` keeps the user id, the principal and preferences. The administrator grant stays in core (ADR 0008).

A per-user value belongs in core only if both are true:

1. Several modules, or core itself, need it to interpret or present data correctly.
2. No safe fallback exists when it is missing.

Preferences pass the test: biometrics converts every reading by unit system, and goals and core's date helpers decide which day a reading belongs to by time zone. Guessing UTC or metric when they are missing gives a wrong answer that looks right. Personal details and the avatar fail it, because initials and an unnamed greeting are honest fallbacks. A value only one module uses, such as an agent's API key, belongs to that module.

"My account" is a core shell that modules add tabs and user menu items to, the same way they add Administration menu items. Core supplies the Preferences tab and the shell's `/account/*` routes. `system.account` supplies the Personal details tab, the avatar and its menu items. Where a tab is shown says nothing about which module owns its data. If `system.account` goes dark (ADR 0002), its tab disappears, the frame shows a neutral avatar, the greeting drops the name, and Preferences keeps working.

## Considered Options

- **Preferences in `system.account`**: rejected. Every module would have to handle preferences being `unavailable` with no safe fallback, or the account module would quietly become one that can never go dark. It would also make the account module the place for everything about a user.
- **Everything in core**: rejected. Core would grow with sign-in, personal details and pictures, and ADR 0008 already expected identity to move out.
- **Account screens under `/system/account`**: rejected. That prefix reads as administration, and user-facing tabs from several modules need one shared place.

## Consequences

- This replaces ADR 0008's extraction trigger for identity: identity moves now. The administrator grant moves only when roles beyond administrator arrive.
- Core reads the user's name and avatar through `system.account` capabilities and handles `unavailable`.
- `core.user` loses `display_name`. Its name moves into personal details.
