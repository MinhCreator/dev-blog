# Kernel Dev Blog — Senior Full-Stack Code Review

**Date:** 2026-11-27
**Reviewer:** Senior Full-Stack Engineer
**Scope:** Next.js 16 frontend + Express 5/Prisma 7 backend (Kernel developer community blog)

---

## Executive Summary

The Kernel Dev Blog is a well-architected full-stack developer community platform. The backend is the strongest part of the codebase: clean router/service separation, standardized `ApiError` envelope, JWT access tokens with HttpOnly refresh cookies and token-version revocation, bcrypt password hashing, account lockout, multi-tier rate limiting with a Postgres-backed shared store, audit logging, presigned R2 uploads, and a solid test suite against embedded Postgres. The four ADRs document deliberate security decisions (roles, author-scoped content, audit ledger, invite-only identity).

The frontend follows modern conventions (Next.js 16 App Router, React 19 + React Compiler, Tailwind 4, Turbopack, Astryx design system) and builds a polished UI, but it has a **critical architectural disconnect**: the frontend is largely backed by hardcoded mock data (`src/lib/content.ts`) rather than the backend API, and the auth layer is not wired to the cookie-based backend. This means the app cannot actually authenticate, create posts, or persist any user action in production today.

Below is a detailed, area-by-area review with severity-ranked findings and concrete remediation steps.

---

## 1. Critical Issues (Must fix before production)

### 1.1 Backend: `/posts/me` route is unreachable — routing order bug

**File:** `backend/src/posts/router.js`, lines 31–44

```js
postsRouter.get("/:slug", readLimiter, async (req, res) => {  // line 31 — defined FIRST
  const post = await service.getPostBySlug(req.params.slug);
  res.json(post);
});

postsRouter.get("/me", requireAuth, readLimiter, async (req, res) => {  // line 36 — NEVER REACHED
  const { page, limit, skip } = parsePagination(req.query);
  const result = await service.listMyPosts(req.principal.userId, { page, limit, skip });
  res.json(result);
});
```

Express matches routes in definition order. `GET /posts/me` matches `/:slug` with `slug="me"` and returns a `404 Post not found` from `getPostBySlug`. The author's-own-posts endpoint (including drafts) is completely broken.

**Fix:** Move the `/me` route definition **above** `/:slug`.

```js
postsRouter.get("/me", requireAuth, readLimiter, ...);
postsRouter.get("/:slug", readLimiter, ...);
```

### 1.2 Backend: `prisma` not imported in `auth/router.js` — auth audit events silently dropped

**File:** `backend/src/auth/router.js`, lines 53, 66, 73, 131, 147, 178, 196, 239

The router calls `safeAudit(prismaClient(), ...)` on register, login, invite, accept-invite, access-request approve/reject, logout-all. `prismaClient()` returns `globalThis.__devblogPrismaForTests ?? undefined`. In production this is `undefined`, so `safeAudit` falls back to `recordAudit(undefined, ...)` which uses `const client = db ?? prisma`. But **`prisma` is never imported** in `auth/router.js`, causing a `ReferenceError` that `safeAudit` catches and swallows.

**Result:** Every auth audit event (register, login, invite, etc.) is silently dropped in production. Audit trail is incomplete for security-critical actions.

**Fix:** Add `import { prisma } from "../prisma.js";` at the top of `backend/src/auth/router.js`.

### 1.3 Frontend: Not connected to the backend API — mock data everywhere

The frontend `src/lib/api.ts` is a complete, well-typed API client, but the client components do not use it for real data:

- `session.tsx` (line 30): `const [me, setMe] = useState<Author>(authors[currentUser.authorId]);` — hardcoded to mock user "mara". No real login, no token persistence.
- `follow.tsx`: `new Set(["kenji", "lila"])` — hardcoded followed set.
- `home-client.tsx`: calls `listPosts()` from the API, but `Post` types come from `@/lib/content` (mock), and the session is mock-based.
- `profile-client.tsx`, `article-client.tsx`, `discussions/page.tsx`: all read from `authors`, `discussions`, `posts` mock exports in `src/lib/content.ts`.

