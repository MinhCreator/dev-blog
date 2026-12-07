# Kernel Dev Blog

A Next.js 16 App Router developer community platform ("Kernel") for technical articles, tutorials, open-source write-ups, and discussions. Built with React 19, TypeScript, Tailwind CSS 4, and the Astryx design system (v0.7.17). Package manager: bun 1.4.4.

The frontend consumes the separate **Kernel Blog API** backend (`blog-backend/`, Express 5 + Prisma 7 + PostgreSQL) over HTTP. It calls `NEXT_PUBLIC_API_URL` (default `http://localhost:3000/api`) via a Zod-validated fetch client in `src/lib/api.ts`. Auth is JWT access/refresh (HttpOnly cookie on the backend; the frontend stores the access token in `localStorage` under `devblog_access_token` and sends it as `Authorization: Bearer`).

---

## Tech Stack (Frontend)

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16.4.6 (App Router, React Compiler enabled, Turbopack) |
| React | React 19.3.0 / React DOM 19.3.0 |
| Styling | Tailwind CSS 4.3.3 with `@tailwindcss/turbopack` |
| Design System | `@astryxdesign/core` + `@astryxdesign/cli` v0.7.17 |
| Themes | `neutral` (from `@astryxdesign/theme-neutral`), `kernel` (default, local), `patchwork` (local) |
| UI Components | shadcn-style components in `src/components/ui/` built with `class-variance-authority`, `clsx`, `tailwind-merge`, `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-navigation-menu` |
| Fonts | Inter, IBM Plex Mono, IBM Plex Sans, JetBrains Mono, Space Grotesk (via `@fontsource`) |
| Icons | lucide-react, @heroicons/react, simple-icons |
| Validation | zod (schemas in `src/lib/api.ts`) |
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
│   │   ├── globals.css         # Tailwind layers, Astryx CSS imports, custom utilities
│   │   ├── home-client.tsx     # Home feed client component
│   │   ├── explore/            # /explore — post grid
│   │   ├── post/[slug]/        # Article page
│   │   ├── profile/[handle]/   # Profile page
│   │   ├── tags/               # /tags — tag index
│   │   ├── write/              # /write — article editor
│   │   ├── discussions/        # /discussions — community threads
│   │   └── settings/           # /settings — account settings
│   ├── components/             # Shared UI components
│   │   ├── site-shell.tsx      # App shell with nav, sidebar, mobile tab bar, command palette
│   │   ├── home-view.tsx       # Feed layout (posts + right rail)
│   │   ├── home-rail.tsx       # Right rail: trending, people to follow, weekly highlights
│   │   ├── post-card.tsx       # Post preview card
│   │   ├── session.tsx         # Auth state (SessionProvider, FollowProvider, hooks)
│   │   ├── theme-provider.tsx  # Astryx theme provider
│   │   ├── link-provider.tsx   # Client-side navigation wrapper
│   │   ├── logo.tsx            # Kernel logo
│   │   ├── mobile-tab-bar.tsx  # Bottom tab bar on mobile
│   │   ├── eyebrow.tsx         # Section eyebrow/label
│   │   ├── auth-form.tsx       # Sign in / sign up dialog
│   │   ├── page-heading.tsx    # Page header with title, description, actions
│   │   └── ui/                 # shadcn-style primitives
│   │       ├── badge.tsx
│   │       ├── button.tsx
│   │       ├── form.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── navigation-menu.tsx
│   │       ├── sheet.tsx
│   │       └── sidebar-nav-item.tsx
│   ├── lib/                    # Core utilities
│   │   ├── api.ts              # Zod-validated fetch client + API functions
│   │   ├── content.ts          # Content utilities (date formatting, cover URLs, community notes)
│   │   ├── format.ts           # Formatting helpers
│   │   ├── searchParams.ts     # useMatchedParams hook for search params
│   │   ├── utils.ts            # cn() className helper
│   │   ├── search.ts           # Search source for command palette
│   │   └── strengthChecker.ts  # Password strength checker
│   ├── types/                  # TypeScript types
│   │   └── navType.ts          # SearchEntry, Notifications
│   ├── themes/                 # Local Astryx themes
│   │   ├── kernel/             # Default theme (colors, fonts, variants)
│   │   └── patchwork/          # Alternative theme
│   └── astryx-themes.ts        # Generated theme registry (do not edit manually)
├── public/                     # Static assets (svg icons)
├── blog-backend/               # Separate Express 5 + Prisma 7 + PostgreSQL API (not part of Next.js build)
├── next.config.ts              # Next.js config (images, cacheComponents, reactCompiler, turbopack)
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
- Before delivering a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
- **Generated/ignored**: `src/astryx-themes.ts` and `themes/**` are produced by `astryx theme` / theme editor — eslint ignores them; do not edit manually.

