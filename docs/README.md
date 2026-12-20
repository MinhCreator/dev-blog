# Kernel Frontend Docs

This directory documents the Next.js frontend in `dev-blog`. Backend documentation lives in `blog-backend/docs/` and `blog-backend/README.md`.

| Doc | Contents |
|---|---|
| [architecture.md](./architecture.md) | Provider tree, rendering model, route map, request paths, auth/session state, uploads, notifications, search, theme, globals |
| [api-client.md](./api-client.md) | `src/lib/api.ts` behavior, endpoint/function reference, exported types, proxy contract |
| [features.md](./features.md) | Shell and every route: data fetch, controls, sorting/filtering, upload flow, tabbed admin dashboard (users/posts/discussions/tags/images/audit — search, bulk delete, confirm dialogs, tooltips, banner popups), empty/error states |
| [development.md](./development.md) | Setup, environment, commands, Astryx/theme workflow, code map, verification expectations |

Start with [README.md](../README.md) for the project overview, then use these docs when changing routes, shared flows, or API calls.
