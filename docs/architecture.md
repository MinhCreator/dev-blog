# Architecture

Frontend-only view of Kernel (`dev-blog`). The backend is the separate Express/Prisma/PostgreSQL service in `blog-backend/`; this app never imports backend modules and reaches it over HTTP.

## Runtime stack

- Next.js 16.4.6 App Router, React 19.3, TypeScript strict
- Tailwind CSS 4.3.3 (`@tailwindcss/turbopack`) + Astryx `@astryxdesign/core` v0.7.17
- React Compiler, Turbopack, `cacheComponents`, `partialPrefetching` (see `next.config.ts`)
- Bun 1.4.4 package manager

## Provider tree

`src/app/layout.tsx` renders:

```
AppTheme
└── AppLinkProvider
    └── BannerPopupProvider
        └── SessionProvider
            └── FollowProvider
                └── Suspense (ShellSkeleton)
                    └── SiteShell
                        └── {children}
                        └── ToastViewport
```

- `AppTheme` (`src/components/theme-provider.tsx`): wraps Astryx `Theme` with the `kernel` theme from `src/astryx-themes.ts`; tracks `light | dark | system` in `localStorage` key `kernel-color-mode`, mirrors resolved mode to `document.documentElement.dataset.theme`, and exposes `useColorMode()`.
- `AppLinkProvider` (`src/components/link-provider.tsx`): supplies Next `Link` to Astryx through a shim that drops Astryx's `to` prop before rendering, preventing hydration noise.
- `BannerPopupProvider` (`src/components/banner-popups.tsx`): context provider for banner popups (`info | success | warning | error` via Astryx `Banner`); renders a fixed top-right stack, auto-dismisses info/success after 5s, warning/error stay until dismissed. Exposes `useBannerPopup()`, `useBannerSuccess()`, `useBannerError()`.
- `SessionProvider` (`src/components/session.tsx`): authentication state, bookmark and reading-history state, shared `toggleBookmark` / `addToHistory` / `isBookmarked`.
- `FollowProvider` (`src/components/session.tsx`): in-memory `Set` of followed handles with optimistic `followProfile` / `unfollowProfile` calls and rollback on failure. Not persisted; resets on reload.
- `SiteShell` (`src/components/site-shell.tsx`): top nav, collapsible desktop sidebar, mobile tab bar, notifications popover, account menu, command palette, and sign-in dialog listener for `window` event `devblog:signin`.

Setup CSS is imported in `src/app/globals.css`: Tailwind layers plus `@astryxdesign/core/reset.css`, `astryx.css`, and `tailwind-theme.css`. `src/app/layout.tsx` also imports the Markdown editor/preview CSS.

## Routes and rendering model

| Route | Entry | Rendering | Data source |
|---|---|---|---|
| `/` | `src/app/page.tsx` → `home-client.tsx` | Server shell + client feed | Client `listPosts` |
| `/explore` | `src/app/explore/page.tsx` → `explore-client.tsx` | Server shell + client UI | Client `listPosts`, `listTags`, `listDiscussions` |
| `/post/[slug]` | `src/app/post/[slug]/page.tsx` | Server Component (`instant = false`) + client article islands | Server `getPost`, `listPosts` |
| `/profile/[handle]` | `src/app/profile/[handle]/page.tsx` | Server Component (`instant = false`) + client profile | Server `getProfile`; client `listPosts`, `updateMe`, uploads |
| `/tags` | `src/app/tags/page.tsx` (+ `loading.tsx`) | Async Server Component | Server `listTags`, `listPosts` |
| `/write` | `src/app/write/write-client.tsx` | Client editor | `listTags`, `presignImage`, `confirmImage`, `createPost` |
| `/discussions` | `src/app/discussions/page.tsx` | Client | `listDiscussions`, `createDiscussion` |
| `/discussions/[id]` | `src/app/discussions/[id]/page.tsx` | Client | `getDiscussion`, `createDiscussionReply` |
| `/settings` | `src/app/settings/settings-client.tsx` | Client | `updateMe`, avatar upload helpers, `logout` |
| `/admin` | `src/app/admin/admin-client.tsx` + `src/app/admin/tabs/*` | Client, admin-gated UI, tabbed (Overview/Users/Posts/Discussions/Tags/Images/Audit); one module per tab under `tabs/`; shared `SearchInput`/`ActionTooltip`/`BulkDeleteBar`/`PaginationControls` in `tabs/helpers.tsx`; row selection + bulk delete, debounced search, confirm dialogs, banner popups | `getAdminStats`, `listUsers`, `updateUser`, `revokeUserSessions`, `listAdminPosts`, `updatePost`, `deletePost`, `bulkDeletePosts`, `listDiscussions`, `updateDiscussion`, `setDiscussionAnswered`, `deleteDiscussion`, `bulkDeleteDiscussions`, `listTags`, `createTag`, `updateTag`, `deleteTag`, `bulkDeleteTags`, `listImages`, `deleteImage`, `bulkDeleteImages`, `listAuditEvents` |
| `/api/proxy/[...path]` | `src/app/api/proxy/[...path]/route.ts` | Route Handler | Forwards to `BACKEND_URL` |

Server-rendered routes fetch directly from `BACKEND_URL` through `src/lib/api.ts` (relative URLs cannot be fetched on the server). `post/[slug]` and `profile/[handle]` explicitly opt out of instant navigation with `export const instant = false`.

## Request paths

```
Browser (client component)
  → /api/proxy/<path>?<query>
  → Route Handler forwards to ${BACKEND_URL}/<path>?<query>
  → Kernel Blog API

Server Component
  → ${BACKEND_URL}/<path>?<query>
  → Kernel Blog API
```