**The backend uses HttpOnly cookies for refresh tokens**, but the frontend `api.ts` stores `accessToken` in memory and sends it as a `Bearer` header. There is **no bridge** between the cookie-based backend auth and the frontend's memory-based token. The frontend cannot log in, refresh, or make authenticated requests against a real backend.

**Fix:** Wire the frontend session to the backend:
1. Backend login/register/refresh/accept-invite should set an access-token HttpOnly cookie (or the frontend must read the `accessToken` from the JSON response and store it).
2. `session.tsx` should call `/api/auth/me` on mount, store the real token, and expose `login`/`logout` that hit the backend.
3. Replace all mock-data reads with `api.ts` calls.

### 1.4 Port and CORS mismatch

- Frontend `.env`: `NEXT_PUBLIC_API_URL=http://localhost:3001/api` → backend defaults to **port 3000** (`backend/index.js`, `config.port` defaults to 3000).
- Backend `.env.example`: `CORS_ORIGIN=http://localhost:5173` (Vite default), but the Next.js frontend runs on **port 3000**.

CORS will reject frontend→API requests in development. The API base URL points to the wrong port.

**Fix:**
- Frontend `.env`: `NEXT_PUBLIC_API_URL=http://localhost:3000/api`
- Backend `.env`: `CORS_ORIGIN=http://localhost:3000` (add production origin too)

---

## 2. High Priority Issues

### 2.1 Denormalized counters are never updated

**Files:** `backend/src/posts/service.js`, `backend/src/comments/router.js`

The schema defines `Post.reactionCount`, `Post.commentCount`, `Comment.reactionCount`, `Discussion.replyCount`, but:

| Counter | Where it should update | Status |
|---------|----------------------|--------|
| `Post.reactionCount` | `togglePostReaction()` | ❌ Never incremented/decremented |
| `Post.commentCount` | `createComment()` | ❌ Never incremented |
| `Comment.reactionCount` | comment reactions endpoint | ❌ Only toggles `LIKE`, never updates count |
| `Discussion.replyCount` | `discussionsRouter.post("/:id/replies")` | ✅ Updated in transaction |
| Discussion reactions | N/A | ❌ Not implemented at all |

The serialized output reads `post._count?.reactions ?? post.reactionCount ?? 0`, so it falls back to computed `_count` when available — but `listPosts()` does not always include `_count` in a way that's consistent, and denormalized values will drift from reality after any direct DB write or bypass.

**Fix:** Update counters atomically in the same transaction as the mutation:
- `togglePostReaction`: increment/decrement `Post.reactionCount`
- `createComment`: increment `Post.commentCount`; decrement on delete
- Comment reactions: increment/decrement `Comment.reactionCount`

### 2.2 In-memory sort breaks pagination for `trending` and `for-you`

**File:** `backend/src/posts/service.js`, lines 86–137

```js
const [items, total] = await Promise.all([
  prisma.post.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: POST_INCLUDE }),
  prisma.post.count({ where }),
]);
let list = items.map(serializePost);

if (sort === "trending") {
  list.sort((a, b) => b.reactions + b.comments * 4 - (a.reactions + a.comments * 4));
} else if (sort === "for-you") {
  list.sort(...);
}
```

The DB query returns one page ordered by `createdAt`, then JavaScript sorts that single page. Page 2 of "trending" only contains items that happened to land on page 2 by date — **not the actual 2nd page of trending posts**. Pagination is broken for any non-latest sort.

**Fix:** Push sorting into the database query:
```js
orderBy: sort === "trending" ? [{ reactions: "desc" }, { commentCount: "desc" }] : { createdAt: "desc" };
```
For `for-you`, compute a boosted score in the query or fetch candidate IDs, sort, then paginate.

### 2.3 Race condition in `uniqueSlug()`

