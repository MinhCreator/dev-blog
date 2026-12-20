# Features and Routes

Implementation map for every user-facing surface.

## Shell (`src/components/site-shell.tsx`)

- Top nav: Kernel mark/wordmark, Home and Explore links below `md`, search button (`⌘K`), notifications bell, light/dark toggle, Write button (signed in), account dropdown.
- Desktop sidebar (`lg+`): groups "Your feed" (Home feed, Following with count, Popular articles, Bookmarks, Reading history), "Discover" (Explore, Discussions, All tags), and "Administration" > Dashboard for `user.role === "ADMIN"`. Collapsible.
- Mobile (`< lg`): fixed bottom `MobileTabBar` with Home, Explore, Search, Write, Profile/Sign in; hidden on `/write`. Top nav Home/Explore hidden below `md`; `.astryx-layout-panel` hidden below `lg`.
- Auth dialog opens on `window` event `devblog:signin` (dispatched by settings, admin, write, discussions pages when signed out).
- Notifications: signed-in shell polls `listNotifications()` every 60s, shows unread dot/count, opens popover with mark-all-read and per-item delete.
- Command palette: `createCombinedSearchSource()` with posts, tags, people, discussions; navigates by ID prefix.
- Account menu: profile, own articles (`/profile/<handle>#articles`), bookmarks, reading history, admin (admins), settings, sign out.

## Home (`/`)

- Query params: `tab` (or legacy `sort`) in `for-you | following | latest | trending | bookmarks | history`; `topic=<tag>`.
- Fetches `listPosts({ tag: topic, sort: trending | latest, page, limit: 6 })` for API-backed tabs. `bookmarks` and `history` read from `SessionProvider` local state.
- Client sorting:
  - `for-you`: staff-pick (+2) / featured (+1) boost, then newest.
  - `following`: posts whose author handle is in `FollowProvider`; empty when nothing followed.
  - `latest`: newest first.
  - `trending`: `reactions + comments * 4` descending.
  - `bookmarks` / `history`: newest first.
- Featured article card shown on page 1 of `for-you`/`latest` when no topic; 6 posts per page; pagination updates `page` in URL.
- Right rail (`HomeRail`, desktop): trending topics, people to follow, popular developers, community updates, weekly digest from trending/developer APIs; topic selection writes `?topic=`.

## Explore (`/explore`)

- Reads `?tag=<slug>` to scope posts.
- Loads posts (`limit: 100`), tags (`limit: 50`), and discussions (`limit: 20`) in parallel; derives author map from post authors.
- Search typeahead over posts, tags, discussions, people; sort options include newest, most reactions, most discussed, shortest read; read-time buckets under 8, 8–12, over 12 min.
- Sections: search/filter bar, trending topics, topic/tag results, discussion list, featured developers with follow toggle. Has loading skeleton, load-error empty state with reload action, and no-match states.

## Article (`/post/[slug]`)

- Server Component: `generateMetadata` uses `getPost` for title/dek/OpenGraph; page fetches post plus related-by-first-tag (`limit: 6`, first 4 excluding current) and more-by-author (`limit: 6`, first 3 excluding current). Invalid/missing post calls `notFound()`.
- Client islands: Markdown rendering with heading links and table-of-contents rail, author follow card, reactions bar, comments.
- Reactions bar: history tracking on mount (`addToHistory`), optimistic LIKE via `togglePostReaction` with rollback, local bookmark toggle, copy link, Web Share or copy fallback, Twitter intent share, copied feedback.
- Comments: `listComments(post.id)` on mount; composer creates comments; replies supported via `parentId`; comment reaction toggle; nested comment tree from API; reply/error states.
- Reading history updated whenever the article component mounts.

## Profile (`/profile/[handle]`)

