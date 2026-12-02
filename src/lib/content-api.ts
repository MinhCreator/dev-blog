/* eslint-disable @typescript-eslint/no-explicit-any */
// API-backed content data. Replaces the old mock data in content.ts.
// All functions are async and fetch from the Kernel Blog API.

import {
  listPosts,
  listTags,
  listDiscussions,
  getTrendingTags as apiGetTrendingTags,
  getTrendingTopics as apiGetTrendingTopics,
  getPopularDevelopers as apiGetPopularDevelopers,
  getWeeklyHighlights as apiGetWeeklyHighlights,
  type Post,
  type Author,
} from "@/lib/api";

/** Fetch posts for search entries and feeds. */
export async function getAllPosts(limit = 100): Promise<Post[]> {
  const { data } = await listPosts({ page: 1, limit });
  return (data as Post[]) ?? [];
}

/** Fetch trending tags for the sidebar / rail (from dedicated trending endpoint). */
export async function getTrendingTags(limit = 5): Promise<
  Array<{ slug: string; label: string; posts: string; delta: string }>
> {
  try {
    const { data } = await apiGetTrendingTags(limit);
    return data.map((tag) => ({
      slug: tag.slug,
      label: tag.label,
      posts: `${tag.postCount}`,
      delta: "+0%",
    }));
  } catch {
    // Fallback to listTags if trending endpoint fails
    const { data } = await listTags({ page: 1, limit: 20 });
    const tags = (data as Array<{ slug: string; label: string; postCount: number }>) ?? [];
    return tags
      .slice(0, limit)
      .map((tag) => ({
        slug: tag.slug,
        label: tag.label,
        posts: `${tag.postCount}`,
        delta: "+0%",
      }));
  }
}

/** Fetch trending topics for the sidebar / rail. */
export async function getTrendingTopics(limit = 5): Promise<
  Array<{ slug: string; label: string; description: string; posts: string; tone: string }>
> {
  try {
    const { data } = await apiGetTrendingTopics(limit);
    return data.map((topic) => ({
      slug: topic.slug,
      label: topic.label,
      description: topic.description,
      posts: `${topic.postCount}`,
      tone: topic.tone,
    }));
  } catch {
    return [];
  }
}

/** Fetch popular developers for the sidebar / rail. */
export async function getPopularDevelopers(limit = 5): Promise<
  Array<{
    id: string;
    name: string;
    handle: string;
    bio: string | null;
    avatarUrl: string | null;
    followers: number;
    following: number;
    postCount: number;
  }>
> {
  try {
    const { data } = await apiGetPopularDevelopers(limit);
    return data;
  } catch {
    return [];
  }
}

/** Fetch weekly highlights for the sidebar / rail. */
export async function getWeeklyHighlights(limit = 3): Promise<
  Array<{
    type: string;
    label: string;
    title: string;
    author: string;
    slug: string;
    reactions: number;
  }>
> {
  try {
    const { data } = await apiGetWeeklyHighlights(limit);
    return data;
  } catch {
    return [];
  }
}

/** Fetch all tags for the tags page. */
export async function getAllTags(): Promise<
  Array<{
    slug: string;
    label: string;
    description: string;
    posts: string;
    delta: string;
    tone: string;
  }>
> {
  const { data } = await listTags({ page: 1, limit: 50 });
  const tones = [
    "blue", "teal", "orange", "purple", "green", "pink", "yellow",
  ];
  const tags = (data as Array<{ slug: string; label: string; postCount: number }>) ?? [];
  return tags.map((tag, index) => ({
    slug: tag.slug,
    label: tag.label,
    description: "",
    posts: `${tag.postCount}`,
    delta: "+0%",
    tone: tones[index % tones.length],
  }));
}

/** Fetch discussions for the discussions page and explore. */
export async function getDiscussions(limit = 20): Promise<
  Array<{
    id: string;
    title: string;
    authorId: string;
    tagSlugs: string[];
    replies: number;
    isAnswered: boolean;
    activity: string;
  }>
> {
  const { data } = await listDiscussions({ page: 1, limit });
  return (data as any[] ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    authorId: d.authorId,
    tagSlugs: d.tagSlugs ?? [],
    replies: d.replyCount ?? 0,
    isAnswered: d.isAnswered ?? false,
    activity: d.activity ?? "",
  }));
}

/** Build an author lookup map from posts' embedded author data. */
export function buildAuthorMap(posts: Post[]): Record<string, Author> {
  const authors: Record<string, Author> = {};
  for (const post of posts) {
    if (post.author && !authors[post.author.id]) {
      authors[post.author.id] = post.author as Author;
    }
  }
  return authors;
}

/** Get "people to follow" — authors from posts that the user isn't already following. */
export function getPeopleToFollow(
  posts: Post[],
  followed: Set<string>,
  limit = 4,
): Author[] {
  const authorMap = buildAuthorMap(posts);
  return Object.values(authorMap)
    .filter((a) => !followed.has(a.handle))
    .slice(0, limit);
}

/** Top contributors — authors ranked by total reactions across their posts. */
export function getTopContributors(posts: Post[], limit = 5): Array<{
  authorId: string;
  points: number;
}> {
  const reactionByAuthor: Record<string, number> = {};
  for (const post of posts) {
    if (post.author) {
      reactionByAuthor[post.author.id] =
        (reactionByAuthor[post.author.id] ?? 0) + post.reactions;
    }
  }
  return Object.entries(reactionByAuthor)
    .map(([authorId, points]) => ({ authorId, points }))
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);
}

/** Derive language stats from post tags. */
export function getLanguagesFromPosts(posts: Post[]): Array<{
  name: string;
  slug: string;
  posts: string;
  share: number;
}> {
  const tagCounts: Record<string, number> = {};
  for (const post of posts) {
    for (const tag of post.tags) {
      tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    }
  }
  const total = posts.length || 1;
  return Object.entries(tagCounts)
    .map(([slug, count]) => ({
      name: slug.charAt(0).toUpperCase() + slug.slice(1),
      slug,
      posts: `${count}`,
      share: Math.round((count / total) * 100),
    }))
    .sort((a, b) => parseInt(b.posts) - parseInt(a.posts));
}