**File:** `backend/src/posts/service.js`, lines 17–24

```js
export async function uniqueSlug(title) {
  let candidate = makeSlug(title);
  let n = 1;
  while (await prisma.post.findUnique({ where: { slug: candidate } })) {
    candidate = `${makeSlug(title)}-${n++}`;
  }
  return candidate;
}
```

Check-then-act is not atomic. Two concurrent posts with the same title get the same slug; one fails with Prisma P2002 unique constraint. `createPost` catches P2002 via `toPrismaError` and throws a 409 conflict, but the user experience is a failed create rather than a silent retry.

**Fix:** Wrap slug creation + post creation in a transaction with retry-on-conflict, or append a random/nanoid suffix at creation time.

### 2.4 No runtime validation on API requests/responses

**File:** `frontend/src/lib/api.ts`

Every function uses `any`:
```ts
export function getPost(slug: string) { return api.get<any>(`/posts/${encodeURIComponent(slug)}`); }
export function createPost(body: any) { return api.post<any>("/posts", body); }
```

There is no Zod (or similar) schema validation for request bodies or response shapes. TypeScript provides compile-time safety only; a malformed API response crashes at runtime with no guard.

**Fix:** Add Zod request/response schemas shared between frontend and backend (or at minimum validate on the frontend before rendering).

### 2.5 Frontend: raw `<div>` and hardcoded CSS values (violates Astryx conventions)

**Files:** `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/explore/page.tsx`, `src/app/globals.css`

The AGENTS.md explicitly states "No `<div>` — components handle all layout and spacing" and "No raw hex/px, no arbitrary values (`bg-[#fff]`, `p-[13px]`)." Violations found:

- `src/app/layout.tsx:30`: `<div className="flex min-h-dvh flex-col">` (skeleton)
- `src/app/page.tsx:13–22`: multiple `<div>` skeleton elements
- `src/app/explore/page.tsx:13–20`: multiple `<div>` skeleton elements
- `src/app/post/[slug]/page.tsx:130`: `<div className="relative aspect-video w-full ...">`
- `src/app/profile/[handle]/profile-client.tsx:105`: `<div className="relative h-32 w-full shrink-0 bg-accent-muted md:h-40">`
- `src/app/globals.css:58–64`: `.k-grid` uses `radial-gradient()`, `color-mix()`, `background-size: 16px 16px` — hardcoded values bypassing the theme system
- `src/app/globals.css:46–54`: `.k-tab-safe` uses `padding-block-end: 4.5rem` — hardcoded spacing

**Fix:** Replace `<div>` skeletons with Astryx `Stack`/`VStack`/`HStack` components. Move all colors, spacing, and gradients into the Astryx theme (`astryx experimental theme editor`) rather than raw CSS.

### 2.6 Frontend: no `.env.example`, wrong API port, environment-specific dev origin

**Files:** `frontend/.env`, `next.config.ts`

- `frontend/.env` contains a hardcoded `NEXT_PUBLIC_API_URL=http://localhost:3001/api` with no `.env.example` for new developers to copy.
- `next.config.ts:10`: `allowedDevOrigins: ["192.168.110.95"]` — a specific internal IP that won't work for other developers or in other environments.

**Fix:** Add `frontend/.env.example` with `NEXT_PUBLIC_API_URL=http://localhost:3000/api`. Remove or generalize `allowedDevOrigins`.

### 2.7 Backend: comment reactions hardcode `LIKE`, ignore `ReactionType.LOVE`

**File:** `backend/src/comments/router.js`, lines 102–128

```js
if (existing) {
  if (existing.type === "LIKE") {
    await prisma.reaction.delete({ where: { id: existing.id } });
    return res.json({ action: "removed" });
  }
  await prisma.reaction.update({ where: { id: existing.id }, data: { type: "LIKE" } });
  return res.json({ action: "updated" });
}
await prisma.reaction.create({ data: { userId: req.principal.userId, commentId: id, type: "LIKE" } });
```