- Server Component: `generateMetadata` fetches `getProfile(handle)`; page passes `author` to `ProfileClient`, `notFound()` on failure.
- Header: cover (uploaded or `.k-grid` fallback), avatar, name/handle, followers, role, location, bio, social links (GitHub, X/Twitter, website), follow/unfollow (optimistic), "Change cover" / avatar upload for own profile.
- Upload uses presign → XHR PUT with progress → confirm → `updateMe` storing `storagePath` in `avatarUrl`/`coverUrl`; progress dialog with cancel.
- Stats: articles, followers, following, total reactions; 12-week publishing activity grid derived from `listPosts({ author: author.id, limit: 50 })`.
- Tabs: Articles, Bookmarks (own profile only, from local session bookmarks), About (bio, top tags from articles, member since, follower count).
- Own-profile editing also available from `/settings`.

## Tags (`/tags`)

- Async Server Component. Loads `listTags()` and `listPosts({ page: 1, limit: 50 })`; failure renders load-error `EmptyState` with link to `/explore`.
- Sorts tags by `postCount`; first 4 in "Most active topics", remainder in "All tags"; cards link to `/explore?tag=<slug>`.
- "People to follow" derives unique post authors (first 4) with follow counts.
- `src/app/tags/loading.tsx` provides a status-labeled loading page.

## Write (`/write`)

- Editor renders for all users; publishing without a valid session surfaces the backend error (`createPost` enforces auth server-side). No dedicated signed-out gate is rendered on `/write`.
- Markdown editor via dynamic-imported `@uiw/react-markdown-editor` (CodeMirror) with Write/Preview mode toggle and color mode sync.
- Title, description/dek, body, cover upload (click or drag-drop), tag selection fetched from `listTags({ limit: 50 })` (max 5 tags).
- Draft autosave indicator is local only: debounced 900 ms, shows "saving" then "saved at HH:mm"; no backend draft request is made.
- Cover upload: `presignImage({ purpose: "POST_COVER", ... })` → XHR PUT with progress/cancel → `confirmImage`; preview uses object URL.
- Publish requires title, description, and at least one tag; `readMinutes = ceil(words / 200)` (minimum 1); calls `createPost({ title, dek, body, tags, status: "PUBLISHED", readMinutes, coverSeed?, coverAlt? })`, then routes to `/post/<slug>`.

## Discussions (`/discussions` and `/discussions/[id]`)

- List page (client): `listDiscussions({ page: 1, limit: 20 })`, inline "Start a discussion" form (title + comma-separated tags) calling `createDiscussion({ title, tagSlugs })`, loading skeleton, load-error state with reload, empty state, answer/reply/activity metadata.
- Detail page (client): loads `getDiscussion(id)`; shows author, tags, body/title, replies; signed-in users submit replies via `createDiscussionReply(id, { body })` and list refreshes; signed-out users see sign-in CTA; load-error and empty-reply states.

## Settings (`/settings`)

- Signed-out state links to sign-in dialog.
- Profile fields with per-field dirty tracking and Save/Cancel buttons: name, first name, last name, location, bio, website, Twitter, GitHub; `updateMe({ [field]: value || null })`.
- Avatar upload: presign `AVATAR` → XHR PUT → confirm → `updateMe({ avatarUrl: "https://wmsos.dpdns.org/" + storagePath })`; progress/error handling.
- Email notifications toggle: optimistic `updateMe({ notificationsEnabled })` with rollback and toast.
- Sign out via session `logout()`; account/session section links to own profile and auth actions.

## Admin (`/admin`)

