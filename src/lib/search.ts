import type { SearchSource, SearchableItem, SearchContext } from "@astryxdesign/core/Typeahead";
import {
  searchPosts,
  searchTags,
  searchProfiles,
  searchDiscussions,
} from "@/lib/api";

// Extend SearchableItem with our custom fields in auxiliaryData
export type TypedSearchEntry = SearchableItem<{
  group: string;
  description: string;
  href: string;
}>;

// Type definitions for search API responses
interface PostSearchResult {
  slug: string;
  title: string;
  readMinutes: number;
  tags: string[];
}

interface TagSearchResult {
  slug: string;
  label: string;
  postCount: number;
}

interface ProfileSearchResult {
  handle: string;
  name: string | null;
  postCount: number;
  followers: number;
}

interface DiscussionSearchResult {
  id: string;
  title: string;
  replies: number;
  isAnswered: boolean;
}

function createAsyncSearchSource<TInput, TOutput extends TypedSearchEntry>(
  searchFn: (query: string) => Promise<{ data: TInput[] }>,
  mapFn: (item: TInput) => TOutput
): SearchSource<TOutput> {
  let controller: AbortController | null = null;

  return {
    async search(query: string, context?: SearchContext<TOutput>) {
      if (!query.trim() || query.length < 2) return [];

      controller?.abort();
      controller = new AbortController();

      try {
        const { data } = await searchFn(query);
        const results = data.map(mapFn);
        
        if (context) {
          context.update(results);
        }
        
        return results;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return [];
        console.error("Search failed:", error);
        return [];
      }
    },
    async bootstrap() {
      return [];
    },
    cancel() {
      controller?.abort();
    },
  };
}

export function createPostSearchSource(): SearchSource<TypedSearchEntry> {
  return createAsyncSearchSource<PostSearchResult, TypedSearchEntry>(
    (query) => searchPosts({ q: query, limit: 8 }),
    (post: PostSearchResult) => ({
      id: `post-${post.slug}`,
      label: post.title,
      auxiliaryData: {
        group: "Articles",
        description: `${post.readMinutes} min read · #${post.tags[0] || "untagged"}`,
        href: `/post/${post.slug}`,
      },
    })
  );
}

export function createTagSearchSource(): SearchSource<TypedSearchEntry> {
  return createAsyncSearchSource<TagSearchResult, TypedSearchEntry>(
    (query) => searchTags({ q: query, limit: 6 }),
    (tag: TagSearchResult) => ({
      id: `tag-${tag.slug}`,
      label: `#${tag.slug}`,
      auxiliaryData: {
        group: "Tags",
        description: `${tag.postCount || 0} articles · ${tag.label}`,
        href: `/explore?tag=${tag.slug}`,
      },
    })
  );
}

export function createPeopleSearchSource(): SearchSource<TypedSearchEntry> {
  return createAsyncSearchSource<ProfileSearchResult, TypedSearchEntry>(
    (query) => searchProfiles({ q: query, limit: 6 }),
    (user: ProfileSearchResult) => ({
      id: `user-${user.handle}`,
      label: user.name || user.handle,
      auxiliaryData: {
        group: "People",
        description: `@${user.handle} · ${user.postCount || 0} posts · ${user.followers || 0} followers`,
        href: `/profile/${user.handle}`,
      },
    })
  );
}

export function createDiscussionSearchSource(): SearchSource<TypedSearchEntry> {
  return createAsyncSearchSource<DiscussionSearchResult, TypedSearchEntry>(
    (query) => searchDiscussions({ q: query, limit: 5 }),
    (discussion: DiscussionSearchResult) => ({
      id: `discussion-${discussion.id}`,
      label: discussion.title,
      auxiliaryData: {
        group: "Discussions",
        description: `${discussion.replies} replies · ${discussion.isAnswered ? "✓ Answered" : "Open"}`,
        href: `/discussions/${discussion.id}`,
      },
    })
  );
}

export function createCombinedSearchSource(): SearchSource<TypedSearchEntry> {
  let controller: AbortController | null = null;

  return {
    async search(query: string, context?: SearchContext<TypedSearchEntry>) {
      if (!query.trim() || query.length < 2) return [];

      controller?.abort();
      controller = new AbortController();

      try {
        const [posts, tags, people, discussions] = await Promise.all([
          searchPosts({ q: query, limit: 5 }),
          searchTags({ q: query, limit: 4 }),
          searchProfiles({ q: query, limit: 4 }),
          searchDiscussions({ q: query, limit: 3 }),
        ]);

        const results: TypedSearchEntry[] = [];

        posts.data.forEach((post: PostSearchResult) => {
          results.push({
            id: `post-${post.slug}`,
            label: post.title,
            auxiliaryData: {
              group: "Articles",
              description: `${post.readMinutes} min read · #${post.tags[0] || "untagged"}`,
              href: `/post/${post.slug}`,
            },
          });
        });

        tags.data.forEach((tag: TagSearchResult) => {
          results.push({
            id: `tag-${tag.slug}`,
            label: `#${tag.slug}`,
            auxiliaryData: {
              group: "Tags",
              description: `${tag.postCount || 0} articles · ${tag.label}`,
              href: `/explore?tag=${tag.slug}`,
            },
          });
        });

        people.data.forEach((user: ProfileSearchResult) => {
          results.push({
            id: `user-${user.handle}`,
            label: user.name || user.handle,
            auxiliaryData: {
              group: "People",
              description: `@${user.handle} · ${user.postCount || 0} posts · ${user.followers || 0} followers`,
              href: `/profile/${user.handle}`,
            },
          });
        });

        discussions.data.forEach((discussion: DiscussionSearchResult) => {
          results.push({
            id: `discussion-${discussion.id}`,
            label: discussion.title,
            auxiliaryData: {
              group: "Discussions",
              description: `${discussion.replies} replies · ${discussion.isAnswered ? "✓ Answered" : "Open"}`,
              href: `/discussions/${discussion.id}`,
            },
          });
        });

        if (context) {
          context.update(results);
        }

        return results;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return [];
        console.error("Combined search failed:", error);
        return [];
      }
    },
    async bootstrap() {
      return [];
    },
    cancel() {
      controller?.abort();
    },
  };
}