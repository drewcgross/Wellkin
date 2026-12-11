# Wellness modules can go dark; availability is emergent

We need to be able to take a wellness module offline (for example, to work on a critical defect) without losing its data or breaking the rest of Wellkin. Taking a module out of the registry never touches its Postgres schema or data. Modules do not declare dependencies on each other. A consumer holds only ids (metrics, capabilities) it discovered through core's registry. At call time core returns either a result or a typed `unavailable` result, never a thrown error, and the consumer decides locally how to react (Goals, for example, shows the goal read-only). Core keeps no dependency graph between modules and requires no particular module to be present. v1 has no on/off toggle. This ADR records the rule that keeps one possible later.

## Considered Options

- **Declarative dependencies** (`requires: [...]` in manifests, core validates and cascades availability): rejected. Core would have to know how modules relate, coupling would get tighter, and one module going dark could ripple across others.
- **Drop data on removal**: rejected. Going dark has to be reversible.

## Consequences

- Dangling ids can't be caught at build time. That's acceptable because ids come from registry discovery, not hard-coding.
- Every consumer of another module's ids must handle `unavailable`. TypeScript enforces this through the result type.
