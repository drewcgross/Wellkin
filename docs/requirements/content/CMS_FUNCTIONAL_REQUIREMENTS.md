# Wellkin — Content Management System Functional Requirements

**Version:** 0.2 · Part of `CMS_REQUIREMENTS.md`, whose §0 terminology and decisions apply here.

## 3. V1 functional requirements

Each CMS identifier is independently reviewable. Examples illustrate intended behavior rather than implementation.

### 3.1. Administrative access

**CMS-001 — Distinguish administrative and standard users**

As a platform operator, I can establish whether a user is standard or administrative through backend configuration.

**(revised 0.2)** Administrator is a grant on a user, not a user type. The dev seed adds a dedicated administrator seed user. Existing seed users are unchanged.

- Standard users consume the published content and use ordinary authorized application capabilities.
- Administrators can access content management and contextual editing.
- User type management through the UI is not required in V1.
- Being an administrator does not by itself grant access to another user's private wellness information.

**CMS-002 — Access administrative tools**

As an administrator, I can access the dedicated CMS and open the contextual editor for the current page through an administration dropdown in the application banner.

Standard users do not receive these administrative controls or access to administrative capabilities. Authorization applies to the capabilities themselves, not merely the visibility of navigation.

### 3.2. Content discovery and maintenance

**CMS-003 — Discover module-owned application content**

As an administrator, I can browse the modules that contribute application content and understand their content and version status.

- Each entry belongs to an owning module, including core application content.
- Application-authored text is within scope, including headings, labels, descriptions, navigation, button text, notifications, dialogs, validation messages, accessibility text and application-owned reference labels.
- Future modules and channels, such as application-authored email bodies, can contribute content as those capabilities are introduced.
- User-authored content, agent responses and actual user data are not CMS content.

**CMS-004 — Search and filter content**

As an administrator, I can find text across the content catalog by displayed text or stable content identifier, and narrow the results by module, page or usage context, presentation type and customized/inherited status.

Content that appears only in certain states, including errors, notifications and dialogs, remains discoverable without provoking those states through actual business operations. Accessibility text remains discoverable even if not ordinarily visible.

**(revised 0.2)** Filter by key group, the key segment after the owner (e.g. `trackingGroups`), instead of by page. The catalogue has no page concept; the page editor dock gives page context. Presentation type (page text, notification, dialog, validation message, screen-reader text) is declared with each entry in code and enforced by conformance. It is not found by scanning source.

**CMS-005 — Understand content and its effective value**

As an administrator, I can identify a content entry, its owning module, relevant usage context, and distinguish its application default, currently published value and selected working-version value.

Where an entry has multiple uses within its owning scope, I can understand that editing it affects those uses. Editing wording does not alter its functional identity.

**CMS-006 — Customize application content**

As an administrator, I can change an existing content entry's plain-text value in an unpublished version and save each individual change.

- I must explicitly select or create the working version before editing.
- Saving is separate from publication; it does not affect standard users or the published version.
- Identical wording in different module-owned entries may be customized independently.
- Administrators cannot create or delete functional content identities through the CMS.
- Changes to presentation text do not change application rules, actions, calculations or authorization.
- **(revised 0.2)** Saving is rejected for invalid ICU, unknown parameters or empty text. Dropping a parameter saves with a warning. Saving text identical to the default removes the customization. If two administrators edit the same draft, the last save wins.
- **(revised 0.2)** Standard measurement names and descriptions are content entries owned by Biometrics. Custom measurement names are user-authored and out of scope.

**CMS-007 — Restore inherited content**

As an administrator, I can reset a customized entry in a working version to its application default.

Resetting removes the customization rather than saving a copy of the current default. Future changes to inherited defaults can therefore take effect without further administration.

### 3.3. Version management

**CMS-008 — Review content versions**

As an administrator, I can view a module's current published version, unpublished working versions and previously published versions.

Versions have distinct version numbers, increasing per owner and never reused (including numbers of discarded drafts), and an optional description. The active version and lifecycle state are recognizable. Previously published versions remain available for review and restoration.

**CMS-009 — Create a working version**

As an administrator, I can explicitly create a new unpublished version for a module, initialized from the customizations of its currently published version.

- Multiple unpublished versions may coexist.
- A working version is an independent snapshot of customizations, not a snapshot of application defaults.
- When there are no published customizations, the starting experience inherits the application defaults.
- The working version is not automatically created merely by navigating to a page or opening the editor.
- Branching from arbitrary historical versions or from pure defaults is not required in V1.

**CMS-010 — Select and maintain working versions**

As an administrator, I can choose which unpublished version of a module to edit, maintain its description and save content changes to that version.

The module and selected version remain explicit throughout maintenance. A saved change affects only that working version; other working, active and historical versions retain their own customizations.

**CMS-011 — Discard unused versions**

