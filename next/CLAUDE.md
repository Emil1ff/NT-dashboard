# CLAUDE.md

This is a Next.js 16 + shadcn/ui admin dashboard starter kit.

## Key References

- **[AGENTS.md](./AGENTS.md)** — Full project overview, stack, structure, conventions, data patterns, and deployment
- **[docs/forms.md](./docs/forms.md)** — TanStack Form + Zod form system
- **[docs/themes.md](./docs/themes.md)** — Theme system and font configuration
- **[docs/deployment.md](./docs/deployment.md)** — Vercel, environment variables, and Docker
- **[docs/architecture.md](./docs/architecture.md)** — Canonical API, store, provider, and feature boundaries

## Critical Conventions

- **Redux Toolkit slices** — domain `createAsyncThunk` workflows, lifecycle reducers, and typed selectors; TanStack Query is demo-only
- **Naming** — component/provider files use `PascalCase`; hooks, APIs, schemas, configs, utilities, and slices use `camelCase`; domain folders are singular `camelCase`; no generic `index.ts` barrels
- **Central API layer** — `src/services/api/<domain>/<domain>Types.ts` and `<domain>Api.ts`; API files only communicate with the backend and never manage Redux state
- **Domain state** — registered `src/core/store/slices/<domain>Slice.ts` files own data, thunks, loading, errors, reducers, selectors, and related UI state
- **Providers** — compose global providers only in `src/core/providers/AppProviders.tsx`; store setup stays in `src/core/store/provider.tsx`
- **nuqs** — URL search params use `searchParamsCache` on the server and `useQueryStates` on the client
- **Icons** — only import from `@shared/components/Icons`
- **Forms** — use `useAppForm` from `@shared/lib/form` with the registered shared fields
- **Page headers** — use `PageContainer` props; never import `Heading` manually in pages
- **Formatting** — single quotes, JSX single quotes, no trailing comma, 2-space indent
