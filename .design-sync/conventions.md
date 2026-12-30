## Building with Wellkin

### Wrap every design in a text provider and a router

- **Text is passed as keys, not strings.** Props such as `label`, `hint`, `error` and `intro`
  take a `TextDescriptor`, which is `{ key, values? }`. A `TextProvider` turns each key into text.
- Without a provider, only core's own keys render (`core.actions.cancel` and so on). A key of
  your own throws "Unknown UI text key".
- To add your own copy, build a renderer from `coreCatalogue` plus a flat catalogue of your keys.
  Messages use ICU syntax: `"Enter a weight between {min} and {max}."`.
- **Links need a router.** `ButtonLink`, `TextLink`, `Breadcrumb`, `ItemTable`, `ModuleTabs`,
  `FocusedTask`, `DashboardCardRows` and the unsaved-changes guards all use react-router. Wrap the
  design in `MemoryRouter`, which this bundle exports. A second react-router copy breaks them with
  "Cannot destructure property 'basename'".
- For toasts, mount `<Toaster />` once. Then call `toast.success({ key })` or
  `toast.error({ key })`.
- A toast can offer one action: `toast.success({ key }, { action: { kind: "undo", run } })`. `kind` is
  `"undo"`, `"retry"` or `"reload"`; it sets the button's label.

```jsx
const { TextProvider, createTextRenderer, coreCatalogue, MemoryRouter,
        PageHeader, FormField, Button } = window.Wellkin;

const render = createTextRenderer({ bundled: { ...coreCatalogue,
  "app.weight": "Weight",
  "app.weightHint": "Your weight this morning.",
} });

export default function Design() {
  return (
    <TextProvider render={render}>
      <MemoryRouter>
        <main className="bg-bg text-text mx-auto flex max-w-3xl flex-col gap-6 p-6">
          <PageHeader heading="Weight" />
          <section className="bg-surface border-border flex flex-col gap-4 rounded-xl border p-6">
            <FormField label={{ key: "app.weight" }} hint={{ key: "app.weightHint" }} />
            <Button>Save</Button>
          </section>
        </main>
      </MemoryRouter>
    </TextProvider>
  );
}
```

### Styling idiom: Tailwind utilities over semantic `--wk-*` tokens

- **There is no raw palette.** `white`, `black` and `gray-*` don't exist. Colour comes only from
  semantic tokens.
- The token utilities:
  - Background: `bg-bg` (the page), `bg-surface` (cards), `bg-accent-surface`,
    `bg-brand-surface`, `bg-primary`, and `bg-{success,warning,error}-subtle`.
  - Text: `text-text`, `text-text-muted`, `text-text-strong` (headings), `text-on-primary`,
    `text-on-brand-surface`, and `text-{success,warning,error}`.
  - Border: `border-border` (decorative), `border-border-strong` (controls), `border-accent-border`.
  - Fonts: `font-heading` (Nunito Sans) and `font-body` (Inter, the default).
- **The stylesheet is compiled**, so only classes already used in the system exist. Before you
  use a utility, check that `components/bundle.css` contains it. Spacing is `gap-1…12` and
  `p-0…6`. Radii are `rounded-md/lg/xl/2xl/full`. Shadows are `shadow-sm/md/lg`.
- When a class is missing, use the token directly: `style={{ padding: 40, background:
  "var(--wk-surface)" }}`. Never write hex values.
- A dark Evergreen panel uses `bg-brand-surface text-on-brand-surface surface-brand`. The
  `surface-brand` class re-scopes `--wk-focus`, so the focus ring stays visible on that panel.
- Use the components for controls: `Button` (`variant` primary/secondary/link), `FormField`,
  `Select`, `PillToggle`, `Dialog`, `Sheet` and `ConfirmDialog`. Use utilities only for your own
  layout glue.

### Where the truth lives

- `tokens.css` and `tokens.json` hold every `--wk-*` value.
- `components/bundle.css` is the compiled stylesheet: every class that exists.
- `components/index.d.ts` has each component's props.
- `components/<Name>/README.md` has usage and examples.