As an administrator, I can discard an unpublished version that is no longer needed.

Discarded versions are removed from normal use through the established soft-deletion policy. Published and previously published versions cannot be deleted or edited.

### 3.4. Contextual page editing

**CMS-012 — Edit text in the application context**

As an administrator, I can open a contextual editor on an application page, select or create a working version for the relevant owning module, and discover and edit content associated with that page.

- The editor makes the owning module and selected version explicit.
- I can identify and select editable text directly from the page or from the available content list.
- Contextual editing uses the same content identities and working versions as the dedicated CMS, not page-specific overrides.
- Shared core content appearing on a wellness page remains core-owned; editing must not silently apply a change to a different module or version.
- Selecting text for editing is distinct from invoking the underlying application action.
- I can see the working wording in the page context as I maintain it.
- **(revised 0.2)** The dock edits one owner and one draft at a time. Text on the page belonging to other owners (e.g. core navigation on a Biometrics page) is listed read-only, with an action to switch the dock to that owner while staying on the page.
- **(revised 0.2)** Pages under a module's routes belong to that module. Other pages (home, settings) belong to core. The dock isn't offered on Content Studio pages.
- **(revised 0.2)** "Show it" displays a notification, dialog or validation message with its real presentation, but a shown dialog's actions only close it. Showing never invokes a capability. Screen-reader text is shown visibly in the dock, with an optional read-aloud.

**CMS-013 — Leave contextual editing safely**

As an administrator, I can close the contextual editor or navigate to another page.

- **(revised 0.2)** The editor stays open while navigating within its owner's pages. Navigating to a page owned by a different owner closes it, so the administrator never edits one owner's draft while looking at another's page. The administrator opens it again explicitly.
- When leaving with unsaved modifications, I receive a warning and can resolve those modifications before departure.
- Content already saved to an unpublished version is not considered unsaved merely because the version has not been published.

### 3.5. Preview

**CMS-014 — Preview a selected module version**

As an administrator, I can view the application with a selected version's content applied to its owning module without altering the published experience.

- Preview identifies the module and version and is visually distinguishable from the ordinary application.
- Preview can persist while navigating between pages of the same module.
- The preview does not expose draft content to standard users or alter the published content of other modules.
- Published and historical versions can also be inspected.
- Preview is separate from contextual editing; administrators can inspect the normal page presentation without editing controls obscuring it.
- **(revised 0.2)** Preview ends on leaving the owner's pages or by exiting it. A core preview persists app-wide, since core text appears everywhere. Publishing can start from the preview banner.

**CMS-015 — Preview transient presentation states**

As an administrator, I can inspect and preview supported application content that is not normally visible until a particular state occurs, including notifications, dialogs and validation errors.

A simulated state presents the relevant content without executing the underlying business operation or modifying actual wellness data. Accessibility content can be inspected in context where feasible.

### 3.6. Publication and restoration

**CMS-016 — Confirm before publishing (revised after the #169 review)**

As an administrator, I confirm publication after a summary of the draft: its description, the live version it replaces and how many content entries change, with a reminder to check the wording where it shows. The confirmation doesn't list each change; detailed version comparison and editorial review are deferred.

- Preview is encouraged and one action away, but not required. A required preview couldn't show that changes were actually reviewed, and it would need server-side tracking of preview eligibility. It can be added later.

**CMS-017 — Publish a module version**

As an administrator, I can explicitly publish any draft of an owner, after the confirmation in CMS-016.

- Publication activates the full version for its owning module as one operation.
- Content changes do not become individually live as they are saved.
- The previously active version is retained as historical content.
- Once published, that version becomes immutable.
- Other modules' published versions and working versions are not changed.
- Publishing an older-based draft activates its own complete snapshot of customizations, not an implicit merge with the currently active version.

**CMS-018 — Restore previously published content**

As an administrator, I can reactivate a previously published version for its owning module.

**(revised 0.2)** The action is labelled "Make live". Restoration directly activates the selected original version rather than creating a duplicate. The version remains immutable; the publication activity is recorded under the platform's established history policies.

### 3.7. Software release continuity

**CMS-019 — Retain customizations across software releases**

As an administrator, I can rely on application upgrades preserving content customizations and version history.

- Newly registered content is available using its application default.
- Changes to application defaults take effect for entries that inherit them; explicit customizations remain intact.
- Content no longer consumed by the application need not appear as active content, but historical customizations remain preserved.
- Restoring a CMS version does not roll back software or reintroduce removed application functionality.
- Historical previews resolve inherited content against current application defaults; they do not guarantee exact reproduction of previous software releases.
- **(revised 0.2)** A customization whose key is no longer registered is kept and listed as no longer used. A customization whose parameters no longer match falls back to the default wording with a warning in the Content Studio. Versions of a module that has gone dark are kept but hidden.
