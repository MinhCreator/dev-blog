# Development

## Prerequisites

- Bun 1.4.4
- A running Kernel Blog API backend (local `blog-backend/` or deployed URL)
- No Node version pin beyond what Bun provides; TypeScript/Next are installed via `bun install`

## Setup

```bash
bun install
cp .env.example .env
# edit .env if the backend is not at http://localhost:3000/api
bun dev
```

Local port collision: the backend also defaults to port `3000`. Run the backend on another `PORT` and point `BACKEND_URL` at it, or run Next on another port (`bunx next dev -p 3001`).

### Environment

Only one frontend variable is read:

```bash
BACKEND_URL=http://localhost:3000/api
```

- Server-only: used by Server Components and `/api/proxy/*` at runtime. Do not rename to `NEXT_PUBLIC_*` or expose it to browser code.
- If unset, server-side calls fall back to `http://localhost:3000/api`; the proxy returns `500 { error: "Backend not configured" }` when `BACKEND_URL` is absent at proxy runtime.
- Production: set `BACKEND_URL` in the hosting provider (e.g. Vercel dashboard).
- If the backend's image host changes, update `images.remotePatterns` in `next.config.ts` and any hardcoded URL in `src/app/settings/settings-client.tsx`.

## Commands

| Command | Purpose |
|---|---|
| `bun dev` | Next dev server (Turbopack), `http://localhost:3000` |
| `bun build` | Production build |
| `bun start` | Serve production build |
| `bun lint` | ESLint |
| `bunx tsc --noEmit` | TypeScript strict check |
| `bunx astryx doctor --built <dir>` | Validate production build/theme integration (required before delivery) |

There is no frontend test suite currently. Use `bun lint` and `bunx tsc --noEmit` for code changes, `bun build` when changing routes/config/bundling, and browser verification for UI work.

## Astryx workflow

- Read component props with `bunx astryx component <Name>`; read template examples with `bunx astryx template <Block>`.
- Start new pages from templates when practical: `bunx astryx build "<idea>"` → `bunx astryx template <name> <path>`.
- Theme changes go through the theme editor, never hand-edited `:root` overrides or generated files:
  `bunx astryx experimental theme editor new <name> --like neutral` → `editor set <name> <thing> <value>` or `editor how "<ask>"` → `bunx astryx theme add <name>` → inspect `editor show <name> --png`.
- Generated files ignored by ESLint and not hand-edited: `src/astryx-themes.ts`, `themes/**`, `src/themes/**`.
- Style rules: prefer Astryx props, then token-backed Tailwind utilities. No `style={{…}}`, raw `<div>`/`<span>`, imported `.css`/`@apply`, hardcoded hex/px, or arbitrary Tailwind values in components. Use `src/components/` and `src/components/ui/` primitives instead. Exceptions already present in `src/app/globals.css` (`.k-*` and component classes) are shared theme hooks, not per-page styles.

## Code map

- `src/app/`: routes, route metadata, page client components, `/api/proxy` handler.
- `src/components/`: shell, feed, cards, covers, auth, session/follow providers, theme/link providers, banner popups (`banner-popups.tsx`: `BannerPopupProvider` + `useBannerPopup`/`useBannerSuccess`/`useBannerError`).
- `src/components/ui/`: local shadcn-style primitives (`PopupModal`, badge, button, form, input, label, navigation-menu, sheet, sidebar-nav-item).
- `src/lib/api.ts`: all backend calls, Zod schemas, exported types.
- `src/lib/content.ts`: `formatDate`, `coverUrl`; `src/lib/format.ts`: compact numbers/pluralize; `src/lib/search.ts`: Astryx typeahead sources; `src/lib/searchParams.ts`: `matchesHref` / `useMatchedParams`; `src/lib/strengthChecker.ts`: password requirements; `src/lib/utils.ts`: `cn()`.
- `src/types/navType.ts`: `SearchEntry`, `Notifications`.
- `src/themes/`: generated local theme sources; `src/astryx-themes.ts`: generated registry.

## API changes

Add new backend calls to `src/lib/api.ts` instead of ad-hoc `fetch` in components. Browser code uses the same-origin proxy automatically via `getBaseUrl`; server code uses `BACKEND_URL`. If you add an endpoint that returns binary or redirects, account for the proxy's manual redirect and header stripping in `src/app/api/proxy/[...path]/route.ts`.

## Data seeding

`db-seeding/` holds a standalone Python seeder for the Supabase Postgres database (idempotent: upserts users by email, tags/posts by slug). Setup and usage in `db-seeding/README.md`; the backend's own JS seeder (`blog-backend/prisma/seed.js`, `bun seed`) remains the primary path.

## Docs maintenance

- `README.md`: project overview, features, commands, environment, deployment.
- `AGENTS.md`: agent-facing rules, structure, conventions, critical pitfalls. Keep the Next.js and Astryx generated blocks at the top/bottom intact.
- `docs/`: deeper reference (`architecture.md`, `api-client.md`, `features.md`, `development.md`).
- Update these when routes, environment variables, standard flows, or shared conventions change. Do not log session narratives or speculative plans here.
