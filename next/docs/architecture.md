# Application Architecture

This document is the source of truth for folder ownership, dependency direction, naming, Redux, and data access.

## Source Skeleton

```text
src/
|-- app/                          # Next.js pages, layouts, and boundaries only
|-- core/                         # Application runtime and global wiring
|   |-- config/                   # Navigation and application configuration
|   |-- layout/                   # Dashboard shell and page composition
|   |-- navigation/               # Sidebar, breadcrumbs, command palette
|   |-- providers/                # Global provider composition
|   `-- store/
|       |-- slices/               # Domain state, thunks, reducers, selectors
|       |-- hooks.ts              # Typed Redux hooks
|       |-- provider.tsx          # Per-session Redux provider
|       `-- store.ts              # Reducer composition
|-- features/                     # Domain UI and business workflows
|   `-- <domain>/
|       |-- components/
|       |-- constants/
|       |-- schemas/
|       `-- utils/                # Only when domain-specific helpers exist
|-- services/                     # External data transport
|   |-- api/
|   |   `-- <domain>/
|   |       |-- <domain>Api.ts    # Backend calls only
|   |       |-- <domain>Types.ts  # Transport contracts
|   |       `-- <domain>Mock.ts   # Development backend only
|   `-- query/
|       `-- queryClient.ts        # Isolated TanStack Query demo support
|-- shared/                       # Reusable code without domain ownership
|   |-- components/
|   |-- hooks/
|   |-- lib/
|   |-- styles/
|   `-- types/
|-- instrumentation-client.ts     # Next.js convention
|-- instrumentation.ts            # Next.js convention
`-- proxy.ts                       # Next.js convention
```

The application has five intentional layers: `app`, `core`, `features`, `services`, and `shared`. Do not add new top-level source folders without an architectural reason.

## Dependency Direction

```text
app -> features -> core/store -> services
 |        |                         |
 `------> core -------------------> shared
```

- `app` composes pages, layouts, and boundaries. Internal data endpoints do not live here.
- `core` wires global runtime concerns and owns Redux state workflows.
- `features` owns domain UI and dispatches typed slice thunks/actions.
- `services` only communicates with a backend or development mock; it never owns application state.
- `shared` is the lowest reusable layer and must not import `core`, `features`, or `services`.

## Import Aliases

Use the layer aliases instead of deep relative paths:

```ts
import { StoreProvider } from '@core/store/provider';
import { fetchProducts } from '@core/store/slices/productSlice';
import { ProductTable } from '@features/product/components/productTable/ProductTable';
import { getProducts } from '@services/api/product/productApi';
import { Button } from '@shared/components/ui/Button';
```

Available aliases are `@core/*`, `@features/*`, `@services/*`, and `@shared/*`. Import concrete files directly; do not add barrel files.

## Naming Standard

| Code | Convention | Example |
| --- | --- | --- |
| React component/provider | `PascalCase.tsx` | `ProductTable.tsx` |
| Hook | `camelCase.ts` | `useDataTable.ts` |
| Logic, config, schema, API | `camelCase.ts` | `productApi.ts` |
| Redux slice | `<domain>Slice.ts` | `productSlice.ts` |
| Domain folder | singular `camelCase` | `features/product/` |
| Route segment | URL-friendly kebab-case when needed | `app/dashboard/react-query/` |
| Next.js special file | framework-defined name | `page.tsx`, `not-found.tsx` |

Do not add dotted file roles such as `product.api.ts`, generic `index.ts` barrels, or kebab-case application filenames. Framework special files, URL segments, and `instrumentation-client.ts` are intentional exceptions.

## Redux Toolkit

- `core/store/store.ts` exports `makeStore`; never export a singleton store.
- `core/store/provider.tsx` creates one store per request/client session.
- `core/store/hooks.ts` exports typed Redux hooks.
- `core/store/slices/<domain>Slice.ts` owns the domain state, `createAsyncThunk` workflows, reducers, and selectors.
- Slice state includes server results, request status, errors, pagination metadata, and related UI workflow state.
- `services/api/<domain>/<domain>Api.ts` contains backend calls only and must not import Redux.
- Components never call API transport functions directly. They dispatch thunks and read selectors.
- Server Components may call an API transport function for the initial read, then a feature provider hydrates the matching slice to prevent a duplicate client request.
- Keep URL-owned filters and pagination in nuqs; the slice stores the result for the current URL state.

## Adding a Domain

```text
src/services/api/order/
|-- orderApi.ts
|-- orderTypes.ts
`-- orderMock.ts

src/core/store/slices/
`-- orderSlice.ts

src/features/order/
|-- components/
|-- constants/
`-- schemas/
```

1. Define request and response contracts in `orderTypes.ts`.
2. Add backend-only async functions in `orderApi.ts`.
3. Create `orderSlice.ts` with thunks, state, lifecycle reducers, actions, and selectors.
4. Register `orderReducer` in `core/store/store.ts`.
5. Dispatch thunks and read selectors from feature components.
6. Hydrate the slice from the Server Component when an initial server read is useful.

## Performance Rules

- Prefer Server Components for initial reads and keep client boundaries narrow.
- Hydrate slices with initial server data to avoid duplicate requests.
- Cancel obsolete list thunks when filters change and ignore stale request IDs.
- Keep TanStack Query scoped to the demo that requires it.
- Keep table URL state in nuqs with shallow updates.
- Import concrete modules so unrelated domains stay outside route bundles.
- Pass only required serializable fields across Server/Client boundaries.
