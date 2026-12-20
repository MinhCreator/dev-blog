# API Client

`src/lib/api.ts` is the single HTTP boundary for frontend code.

## Base URL and request behavior

```ts
function getBaseUrl(): string {
  // browser: same-origin proxy
  if (typeof window !== "undefined") return "/api/proxy";
  // server: direct server-only env var, trimmed of trailing slash
  return (process.env.BACKEND_URL ?? "http://localhost:3000/api").replace(/\/$/, "");
}
```

- Browser calls go to `/api/proxy/...`; Next Route Handler forwards to `BACKEND_URL` (see `src/app/api/proxy/[...path]/route.ts`).
- Server Components call `BACKEND_URL` directly.
- `request()` sets `Content-Type: application/json`, merges per-call headers, adds `Authorization: Bearer <accessToken>` when available, and sends `credentials: "include"`.
- Successful `204` responses resolve to `undefined`; otherwise the body is parsed as JSON.
- Non-2xx responses throw `new Error(body?.error?.message || "Request failed <status>")`.
- Generic helpers exposed as `api`: `api.get`, `api.post`, `api.patch`, `api.del`.
- Token helpers: `setAccessToken(token | null)`, `getAccessToken()`.

## Endpoints and exported functions

Paths are relative to the base URL.

### Auth

| Function | Method & path | Notes |
|---|---|---|
| `authLogin({ email, password })` | `POST /auth/login` | `{ accessToken, user }` |
| `authRegister({ email, password, firstName?, lastName? })` | `POST /auth/register` | `{ accessToken, user }` |
| `authMe()` | `GET /auth/me` | `{ user, permissions }` |
| `authRefresh()` | `POST /auth/refresh` | currently not wired into session provider |
| `authLogout()` | `POST /auth/logout` | `{ status }` |

### Posts

| Function | Method & path | Parameters / notes |
|---|---|---|
| `listPosts(params)` | `GET /posts` | optional `tag`, `author`, `status`, `sort`, `page`, `limit`; returns `{ data, meta }` |
| `listAdminPosts(params)` | `GET /posts/admin/all` | admin-only, includes drafts; optional `status`, `author`, `tag`, `q` (title/slug/dek/author), `page`, `limit` |
| `getPost(slug)` | `GET /posts/:slug` | URL-encoded slug |
| `createPost(body)` | `POST /posts` | body forwarded as-is |
| `updatePost(id, body)` | `PATCH /posts/:id` | |
| `deletePost(id)` | `DELETE /posts/:id` | |
| `bulkDeletePosts(ids)` | `DELETE /posts/bulk` | ADMIN only; body `{ ids }` → `{ deleted }` |
| `togglePostReaction(id, type)` | `POST /posts/:id/reactions` | `type: "LIKE" \| "LOVE"` |
| `searchPosts({ q, tag?, sort?, page?, limit? })` | `GET /posts/search` | |
| `getTrendingTags(limit = 10)` | `GET /posts/trending/tags?limit=` | |
| `getTrendingTopics(limit = 10)` | `GET /posts/trending/topics?limit=` | |
| `getPopularDevelopers(limit = 10)` | `GET /posts/trending/developers?limit=` | |
| `getWeeklyHighlights(limit = 3)` | `GET /posts/trending/weekly?limit=` | |

### Tags

| Function | Method & path |
|---|---|
| `listTags({ page?, limit?, q? })` | `GET /tags` | `q` filters slug/label/description |
| `getTag(slug)` | `GET /tags/:slug` |
| `searchTags({ q, page?, limit? })` | `GET /tags/search` |
| `createTag({ slug, label, description?, tone? })` | `POST /tags` | admin: `post:write`; 409 on duplicate slug |
| `updateTag(slug, { label?, description?, tone? })` | `PATCH /tags/:slug` | admin: `post:write` |
| `deleteTag(slug)` | `DELETE /tags/:slug` | admin: `post:write`; 204 |
| `bulkDeleteTags(slugs)` | `DELETE /tags/bulk` | ADMIN only; body `{ slugs }` → `{ deleted }` |

### Profiles and users

| Function | Method & path | Notes |
|---|---|---|
| `getProfile(handle)` | `GET /profiles/:handle` | returns `Author` |
| `followProfile(handle)` | `POST /profiles/:handle/follow` | |
| `unfollowProfile(handle)` | `DELETE /profiles/:handle/follow` | |
| `searchProfiles({ q, page?, limit? })` | `GET /profiles/search` | |
| `updateMe(body)` | `PATCH /users/me` | current user profile fields |
| `updateUser(id, body)` | `PATCH /users/:id` | admin user edit (role/active) |
| `listUsers({ search?, role?, isActive?, page?, limit? })` | `GET /users` | paginated `{ data, meta }` |
| `revokeUserSessions(id)` | `POST /users/:id/revoke-sessions` | admin action |
| `getAdminStats()` | `GET /admin/stats` | |
| `listAuditEvents({ action?, entityType?, entityId?, from?, to?, page?, limit? })` | `GET /audit` | paginated audit log |

### Comments

| Function | Method & path | Notes |
|---|---|---|
| `listComments(postId, { page?, limit? })` | `GET /comments/posts/:postId/comments` | |
| `createComment({ postId, body, parentId? })` | `POST /comments` | `parentId` creates reply |
| `toggleCommentReaction(id, type = "LIKE")` | `POST /comments/:id/reactions` | `type: "LIKE" \| "LOVE"` |