The `ReactionType` enum supports `LIKE` and `LOVE`, but the comments reaction endpoint only ever uses `LIKE` and ignores the request body's `type` field entirely. The post reaction endpoint correctly accepts `type`, but comments do not.

**Fix:** Accept `type` from the body (validate against `["LIKE", "LOVE"]`) and use it consistently in comments reactions.

### 2.8 Backend: `updatePost` replaces all tags wholesale

**File:** `backend/src/posts/service.js`, lines 225–237

```js
if (data.tags !== undefined) {
  await prisma.postTag.deleteMany({ where: { postId: id } });
  update.tags = { create: data.tags.map(...) };
}
```

Deleting and recreating all post-tag relationships on every tag update causes unnecessary churn and fires cascade triggers. Functionally correct but inefficient.

**Fix:** Compute the diff (tags to add vs. remove) and only mutate changed rows.

### 2.9 Backend: `listPosts` `status` param override logic is confusing

**File:** `backend/src/posts/service.js`, lines 96–98

```js
const where = {};
if (onlyPublished) where.status = "PUBLISHED";
if (status) where.status = status;
```

When `onlyPublished=true` (default for public list) and `status=DRAFT` is passed, the `status` param overrides `onlyPublished`, leaking drafts to unauthenticated callers. The route handler always passes `onlyPublished: true`, so a malicious caller could pass `?status=DRAFT` to see draft posts.

**Fix:** Ignore the `status` query param unless the caller is authenticated and authorized (e.g., `/posts/me` or admin). For public listing, force `status=PUBLISHED`.

### 2.10 Backend: `validateRefresh` body-based refresh conflicts with cookie-based flow

**File:** `backend/src/auth/router.js`, lines 27–29

```js
function refreshTokenFrom(req) {
  const cookie = req.cookies?.refreshToken;
  if (typeof cookie === "string" && cookie) return cookie;
  return validateRefresh(req.body);
}
```

The refresh endpoint accepts the token from either the HttpOnly cookie OR the request body. Accepting refresh tokens in the body means a logged-in user's refresh token could be exfiltrated via XSS and sent manually, or logged in server access logs if clients accidentally send it in the body. The cookie should be the sole source.

**Fix:** Remove the body fallback; refresh must read from the HttpOnly cookie only.

---

## 3. Backend Architecture & Security Details

### 3.1 Authentication — strong design, well implemented

**Strengths:**
- Short-lived JWT access tokens (15m default) + long-lived opaque refresh tokens (7d)
- Refresh tokens stored SHA-256 hashed; DB leak ≠ token leak
- Token rotation on every refresh; reuse detection revokes the entire session family
- `requireAuth` re-checks `isActive`, `lockedUntil`, and `tokenVersion` on every request — disabling a user takes effect immediately
- No user enumeration: login returns the same generic error for unknown email, wrong password, and inactive account
- Password reset uses single-use tokens with 60-minute TTL; responses never reveal whether an email exists
- Invite-only registration by default; `ALLOW_SELF_REGISTRATION=true` only for local/demo
- Account lockout after 5 failed attempts (15 minutes)
- Staff badge/PIN login path with short-lived tokens

**Gaps:**
- Access token is sent as `Bearer` header by the frontend, but the backend sets refresh token as HttpOnly cookie — split token storage increases XSS/CSRF surface. Consider setting both as HttpOnly cookies, or add CSRF protection for state-changing requests.
- No CSRF protection on cookie-authenticated state-changing endpoints (`/logout`, `/refresh`, `/posts`, etc.).

### 3.2 Authorization — clean role-permission matrix, but blog routes lack permission checks

**Files:** `backend/src/authz/roles.js`, `backend/src/authz/policy.js`, `backend/src/authz/permissions.js`

The role-permission matrix is well designed:
- `ADMIN` = all permissions (bypasses all checks)
- `MANAGER` = user:read, user:invite, user:write, upload:read/write, audit:read, notification:read/write
- `VIEWER` = read-only subset, excluding user:read and audit:read

