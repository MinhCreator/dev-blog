# Kernel Dev Blog

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)

A Next.js 16 App Router developer community platform ("Kernel") for technical articles, tutorials, open-source write-ups, and discussions. Built with React 19, TypeScript, Tailwind CSS 4, and the Astryx design system (v0.7.17). Package manager: bun 1.4.4.

## Preview

![Kernel Dev Blog home feed](./public/preview/home.png)

The frontend consumes the separate **Kernel Blog API** backend (`blog-backend/`, Express 5 + Prisma 7 + PostgreSQL) over HTTP. Browser requests go through the same-origin proxy route `src/app/api/proxy/[...path]/route.ts`, which forwards to server-only `BACKEND_URL` (default `http://localhost:3000/api`); Server Components call `BACKEND_URL` directly. Auth uses JWT access/refresh tokens: the backend sets HttpOnly refresh cookies, while the frontend stores the access token in memory and `localStorage` (`devblog_access_token`) and sends it as `Authorization: Bearer`.

## Features

- **Home feed** — tabs (For you, Following, Latest, Trending, Bookmarks, Reading history), featured article, topic filter, pagination, bookmarks and reading history persisted in `localStorage`.
- **Articles** — cover artwork, tags, reactions, bookmark toggle, share/copy link, author follow card, comments with replies and reactions, reading-history tracking, table of contents / related rail on desktop.
- **Explore** — search, sort and reading-time filters, trending topics, topic results, discussions, and featured developers.
- **Discussions** — thread listing, create form, detail view with replies.
- **Tags** — tag index with article counts and people to follow.
- **Write** — Markdown editor (`@uiw/react-markdown-editor` / CodeMirror) with live preview, cover upload, tag selection, local draft autosave indicator, publish.
- **Profiles** — cover and avatar upload, follow/unfollow, articles/bookmarks/about tabs, stats, 12-week publishing activity, social links.
- **Settings** — per-field profile editing, avatar upload, notification preference toggle, sign out.
- **Admin** (`/admin`, role-gated) — tabbed dashboard: overview stat tiles, user management (search, role, active, revoke sessions), post management (status filter, search, edit, delete incl. drafts, bulk delete), discussion management (answered filter, search, edit title/tags, mark answered/reopen, delete, bulk delete), tag management (search, create, edit, delete, bulk delete), image management (status filter, search, thumbnail preview, delete, bulk delete), paginated audit log (action search); debounced search bars, row-selection checkboxes, hover tooltips on actions, confirm dialogs on destructive actions, banner popups for feedback, and go-to-page pagination.
- **Shell** — responsive navigation, collapsible desktop sidebar, mobile top nav + fixed bottom tab bar, command palette (`⌘K` / `Ctrl+K`), notifications popover with unread state and 60s polling, light/dark/system theme toggle.
- **Image uploads** — presigned direct-to-R2 upload flow (`presignImage` → XHR PUT with progress → `confirmImage`) for article covers, avatars, and profile covers.

---

## Tech Stack (Frontend)

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16.4.6 (App Router, React Compiler enabled, Turbopack, `cacheComponents`, `partialPrefetching`) |
| React | React 19.3.0 / React DOM 19.3.0 |
| Styling | Tailwind CSS 4.3.3 with `@tailwindcss/turbopack`; StyleX via `@stylexjs/stylex` |
| Design System | `@astryxdesign/core` + `@astryxdesign/cli` v0.7.17 |
| Themes | `neutral` (from `@astryxdesign/theme-neutral`), `kernel` (default, local), `patchwork` (local) |
| UI Components | shadcn-style components in `src/components/ui/` built with `class-variance-authority`, `clsx`, `tailwind-merge`, `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-navigation-menu` |
| Editor | `@uiw/react-markdown-editor` 6.1.4 (CodeMirror) |
| Fonts | Inter, IBM Plex Mono, IBM Plex Sans, JetBrains Mono, Space Grotesk (via `@fontsource`) |
| Icons | lucide-react, @heroicons/react, simple-icons |
| Validation | zod (types/schemas in `src/lib/api.ts`) |
| Lint | ESLint 9 with `eslint-config-next` (core-web-vitals + typescript rules) |
| TypeScript | TypeScript 5, strict, path alias `@/*` → `./src/*` |

---

## Project Structure

