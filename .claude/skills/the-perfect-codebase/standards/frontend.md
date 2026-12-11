# Coding standards: frontend

Include when the repo has a user interface. Examples are pseudocode: rewrite each in the repo's language and UI framework.

### Do not put a side effect in the render path

```
render(): return view(state)          // no fetch, write, or mutation here
onClick(): save(draft)
```

Rendering only determines output. External calls, writes, and state mutation belong in event handlers, effects, or mutations.

### Server state is not component state

```
orders = serverCache.query("orders")   // not: copied into local state
```

Manage remote data and its lifecycle with the stack's server-state cache. Never mirror query results into independent component state; an editable draft has a defined relationship to its source.

### Reusable components are independently demonstrable

```
catalog story "Button / disabled"  → Button(disabled = true)
```

Each reusable component has component-catalog entries covering its meaningful states. Entries never depend on production services or real user data.

### Accessibility is part of correctness

```
<button aria-label="Close dialog">×</button>
```

Use semantic elements, accessible names, keyboard navigation, visible focus, and correct interaction semantics. Colour is never the only signal. An accessible component library does not discharge the application's responsibility.

### Client-side persistence must earn its place

```
cookie("session", id, httpOnly, sameSite = strict, maxAge = 1h)
```

Cookies, browser storage, and persistent caches each need a stated reason, with contents, scope, and lifetime limited to it. Keep sensitive data out by default.

### Isolate user-scoped state

```
onIdentityChange(): cache.clear(); cancel(inFlightRequests)
```

When the authenticated identity changes, discard the previous user's state and stop in-flight operations from restoring it.
