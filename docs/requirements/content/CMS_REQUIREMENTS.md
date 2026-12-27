# Wellkin — Content Management System Requirements

**Version:** 0.2  
**Status:** V1 requirements baseline, revised after design session  
**Date:** 2026-12-15

## 0. Terminology and decisions

`GLOSSARY.md` terms take precedence over wording in this document:

| This document says | Glossary term |
|---|---|
| module (owning text, incl. core) | content owner: core framework, wellness module or system module |
| content identity / content | content entry, identified by its key |
| working / unpublished version | draft (a content version) |
| active / currently published version | live version |
| historical / previously published version | past version |
| restoration | make live |
| standard user | user |
| application default | default wording |

The CMS is the `system.content` system module (ADR 0009). Administrator status is a core-owned grant (ADR 0008). Defaults stay in code; customizations are stored as per-owner versions with a live pointer (ADR 0010). Administration screens follow `ADMIN_COPY_VOICE.md`. Requirements revised in this version are marked **(revised 0.2)**.

## 1. Purpose and scope

The CMS enables authorized administrators to maintain application-authored text independently of software releases. It provides centralized content maintenance and contextual page editing, with independently versioned content for each owning module.

V1 supports plain text with application-supplied parameters, working versions, visual preview, publication and restoration. User administration, localization management and richer content formats are deferred. The CMS does not change application behavior, author pages or manage user-generated wellness information.

The built screens' stories are the record of their layout; the design concept that preceded them was illustrative, not a specification.

## 2. Functional principles

- **Application-owned structure:** The application establishes available content identities, defaults and functional meaning; administrators customize presentation text.
- **Module independence:** A module owns its content. Similar words in different modules do not imply shared identity. Core and shared components own their own content.
- **Safe defaults:** Application content remains usable without customization. An upgrade must not require an administrator to republish content merely to make new application text available.
- **Version isolation:** Saving an unpublished change does not affect the published experience. Publication activates one complete module version.
- **Contextual review:** Administrators can evaluate content within the application before publishing. Preview is a goodness check, not proof of a comprehensive review.
- **Privacy:** Administrative authorization to manage content is distinct from authorization to access another person's wellness information.
- **Progressive scope:** V1 delivers text management, not a page builder, translation workflow or general configuration platform.

## 3. V1 functional requirements

CMS-001 to CMS-019 are in `CMS_FUNCTIONAL_REQUIREMENTS.md`.

## 4. Parameterized content (revised 0.2: in V1 scope)

**CMS-S01 — Customize parameterized text**

The existing text catalogue already uses ICU parameters throughout, so this is in V1. Each parameter declares a description and a sample value in code, enforced by conformance. The editor shows parameters as insertable tokens with their description and sample value, and raw ICU stays editable for plurals. The original wording follows.

Subject to technical elaboration, as an administrator, I can use supported application-supplied parameters within a plain-text content entry and understand their meaning through the editing and preview experience.

- The application determines available parameter identities and their meaning.
- The editor should expose human-readable parameter descriptions and representative example values, rather than require the administrator to understand code.
- Template previews should use safe representative values where appropriate.
- Unsupported parameters, required parameters and compatibility with changing parameter contracts must be addressed during technical elaboration.
- If technical elaboration finds this disproportionately complex, parameterized editing may be excluded from V1 without preventing delivery of plain-text content management. Preserve correct rendering of application-owned dynamic text in that case.

## 5. Deferred capabilities

- User management UI, role assignment workflows and configurable role/permission administration.
- Multiple-language administration, translation workflows and potentially per-language content versioning.
- Rich text, HTML authoring, formatting and formatted email templates; reassess during technical elaboration when a concrete need emerges.
- Email delivery or authoring interfaces beyond supporting application-authored plain text as future channels are added.
- Media assets, page composition, layout editing, arbitrary content identity creation and general-purpose CMS capabilities.
- Multi-module publication, scheduled publication, approval workflows and version merging.
- Branching from a historical version or directly from pure defaults.
- Arbitrary version comparison tools and content import/export.
- Agent-driven content maintenance and broader configurable reference-data functionality beyond application-authored labels and descriptions.

## 6. Implementation and integration considerations (non-functional guidance)

This section records architectural considerations, not additional user stories or prescribed implementation details.

- **Ownership and authorization:** Core owns user identity/type and administrative authorization. The CMS consumes that authorization through established interfaces. Server-side reads and mutations must enforce the relevant authorization independently of UI visibility.
- **Module boundaries:** Content registration and resolution should extend across modules through a common contract. Module-owned entries do not depend on other wellness modules' text. Shared application components can own content through core. Stable identities, not displayed labels, drive application behavior.
- **Version semantics:** Represent versions as independently selectable customization snapshots with one active selection per owning module. Preserve separate mutable drafts and immutable ever-published versions. Use established soft-deletion, principal, transaction and history practices. Do not duplicate inherited defaults into version snapshots.
- **Release compatibility:** Resolve current registered defaults plus the selected version's overrides. Technical elaboration must address content registration, removed identities and incompatible definitions without silently losing historical overrides.
- **Atomicity and consistency:** Publish or restore a complete module version atomically, respecting existing transaction and audit conventions. Preview authorization and version identity must be maintained across requests; draft values must not leak into ordinary published responses or cached presentation.
- **Safe rendering:** V1 is plain text. Render content as text, not executable markup or code. Preview transient states without business side effects. If the parameter stretch goal is undertaken, validate the supported parameter contract and handle invalid or obsolete templates safely.
- **Preview eligibility:** (revised 0.2) No longer needed; see CMS-016. A core preview persists app-wide.
- **Technical elaboration:** Determine database representation, content discovery/registration, localization extension seam, default/bootstrap behavior, cache invalidation, concurrent edits, and contextual selection mechanics. Use existing coding standards and architectural boundaries. Avoid unnecessary localization, publishing engines or generalized permission infrastructure in V1.
- **Design:** Use the separate CMS UI/UX concept and Wellkin brand guide for visual direction. Responsive layout, component choices, accessibility verification and detailed implementation are delegated to technical elaboration.

## 7. Baseline acceptance scenarios

These scenarios summarize the principal end-to-end behavior without prescribing implementation.

1. A standard user can use normal application functionality but cannot access the CMS or draft content.
2. An administrator creates two drafts from the same active module version, modifies one entry in each, and observes that draft and published content remain independent.
3. An administrator selects a draft in the contextual editor and saves one change. They move to another page of the same owner with the editor still open, then to another owner's page, where the editor is closed. They find the saved change in the Content Studio.
4. An unsaved contextual edit prompts a warning before the editor closes or the administrator navigates away. A previously saved but unpublished edit does not.
5. Publishing a draft first sums up the draft, the live version it replaces and how many content entries change, and requires confirmation.
6. Publishing a draft makes all its customizations active together and leaves other modules unchanged.
7. Restoring a historical version activates it directly without creating a new version; previously published versions cannot be edited or discarded.
8. Resetting an override inherits the current default. A software upgrade supplies new defaults and preserves custom overrides and version history.
9. A transient-state preview displays its content without deleting, saving or otherwise mutating underlying wellness information.
