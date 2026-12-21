# Wellness modules administer their own system data through the Administration menu

Administrators will maintain system-defined data in more and more modules, starting with Training's system exercises and their vocabularies. ADR 0009 let only system modules add Administration items. That rule was there to keep a clear administration boundary, not to keep administrators away from wellness data that Wellkin itself defines. So a wellness module may now add Administration items, but only for maintaining its own system data. Each item opens a page under the module's own URL prefix, one item per module. The page renders in the normal frame with the module's rail entry highlighted. The module's maintenance capabilities are global scope and need an administrator (ADR 0008), so the boundary stays where it was: being an administrator never reaches a user's data. Reads of system data for users stay user-scoped.

The frame stays system-only. A wellness module adds no `frame` and no action-type Administration items, only items that open a page. Its item is hidden while the module is dark (ADR 0002), as account tabs are. Showing the item and the page is cosmetic: a non-administrator who opens the page's URL gets the normal not-found state, and the capabilities refuse them anyway.

## Considered Options

- **A companion system module per wellness module** (e.g. `system.training-catalogue`): rejected. It would need write access to the wellness module's tables, or a capability API with one consumer, which splits one domain across two modules and makes going dark awkward.
- **An administrator-only area reached from the module's own navigation**: rejected. Administration tools would be scattered across modules instead of in the one menu administrators look in.

## Consequences

- Amends ADR 0009's rule that only system modules contribute Administration items. `webModuleProblems` must allow page-type items on wellness modules and keep rejecting action-type items and frames.
- Training's page is the first page-type Administration item. The Administration menu so far lists only actions.
