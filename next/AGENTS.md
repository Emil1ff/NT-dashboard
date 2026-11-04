# AGENTS.md

Project instructions for coding agents working on this dashboard.

## Stack

- Next.js 16 App Router
- React 19 and TypeScript 7 in strict mode
- Tailwind CSS 4
- shadcn/ui with Base UI primitives
- Redux Toolkit slices and `createAsyncThunk` for application state
- Zustand only for isolated local demo state
- nuqs for URL state
- TanStack Form and Zod for forms
- TanStack Table for data tables
- Recharts for charts
- Bun as the preferred package manager

## Canonical Architecture

Read [docs/architecture.md](./docs/architecture.md) before changing folders, APIs, Redux, or providers. It is the source of truth.

```text
src/
|-- app/                 # Next.js pages, layouts, and boundaries only
|-- core/                # Config, global providers, Redux runtime
|-- features/            # Domain UI and workflows
|-- services/            # API and query infrastructure
`-- shared/              # Reusable components, hooks, utilities, styles, types
```

Use only the layer aliases `@core/*`, `@features/*`, `@services/*`, and `@shared/*`. Do not recreate the former root-level `components`, `hooks`, `lib`, `store`, or `providers` folders.

## Naming Rules

- React components and providers: `PascalCase.tsx`.
- Hooks, utilities, configs, schemas, and API files: `camelCase.ts`.
- Domain folders: singular `camelCase`, for example `features/product` and `services/api/product`.
- Component collection folders: `camelCase`, for example `dataTable` and `productTable`.
- Do not create generic `index.ts` or `index.tsx` barrels.
- Do not use dotted roles such as `product.api.ts` or kebab-case application filenames.
- Keep framework-required names unchanged: `page.tsx`, `layout.tsx`, `route.ts`, `not-found.tsx`, `global-error.tsx`, and `instrumentation-client.ts`.
- Route segments may use kebab-case when the public URL requires it.

## Commands

```bash
bun install
bun run dev
bun run build
bun run start
bun run typecheck
bun run lint
bun run lint:strict
bun run format
bun run format:check
```

## TypeScript and React

- Prefer interfaces for object contracts.
- Avoid `any`; use explicit types at public boundaries.
- Use function declarations for React components.
- Server Components are the default. Add `'use client'` only for hooks, browser APIs, contexts, or event handlers.
- Keep client boundaries small and pass only serializable fields they consume.
- Use `cn()` from `@shared/lib/utils` for conditional class names.
- Import concrete modules directly instead of broad barrels.

## Redux Toolkit

- Each domain lives under `src/services/api/<domain>/`:

```text
src/services/api/order/
|-- orderApi.ts
|-- orderTypes.ts
`-- orderMock.ts
```

- Domain API modules contain backend calls only; they never create or manage Redux state.
- `src/core/store/store.ts` exports `makeStore`; never export a singleton Redux store.
- `src/core/store/provider.tsx` creates the store per request/client session.
- Use typed hooks from `src/core/store/hooks.ts`.
- Put domain state in camelCase files under `src/core/store/slices`, such as `productSlice.ts`.
- A domain slice owns its `createAsyncThunk` workflows, request lifecycle, entities, errors, selectors, and related UI state.
- Register every slice reducer in `store.ts` and use its generated actions and selectors in the owning UI.
- Client components never call API transport functions directly; they dispatch slice thunks.
- Server Components may call API transport functions for an initial read.
- Feature providers receive initial server data and hydrate the matching slice to prevent a duplicate client request.
- TanStack Query is allowed only inside the isolated `reactQueryDemo` feature.

## Feature Modules

Feature code belongs in `src/features/<domain>/`:

```text
src/features/order/
|-- components/
|-- constants/
`-- schemas/
```

- Keep API transport code out of features.
- Components import API types when needed, but stateful operations go through their domain slice.
- Shared components must not import feature internals.
- Keep feature-specific Zustand stores and helpers inside the feature.

## Next.js Routes

- Routes live under `src/app` and use Next.js special filenames.
- Route files compose feature components; they should not contain reusable business logic.
- Use async `params`, `searchParams`, `cookies()`, and `headers()` APIs as required by Next.js 16.
- Prefer Server Components for initial reads.
- Internal dashboard data uses backend-only API modules, Redux slices, and feature hydration providers. Add `src/app/api` only when the product explicitly needs a public REST endpoint, webhook, or external consumer.
- Keep ordinary dashboard widgets inside their feature and compose them from one route page.
- Reserve parallel route slots for genuinely independent navigation states, such as intercepted modals.

## Providers

- `src/core/providers/AppProviders.tsx` is the single global composition point.
- Provider implementations live with the subsystem they initialize, such as `src/core/store/provider.tsx`.
- Feature-only providers stay inside their feature.
- Do not add a provider globally when only one route needs it.

## Forms

- Use `useAppForm` from `@shared/lib/form` with the shared fields in `@shared/components/forms/fields`.
- Use Zod schemas from the owning feature's `schemas` folder.
- Use `form.AppField` for shared fields and raw `form.Field` only for a one-off custom control.
- Do not call `useState` inside a render prop; extract a stateful control into a component.
- Use `<Button isLoading={isPending}>` for loading states.

## Tables and URL State

- Keep filters, pagination, and sorting in nuqs.
- Use `searchParamsCache` from `@shared/lib/searchParams` on the server.
- Use shallow client updates to avoid unnecessary RSC navigation.
- Shared table components live in `src/shared/components/dataTable`.
- Feature columns and row actions live with the feature table.

## shadcn/ui

- Shared primitives live in `src/shared/components/ui` and use PascalCase filenames.
- Do not modify primitives for feature-specific behavior; extend them in a feature or shared component.
- If `shadcn add` generates a kebab-case filename, rename it to the project convention and update its imports.

## Icons

- All icons are registered in `src/shared/components/Icons.tsx`.
- Never import icons directly from `@tabler/icons-react` outside that registry.
- Use `import { Icons } from '@shared/components/Icons'`.

## Page Layout

- Use `PageContainer` from `@core/layout/PageContainer`.
- Provide `pageTitle`, `pageDescription`, and `pageHeaderAction` through `PageContainer`.
- Do not manually compose a separate heading in route pages.

## Themes

- Theme CSS files live in `src/shared/styles/themes` and use camelCase filenames.
- Register themes in `src/shared/components/themes/themeConfig.ts`.
- Configure fonts in `src/shared/components/themes/fontConfig.ts`.
- The active theme provider is `src/shared/components/themes/ActiveTheme.tsx`.
- Theme token values may remain kebab-case because they are serialized identifiers, not filenames.

## Error Handling and Monitoring

- Sentry client setup: `src/instrumentation-client.ts`.
- Sentry server setup: `src/instrumentation.ts`.
- Global boundary: `src/app/global-error.tsx`.
- Use route-level `error.tsx` boundaries where a section can recover independently.

## Cleanup System

- `scripts/cleanup.js` removes optional demo features.
- Replacement templates in `scripts/cleanup-templates` are included in TypeScript checks and must follow the same naming/import conventions.
- Use `node scripts/cleanup.js --dry-run <feature>` before changing cleanup behavior.

## Verification

For structural or application changes, run at minimum:

```bash
bun run typecheck
bun run lint
bun run format:check
bun run build
```

Preserve unrelated user changes in a dirty worktree.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