```
dev-blog/
├── src/
│   ├── app/                    # App Router routes
│   │   ├── page.tsx            # Home ("Feed") — server page wrapping home-client.tsx
│   │   ├── layout.tsx          # Root layout: providers, metadata, viewport, Suspense shell
│   │   ├── globals.css         # Tailwind layers, Astryx CSS imports, .k-* utilities
│   │   ├── home-client.tsx     # Home feed client component
│   │   ├── api/proxy/
│   │   │   └── [...path]/route.ts  # Same-origin API proxy to BACKEND_URL
│   │   ├── explore/            # /explore — search, filters, topics, discussions, developers
│   │   ├── post/[slug]/        # Article page + client interactions
│   │   ├── profile/[handle]/   # Profile page (cover/avatar upload, tabs, activity)
│   │   ├── tags/               # /tags — server tag index + loading.tsx
│   │   ├── write/              # /write — Markdown editor, cover upload, tags, publish
│   │   ├── discussions/        # /discussions and /discussions/[id] (client)
│   │   ├── settings/           # /settings — profile, notifications, account
│   │   └── admin/              # /admin — role-gated tabbed dashboard
│   │       ├── admin-client.tsx  # Entry: admin gates + dashboard shell (tabs, stats)
│   │       └── tabs/           # One module per tab: overview, users, posts, discussions, tags, images, audit + helpers.tsx (SearchInput, ActionTooltip, BulkDeleteBar, PaginationControls, useDebouncedValue)
│   ├── components/             # Shared UI components
│   │   ├── site-shell.tsx      # App shell: nav, sidebar, notifications, command palette, auth dialog
│   │   ├── banner-popups.tsx   # BannerPopupProvider + useBannerPopup/useBannerSuccess/useBannerError (Astryx Banner)
│   │   ├── home-view.tsx       # Feed layout (featured, tabs, pagination, empty states)
│   │   ├── home-rail.tsx       # Right rail: topics, people to follow, popular developers, digest
│   │   ├── post-card.tsx       # Post preview row
│   │   ├── article-cover.tsx   # Uploaded cover or deterministic token-driven cover
│   │   ├── session.tsx         # Auth state, bookmarks/history persistence, follow state
│   │   ├── theme-provider.tsx  # Astryx theme + color mode provider
│   │   ├── link-provider.tsx   # Next Link shim for Astryx links
│   │   ├── logo.tsx            # Kernel mark + wordmark
│   │   ├── mobile-tab-bar.tsx  # Fixed bottom tab bar below lg
│   │   ├── eyebrow.tsx         # Section eyebrow/label
│   │   ├── auth-form.tsx       # Sign in / create account dialog
│   │   ├── page-heading.tsx    # Page header with title, description, actions
│   │   └── ui/                 # shadcn-style primitives
│   │       ├── PopupModal.tsx
│   │       ├── badge.tsx
│   │       ├── button.tsx
│   │       ├── form.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── navigation-menu.tsx
│   │       ├── sheet.tsx
│   │       └── sidebar-nav-item.tsx
│   ├── lib/                    # Core utilities
│   │   ├── api.ts              # Fetch client, Zod schemas/types, API functions
│   │   ├── content.ts          # Sync helpers: formatDate, coverUrl
│   │   ├── format.ts           # formatCompactNumber, pluralize
│   │   ├── search.ts           # Combined + per-type command-palette search sources
│   │   ├── searchParams.ts     # matchesHref / useMatchedParams
│   │   ├── strengthChecker.ts  # Password strength requirements
│   │   └── utils.ts            # cn() className helper
│   ├── types/                  # TypeScript types
│   │   └── navType.ts          # SearchEntry, Notifications
│   ├── themes/                 # Local Astryx themes
│   │   ├── kernel/             # Default theme (colors, fonts, variants)
│   │   └── patchwork/          # Alternative theme
│   └── astryx-themes.ts        # Generated theme registry (do not edit manually)
├── public/                     # Static assets (svg icons)
├── docs/                       # Frontend docs: architecture, api-client, features, development
├── db-seeding/                 # Python data seeding for Supabase (seed.py + requirements.txt + README)
├── blog-backend/               # Separate Express 5 + Prisma 7 + PostgreSQL API (own README/AGENTS.md)
├── next.config.ts              # Next config (images, cacheComponents, partialPrefetching, reactCompiler, turbopack)
├── tailwind.config.js          # Tailwind config (content path only)
├── babel.config.js             # StyleX babel plugin (untracked, not committed)
├── components.json             # shadcn config (untracked)
├── eslint.config.mjs           # ESLint flat config
├── tsconfig.json               # TypeScript config
├── .env.example                # Environment template
├── package.json
└── bun.lock
```

---

## Conventions (Astryx v0.7.17)

