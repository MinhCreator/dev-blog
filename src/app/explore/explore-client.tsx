"use client";

import NextLink from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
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
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  CheckCircle2,
  Clock,
  Flame,
  MessageSquare,
  Search,
} from "lucide-react";
import { PostCard } from "@/components/post-card";
import { Eyebrow } from "@/components/eyebrow";
import { useFollow } from "@/components/session";
import { listPosts } from "@/lib/api";
import {
  authors,
  discussions,
  formatDate,
  languages,
  peopleToFollow,
  posts,
  trendingTags,
} from "@/lib/content";
import { formatCompactNumber } from "@/lib/format";
import type { Post } from "@/lib/api";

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

const searchSource = createStaticSource<SearchEntry>([
  ...posts.map((post) => ({
    id: `post-${post.slug}`,
    label: post.title,
    hint: `${post.readMinutes} min read · ${post.author?.name ?? "Author"}`,
    href: `/post/${post.slug}`,
    auxiliaryData: { group: "Articles" },
  })),
  ...trendingTags.map((tag) => ({
    id: `tag-${tag.slug}`,
    label: `#${tag.slug}`,
    hint: `${tag.posts} articles · ${tag.description}`,
    href: `/explore?tag=${tag.slug}`,
    auxiliaryData: { group: "Tags" },
  })),
  ...languages.map((language) => ({
    id: `lang-${language.slug}`,
    label: `#${language.slug}`,
    hint: `${language.posts} articles`,
    href: `/explore?tag=${language.slug}`,
    auxiliaryData: { group: "Tags" },
  })),
  ...Object.values(authors).map((author) => ({
    id: `author-${author.id}`,
    label: author.name,
    hint: `@${author.handle} · ${author.role}`,
    href: `/profile/${author.handle}`,
    auxiliaryData: { group: "People" },
  })),
]);

function matchesReadTime(post: Post, bucket: string): boolean {
  if (bucket === "short") return post.readMinutes < 8;
  if (bucket === "medium") return post.readMinutes >= 8 && post.readMinutes <= 12;
  if (bucket === "long") return post.readMinutes > 12;
  return true;
}

export default function ExploreClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { followed, toggleFollow } = useFollow();

  const activeTag = searchParams.get("tag");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<string>("newest");
  const [readTime, setReadTime] = useState<string>("any");
  const [fetchedPosts, setFetchedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const apiSort = sort === "reactions" ? "trending" : "latest";
    listPosts({ tag: activeTag ?? undefined, sort: apiSort, page: 1, limit: 100 })
      .then(({ data }) => {
        if (!cancelled) setFetchedPosts(data as Post[]);
      })
      .catch(() => {
        if (!cancelled) setFetchedPosts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTag, sort]);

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
  const recent = useMemo(
    () =>
      [...fetchedPosts]
        .sort(
          (a, b) =>
            new Date(b.publishedAt ?? "").getTime() -
            new Date(a.publishedAt ?? "").getTime(),
        )
        .slice(0, 4),
    [fetchedPosts],
  );

  const clearTag = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("tag");
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
  };

  return (
    <VStack gap={0} className="k-tab-safe min-w-0">
      <Section variant="transparent" paddingBlock={5} paddingInline={4}>
        <VStack gap={4} className="min-w-0">
          <VStack gap={1.5}>
            <Heading level={1} className="text-2xl tracking-tight">
              Explore
            </Heading>
            <Text color="secondary" maxLines={2} className="k-pretty max-w-2xl">
              Search every article, tag, and developer on Kernel. Filter by
              topic, length, and popularity to find exactly what you need.
            </Text>
          </VStack>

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
            <Text type="code" size="2xs" color="secondary" className="ms-auto tabular-nums">
              {results.length} article{results.length === 1 ? "" : "s"}
            </Text>
          </HStack>
        </VStack>
      </Section>

      <Section variant="transparent" paddingBlock={4} paddingInline={4}>
        <VStack gap={4} className="min-w-0">
          <Eyebrow hasMarker={false}>Results</Eyebrow>
          {results.length > 0 ? (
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

      <Section variant="transparent" paddingBlock={4} paddingInline={4}>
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

      <Section variant="transparent" paddingBlock={4} paddingInline={4}>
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

      <Section variant="transparent" paddingBlock={4} paddingInline={4} id="discussions">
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
            {discussions.map((discussion) => {
              const author = authors[discussion.authorId];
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
                    <Text size="sm" weight="medium" className="k-pretty">
                      {discussion.title}
                    </Text>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <HStack gap={1.5} vAlign="center">
                        <Avatar name={author.name} size="xsm" tooltip={false} />
                        <Text type="supporting" color="secondary">
                          {author.name}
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

      <Section variant="transparent" paddingBlock={4} paddingInline={4} id="people">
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
            {peopleToFollow.map((authorId) => {
              const author = authors[authorId];
              const isFollowed = followed.has(authorId);
              return (
                <VStack
                  key={authorId}
                  gap={3}
                  paddingInline={4}
                  paddingBlock={4}
                  className="rounded-lg border border-border bg-surface"
                >
                  <HStack gap={3} vAlign="center" className="min-w-0">
                    <Link  href={`/profile/${author.handle}`} hasUnderline={false}>
                      <Avatar name={author.name} size="md" tooltip={false} />
                    </Link>
                    <VStack gap={0} className="min-w-0">
                      <Link
                        
                        href={`/profile/${author.handle}`}
                        color="inherit"
                        hasUnderline={false}
                        maxLines={1}
                      >
                        <Text size="sm" weight="medium">
                          {author.name}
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
                    onClick={() => toggleFollow(authorId)}
                  />
                </VStack>
              );
            })}
          </Grid>
        </VStack>
      </Section>

      <Section variant="transparent" paddingBlock={5} paddingInline={4}>
        <VStack gap={4} className="min-w-0">
          <HStack justify="between" vAlign="center">
            <Heading level={2} className="text-lg tracking-tight">
              Recently published
            </Heading>
            <HStack gap={1.5} vAlign="center">
              <Icon icon={Clock} size="xsm" className="text-secondary" />
              <Text type="code" size="2xs" color="secondary">
                Fresh from the community
              </Text>
            </HStack>
          </HStack>
          <VStack gap={0}>
            {recent.map((post) => (
              <PostCard key={post.slug} post={post} hasCover={false} />
            ))}
          </VStack>
          <Divider />
          <Button
            label="Browse all tags"
            variant="secondary"
            size="sm"
            href="/tags"
            
          />
        </VStack>
      </Section>
    </VStack>
  );
}
