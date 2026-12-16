"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Section } from "@astryxdesign/core/Section";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { Typeahead, createStaticSource } from "@astryxdesign/core/Typeahead";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import {
  CheckCircle2,
  Flame,
  MessageSquare,
  Search,
} from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { PostCard } from "@/components/post-card";
import { Eyebrow } from "@/components/eyebrow";
import { useFollow } from "@/components/session";
import {
  listDiscussions,
  listPosts,
  listTags,
  type Author,
  type Post,
} from "@/lib/api";
import { formatCompactNumber } from "@/lib/format";
import { formatDate } from "@/lib/content";

type SearchEntry = {
  id: string;
  label: string;
  hint: string;
  href: string;
  auxiliaryData?: { group: string };
};

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "reactions", label: "Most reactions" },
  { value: "discussed", label: "Most discussed" },
  { value: "quick", label: "Shortest read" },
];

const readTimeOptions = [
  { value: "any", label: "Any length" },
  { value: "short", label: "Under 8 min" },
  { value: "medium", label: "8 to 12 min" },
  { value: "long", label: "Over 12 min" },
];

export default function ExploreClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { followed, toggleFollow } = useFollow();

  const activeTag = searchParams.get("tag");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<string>("newest");
  const [readTime, setReadTime] = useState<string>("any");
  const [fetchedPosts, setFetchedPosts] = useState<Post[]>([]);
  const [fetchedTags, setFetchedTags] = useState<Array<{
    slug: string;
    label: string;
    postCount: number;
  }>>([]);
  const [fetchedDiscussions, setFetchedDiscussions] = useState<Array<{
    id: string;
    title: string;
    authorId: string;
    author?: {
      id: string;
      name?: string | null;
      handle?: string | null;
      avatarUrl?: string | null;
    } | null;
    tagSlugs: string[];
    replies: number;
    isAnswered: boolean;
    activity: string;
  }>>([]);
  const [fetchedAuthors, setFetchedAuthors] = useState<Record<string, Author>>({});
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        // Fetch posts
        const apiSort = sort === "reactions" ? "trending" : "latest";
        const postsRes = await listPosts({
          tag: activeTag ?? undefined,
          sort: apiSort,
          page: 1,
          limit: 100,
        });
        const posts = (postsRes.data as Post[]) ?? [];
        if (!cancelled) setFetchedPosts(posts);

        // Build author map from posts
        const authorMap: Record<string, Author> = {};
        for (const post of posts) {
          if (post.author && !authorMap[post.author.id]) {
            authorMap[post.author.id] = post.author as Author;
          }
        }
        if (!cancelled) setFetchedAuthors(authorMap);

        // Fetch tags
        const tagsRes = await listTags({ page: 1, limit: 50 });
        const tags =
          (tagsRes.data as Array<{
            slug: string;
            label: string;
            postCount: number;
          }>) ?? [];
        if (!cancelled) setFetchedTags(tags);

        // Fetch discussions
        const discussionsRes = await listDiscussions({ page: 1, limit: 20 });
        const discussions = (
          (discussionsRes.data as Array<{
            id: string;
            title: string;
            authorId: string;
            author?: {
              id: string;
              name?: string | null;
              handle?: string | null;
              avatarUrl?: string | null;
            } | null;
            tagSlugs?: string[];
            replies?: number;
            isAnswered?: boolean;
            activity?: string | null;
          }>) ?? []
        ).map((d) => ({
          id: d.id,
          title: d.title,
          authorId: d.authorId,
          author: d.author ?? null,
          tagSlugs: d.tagSlugs ?? [],
          replies: d.replies ?? 0,
          isAnswered: d.isAnswered ?? false,
          activity: d.activity ?? "",
        }));
        if (!cancelled) {
          setFetchedDiscussions(discussions);
          setHasLoadError(false);
        }
      } catch {
        if (!cancelled) setHasLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [activeTag, sort]);

  const searchSource = useMemo(
    () =>
      createStaticSource<SearchEntry>(
        [
          ...fetchedPosts.map((post) => ({
            id: `post-${post.slug}`,
            label: post.title,
            hint: `${post.readMinutes} min read · ${post.author?.name ?? "Author"}`,
            href: `/post/${post.slug}`,
            auxiliaryData: { group: "Articles" },
          })),
          ...fetchedTags.map((tag) => ({
            id: `tag-${tag.slug}`,
            label: `#${tag.slug}`,
            hint: `${tag.postCount} articles`,
            href: `/explore?tag=${tag.slug}`,
            auxiliaryData: { group: "Tags" },
          })),
          ...Object.values(fetchedAuthors).map((author) => ({
            id: `author-${author.id}`,
            label: author.name ?? "Author",
            hint: `@${author.handle ?? author.id} · ${author.role ?? ""}`,
            href: `/profile/${author.handle ?? author.id}`,
            auxiliaryData: { group: "People" },
          })),
        ],
      ),
    [fetchedPosts, fetchedTags, fetchedAuthors],
  );

  function matchesReadTime(post: Post, bucket: string): boolean {
    if (bucket === "short") return post.readMinutes < 8;
    if (bucket === "medium") return post.readMinutes >= 8 && post.readMinutes <= 12;
    if (bucket === "long") return post.readMinutes > 12;
    return true;
  }

  const results = useMemo(() => {
    let list = [...fetchedPosts];
    if (activeTag) {
      list = list.filter((post) => post.tags.includes(activeTag));
    }
    const q = query.trim().toLowerCase();
    if (q.length > 0) {
      list = list.filter(
        (post) =>
          post.title.toLowerCase().includes(q) ||
          (post.dek ?? "").toLowerCase().includes(q) ||
          post.tags.some((tag) => tag.includes(q)) ||
          (post.author?.name ?? "").toLowerCase().includes(q),
      );
    }
    list = list.filter((post) => matchesReadTime(post, readTime));
    switch (sort) {
      case "reactions":
        list.sort((a, b) => b.reactions - a.reactions);
        break;
      case "discussed":
        list.sort((a, b) => b.comments - a.comments);
        break;
      case "quick":
        list.sort((a, b) => a.readMinutes - b.readMinutes);
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.publishedAt ?? "").getTime() -
            new Date(a.publishedAt ?? "").getTime(),
        );
    }
    return list;
  }, [activeTag, query, sort, readTime, fetchedPosts]);

  const trending = useMemo(
    () => [...fetchedPosts].sort((a, b) => b.reactions - a.reactions).slice(0, 5),
    [fetchedPosts],
  );

  // Build "languages" from post tags
  const languages = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    for (const post of fetchedPosts) {
      for (const tag of post.tags) {
        tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
      }
    }
    const total = fetchedPosts.length || 1;
    return Object.entries(tagCounts)
      .map(([slug, count]) => ({
        name: slug.charAt(0).toUpperCase() + slug.slice(1),
        slug,
        posts: `${count}`,
        share: Math.round((count / total) * 100),
      }))
      .sort((a, b) => parseInt(b.posts) - parseInt(a.posts));
  }, [fetchedPosts]);

  // People to follow: authors from posts the user isn't following
  const peopleToFollow = useMemo(() => {
    return Object.values(fetchedAuthors)
      .filter((a) => !followed.has(a.handle))
      .slice(0, 4);
  }, [fetchedAuthors, followed]);

  const clearTag = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("tag");
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
  };

  if (loading) {
    return (
      <VStack
        gap={0}
        className="k-tab-safe min-w-0"
        role="status"
        aria-busy="true"
        aria-label="Loading explore"
      >
        <Section variant="transparent" paddingBlock={5} paddingInline={4}>
          <VStack gap={4} className="min-w-0">
            <VStack gap={2}>
              <StackItem className="h-3 w-20 rounded bg-muted" />
              <StackItem className="h-9 w-48 rounded bg-muted" />
              <StackItem className="h-4 w-full max-w-xl rounded bg-muted" />
            </VStack>
            <StackItem className="h-10 w-full rounded bg-muted" />
            <HStack gap={2}>
              <StackItem className="h-8 w-28 rounded bg-muted" />
              <StackItem className="h-8 w-28 rounded bg-muted" />
              <StackItem className="ms-auto h-4 w-20 rounded bg-muted" />
            </HStack>
          </VStack>
        </Section>
        <Section variant="transparent" paddingBlock={4} paddingInline={4}>
          <VStack gap={4} className="min-w-0">
            <StackItem className="h-3 w-16 rounded bg-muted" />
            {[0, 1, 2, 3].map((row) => (
              <VStack key={row} gap={2} className="border-b border-border pb-5">
                <HStack gap={2} vAlign="center">
                  <StackItem className="h-6 w-6 rounded-full bg-muted" />
                  <StackItem className="h-3 w-40 rounded bg-muted" />
                </HStack>
                <StackItem className="h-5 w-2/3 rounded bg-muted" />
                <StackItem className="h-4 w-full rounded bg-muted" />
              </VStack>
            ))}
          </VStack>
        </Section>
      </VStack>
    );
  }

  return (
    <VStack gap={0} className="k-tab-safe min-w-0">
      <Section variant="transparent" paddingBlock={5} paddingInline={4}>
        <VStack gap={4} className="min-w-0">
          <PageHeading
            title="Explore"
            description="Search every article, tag, and developer on Kernel. Filter by topic, length, and popularity to find exactly what you need."
            eyebrow="Discover"
          />

          <Typeahead<SearchEntry>
            label="Search Kernel"
            searchSource={searchSource}
            value={null}
            placeholder="Search articles, tags, or people…"
            onChange={(item) => {
              if (item) router.push(item.href);
            }}
            onChangeQuery={setQuery}
            startIcon={<Search className="h-4 w-4" strokeWidth={1.8} />}
            emptySearchText="Nothing matched. Try a tag like #postgres."
            width="100%"
          />

          <HStack gap={2} vAlign="center" wrap="wrap" className="min-w-0">
            <Selector
              label="Sort results"
              options={sortOptions}
              value={sort}
              onChange={setSort}
              size="sm"
              variant="secondary"
              isLabelHidden
              aria-label="Sort results"
            />
            <Selector
              label="Reading time"
              options={readTimeOptions}
              value={readTime}
              onChange={setReadTime}
              size="sm"
              variant="secondary"
              isLabelHidden
              aria-label="Filter by reading time"
            />
            {activeTag ? (
              <HStack gap={1.5} vAlign="center">
                <Badge label={`#${activeTag}`} variant="info" />
                <Button label="Clear tag" variant="ghost" size="sm" onClick={clearTag} />
              </HStack>
            ) : null}
            <Text type="code" size="2xs" color="secondary" className="tabular-nums sm:ms-auto">
              {results.length} article{results.length === 1 ? "" : "s"}
            </Text>
          </HStack>
        </VStack>
      </Section>

      <Section variant="transparent" paddingBlock={4} paddingInline={4}>
        <VStack gap={4} className="min-w-0">
          <Eyebrow hasMarker={false}>Results</Eyebrow>
          {hasLoadError ? (
            <EmptyState
              icon={<Search className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title="Explore couldn’t load"
              description="We couldn’t reach articles and topics. Try again in a moment."
              actions={
                <Button
                  label="Try again"
                  variant="secondary"
                  onClick={() => window.location.reload()}
                />
              }
            />
          ) : results.length > 0 ? (
            <VStack gap={0}>
              {results.map((post) => (
                <PostCard key={post.slug} post={post} />
              ))}
            </VStack>
          ) : (
            <EmptyState
              icon={<Search className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title="No articles match those filters"
              description="Try a shorter query, clear the reading-time filter, or browse a trending topic below."
              actions={
                <Button
                  label="Clear all filters"
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setSort("newest");
                    setReadTime("any");
                    if (activeTag) clearTag();
                  }}
                />
              }
            />
          )}
        </VStack>
      </Section>

      <Section
        variant="transparent"
        paddingBlock={4}
        paddingInline={4}
        className={trending.length === 0 ? "hidden" : undefined}
      >
        <VStack gap={4} className="min-w-0">
          <HStack justify="between" vAlign="center">
            <Heading level={2} className="text-lg tracking-tight">
              Trending this week
            </Heading>
            <Icon icon={Flame} size="sm" className="text-accent" />
          </HStack>
          <VStack gap={0}>
            {trending.map((post, index) => (
              <HStack
                key={post.slug}
                gap={3}
                vAlign="center"
                className="border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0"
              >
                <Text type="code" size="xsm" color="secondary" className="w-6 tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <VStack gap={0.5} className="min-w-0 flex-1">
                  <Link
                    
                    href={`/post/${post.slug}`}
                    color="inherit"
                    hasUnderline={false}
                    maxLines={1}
                  >
                    <Text size="sm" weight="medium" className="k-pretty">
                      {post.title}
                    </Text>
                  </Link>
                  <Text type="code" size="2xs" color="secondary">
                    {post.author?.name ?? "Author"} ·
                    {post.publishedAt ? formatDate(post.publishedAt) : "—"}
                  </Text>
                </VStack>
                <VStack gap={0} className="items-end">
                  <Text type="code" size="2xs" className="text-accent tabular-nums">
                    {formatCompactNumber(post.reactions)}
                  </Text>
                  <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                    {formatCompactNumber(post.comments)} comments
                  </Text>
                </VStack>
              </HStack>
            ))}
          </VStack>
        </VStack>
      </Section>

      <Section
        variant="transparent"
        paddingBlock={4}
        paddingInline={4}
        className={languages.length === 0 ? "hidden" : undefined}
      >
        <VStack gap={4} className="min-w-0">
          <VStack gap={1}>
            <Heading level={2} className="text-lg tracking-tight">
              Programming languages
            </Heading>
            <Text type="supporting" color="secondary" className="k-pretty">
              Where the writing is happening, by language.
            </Text>
          </VStack>
          <Grid columns={{ minWidth: 200, max: 4 }} gap={3} className="min-w-0">
            {languages.map((language) => (
              <VStack
                key={language.slug}
                gap={2}
                paddingInline={4}
                paddingBlock={4}
                className="rounded-lg border border-border bg-surface"
              >
                <HStack justify="between" vAlign="center">
                  <Link
                    
                    href={`/explore?tag=${language.slug}`}
                    color="inherit"
                    hasUnderline={false}
                  >
                    <Text size="sm" weight="medium">
                      {language.name}
                    </Text>
                  </Link>
                  <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                    {language.posts}
                  </Text>
                </HStack>
                <ProgressBar
                  label={`${language.name} share of articles`}
                  value={language.share}
                  max={100}
                />
                <Text type="code" size="2xs" color="secondary">
                  {language.share}% of top reads
                </Text>
              </VStack>
            ))}
          </Grid>
        </VStack>
      </Section>

      <Section
        variant="transparent"
        paddingBlock={4}
        paddingInline={4}
        id="discussions"
        className={fetchedDiscussions.length === 0 ? "hidden" : undefined}
      >
        <VStack gap={4} className="min-w-0">
          <VStack gap={1}>
            <Heading level={2} className="text-lg tracking-tight">
              Discussions
            </Heading>
            <Text type="supporting" color="secondary" className="k-pretty">
              Open questions from the community. Answered threads are marked so
              you can jump straight to solutions.
            </Text>
          </VStack>
          <VStack gap={0}>
            {fetchedDiscussions.map((discussion) => {
              const author = discussion.author ?? fetchedAuthors[discussion.authorId];
              return (
                <HStack
                  key={discussion.id}
                  gap={3}
                  vAlign="center"
                  className="border-b border-border py-3.5 first:pt-0 last:border-b-0 last:pb-0"
                >
                  {discussion.isAnswered ? (
                    <Icon icon={CheckCircle2} size="sm" className="shrink-0 text-success" />
                  ) : (
                    <Icon icon={MessageSquare} size="sm" className="shrink-0 text-secondary" />
                  )}
                  <VStack gap={0.5} className="min-w-0 flex-1">
                    <Link
                      href={`/discussions/${discussion.id}`}
                      color="inherit"
                      hasUnderline={false}
                    >
                      <Text size="sm" weight="medium" className="k-pretty">
                        {discussion.title}
                      </Text>
                    </Link>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <HStack gap={1.5} vAlign="center">
                        <Avatar
                          name={author?.name ?? "Author"}
                          src={author?.avatarUrl ?? undefined}
                          size="xsm"
                          tooltip={false}
                        />
                        <Text type="supporting" color="secondary">
                          {author?.name ?? "Author"}
                        </Text>
                      </HStack>
                      <Text type="code" size="2xs" color="secondary">
                        {discussion.activity}
                      </Text>
                      {discussion.tagSlugs.map((tag) => (
                        <Link
                          key={tag}
                          
                          href={`/explore?tag=${tag}`}
                          color="secondary"
                          hasUnderline={false}
                        >
                          <Text type="code" size="2xs">
                            #{tag}
                          </Text>
                        </Link>
                      ))}
                    </HStack>
                  </VStack>
                  <VStack gap={1} className="items-end">
                    {discussion.isAnswered ? (
                      <Badge label="Answered" variant="success" />
                    ) : (
                      <Badge label="Open" variant="neutral" />
                    )}
                    <Text type="code" size="sm" color="secondary" className="tabular-nums">
                      {discussion.replies} replies
                    </Text>
                  </VStack>
                </HStack>
              );
            })}
          </VStack>
        </VStack>
      </Section>

      <Section
        variant="transparent"
        paddingBlock={4}
        paddingInline={4}
        id="people"
        className={peopleToFollow.length === 0 ? "hidden" : undefined}
      >
        <VStack gap={4} className="min-w-0">
          <VStack gap={1}>
            <Heading level={2} className="text-lg tracking-tight">
              Featured developers
            </Heading>
            <Text type="supporting" color="secondary" className="k-pretty">
              People whose articles are worth your reading time.
            </Text>
          </VStack>
          <Grid columns={{ minWidth: 240, max: 3 }} gap={3} className="min-w-0">
            {peopleToFollow.map((author) => {
              const isFollowed = followed.has(author.handle);
              return (
                <VStack
                  key={author.id}
                  gap={3}
                  paddingInline={4}
                  paddingBlock={4}
                  className="rounded-lg border border-border bg-surface"
                >
                  <HStack gap={3} vAlign="center" className="min-w-0">
                    <Link  href={`/profile/${author.handle ?? author.id}`} hasUnderline={false}>
                      <Avatar
                        name={author.name ?? "Author"}
                        src={author.avatarUrl ?? undefined}
                        size="md"
                        tooltip={false}
                      />
                    </Link>
                    <VStack gap={0} className="min-w-0">
                      <Link
                        
                        href={`/profile/${author.handle ?? author.id}`}
                        color="inherit"
                        hasUnderline={false}
                        maxLines={1}
                      >
                        <Text size="sm" weight="medium">
                          {author.name ?? "Author"}
                        </Text>
                      </Link>
                      <Text type="code" size="2xs" color="secondary" maxLines={1}>
                        {formatCompactNumber(author.followers)} followers
                      </Text>
                    </VStack>
                  </HStack>
                  <Text type="supporting" color="secondary" maxLines={2} className="k-pretty">
                    {author.bio}
                  </Text>
                  <Button
                    label={isFollowed ? "Following" : "Follow"}
                    variant={isFollowed ? "ghost" : "secondary"}
                    size="sm"
                    width="100%"
                    onClick={() => toggleFollow(author.handle)}
                  />
                </VStack>
              );
            })}
          </Grid>
        </VStack>
      </Section>
    </VStack>
  );
}
