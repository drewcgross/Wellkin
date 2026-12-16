# Administrator is a core-owned grant, enforced in the authorize hook

Content management needs Wellkin's first role: an administrator, a user who may use administration tools. Core owns the grant in its own table (user, granted at, granted by), separate from `core.user`, and it is set only through backend configuration and the dev seed in V1. A capability declares that it needs an administrator, and core's single `authorize` hook enforces this, so no module carries its own role checks (ADR 0003). An administrator capability never takes a user subject, so being an administrator never grants access to another user's wellness data.

## Considered Options

- **A `system.users` module owns identity and grants**: rejected for now. Core already owns `core.user`, principals and the authorize hook, and has to enforce the rule anyway. If the module went dark (ADR 0002), core would need an interface to ask it and would have to fail closed. That is an extra seam with one consumer.
- **A role column on `core.user`**: rejected. A separate grant table keeps a later move out of core a lift-and-shift and records who granted it.
- **A list of administrator ids in environment configuration**: rejected. It has no history and can't be granted by anyone.

## Consequences

- Extraction trigger: when user management UI or roles beyond administrator arrive, identity and grants move to a `system.users` system module (ADR 0009). The wider scope of core is to be reviewed separately.
- Identity moved to `system.account` under ADR 0011; the grant stays in core until roles beyond administrator arrive.