`src/app/api/proxy/[...path]/route.ts`:

- Exports handlers for `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
- Reads `process.env.BACKEND_URL`; returns `500 { error: "Backend not configured" }` when missing.
- Forwards the query string and request body (`arrayBuffer` for non-GET/HEAD).
- Copies request headers except `host` and `content-length`.
- Uses `redirect: "manual"` and `cache: "no-store"` so presigned-image `302` `Location` responses pass through.
- Strips hop-by-hop headers plus `content-encoding` and `content-length`; appends every `Set-Cookie` header separately.

The proxy adds no authorization logic; the backend enforces ownership and roles. The admin dashboard's role check is a UI gate only.

## Authentication and local state

- Backend issues JWT access/refresh: refresh cookie is HttpOnly; the frontend keeps the access token in memory (`setAccessToken` / `getAccessToken`) and in `localStorage` under `devblog_access_token`.
- `request()` sends `Authorization: Bearer <token>` when present and always sets `credentials: "include"` so cookies travel through the proxy/backend.
- On mount, `SessionProvider` reads the stored token, calls `authMe()` to validate it, and clears the token if invalid. Sign-in/register comes from `AuthForm` (`authLogin` / `authRegister`) and calls `login(token, user)`.
- Logout calls `authLogout()`, clears token, user, bookmarks, and history, and removes the three `devblog_*` localStorage keys.
- `authRefresh` exists in the API client but is not currently wired into the provider; session restore relies on `authMe()`.
- Bookmarks (`devblog_bookmarks`) and reading history (`devblog_history`) are JSON arrays of `Post` stored in `localStorage`; both are persisted by effects in `SessionProvider`.
- Page-specific state keys: `kernel-color-mode` (theme).

## Images and uploads

Flow used by write, profile, and settings:

1. `presignImage({ purpose, contentType, sizeBytes, entityType?, entityId? })` creates an upload intent and returns `{ id, uploadUrl, storagePath, headers, ... }`.
2. The browser uploads bytes directly to R2 with `XMLHttpRequest` `PUT` and reports progress.
3. `confirmImage(id)` marks the upload complete.

Persistence differs per surface (current behavior):

- **Article cover** (`write-client.tsx`): sends `coverSeed: storagePath` and `coverAlt` to `createPost`. The backend expands `coverSeed` with its `IMAGE_DNS` when serializing a post, so `post.cover.seed` can be an absolute URL. `ArticleCover` renders a remote `cover.seed` with `next/image`; otherwise it falls back to `coverUrl(seed, ...)` (picsum) or the generated `.k-cover` artwork when no cover exists.
- **Profile avatar/cover** (`profile-client.tsx`): calls `updateMe({ avatarUrl | coverUrl: storagePath })` (the profile stores the raw storage path, not the resolved URL).
- **Settings avatar** (`settings-client.tsx`): calls `updateMe({ avatarUrl: "https://wmsos.dpdns.org/" + storagePath })`.
- `getImageContentUrl(id)` resolves `/uploads/images/:id/content` through a manual `302` `Location` lookup; it is exported but currently unused by UI code.

Allowed image hosts in `next.config.ts` `images.remotePatterns`: `picsum.photos`, `fastly.picsum.photos`, `wmsos.dpdns.org`.

## Notifications, search, theme

- **Notifications**: `SiteShell` polls `listNotifications()` immediately and every 60 seconds while signed in, stores mapped items plus `unreadCount`, and fails silently. "Mark all as read" and per-item delete toast on success.
- **Command palette**: `⌘K` / `Ctrl+K` opens Astryx `CommandPalette`; `createCombinedSearchSource()` queries posts (5), tags (4), people (4), discussions (3) for queries of at least 2 characters. Result IDs encode destination (`post-`, `tag-`, `user-`, `discussion-`) and `SiteShell` routes directly.
- **Themes**: `kernel` is the default theme (`src/astryx-themes.ts`), with `neutral` and `patchwork` also registered. Theme files under `src/themes/` and `src/astryx-themes.ts` are generated; never edit manually. Token-driven utilities and custom `.k-*` helpers live in `src/app/globals.css`.
- **Locale/date formatting**: `formatDate` (`src/lib/content.ts`) uses UTC `en-US` `Mon d` formatting; `formatCompactNumber` / `pluralize` live in `src/lib/format.ts`.

## Global CSS helpers

`src/app/globals.css` defines the mobile tab-bar clearance and theme-aware artwork hooks:

- `.k-tab-safe`: bottom padding for the fixed mobile tab bar; `scroll-padding-bottom` is set below `1024px`.
- `.k-balance`, `.k-pretty`: text wrapping helpers.
- `.k-article pre`: horizontal scrolling for long code blocks.
- `.k-cover`, `.k-cover-glyph`: generated fallback cover treatment.
- `.k-nav-item`: active sidebar indicator.
- `.k-grid`: dotted profile-cover backdrop.
- `.no-scrollbar`: hidden scrollbars.
- Below `1024px`, `.astryx-layout-panel` is hidden globally; rails must keep content accessible elsewhere.

## Backend boundary

`BACKEND_URL` points to the Kernel Blog API root (e.g. `http://localhost:3000/api` or a deployed URL). The frontend calls paths such as `/posts`, `/tags`, `/users/me`, `/uploads/images/...`, `/notifications`, `/admin/stats`, `/audit`. For the backend's data model, permissions, rate limits, upload rules, and deployment, read `blog-backend/README.md` and `blog-backend/docs/`.
