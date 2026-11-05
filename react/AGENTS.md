# Project instructions

This is the standalone React/Vite copy of the sibling `NT-dashboard` project. Keep it deployable as static files from `dist` without a Next.js or Node.js runtime on the server.

## Stack and structure

- React 19, TypeScript, Vite, React Router 7, Redux Toolkit, Tailwind CSS 4.
- Preserve the copied domain boundaries: `src/app` for routes, `src/core` for providers/store/navigation, `src/features` for domain UI, `src/services` for data, and `src/shared` for reusable code.
- Route pages live in `src/app/**/index.tsx`. `src/app/ReactApp.tsx` registers them; `src/app/DashboardLayout.tsx` renders the dashboard shell.
- Keep existing Redux slice and thunk behavior. Browser-local demo persistence lives in `src/services/api`.
- Existing `next/link`, `next/image`, and `next/navigation` imports are mapped to the compatibility layer in `src/shared/compat` by Vite and TypeScript aliases. Do not add new Next.js dependencies.
- Use `@core/*`, `@features/*`, `@services/*`, and `@shared/*` aliases for new imports.

## Verification

Run `npm run typecheck`, `npm run lint`, and `npm run build` after structural changes. `npm run build` must create `dist/index.html`; only `dist` is uploaded to the static host. Preserve deep-route fallback to `index.html` in server configuration.

## Project UI skill

For dashboard UI, page, card, chart, table, loading, motion, hover, or appearance-setting work, read and follow [`.agents/skills/nt-dashboard-design-system/SKILL.md`](./.agents/skills/nt-dashboard-design-system/SKILL.md). It is the React application's visual continuity contract. Do not apply it to the sibling `next` template unless the user explicitly asks.