**Gap:** Blog routes (`/posts`, `/comments`, `/discussions`, `/profiles/follow`) use `requireAuth` only — they do **not** call `requirePermission`. There is no `post:write`, `comment:write`, or `discussion:write` permission defined in `permissions.js`. ADR-0001 says "Post and comment mutations require the caller to be the author or hold the relevant `post:write`/`comment:write` permission," but this is not implemented at the permission level; ownership checks are done ad hoc in route handlers (e.g., `posts/router.js` lines 84–89).

**Recommendation:** Add `POST_WRITE`, `COMMENT_WRITE`, `DISCUSSION_WRITE`, `PROFILE_WRITE` permissions and guard blog mutation routes with `requirePermission`, while keeping the author-or-ADMIN ownership check as a secondary guard.

### 3.3 Rate limiting — strong, multi-tier, Postgres-backed

**Strengths:**
- 8 named tiers: register, auth, session, read, write, txn-write, heavy, global
- NAT-safe keys: `user:<sub>` for authenticated, `ip:<ip>:<email>` for anonymous
- Postgres-backed shared store (`PostgresRateLimitStore`) for multi-replica deployments
- Draft-8 standard headers, test bypass mechanism
- Global limiter: 1000 req / 15 min

**Gap:** The global limiter key generator uses `req.auth?.sub`, but `req.auth` is only set by `requireAuth` middleware. Anonymous requests to public endpoints (GET /posts, GET /tags) fall back to IP+email keying, which is reasonable but means anonymous users share a bucket by IP — a NATted office could hit the limit quickly.

### 3.4 Audit logging — mutation safety net plus domain events

**Strengths:**
- `mutationAudit` middleware writes an `AuditEvent` for every successful mutating request (safety net)
- `recordAudit`/`safeAudit` capture actor, action, entity type/ID, before/after, IP, user agent, request ID
- Security-relevant changes (user updates, session revoke, invites) record rich before/after events inside Prisma transactions
- `safeAudit` never fails the request if audit writing fails

**Gap:** As noted in 1.2, `auth/router.js` doesn't import `prisma`, so auth audit events are silently dropped. Also, `mutationAudit` fires after the response finishes (`res.on("finish")`), so if the process crashes mid-response, the audit row is lost.

### 3.5 Data model — well designed with proper indexing

**Strengths:**
- UUID primary keys, `@updatedAt`, `@db.Uuid`, `@db.Timestamptz`
- Unique constraints on `slug`, `handle`, `email`, `tokenHash`
- Indexes on `authorId`, `status`, `publishedAt`, `slug`, `postId`, `parentId`, `followerId`, `followingId`
- Soft-delete pattern via `isActive`
- Cascade deletes on user → posts, comments, discussions, reactions, follows
- Composite unique on `(userId, postId)` and `(userId, commentId)` for reactions
- Composite unique on `(followerId, followingId)` for follows

**Gap:** `Discussion.tagSlugs` is a `String[]` denormalized array rather than a join table — tags on discussions can't be filtered efficiently at scale and can't enforce tag existence. Consider a `DiscussionTag` join table mirroring `PostTag`.

### 3.6 Migrations and seeding

**Migrations:** 6 migration folders (`0001_init` through `20261127062228_devblog`). No migration lock issues apparent.

**Seed:** `prisma/seed.js` is idempotent, creates admin + demo authors/tags/posts/comments/reactions/discussions. Production only creates admin. Good practice.

**Gap:** No migration for adding `post:write`/`comment:write` permissions if those are added later — permissions are hardcoded in `permissions.js`, not in the DB.

---

## 4. Frontend Architecture Details

### 4.1 Tech stack

