---
name: kiranism-shadcn-dashboard
description: |
  Guide for building features, pages, tables, forms, themes, navigation, Redux, and APIs in this Next.js 16 shadcn dashboard. Use whenever work touches dashboard UI, routes, features, forms, data tables, navigation, themes, providers, or application data fetching.
---

# Dashboard Development Guide

Follow [../../../docs/architecture.md](../../../docs/architecture.md) and [../../../AGENTS.md](../../../AGENTS.md). Those files are the canonical project contract.

## Naming

- React components/providers: `PascalCase.tsx`.
- Hooks, API modules, schemas, configs, utilities, and slices: `camelCase.ts`.
- Redux slice files: `<domain>Slice.ts`.
- Domain folders: singular `camelCase`.
- Do not create barrel `index.ts` files, dotted role names, or kebab-case application filenames.
- Preserve Next.js special filenames and URL route segments.

## Quick Reference

| Task | Location |
| --- | --- |
| Page | `src/app/dashboard/<route>/page.tsx` |
| Feature UI | `src/features/<domain>/components/` |
| API contracts | `src/services/api/<domain>/<domain>Types.ts` |
| Backend transport | `src/services/api/<domain>/<domain>Api.ts` |
| Development mock | `src/services/api/<domain>/<domain>Mock.ts` |
| Redux domain slice | `src/core/store/slices/<domain>Slice.ts` |
| Zod schema | `src/features/<domain>/schemas/<domain>Schema.ts` |
| Filter options | `src/features/<domain>/constants/` |
| Navigation | `src/core/config/navConfig.ts` |
| Search params | `src/shared/lib/searchParams.ts` |
| Store | `src/core/store/store.ts` |
| Store provider | `src/core/store/provider.tsx` |
| Theme registry | `src/shared/components/themes/themeConfig.ts` |
| Icons | `src/shared/components/Icons.tsx` |

## Adding a Feature

For an `order` domain:

1. Create `src/services/api/order/orderTypes.ts` for contracts.
2. Create `src/services/api/order/orderApi.ts` with backend-only async functions.
3. Keep a development mock in `src/services/api/order/orderMock.ts` only when needed.
4. Create `src/core/store/slices/orderSlice.ts` with thunks, state, reducers, and selectors.
5. Register `orderReducer` in `src/core/store/store.ts`.
6. Create feature UI under `src/features/order/components`.
7. Add schemas and constants inside the feature.
8. Create the route at `src/app/dashboard/orders/page.tsx`.
9. Add navigation in `src/core/config/navConfig.ts`.

## API Transport Pattern

API files communicate with the backend and return typed promises. They never import Redux:

```ts
'use server';

import type { OrderFilters, OrdersResponse } from './orderTypes';

export async function getOrders(filters: OrderFilters): Promise<OrdersResponse> {
  return backend.getOrders(filters);
}
```

Client components must not call these functions directly. Server Components may call them for an initial read.

## Redux Slice Pattern

Slices own domain data, async workflows, loading, errors, reducers, selectors, and related UI state:

```ts
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getOrders } from '@services/api/order/orderApi';
import type { OrderFilters, OrdersResponse } from '@services/api/order/orderTypes';

export const fetchOrders = createAsyncThunk<OrdersResponse, OrderFilters>(
  'order/fetchOrders',
  (filters) => getOrders(filters)
);

const orderSlice = createSlice({
  name: 'order',
  initialState: {
    items: [],
    status: 'idle' as 'idle' | 'loading' | 'succeeded' | 'failed',
    error: null as string | null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.items = action.payload.orders;
        state.status = 'succeeded';
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message ?? 'Request failed';
      });
  }
});

export const orderReducer = orderSlice.reducer;
```

- Register every reducer explicitly in `store.ts`.
- Export thunks, generated actions, and selectors from the concrete slice file.
- Components dispatch thunks with `useAppDispatch` and read narrow selectors with `useAppSelector`.
- Keep filters and pagination in nuqs when they belong to the URL.
- Cancel obsolete list thunks when filters change and ignore stale request IDs.

## Server Hydration and Feature Providers

- Fetch initial data in a Server Component through `<domain>Api.ts`.
- Pass only required serializable data to a feature provider.
- The feature provider dispatches a hydration action before the client table renders.
- Keep the provider inside the owning feature, not in the global providers folder.
- Do not create `app/api` for internal reads or mutations. Add route handlers only for public REST endpoints, external clients, or webhooks.

## Forms

- Use `useAppForm` from `@shared/lib/form`.
- Use the registered fields in `@shared/components/forms/fields`.
- Put Zod schemas in the owning feature.
- Submit by dispatching the domain create/update thunk and calling `.unwrap()`.
- Keep navigation, toasts, and closing dialogs in the component.
- Use the slice request status for loading buttons.

## Data Tables

- Shared table primitives live in `src/shared/components/dataTable`.
- Domain table files live in a descriptive feature folder such as `components/orderTable`.
- Use descriptive PascalCase filenames.
- Keep pagination, filters, and sorting in nuqs with shallow updates.
- Dispatch a list thunk only when the serialized filter key changes.

## Pages

- Route files should be thin composition layers.
- Use `PageContainer` from `@core/layout/PageContainer` for headers and layout.
- Server Components are the default.
- Keep ordinary dashboard widgets in the owning feature instead of creating a parallel route per widget.
- Reserve parallel routes for independent navigation states such as intercepted modals.

## Navigation, Icons, and Themes

- Configure navigation in `src/core/config/navConfig.ts`.
- Register every icon in `src/shared/components/Icons.tsx`; never import icon packages directly elsewhere.
- Theme CSS lives under `src/shared/styles/themes` and is registered in `themeConfig.ts`.

## Performance

- Keep client components narrow.
- Hydrate the Redux slice with initial RSC data to prevent duplicate requests.
- Subscribe to narrow derived selectors instead of entire slice objects.
- Avoid sequential independent requests.
- Import concrete modules; do not add barrels.
- Do not place route-only providers at the application root.
- Minimize data passed across Server/Client boundaries.