- Client-side gates: loading state; signed-out prompt opening the sign-in dialog; non-admin message showing the account role; only `user.role === "ADMIN"` renders `AdminDashboard`.
- Tabbed layout (`TabList`/`Tab`): Overview, Users, Posts, Discussions, Tags, Images, Audit log. Each tab is its own module under `src/app/admin/tabs/` (shared constants, formatters, and `PaginationControls` in `tabs/helpers.tsx`); tabs load their data independently.
- **Overview**: stat tiles from `getAdminStats()` (users, administrators, published posts, comments, discussions, tags) with icons.
- **Users tab**: paginated `listUsers({ search, page, limit: 10 })` with debounced search; display name, email/handle, role selector → `updateUser(id, { role })`; active switch → `updateUser(id, { isActive })`; revoke sessions IconButton → `revokeUserSessions(id)` behind a confirm dialog; protects current admin from self-demotion/deactivation.
- **Posts tab**: `listAdminPosts({ status, q, page, limit: 10 })` (admin-only endpoint incl. drafts) with status filter (All/Published/Draft) and debounced search (`q` matches title/slug/dek/author); row checkboxes (Astryx `useTableSelection` plugin) with a `BulkDeleteBar` → `bulkDeletePosts(ids)`; title/slug, author, status badge (Featured/Staff pick/Published/Draft), tag badges, published date; edit IconButton opens a Dialog (title, dek, Markdown body, status selector, featured/staff-pick switches, comma-separated tags) → `updatePost(id, body)`; delete IconButton behind a confirm dialog → `deletePost(id)`.
- **Discussions tab**: `listDiscussions({ answered, q, page, limit: 10 })` with answered filter (All/Answered/Open) and debounced search (`q` matches title/tagSlugs/author); row checkboxes + `BulkDeleteBar` → `bulkDeleteDiscussions(ids)`; title/author/date, tag badges, reply count, status badge, last activity; edit IconButton opens a Dialog (title, comma-separated tags) → `updateDiscussion(id, { title, tagSlugs })`; mark answered/reopen IconButton → `setDiscussionAnswered(id, boolean)`; delete IconButton behind a confirm dialog → `deleteDiscussion(id)`.
- **Tags tab**: `listTags({ q, page, limit: 10 })` with debounced search (`q` matches slug/label/description); row checkboxes + `BulkDeleteBar` → `bulkDeleteTags(slugs)`; label/slug, description, post count; "New tag" button and per-row edit IconButton open a Dialog (slug — editable only on create, label, description, tone) → `createTag` / `updateTag(slug, body)`; delete IconButton behind a confirm dialog → `deleteTag(slug)`.
- **Images tab**: `listImages({ status, q, page, limit: 10 })` with status filter (All/Completed/Pending/Failed/Expired) and debounced search (`q` matches storagePath/mime/uploader); row checkboxes + `BulkDeleteBar` → `bulkDeleteImages(ids)`; thumbnail preview (Astryx `Avatar`, COMPLETED rows only, `https://wmsos.dpdns.org/<storagePath>`), storage path, purpose/mime, size, status badge, uploaded date; delete IconButton behind a confirm dialog → `deleteImage(id)`.
- **Audit log tab**: paginated `listAuditEvents({ action, page, limit: 10 })` with debounced action search; time, action, entity, actor, IP columns.
- Shared admin-tab UI in `tabs/helpers.tsx`: `SearchInput` (debounced via `useDebouncedValue`), `ActionTooltip` (hover tooltip on action buttons), `BulkDeleteBar` (count + destructive delete + clear), and `PaginationControls` with a "go to page" number input between Previous/Next.
- Every tab handles loading, error banner, and empty states; mutations show banner popups (see Cross-cutting behavior) and refresh local state; destructive actions confirm via Astryx `AlertDialog` (`useImperativeAlertDialog`).
- Backend enforces authorization (bulk delete routes are ADMIN-only); frontend checks are convenience only.

## Cross-cutting behavior

- All client data views handle loading, error, and empty states; many error states expose a retry or browse link.
- Banner popups: `src/components/banner-popups.tsx` provides `BannerPopupProvider` (mounted in the root layout) with `useBannerPopup()` (`info | success | warning | error` via Astryx `Banner`) plus `useBannerSuccess()` / `useBannerError()` helpers; admin dashboard mutations use them instead of toasts.
- Dates use `formatDate` (UTC, `Mon d`); compact counts use `formatCompactNumber`; counts use `pluralize` in some surfaces.
- Article covers use uploaded image when `post.cover.seed` is an absolute URL; otherwise picsum via `coverUrl`, or generated `.k-cover` art.
- Target sizes: interactive mobile tab targets are `min-h-12` (48px); pages use `.k-tab-safe` for bottom clearance.
- Accessibility basics: status/aria-busy on loading regions, `aria-current` on active mobile tabs and sidebar links, labeled icon buttons, focus-visible outlines, reduced reliance on color alone.