- Next.js 16.4.6 App Router, React 19.3.0, React Compiler enabled
- Tailwind CSS 4.3.3 with `@tailwindcss/turbopack`, Turbopack dev server
- Astryx design system v0.7.17 (`@astryxdesign/core`, `@astryxdesign/cli`, themes: neutral, kernel, patchwork)
- shadcn-style UI components in `src/components/ui/`
- Fonts: Inter, IBM Plex Mono/Sans, JetBrains Mono, Space Grotesk
- Icons: lucide-react, @heroicons/react, simple-icons
- StyleX babel plugin (untracked, not committed)

### 4.2 Routing and pages

| Route | Page | Status |
|-------|------|--------|
| `/` | `src/app/page.tsx` → `home-client.tsx` | Feed home, server page + client |
| `/explore` | `src/app/explore/page.tsx` → `explore-client.tsx` | Post grid, search, tags |
| `/post/[slug]` | `src/app/post/[slug]/page.tsx` → `article-client.tsx` | Article page, SSR metadata |
| `/profile/[handle]` | `src/app/profile/[handle]/page.tsx` → `profile-client.tsx` | Profile, follow, articles |
| `/tags` | `src/app/tags/page.tsx` | Tag grid, people to follow |
| `/write` | `src/app/write/page.tsx` → `write-client.tsx` | Markdown editor |
| `/discussions` | `src/app/discussions/page.tsx` | Discussion threads |

### 4.3 API client (`src/lib/api.ts`)

Well-structured typed fetch wrapper with `get`/`post`/`patch`/`del`, Bearer token auth, error parsing. Covers all backend endpoints: auth, posts, tags, profiles, comments, discussions. **Notably missing:** uploads endpoints, users CRUD, audit, notifications.

### 4.4 Session management — mock, not real

**File:** `src/components/session.tsx`

`SessionProvider` holds `isSignedIn`, `token`, `user` in React state. Initial user is hardcoded `authors[currentUser.authorId]` ("mara"). `login()`/`logout()` only update local state — no API calls, no cookie handling, no persistence across refreshes.

`FollowProvider` holds a hardcoded `Set(["kenji", "lila"])`.

### 4.5 Components — mostly good Astryx usage

- `post-card.tsx`: Good use of Astryx components (Avatar, Badge, Link, Text, Heading, IconButton), no raw divs. Uses mock `coverUrl()` from picsum.photos.
- `home-view.tsx`: TabList, Pagination, EmptyState, featured article layout — solid.
- `home-rail.tsx`: Trending tags, popular developers, top contributors, weekly highlights, newsletter signup — all mock data.
- `article-client.tsx`: Markdown body, outline/table of contents, reactions bar, comment composer, comment items with nesting — comprehensive client component.
- `profile-client.tsx`: Contribution activity graph (hardcoded `contributionWeeks`), tabs (articles/bookmarks/about), social links — mix of real API calls (`listPosts`) and mock data.

### 4.6 Missing frontend features

- No login page (auth forms component exists: `auth-form.tsx`)
- No post creation form connected to API (write client is a preview/mock)
- No real comment posting (comment composer calls `createComment` but session token is mock)
- No follow/unfollow persistence (toggleFollow is local state only)
- No bookmarks/history (tabs exist but return empty states)
- No error boundaries, no retry logic for failed API calls
- No loading skeletons beyond the initial feed skeleton

---

## 5. Infrastructure, Testing, and Deployment

### 5.1 Backend testing — strong

**Files:** `backend/tests/` (auth.test.js, authz.test.js, rate-limit.test.js, upload.test.js)

- Uses Node `--test` + supertest
- `embedded-postgres` for local DB in tests — no external Postgres needed
- R2 stub for upload tests (`tests/helpers/r2-stub.js`)
- Tests cover: registration disabled by default, invite flow, login lockout, token rotation/reuse detection, logout-all, password reset, access requests, permission matrix, rate limiting tiers, presign→PUT→confirm lifecycle, magic-byte validation, size mismatch, expired uploads, delete authorization
- Test helpers: `createUser`, `loginAs`, `tokenFor`, `uniqueEmail`

