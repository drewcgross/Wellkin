# System modules are a module kind alongside wellness modules

Content management is not a wellness capability, but it doesn't belong in core either, since core shouldn't become a catch-all. So we add a second module kind: a system module plugs into the core framework the same way a wellness module does (own schema, migrations, capabilities, messages, registry entry, ADR 0002's going dark) but owns no wellness data. Its owner id is `system.<id>`, which catalogue conformance already allows. The first is `system.content`. A system module never contributes a nav rail entry or dashboard card. It may contribute items to the Administration menu, which core's frame shows only to administrators (ADR 0008).

## Considered Options

- **Put the CMS in core**: rejected. It grows core with a feature that has nothing to do with the framework.
- **Make it a wellness module**: rejected. That stretches the glossary's meaning of wellness module, and it would get a rail entry and dashboard cards that make no sense for it.

## Consequences

- ADR 0012 lets a wellness module add Administration items too, for maintaining its own system data. The frame and action-type items stay system-only.
