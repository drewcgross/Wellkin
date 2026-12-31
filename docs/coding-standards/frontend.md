# Coding standards: Frontend

Applies to the SPA (React, React Router in data mode, TanStack Query).

## Do not put a side effect in the render path

```tsx
function QuickRecord() {
  const record = useRecordReadings();
  return <form onSubmit={(event) => record.mutate(formValues(event))}>{/* … */}</form>;
}
// not: calling a capability or writing localStorage while rendering
```

Rendering only determines output. Capability calls, writes, and state mutation belong in event handlers, effects, or TanStack Query mutations.

## Server state is not component state

```tsx
const readings = useQuery(listReadingsQuery({ measurement })); // not: copied into useState
```

Manage capability data and its lifecycle with TanStack Query. Never mirror query results into independent component state; an editable draft (a React Hook Form form) has a defined relationship to its source.

## Reusable components are independently demonstrable

```tsx
export const Empty: Story = { args: { points: [] } };
export const SinglePoint: Story = { args: { points: [onePoint] } };
```

Each reusable component has Storybook stories covering its meaningful states (default, empty, error). Stories use MSW and seed-builder fixtures, never real services or real user data.

## Accessibility is part of correctness

```tsx
<button type="button" aria-label={t("core.actions.dismiss")}>
  <X aria-hidden />
</button>
```

Use semantic elements, accessible names, keyboard navigation, visible focus, and correct interaction semantics. Colour is never the only signal: status always has text; an icon is optional. An accessible component library does not discharge the application's responsibility.

## A button or link label holds no computed values

```ts
"modules.biometrics.checkIns.start": "Start check-in", // the check-in's name is the heading above it
// not: "modules.biometrics.checkIns.startNamed": "Start {name}"
```

Names, counts and other computed values go in a heading or nearby text, never in a button or link label. A fixed label stays editable as one catalogue entry, later from a CMS, without breaking the code that fills it. One exception: a count of a button's own interaction state or scope may follow its fixed label as a concise suffix, as Filters (2), from its own catalogue entry keyed `….count` that holds only the count. The label stays one fixed entry; the suffix doesn't move the composition around it as the count changes; the accessible name or description says what the count is ("2 filters on"). A count of what a destination or collection holds, such as a link to a list, stays out of the label. An icon-only control's accessible name may name its target. A disclosure heading whose text is the name of the group it opens, as a list group's, is that group's name, not a label; its count sits beside the heading. A link whose text is the name of the item it opens, such as a row's version number, is that item's name, not a label; its disable comment for `wellkin/fixed-control-label`, the lint rule that enforces this, says so. A chosen filter's pill, which takes the filter off, reads as that filter, not a label, led by what it is where that isn't clear ("Level: Beginner"); its accessible name says that it removes it. How text reads follows `COPY_VOICE.md`.

## Client-side persistence must earn its place

```ts
// Dev only: the selected persona id, so the dev user-switcher survives a reload.
localStorage.setItem("wellkin.devUser", personaUserId);
```

Cookies, browser storage, and persistent caches each need a stated reason, with contents, scope, and lifetime limited to it. Keep user data out of browser storage by default.

## Isolate user-scoped state

```ts
function switchUser(userId: string) {
  queryClient.cancelQueries();
  queryClient.clear();
  setDevUser(userId);
  navigate("/");
}
```

When the active user changes, discard the previous user's cached data and stop in-flight queries from restoring it.