### Uploads

| Function | Method & path | Notes |
|---|---|---|
| `presignImage({ purpose, contentType, sizeBytes, entityType?, entityId?, width?, height? })` | `POST /uploads/images/presign` | returns `PresignedImage` |
| `confirmImage(id)` | `POST /uploads/images/:id/confirm` | marks upload complete |
| `listImages({ purpose?, status?, q?, page?, limit? })` | `GET /uploads/images` | paginated `{ data: ImageItem[], meta }`; `q` filters storagePath/mime/uploader; admin dashboard image management |
| `deleteImage(id)` | `DELETE /uploads/images/:id` | uploader or ADMIN; marks upload FAILED, deletes object |
| `bulkDeleteImages(ids)` | `DELETE /uploads/images/bulk` | ADMIN only; body `{ ids }` → `{ deleted }`; deletes R2 objects and rows |
| `getImageContentUrl(id)` | `GET /uploads/images/:id/content` | expects `302`/2xx with `Location`; manually resolves redirect |

Uploads are direct-to-R2: presign, `PUT` bytes to `uploadUrl` with `Content-Type`, confirm, then persist reference. See `docs/architecture.md` for per-surface persistence.

### Discussions

| Function | Method & path |
|---|---|
| `listDiscussions({ tag?, answered?, q?, page?, limit? })` | `GET /discussions` | `q` filters title/tagSlugs/author |
| `getDiscussion(id)` | `GET /discussions/:id` |
| `createDiscussion({ title, tagSlugs })` | `POST /discussions` |
| `createDiscussionReply(id, { body })` | `POST /discussions/:id/replies` |
| `searchDiscussions({ q, page?, limit? })` | `GET /discussions/search` |
| `deleteDiscussion(id)` | `DELETE /discussions/:id` | author or ADMIN; 204 |
| `bulkDeleteDiscussions(ids)` | `DELETE /discussions/bulk` | ADMIN only; body `{ ids }` → `{ deleted }`; replies cascade |
| `setDiscussionAnswered(id, isAnswered)` | `PATCH /discussions/:id` | author or ADMIN; toggles answered flag |
| `updateDiscussion(id, { title?, isAnswered?, tagSlugs? })` | `PATCH /discussions/:id` | author or ADMIN; edit title, answered flag, and/or tag slugs (max 5) |

### Notifications

| Function | Method & path | Notes |
|---|---|---|
| `listNotifications({ page?, limit?, unreadOnly? })` | `GET /notifications` | `unreadOnly` sends `unread=true`; response includes `unreadCount` |
| `markNotificationRead(id)` | `PATCH /notifications/:id/read` | |
| `markAllNotificationsRead()` | `POST /notifications/mark-all-read` | |
| `deleteNotification(id)` | `DELETE /notifications/:id` | |

## Exported types

- `Author`: Zod `AuthorSchema`, transforms top-level `github`, `website`, `twitter` into `links: { github, website, twitter }`.
- `Post`: Zod `PostSchema` (`id`, `slug`, `title`, `dek`, `tags`, author, `publishedAt`, `readMinutes`, `reactions`, `comments`, `isFeatured`, `isStaffPick`, `cover`, `body`).
- `Comment`: recursive interface with `replies: Comment[]`.
- `PresignedImage`: upload intent fields including `id`, `uploadUrl`, `storagePath`, `expiresIn`, `headers`.
- `AdminUser`, `AdminStats`, `AuditEvent`: admin dashboard API shapes.
- `DiscussionItem`: discussion thread shape used by the admin dashboard (`id`, `title`, `author`, `tagSlugs`, `replies`, `isAnswered`, `activity`, timestamps, `isAuthor`).
- `TagItem`: tag shape (`slug`, `label`, `description`, `tone`, `postCount`) used by the admin dashboard tag management.
- `ImageItem`: uploaded image record shape used by the admin dashboard (`id`, `uploadedById`, `purpose`, `entityType`, `entityId`, `mime`, `sizeBytes`, `storagePath`, `publicUrl`, `status`, `expiresAt`, `confirmedAt`, `createdAt`).
- `NotificationItem`: notification UI shape (`id`, `actor`, `action`, `target`, `href`, `time`, `isUnread`); the shell maps backend fields into it.

## Proxy behavior

`src/app/api/proxy/[...path]/route.ts`:

- Joins the catch-all path (`await params` in Next's async params convention) onto `BACKEND_URL`.
- Preserves query strings, method, body, and `Authorization`/other headers.
- Uses `redirect: "manual"`, `cache: "no-store"`.
- Strips `connection`, `keep-alive`, `proxy-authenticate`, `proxy-authorization`, `te`, `transfer-encoding`, `upgrade`, `content-encoding`, `content-length` from responses; preserves every `set-cookie` separately.
- Returns `500 { error: "Backend not configured" }` if `BACKEND_URL` is unset.

When adding an API call, add the function in `src/lib/api.ts` (typed response or Zod schema if stable) rather than calling `fetch` from components. Keep server-only values out of `NEXT_PUBLIC_*`; only `BACKEND_URL` is configured.
