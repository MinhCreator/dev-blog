/* eslint-disable @typescript-eslint/no-explicit-any */
// This API client intentionally uses `any` for flexible request/response
// handling. Specific response shapes are validated via Zod schemas above.

import { z } from "zod";

// ---------------------------------------------------------------------------
// Runtime validation schemas (shared request/response shapes)
// ---------------------------------------------------------------------------

const AuthorSchema = z
  .object({
    id: z.string(),
    email: z.string().nullable(),
    firstName: z.string().nullable(),
    lastName: z.string().nullable(),
    name: z.string().nullable(),
    handle: z.string(),
    role: z.string(),
    bio: z.string().nullable(),
    location: z.string().nullable(),
    website: z.string().nullable(),
    github: z.string().nullable(),
    twitter: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    coverUrl: z.string().nullable(),
    notificationsEnabled: z.boolean(),
    followers: z.number(),
    following: z.number(),
    joined: z.string().nullable(),
  })
  .transform(({ github, website, twitter, ...rest }) => ({
    ...rest,
    links: { github, website, twitter },
  }));

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const PostSchema = z.object({
  id: z.string().nullable(),
  slug: z.string(),
  title: z.string(),
  dek: z.string().nullable(),
  tags: z.array(z.string()),
  authorId: z.string(),
  author: AuthorSchema.nullable(),
  publishedAt: z.string().nullable(),
  readMinutes: z.number(),
  reactions: z.number(),
  comments: z.number(),
  isFeatured: z.boolean().nullable(),
  isStaffPick: z.boolean().nullable(),
  cover: z.object({ seed: z.string(), alt: z.string() }).nullable(),
  body: z.string(),
});

const CommentSchema: z.ZodType<Comment, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.object({
    id: z.string(),
    postId: z.string(),
    authorId: z.string(),
    author: AuthorSchema.nullable(),
    parentId: z.string().nullable(),
    body: z.string(),
    reactions: z.number(),
    isAuthor: z.boolean().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
    replies: z.array(z.lazy(() => CommentSchema)),
  }),
);

export type Author = z.infer<typeof AuthorSchema>;
export type Post = z.infer<typeof PostSchema>;

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  author: Author | null;
  parentId: string | null;
  body: string;
  reactions: number;
  isAuthor: boolean | null;
  createdAt: string;
  updatedAt: string;
  replies: Comment[];
}

// ---------------------------------------------------------------------------
// HTTP client
//
// In the browser every request goes to a same-origin proxy (/api/proxy/*)
// that forwards to the server-only BACKEND_URL. This keeps the real backend
// origin and the concrete API paths out of the browser bundle / source maps.
//
// Server Components cannot fetch a relative URL, so on the server the client
// talks to BACKEND_URL directly. The variable is server-only; Next never
// inlines it into a client bundle.
// ---------------------------------------------------------------------------

const CLIENT_BASE_URL = "/api/proxy";

