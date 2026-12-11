# SPA with a separate capability API, no SSR

The website is a client-rendered SPA (React Router in data/library mode, served by Vite) talking to a separate Hono server that exposes only the capability API; in dev, Vite proxies `/api` to it. We chose this over React Router framework mode with SSR because v1 runs locally with no SEO or first-paint needs, and a server-rendering layer would be a second server-side path into data that agents can't use (see ADR 0003). With the UI living purely as a client, it is just another caller of the capabilities.

## Considered Options

- **React Router framework mode (SSR, loaders/actions on the server)**: rejected. Loaders and actions invite direct server-side data access that bypasses capabilities, and SSR adds a rendering server we don't need for a local single-user site.

## Consequences

- No server-rendered first paint; every screen loads its data through the generated client (TanStack Query).
- Adding SSR later means reworking routing and data loading, not toggling a flag.
