# Custom measures are owned rows in the measure table; readings attach to definitions

> Terminology note: this ADR predates the rename; the term is now Measurement (and Measurement definition), per `GLOSSARY.md`.

Users can create their own measures. Standard and custom measures live in one `mod_biometrics.measure` table. A standard measure has no owner, keeps its kebab-case id and is still synced from the code catalogue. A custom measure has the user as its owner and a UUID id. A measure's assessment semantics (value type, unit or scale bounds) live in its measure definitions. Each reading references the definition it was assessed under, so changing a custom scale adds a definition instead of reinterpreting earlier readings. Readings, goals (through metric ids), check-ins and tracking groups always reference a measure the same way, whether it is standard or custom. That keeps the "equal treatment" principle from the biometrics requirements.

## Considered Options

- **Measure-type table with per-user instances** (a catalogue of types including a single `custom` type, and owned instances underneath): rejected. Either references would have to point at a type for standard measures and an instance for custom ones, splitting every foreign key and making every consumer branch on origin, or every user would need a copied instance of every standard type. The `custom` type row would carry no information of its own.
- **Separate custom-measure table**: rejected for the same split-reference reason.

## Consequences

- "Standard vs custom" comes from whether the measure has an owner. It is not stored separately.
- Every measure read must be scoped to standard plus the caller's own measures.
- Readings, metric values, charts and goals use the current definition only. Readings under earlier definitions stay in history and are never rescaled.