**Gap:** No tests for blog routes (posts, tags, comments, discussions, profiles). The auth and upload suites are thorough, but the core blog domain has no test coverage.

**Gap:** No frontend tests at all — no unit, component, or E2E tests for the Next.js app.

### 5.2 Backend deployment

**Files:** `backend/index.js`, `backend/server-dev.js`, `backend/vercel.json`, `backend/api/`

- `index.js`: `assertAuthConfig()`, `createApp()`, `listen()`, graceful shutdown on SIGINT/SIGTERM (10s hard timeout)
- `server-dev.js`: `node --watch` dev entry, asserts DATABASE_URL/JWT/R2 config
- `vercel.json`: Vercel serverless deployment config
- `api/index.js`: serverless export (no listen)
- `scripts/local-db.mjs`: embedded Postgres for local/dev

**Gap:** No Dockerfile, no docker-compose, no CI/CD pipeline configuration visible in the root. The `.github/` directory exists in backend but wasn't inspected in detail.

### 5.3 Frontend deployment

**Files:** `next.config.ts`, `package.json`

- Vercel-ready Next.js app
- `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`
- `turbopack` with Tailwind CSS loader for `*.css`
- `images.remotePatterns`: picsum.photos and fastly.picsum.photos (cover image seeds)
- `allowedDevOrigins: ["192.168.110.95"]`

**Gap:** No production build verification step (`astryx doctor --built` is mentioned in AGENTS.md but not run in CI). No frontend CI config visible.

### 5.4 Environment configuration

**Frontend:** `.env` has `NEXT_PUBLIC_API_URL=http://localhost:3001/api` (wrong port, no `.env.example`).

**Backend:** `.env.example` is comprehensive with all required variables documented. `.env` is gitignored.

### 5.5 Documentation

**Strengths:**
- Backend `docs/`: architecture.md, auth.md, posts.md, tags.md, comments.md, discussions.md, profiles.md, upload.md
- Backend `docs/adr/`: 4 ADRs documenting security decisions
- Frontend `AGENTS.md`: comprehensive conventions and commands
- Root `AGENTS.md`: Next.js/Astryx-specific rules

**Gap:** No combined deployment runbook for frontend + backend together. No API client documentation for frontend developers. No frontend architecture document.

---

## 6. Remediation Action Plan

### Phase 1 — Critical (this sprint, before production)

| # | Issue | File(s) | Fix |
|---|-------|---------|-----|
| 1 | `/posts/me` unreachable | `backend/src/posts/router.js` | Move `/me` route above `/:slug` |
| 2 | Auth audit events dropped | `backend/src/auth/router.js` | Add `import { prisma } from "../prisma.js"` |
| 3 | Frontend not connected to API | `frontend/src/components/session.tsx`, `src/lib/api.ts` | Wire session to `/api/auth/me`, store real token, replace mock data reads with API calls |
| 4 | Port/CORS mismatch | `frontend/.env`, `backend/.env` | Frontend API URL → `http://localhost:3000/api`; Backend CORS_ORIGIN → `http://localhost:3000` |

### Phase 2 — High priority (next sprint)

| # | Issue | File(s) | Fix |
|---|-------|---------|-----|
| 5 | Denormalized counters never updated | `backend/src/posts/service.js`, `backend/src/comments/router.js` | Increment/decrement `reactionCount`/`commentCount` in transactions |
| 6 | In-memory sort breaks pagination | `backend/src/posts/service.js` | Push `trending`/`for-you` sort into database `orderBy` |
| 7 | `uniqueSlug` race condition | `backend/src/posts/service.js` | Transaction + retry-on-conflict or random suffix |
| 8 | No runtime API validation | `frontend/src/lib/api.ts` | Add Zod request/response schemas |
| 9 | Comment reactions hardcode LIKE | `backend/src/comments/router.js` | Accept `type` from body, validate against `["LIKE","LOVE"]` |
| 10 | `updatePost` replaces all tags | `backend/src/posts/service.js` | Diff tags, only mutate changed rows |
| 11 | `status` param leaks drafts | `backend/src/posts/service.js` | Ignore `status` on public list; force PUBLISHED |
| 12 | Refresh token body fallback | `backend/src/auth/router.js` | Cookie-only refresh token source |

