# Content defaults stay in code; customizations live in per-owner versions

Administrators customize application text without a release. Default wording stays in each content owner's bundled catalogue in code, with its metadata: presentation type, argument descriptions and sample values, and descriptions for keys built at runtime. Conformance enforces the metadata. The `system.content` module stores only customizations. They are grouped into content versions numbered per owner: drafts, then immutable once published. A per-owner live pointer selects the live version. Publishing or making a past version live moves that pointer in one transaction, and the pointer's history trigger records the principal who did it. Web loads the live customizations at startup as the one override text source. Server-side rendering of text applies them too. Drafts are served only through administrator capabilities.

## Considered Options

- **All text in the database, seeded from code**: rejected. Every release would have to reconcile seeded defaults with edits, and an upgrade must never require an administrator to republish just to get new text.
- **Versions as full snapshots of every entry**: rejected. A changed default would never reach an entry that wasn't customized.
- **Edits live immediately (the prototype)**: rejected. There is no review, and no way back to a known-good set.
- **Restore by copying a past version into a new one**: rejected. Moving the pointer is simpler and keeps "which version is live" meaningful.

## Consequences

- A customization whose key has left the catalogue is kept but ignored, and the Content Studio shows it as no longer used. A customization whose arguments no longer match falls back to the default with a warning. Neither is lost.
- Override sources are partial by design, so the resolver no longer warns "missing" for them.
- Other users see a publish on their next app load. Nothing is pushed.
- Restoring a version never restores old software or old defaults.