---

## Frontend API Client (`src/lib/api.ts`)

Zod-validated fetch client. Base URL from `NEXT_PUBLIC_API_URL` (default `http://localhost:3000/api`). Access token stored in memory and `localStorage` (`devblog_access_token`), sent as `Authorization: Bearer`.

**Auth**: `authLogin`, `authRegister`, `authMe`, `authRefresh`, `authLogout`  
**Posts**: `listPosts`, `getPost`, `createPost`, `updatePost`, `deletePost`, `togglePostReaction`, `searchPosts`, `getTrendingTags`, `getTrendingTopics`, `getPopularDevelopers`, `getWeeklyHighlights`  
**Tags**: `listTags`, `getTag`, `searchTags`  
**Profiles**: `getProfile`, `followProfile`, `unfollowProfile`, `searchProfiles`  
**Comments**: `listComments`, `createComment`, `toggleCommentReaction`  
**Discussions**: `listDiscussions`, `getDiscussion`, `createDiscussion`, `createDiscussionReply`, `searchDiscussions`

Types exported: `Author`, `Post`, `Comment`.

---

## Mock Data (`src/lib/content.ts`)

`communityNotes` and utility functions (`formatDate`, `coverUrl`) — all user-facing content now comes from the Kernel Blog API.

---

## Commands (run with `bun`)

| Command | Description |
|---------|-------------|
| `bun dev` | Dev server (Turbopack), http://localhost:3000 |
| `bun build` | Production build |
| `bun start` | Production server |
| `bun lint` | ESLint |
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
NEXT_PUBLIC_API_URL=http://localhost:3000/api  # Backend API URL (Express 5)
IMAGE_DNS=                                     # Base DNS for image proxy (optional)
```

---

## Backend (Separate Project)

`blog-backend/` is a separate **Kernel Blog API** project (Express 5 + Prisma ORM v7 + PostgreSQL) serving this frontend. It exposes a REST API under `/api` and `/api/v1` for posts, tags, comments, discussions, profiles, and image uploads, reusing auth (JWT access/refresh cookies), rate-limiting, audit, and notification infrastructure.

It has its own `AGENTS.md`, `package.json`, `prisma/schema.prisma`, tests, and ADRs in `blog-backend/docs/adr/` — see `blog-backend/AGENTS.md` for full backend conventions, commands, data model, and API reference. It is **not** part of the Next.js frontend build/deploy.

---

## Known Issues

- The frontend is largely backed by the Kernel Blog API; however, some pages (e.g., `/discussions`) still read from static mock data in `src/lib/content.ts` until fully wired to the backend.
- Auth is not fully wired to the cookie-based backend — the app cannot authenticate, create posts, or persist user actions in production today.
- Backend `/posts/me` route is reachable (defined before `/:slug` in `blog-backend/src/posts/router.js`).

---

## Deployment

### Frontend (Vercel)

The easiest way to deploy the Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Set `NEXT_PUBLIC_API_URL` in the Vercel dashboard to your deployed backend URL (e.g., `https://api.yourdomain.com/api`).

### Backend (Vercel / Traditional)

See `blog-backend/README.md` for backend deployment instructions (Vercel serverless via `vercel.json`, or traditional pm2/systemd/Docker).

---

## Learn More

- [Next.js Documentation](https://nextjs.org/docs) — learn about Next.js features and API
- [Astryx Design System](https://astryx.design) — components, theming, tokens, CLI
- [Tailwind CSS](https://tailwindcss.com) — utility-first CSS framework
- [Kernel Blog API (backend)](./blog-backend/README.md) — API reference, data model, deployment