### Phase 3 — Medium priority

| # | Issue | File(s) | Fix |
|---|-------|---------|-----|
| 13 | Raw `<div>` in frontend | `src/app/layout.tsx`, `page.tsx`, `explore/page.tsx`, `profile-client.tsx`, `post/[slug]/page.tsx` | Replace with Astryx Stack/VStack/HStack |
| 14 | Hardcoded CSS values | `src/app/globals.css` | Move to Astryx theme (`editor set ...`) |
| 15 | No `.env.example` frontend | `frontend/.env.example` | Create with `NEXT_PUBLIC_API_URL=http://localhost:3000/api` |
| 16 | `allowedDevOrigins` hardcoded IP | `next.config.ts` | Remove or generalize |
| 17 | Blog routes lack permission checks | `backend/src/posts/router.js`, `comments/router.js`, etc. | Add `POST_WRITE`, `COMMENT_WRITE` permissions; `requirePermission` guards |
| 18 | CSRF protection | Backend auth routes | Add CSRF tokens for cookie-authenticated mutations |
| 19 | `Discussion.tagSlugs` denormalized | `backend/prisma/schema.prisma` | Consider `DiscussionTag` join table |
| 20 | `globals.css` hardcoded theme values | `src/app/globals.css` | Route colors/spacing through Astryx theme |

### Phase 4 — Ongoing / Future

| # | Issue | Fix |
|---|-------|-----|
| 21 | No frontend tests | Add unit/component tests (React Testing Library, Vitest/Jest) |
| 22 | No blog route tests | Add backend tests for posts, tags, comments, discussions, profiles |
| 23 | No CI/CD | Add GitHub Actions for lint, test, build (frontend + backend) |
| 24 | No Docker | Add Dockerfile + docker-compose for local development |
| 25 | No `astryx doctor` in CI | Add `astryx doctor --built .next` to frontend build verification |
| 26 | No OpenAPI types for frontend | Generate TypeScript types from backend Swagger for end-to-end type safety |
| 27 | No post edit history | Add `isEdited`/`editedAt` to posts and comments |
| 28 | No moderation tools | Add post/comment reporting, moderator role, content flagging |

---

## 7. Summary Rating

| Area | Rating | Notes |
|------|--------|-------|
| Backend architecture | A- | Clean separation, strong security, good tests |
| Backend auth | A | JWT rotation, reuse detection, immediate revocation |
| Backend data model | B+ | Well indexed, but denormalized counters drift |
| Backend testing | B | Auth/upload covered; blog routes untested |
| Frontend architecture | B | Modern stack, good component usage |
| Frontend-backend integration | F | Mock data dominates; auth not wired |
| Frontend code quality | B+ | Astryx conventions mostly followed; some `<div>` violations |
| Documentation | B+ | Strong backend docs + ADRs; weak frontend docs |
| Deployment/DevOps | C | No Docker, no CI visible, env mismatch |
| **Overall** | **B-** | Solid foundation; critical integration gaps must be fixed before production |

---

## 8. Top 3 Things to Fix First

1. **Fix `/posts/me` routing** — move the static `/me` route above the parameterized `/:slug` route in `backend/src/posts/router.js`. Without this, authors cannot view their own drafts.

2. **Import `prisma` in `auth/router.js`** — auth audit events are silently dropped in production because `prisma` is undefined and `safeAudit` swallows the error.

3. **Wire the frontend to the backend** — replace mock session data with real `/api/auth/me` calls, store the access token, fix the port/CORS mismatch, and route all data through `src/lib/api.ts` instead of `src/lib/content.ts` mocks.

---

*End of review. Generated by senior full-stack code review.*


