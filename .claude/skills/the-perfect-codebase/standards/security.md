# Coding standards: security and privacy

Include when the repo authenticates users, holds user data, or handles secrets. Examples are pseudocode: rewrite each in the repo's language.

### Authorize every protected operation

```
deleteProject(principal, id):
  require can(principal, "delete", loadProject(id))
```

Authentication establishes identity; authorization evaluates current authoritative state. Every protected operation checks current permissions. An earlier check does not authorize a later operation.

### Scope operations to the authenticated identity

```
invoices.list(owner = session.principal)   // not: request.query.userId
```

Take the requesting principal from the authentication mechanism, never a client-supplied identifier. Scope data access to authorized records; filtering in the presentation layer protects nothing.

### Keep secrets on the server

```
apiKey = env.secret("PAYMENTS_KEY")   // read only in server-side code
```

Secrets reach only authorized server-side code: never client bundles, logs, responses, fixtures, or committed configuration. Enforce server-only boundaries mechanically.

### Logs are not a secondary data store

```
log.info("payment.captured", { orderId, amountCents })   // not: the request body
```

Log structured operational and diagnostic events. Keep credentials, sensitive data, and whole request or response bodies out. Diagnostic value does not justify retention on its own.

### Development conveniences must not weaken production security

```
if env == "development": enableDevLogin()
```

Development auth bypasses and diagnostics never ship to production. Use synthetic data for development, tests, docs, and demos.