- **No `<div>`** — components handle all layout and spacing.
- **Buttons, Badges, Tokens, Tabs** take text in `label`; `Text`, `Heading`, `Link` take `children`.
- **Booleans** start with `is`/`has` (`isOpen`, `isDisabled`). Every input takes `value` and `onChange`.
- **Style with component props first**, then Tailwind utilities backed by tokens. No `style={{…}}`, no raw `<span>`, no imported `.css`/`@apply`, no hardcoded/arbitrary values (`bg-[#fff]`, `p-[13px]`).
- **Themes**: palettes, custom colors, fonts, corners, spacing go through the theme (`astryx experimental theme editor`), never `:root` overrides. A change to one kind of part (sidebar, selected item, form gaps) is a theme change (`editor set <name> <thing> <value>` / `editor how "<ask>"`), not per-page props.
- **Dense data** = rows (`Table`, `List/Item`), not Card-wrapped lists. `Badge` = counts only.
- **Mobile**: fixed bottom tab bar below `lg`; pages with scrollable content use `k-tab-safe` bottom padding; `.astryx-layout-panel` rails are hidden below `lg` (max-width 1023px); top-nav Home/Explore items hide below `md`; interactive targets ≥ 48px where practical.
- Before delivering a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
- **Generated/ignored**: `src/astryx-themes.ts` and `themes/**` are produced by `astryx theme` / theme editor — eslint ignores them; do not edit manually.

---

## Frontend API Client (`src/lib/api.ts`)

Fetch client using Zod-defined types/schemas (`Author`, `Post`, `Comment`) in `src/lib/api.ts`.

- **Browser**: requests go to same-origin `/api/proxy/*`. The proxy route forwards method, query string, request body, and `Authorization` headers to `BACKEND_URL`, strips hop-by-hop headers, preserves multiple `Set-Cookie` headers, and uses `redirect: "manual"` + `cache: "no-store"` (so presigned image `302` responses pass through).
- **Server Components**: calls `BACKEND_URL` directly (default `http://localhost:3000/api`).
- Access token stored in memory and `localStorage` (`devblog_access_token`), sent as `Authorization: Bearer`. Bookmarks (`devblog_bookmarks`) and reading history (`devblog_history`) persist in `localStorage`; session hydrates via `authMe()`.

- **Auth**: `authLogin`, `authRegister`, `authMe`, `authRefresh` (unused by session provider), `authLogout`
- **Posts**: `listPosts`, `getPost`, `createPost`, `updatePost`, `deletePost`, `bulkDeletePosts`, `togglePostReaction`, `searchPosts`, `getTrendingTags`, `getTrendingTopics`, `getPopularDevelopers`, `getWeeklyHighlights`, `listAdminPosts` (admin listing incl. drafts, `q` search)
- **Tags**: `listTags` (`q` search), `getTag`, `searchTags`, `createTag`, `updateTag`, `deleteTag`, `bulkDeleteTags`
- **Profiles & Users**: `getProfile`, `followProfile`, `unfollowProfile`, `searchProfiles`, `updateMe`, `updateUser`, `listUsers`, `revokeUserSessions`
- **Admin/Audit**: `getAdminStats`, `listAuditEvents`
- **Comments**: `listComments`, `createComment`, `toggleCommentReaction`
- **Uploads**: `presignImage`, `confirmImage`, `getImageContentUrl` (exported, currently unused), `listImages` (`q` search), `deleteImage`, `bulkDeleteImages`
- **Discussions**: `listDiscussions` (`q` search), `getDiscussion`, `createDiscussion`, `createDiscussionReply`, `searchDiscussions`, `deleteDiscussion`, `bulkDeleteDiscussions`, `setDiscussionAnswered`, `updateDiscussion` (title/tagSlugs/isAnswered)
- **Notifications**: `listNotifications`, `markNotificationRead`, `markAllNotificationsRead`, `deleteNotification`

Types exported: `Author`, `Post`, `Comment`, `PresignedImage`, `AdminUser`, `AdminStats`, `AuditEvent`, `NotificationItem`, `DiscussionItem`, `ImageItem`, `TagItem`.

---

## Content utilities (`src/lib/content.ts`)

All user-facing content comes from the Kernel Blog API via `@/lib/api`. `content.ts` holds only sync helpers: `formatDate` and `coverUrl` (picsum fallback for seeded covers). `format.ts` holds compact-number/pluralization helpers. No mock data remains.

---

## Documentation

- [Frontend docs index](./docs/README.md)
- [Architecture](./docs/architecture.md)
- [API client](./docs/api-client.md)
- [Features and routes](./docs/features.md)
- [Development](./docs/development.md)

---

## Commands (run with `bun`)

| Command | Description |
|---------|-------------|
| `bun dev` | Dev server (Turbopack), http://localhost:3000 |
| `bun build` | Production build |
| `bun start` | Production server |
| `bun lint` | ESLint |
| `bunx tsc --noEmit` | TypeScript check |
| `astryx <cmd>` | Astryx CLI (see below) |

**Astryx CLI** (run as `bunx astryx <cmd>`):

