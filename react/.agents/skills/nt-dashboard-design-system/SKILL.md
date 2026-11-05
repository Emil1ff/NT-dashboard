---
name: nt-dashboard-design-system
description: Preserve and extend the established NT Dashboard visual language in the React/Vite app. Use for dashboard pages, cards, charts, tables, loading states, hover interactions, appearance settings, and other UI work; do not use for backend-only changes.
---

# NT Dashboard Design System

Work only in the `react` application. Treat the sibling `next` directory as a template/reference unless the user explicitly asks to change it.

## Continue the Existing Page

- Inspect the nearest completed feature before designing a new page. The overview feature is the interaction reference; table/form pages are the structural reference for their own type.
- Preserve `PageContainer`, existing shadcn/Base UI primitives, theme tokens, spacing rhythm, radius, typography, and responsive behavior. Do not introduce a parallel component system or hard-coded palette.
- Keep route files thin. Put domain UI in `src/features`, reusable UI in `src/shared`, preferences in `src/shared/lib`, and page composition in `src/app`.
- Register icons in `src/shared/components/Icons.tsx`; use the project aliases for imports.

## Motion and Interaction

- Page entrance motion should be restrained: fade/short vertical slide with stagger only where it clarifies loading order.
- Use approximately 200 ms for small controls and 300 ms for cards or grouped surfaces, normally with `ease-out`.
- In Tailwind CSS 4, `translate`, `scale`, and `rotate` are individual CSS properties. Include the property actually being animated, for example `transition-[translate,box-shadow]` or `transition-[scale,rotate]`; `transition-[transform]` alone causes a visible jump.
- Pair movement with subtle border, shadow, background, or text-color changes. Avoid large zooms, excessive glow, and layout-changing animation.
- Preserve keyboard focus and `prefers-reduced-motion` behavior.

## Page Completion Standard

- Never leave a navigation destination as a generic “preparing” placeholder when the requested source content is known. Rebuild that content with the current dashboard primitives and visual language rather than copying the legacy styling.
- Preserve the source page's information architecture: fields, table columns, statuses, actions, empty states, and meaningful demo records. Modernize presentation without deleting domain content.
- Every completed page needs a purposeful initial state, empty state, responsive layout, keyboard-accessible actions, and realistic localized content in Azerbaijani, English, and Russian.

## List Pages

- This is an app-wide rule, not a management-module convention. Every list page in the React application must use the shared list infrastructure in `src/shared/components/dataTable`.
- Use `DataListTable` as the canonical table shell. It owns `DataTable`, `DataTableToolbar`, and `useDataTable` integration. Use `DataTableActionGroup` for responsive toolbar actions and `DataTableExportButtons` for CSV, Excel, PDF, and print behavior; do not duplicate these implementations inside a feature.
- Use `PageContainer` with `scrollMode='contained'` around full-height lists. Do not rebuild lists from a standalone `Card` and primitive `Table`.
- Reuse the shared responsive action grouping, pinned action column, view options, filtering, pagination, desktop table, and mobile card behavior. Put domain differences into feature-owned column definitions, data adapters, row actions, and dialogs rather than duplicating the table shell.
- Name the row-action column `actions`, keep it pinned to the end, and rely on the shared DataTable alignment. Preserve a small end gutter so the header and controls never collide visually with the vertical scrollbar.
- Use an `ID` column backed by the record's real identifier. Do not use `#`, `S/s`, `No.`, or the current row index as a substitute for an entity ID.
- Include the actions the domain needs: create, refresh, search, export/print where present in the source, and accessible row actions. Tables must handle populated and empty data without changing the page layout unexpectedly.
- Action sets are domain configuration, not a universal fixed bundle. Preserve the source page's actions; for example, do not add export/print buttons to a page that only has create and refresh.
- Use the overview page only as the motion reference. Keep toolbar filters and action buttons stable on entry; apply restrained entrance motion to the table/card data surface only.

## Form Pages

- For list-owned create and edit flows, use the shared shadcn/Base UI `Dialog` pattern established by `UserFormSheet`: fixed header, scrollable form body, and fixed footer. Do not add a separate `/new` or `/edit` route unless the user explicitly requests a standalone page.
- Create one feature-owned, configurable form dialog and reuse it for create/edit and across related entity lists. Keep route files thin and do not duplicate dialog shells per page.
- Dialog dimensions must follow content density. Use a compact auto-height dialog for one or two fields, a medium dialog for moderate forms, and a wider scrollable dialog only for dense multi-column forms; never force a sparse form to full viewport height.
- Group fields responsively from one column to the source layout's multi-column structure.
- Preserve required fields, select/radio/switch semantics, helper text, validation, save, and cancel behavior from the source page.
- Animate the form surface, field content, and action footer with restrained staggered entrance motion consistent with the overview page.
- Use shared `Field`, `Input`, `Select`, `RadioGroup`, `Switch`, and `Button` components. Keep labels associated with controls and required state visible.

## Appearance Preferences

- Follow the `useSyncExternalStore`, localStorage, custom change-event pattern used by the preference modules.
- Defaults must be safe and immediately usable. Persist changes, react across tabs, and retain an in-memory fallback when storage is unavailable.
- Add localized Azerbaijani, English, and Russian labels for every visible setting.

## Verification

- Verify the interaction in a real browser, including the transition midpoint rather than only its final state.
- Run `npm run typecheck`, `npm run lint`, and `npm run build` after structural UI changes.
- Check both light and dark modes, keyboard focus, responsive layout, and reduced motion.