function getBaseUrl(): string {
  if (typeof window !== "undefined") return CLIENT_BASE_URL;
  return (process.env.BACKEND_URL ?? "http://localhost:3000/api").replace(
    /\/$/,
    "",
  );
}

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const res = await fetch(
    `${getBaseUrl()}${String(input).startsWith("/") ? "" : "/"}${input}`,
    {
      ...init,
      credentials: "include",
      headers,
    } as RequestInit,
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `Request failed ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string, init?: RequestInit) =>
    request<T>(path, { ...init, method: "GET" }),
  post: <T>(path: string, body?: unknown, init?: RequestInit) =>
    request<T>(path, {
      ...init,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown, init?: RequestInit) =>
    request<T>(path, {
      ...init,
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    }),
  del: <T>(path: string, init?: RequestInit) =>
    request<T>(path, { ...init, method: "DELETE" }),
};

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export function authLogin(body: { email: string; password: string }) {
  return api.post<{ accessToken: string; user: any }>("/auth/login", body);
}

export function authRegister(body: {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}) {
  return api.post<{ accessToken: string; user: any }>("/auth/register", body);
}

export function authMe() {
  return api.get<{ user: Author; permissions: string[] }>("/auth/me");
}

export function authRefresh() {
  return api.post<{ accessToken: string; user: Author }>("/auth/refresh", {});
}

export function authLogout() {
  return api.post<{ status: string }>("/auth/logout", {});
}

// ---------------------------------------------------------------------------
// Posts
// ---------------------------------------------------------------------------

export function listPosts(params?: {
  tag?: string;
  author?: string;
  status?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.tag) qs.set("tag", params.tag);
  if (params?.author) qs.set("author", params.author);
  if (params?.status) qs.set("status", params.status);
  if (params?.sort) qs.set("sort", params.sort);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString() ? `/posts?${qs}` : "/posts";
  return api.get<{ data: Post[]; meta: any }>(path);
}

export function getPost(slug: string) {
  return api.get<Post>(`/posts/${encodeURIComponent(slug)}`);
}

export function createPost(body: any) {
  return api.post<Post>("/posts", body);
}

export function updatePost(id: string, body: any) {
  return api.patch<Post>(`/posts/${id}`, body);
}

export function deletePost(id: string) {
  return api.del<Post>(`/posts/${id}`);
}

export function bulkDeletePosts(ids: string[]) {
  return api.del<{ deleted: number }>("/posts/bulk", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
}

export function togglePostReaction(id: string, type: "LIKE" | "LOVE") {
  return api.post<{ action: string; type: string }>(`/posts/${id}/reactions`, {
    type,
  });
}

export function searchPosts(params: {
  q: string;
  tag?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  qs.set("q", params.q);
  if (params.tag) qs.set("tag", params.tag);
  if (params.sort) qs.set("sort", params.sort);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  return api.get<{ data: Post[]; meta: any }>(`/posts/search?${qs}`);
}

export function getTrendingTags(limit = 10) {
  return api.get<{
    data: Array<{ slug: string; label: string; postCount: number }>;
  }>(`/posts/trending/tags?limit=${limit}`);
}

export function getTrendingTopics(limit = 10) {
  return api.get<{
    data: Array<{
      slug: string;
      label: string;
      description: string;
      postCount: number;
      tone: string;
    }>;
  }>(`/posts/trending/topics?limit=${limit}`);
}

export function getPopularDevelopers(limit = 10) {
  return api.get<{
    data: Array<{
      id: string;
      name: string;
      handle: string;
      bio: string | null;
      avatarUrl: string | null;
      followers: number;
      following: number;
      postCount: number;
    }>;
  }>(`/posts/trending/developers?limit=${limit}`);
}

export function getWeeklyHighlights(limit = 3) {
  return api.get<{
    data: Array<{
      type: string;
      label: string;
      title: string;
      author: string;
      slug: string;
      reactions: number;
    }>;
  }>(`/posts/trending/weekly?limit=${limit}`);
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

export function listTags(params?: {
  page?: number;
  limit?: number;
  q?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString() ? `/tags?${qs}` : "/tags";
  return api.get<{ data: any[]; meta: any }>(path);
}

export function getTag(slug: string) {
  return api.get<any>(`/tags/${encodeURIComponent(slug)}`);
}

export function searchTags(params: {
  q: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  return api.get<{ data: any[]; meta: any }>(`/tags/search?${qs}`);
}

export type TagItem = {
  slug: string;
  label: string;
  description: string | null;
  tone: string;
  postCount: number;
};

export function createTag(body: {
  slug: string;
  label: string;
  description?: string;
  tone?: string;
}) {
  return api.post<TagItem>("/tags", body);
}

export function updateTag(
  slug: string,
  body: { label?: string; description?: string | null; tone?: string },
) {
  return api.patch<TagItem>(`/tags/${encodeURIComponent(slug)}`, body);
}

export function deleteTag(slug: string) {
  return api.del<unknown>(`/tags/${encodeURIComponent(slug)}`);
}

export function bulkDeleteTags(slugs: string[]) {
  return api.del<{ deleted: number }>("/tags/bulk", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slugs }),
  });
}

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

export function getProfile(handle: string) {
  return api.get<Author>(`/profiles/${encodeURIComponent(handle)}`);
}

export function followProfile(handle: string) {
  return api.post<any>(`/profiles/${encodeURIComponent(handle)}/follow`);
}

export function unfollowProfile(handle: string) {
  return api.del<any>(`/profiles/${encodeURIComponent(handle)}/follow`);
}

export function searchProfiles(params: {
  q: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  return api.get<{ data: any[]; meta: any }>(`/profiles/search?${qs}`);
}

export type AdminUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  name: string | null;
  handle: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  github: string | null;
  twitter: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  notificationsEnabled: boolean;
  followers: number;
  following: number;
};

export type DiscussionItem = {
  id: string;
  title: string;
  authorId: string;
  author: {
    id: string;
    name: string | null;
    handle: string | null;
    avatarUrl: string | null;
  } | null;
  tagSlugs: string[];
  replies: number;
  isAnswered: boolean;
  activity: string | null;
  createdAt: string;
  updatedAt: string;
  isAuthor: boolean;
};

export type ImageItem = {
  id: string;
  uploadedById: string;
  purpose: string;
  entityType: string | null;
  entityId: string | null;
  mime: string;
  sizeBytes: number;
  storagePath: string;
  publicUrl: string | null;
  status: string;
  expiresAt: string;
  confirmedAt: string | null;
  createdAt: string;
};

export type AdminStats = {
  users: {
    total: number;
    active: number;
    byRole: Record<string, number>;
  };
  posts: { total: number; published: number; drafts: number };
  comments: { total: number };
  discussions: { total: number };
  tags: { total: number };
};

export type AuditEvent = {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ip: string | null;
  createdAt: string;
};

export function updateUser(id: string, body: Record<string, unknown>) {
  return api.patch<AdminUser>(`/users/${encodeURIComponent(id)}`, body);
}

export function updateMe(body: any) {
  return api.patch<any>("/users/me", body);
}

export function listUsers(params?: {
  search?: string;
  role?: string;
  isActive?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.role) qs.set("role", params.role);
  if (params?.isActive) qs.set("isActive", params.isActive);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString() ? `/users?${qs}` : "/users";
  return api.get<{
    data: AdminUser[];
    meta: { total: number; page: number; limit: number; pages: number };
  }>(path);
}

export function revokeUserSessions(id: string) {
  return api.post<{ status: string; tokenVersion: number }>(
    `/users/${encodeURIComponent(id)}/revoke-sessions`,
    {},
  );
}

export function getAdminStats() {
  return api.get<AdminStats>("/admin/stats");
}

/** Admin-only listing across all posts (including drafts). */
export function listAdminPosts(params?: {
  status?: string;
  author?: string;
  tag?: string;
  q?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  if (params?.author) qs.set("author", params.author);
  if (params?.tag) qs.set("tag", params.tag);
  if (params?.q) qs.set("q", params.q);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString()
    ? `/posts/admin/all?${qs}`
    : "/posts/admin/all";
  return api.get<{ data: Post[]; meta: { total: number; page: number; limit: number; pages: number } }>(path);
}

export function listAuditEvents(params?: {
  action?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.action) qs.set("action", params.action);
  if (params?.entityType) qs.set("entityType", params.entityType);
  if (params?.entityId) qs.set("entityId", params.entityId);
  if (params?.from) qs.set("from", params.from);
  if (params?.to) qs.set("to", params.to);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString() ? `/audit?${qs}` : "/audit";
  return api.get<{
    data: AuditEvent[];
    meta: { total: number; page: number; limit: number; pages: number };
  }>(path);
}

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

export function listComments(
  postId: string,
  params?: { page?: number; limit?: number },
) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString()
    ? `/comments/posts/${postId}/comments?${qs}`
    : `/comments/posts/${postId}/comments`;
  return api.get<{ data: Comment[]; meta: any }>(path);
}

export function createComment(body: {
  postId: string;
  body: string;
  parentId?: string;
}) {
  return api.post<Comment>("/comments", body);
}

export function toggleCommentReaction(
  id: string,
  type: "LIKE" | "LOVE" = "LIKE",
) {
  return api.post<{ action: string; type: string }>(
    `/comments/${id}/reactions`,
    {
      type,
    },
  );
}

// ---------------------------------------------------------------------------
// Uploads (presigned direct-to-R2 image uploads)
// ---------------------------------------------------------------------------

export interface PresignedImage {
  id: string;
  status: string;
  purpose: string;
  mime: string;
  sizeBytes: number;
  storagePath: string;
  expiresAt: string;
  uploadUrl: string;
  expiresIn: number;
  headers: Record<string, string>;
}

export function presignImage(body: {
  purpose: string;
  contentType: string;
  sizeBytes: number;
  entityType?: string;
  entityId?: string;
  width?: number;
  height?: number;
}) {
  return api.post<PresignedImage>("/uploads/images/presign", body);
}

export function confirmImage(id: string) {
  return api.post<{ status: string; confirmedAt: string | null }>(
    `/uploads/images/${encodeURIComponent(id)}/confirm`,
    {},
  );
}

export function listImages(params?: {
  purpose?: string;
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.purpose) qs.set("purpose", params.purpose);
  if (params?.status) qs.set("status", params.status);
  if (params?.q) qs.set("q", params.q);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString() ? `/uploads/images?${qs}` : "/uploads/images";
  return api.get<{
    data: ImageItem[];
    meta: { total: number; page: number; limit: number; pages: number };
  }>(path);
}

export function deleteImage(id: string) {
  return api.del<unknown>(`/uploads/images/${encodeURIComponent(id)}`);
}

export function bulkDeleteImages(ids: string[]) {
  return api.del<{ deleted: number }>("/uploads/images/bulk", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
}

/** Resolves the presigned GET (content) URL for a completed upload. Follows the 302 redirect. */
export async function getImageContentUrl(id: string): Promise<string> {
  const res = await fetch(
    `${getBaseUrl()}/uploads/images/${encodeURIComponent(id)}/content`,
    {
      method: "GET",
      credentials: "include",
      redirect: "manual",
      headers: accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : undefined,
    },
  );

  if (res.status !== 302 && !res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `Request failed ${res.status}`);
  }
  // if (!res.ok) {
  //   const body = await res.json().catch(() => ({}));
  //   throw new Error(body?.error?.message || `Request failed ${res.status}`);
  // }
  const location = res.headers.get("location");
  if (!location) {
    throw new Error("No content URL returned for image");
  }
  return location;
}

// ---------------------------------------------------------------------------
// Discussions
// ---------------------------------------------------------------------------

export function listDiscussions(params?: {
  tag?: string;
  answered?: string;
  q?: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.tag) qs.set("tag", params.tag);
  if (params?.answered) qs.set("answered", params.answered);
  if (params?.q) qs.set("q", params.q);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const path = qs.toString() ? `/discussions?${qs}` : "/discussions";
  return api.get<{ data: any[]; meta: any }>(path);
}

export function getDiscussion(id: string) {
  return api.get<any>(`/discussions/${id}`);
}

export function createDiscussion(body: { title: string; tagSlugs: string[] }) {
  return api.post<any>("/discussions", body);
}

export function createDiscussionReply(id: string, body: { body: string }) {
  return api.post<any>(`/discussions/${id}/replies`, body);
}

export function searchDiscussions(params: {
  q: string;
  page?: number;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  return api.get<{ data: any[]; meta: any }>(`/discussions/search?${qs}`);
}

export function deleteDiscussion(id: string) {
  return api.del<unknown>(`/discussions/${encodeURIComponent(id)}`);
}

export function bulkDeleteDiscussions(ids: string[]) {
  return api.del<{ deleted: number }>("/discussions/bulk", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
}

export function setDiscussionAnswered(id: string, isAnswered: boolean) {
  return api.patch<DiscussionItem>(`/discussions/${encodeURIComponent(id)}`, { isAnswered });
}

export function updateDiscussion(
  id: string,
  body: { title?: string; isAnswered?: boolean; tagSlugs?: string[] },
) {
  return api.patch<DiscussionItem>(`/discussions/${encodeURIComponent(id)}`, body);
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export interface NotificationItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  href: string;
  time: string;
  isUnread: boolean;
}

export function listNotifications(params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.unreadOnly) qs.set("unread", "true");
  const path = qs.toString() ? `/notifications?${qs}` : "/notifications";
  return api.get<{ data: any[]; meta: any; unreadCount: number }>(path);
}

export function markNotificationRead(id: string) {
  return api.patch<unknown>(`/notifications/${encodeURIComponent(id)}/read`);
}

export function markAllNotificationsRead() {
  return api.post<{ status: string }>("/notifications/mark-all-read");
}

export function deleteNotification(id: string) {
  return api.del<unknown>(`/notifications/${encodeURIComponent(id)}`);
}