| Command | Description |
|---------|-------------|
| `build "<idea>"` | Scaffold from template |
| `template <name> <path>` | Scaffold a template to a path |
| `component <Name>` | Read component props |
| `search "<query>"` | Find component / hook / doc / template |
| `discover <words>` | Integrations you could add |
| `docs <topic>` | Documentation (getting-started, principles, tokens, theme, cli, authoring) |
| `theme add <name>` | Add a theme to the registry |
| `doctor --built <dir>` | Validate a production build |
| `upgrade --from <old> --apply` | Upgrade after dependency bump |
| `experimental theme editor new <name> --like neutral` | Create/edit a theme visually |

---

## Environment Variables

Copy `.env.example` to `.env` and adjust:

```bash
# Kernel Dev Blog — Frontend
# Server-only: never expose the backend origin to the browser bundle.
BACKEND_URL=http://localhost:3000/api

# Production: set in your hosting dashboard (e.g. Vercel)
# BACKEND_URL=https://your-backend.vercel.app/api
```

Notes:
- `BACKEND_URL` is read by Server Components and by `/api/proxy/*` at runtime. Browser code only calls relative `/api/proxy/*` paths.
- The backend's own default port is also `3000`; when running both locally, set the backend `PORT` to another value and point `BACKEND_URL` at it, or run Next on a different port.
- Uploaded images are served from the backend's `IMAGE_URL` host (currently `wmsos.dpdns.org`), which is allowed in `next.config.ts` `images.remotePatterns` alongside `picsum.photos`.

---

## Backend (Separate Project)

`blog-backend/` is a separate **Kernel Blog API** project (Express 5 + Prisma ORM v7 + PostgreSQL, deployed serverless or traditionally). It exposes a REST API under `/api` and `/api/v1` for auth, users, posts, tags, comments, discussions, profiles, image uploads (Cloudflare R2 presigned), notifications, and audit, reusing JWT access/refresh cookies, Postgres-backed rate-limiting (named tiers + global limiter), mutation audit, and pino logging.

It has its own `AGENTS.md`, `README.md`, `package.json`, `prisma/schema.prisma`, `docs/` (including ADRs), and tests — see `blog-backend/README.md` for full backend conventions, commands, data model, API reference, and deployment. It is **not** part of the Next.js frontend build/deploy.

---

## Known Issues

- `/api/proxy/*` requires `BACKEND_URL` in the runtime environment (e.g. Vercel). If unset or unreachable, the proxy returns `500 { error: "Backend not configured" }` or the request fails; client pages render their load-error empty states.
- Backend response latency: the deployed Vercel function currently runs in `iad1` while Supabase PostgreSQL is in `ap-southeast-1`; combined with Postgres-backed rate-limit increments, warm API reads take ~1.0–1.8s and cold starts ~2.4–3.4s. Colocating the function and DB removes most of the warm latency (see Deployment).
- Backend literal routes (`/posts/me`, `/posts/admin/all`, and every `DELETE .../bulk`) must stay defined before their param routes (`/:slug`, `/:id`, `/:slug`) in `blog-backend/src/{posts,discussions,tags,upload}/router.js` (Express matches in declaration order; otherwise the literal is treated as an id/slug and the handler throws "Invalid id").
- Upload persistence currently differs by surface: article covers send `coverSeed` (backend expands with `IMAGE_DNS`), profile uploads store `storagePath`, and the settings avatar stores `https://wmsos.dpdns.org/<storagePath>`. Keep this in mind if the backend image host changes.

---

## Deployment

### Frontend (Vercel)

The easiest way to deploy the Next.js app is to use the [Vercel Platform](https://vercel.com/new) from the creators of Next.js.

Set `BACKEND_URL` in the Vercel dashboard to your deployed backend URL (e.g., `https://api.yourdomain.com/api`). Ensure the image host in `IMAGE_URL` is listed in `next.config.ts` `images.remotePatterns` if it changes.

### Backend (Vercel / Traditional)

See `blog-backend/README.md` for backend deployment instructions. In short:

- **Vercel serverless**: `blog-backend/vercel.json` routes all paths to `api/index.js` (`buildCommand: npm run build`). Set backend environment variables in Vercel.
- **Region**: deploy the backend function in the same region as the database. Current Supabase database is in `ap-southeast-1` (Singapore), so the backend function should run in `sin1` (e.g. add `"regions": ["sin1"]` in `blog-backend/vercel.json` or set the Vercel project region) instead of the default `iad1`.
- **Traditional**: `blog-backend/server.js` (graceful shutdown) or `index.js` (always listen) per backend README.

---

## Learn More

- [Next.js Documentation](https://nextjs.org/docs) — learn about Next.js features and API
- [Astryx Design System](https://astryx.design) — components, theming, tokens, CLI
- [Tailwind CSS](https://tailwindcss.com) — utility-first CSS framework
- [Kernel Blog API (backend)](./blog-backend/README.md) — API reference, data model, deployment
- [Frontend docs](./docs/README.md) — architecture, API client, features, development
