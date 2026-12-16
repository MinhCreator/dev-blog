"use client";

import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import { Avatar } from "@astryxdesign/core/Avatar";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import {
  Check,
  Mail,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Eyebrow } from "@/components/eyebrow";
import { useFollow } from "@/components/session";
import {
  listPosts,
  listTags,
  type Author,
  type Post,
} from "@/lib/api";
import { formatCompactNumber } from "@/lib/format";

type HomeRailProps = {
  activeTag?: string;
  onTagSelect?: (slug: string) => void;
};

export function HomeRail({ activeTag, onTagSelect }: HomeRailProps = {}) {
  const { followed, toggleFollow } = useFollow();
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [fetchedPosts, setFetchedPosts] = useState<Post[]>([]);
  const [fetchedTags, setFetchedTags] = useState<Array<{
    slug: string;
    label: string;
    postCount: number;
  }>>([]);
  const [fetchedAuthors, setFetchedAuthors] = useState<Record<string, Author>>({});
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [postsRes, tagsRes] = await Promise.all([
          listPosts({ page: 1, limit: 100 }),
          listTags({ page: 1, limit: 50 }),
        ]);
        const posts = (postsRes.data as Post[]) ?? [];
        if (!cancelled) setFetchedPosts(posts);

        const authorMap: Record<string, Author> = {};
        for (const post of posts) {
          if (post.author && !authorMap[post.author.id]) {
            authorMap[post.author.id] = post.author as Author;
          }
        }
        if (!cancelled) setFetchedAuthors(authorMap);

        const tags =
          (tagsRes.data as Array<{
            slug: string;
            label: string;
            postCount: number;
          }>) ?? [];
        if (!cancelled) {
          setFetchedTags(tags);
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
  }, []);

  if (loading) {
    return (
      <VStack
        gap={0}
        className="min-h-full min-w-0"
        role="status"
        aria-busy="true"
        aria-label="Loading community sidebar"
      >
        {[0, 1, 2].map((section) => (
          <VStack
            key={section}
            gap={3}
            paddingInline={5}
            paddingBlock={5}
            className="border-b border-border"
          >
            <StackItem className="h-3 w-24 rounded bg-muted" />
            {[0, 1, 2, 3].map((row) => (
              <HStack key={row} gap={2} justify="between" vAlign="center">
                <HStack gap={2} vAlign="center" className="min-w-0">
                  <StackItem className="h-6 w-6 rounded-full bg-muted" />
                  <StackItem className="h-3 w-28 rounded bg-muted" />
                </HStack>
                <StackItem className="h-3 w-10 rounded bg-muted" />
              </HStack>
            ))}
          </VStack>
        ))}
      </VStack>
    );
  }

  // Derived data from posts
  const tagCounts = fetchedPosts.reduce<Record<string, number>>((counts, post) => {
    for (const tag of post.tags) {
      counts[tag] = (counts[tag] ?? 0) + 1;
    }
    return counts;
  }, {});
  const trendingTags = Object.entries(tagCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([slug, count]) => ({
      slug,
      label:
        fetchedTags.find((tag) => tag.slug === slug)?.label ?? slug,
      posts: count,
    }));

  const topContributors = Object.values(fetchedAuthors)
    .map((author) => {
      const postsByAuthor = fetchedPosts.filter((p) => p.author?.id === author.id);
      const points = postsByAuthor.reduce(
        (sum, p) => sum + p.reactions + p.comments,
        0,
      );
      return { authorId: author.id, points, author };
    })
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);

  const peopleToFollow = Object.values(fetchedAuthors)
    .filter((a) => !followed.has(a.handle))
    .slice(0, 4);

  return (
    <VStack gap={0} className="min-h-full min-w-0">
      <VStack
        gap={4}
        paddingInline={5}
        paddingBlock={5}
        className={`border-b border-border ${trendingTags.length === 0 ? "hidden" : ""}`}
      >
        <HStack justify="between" vAlign="center">
          <Eyebrow>Trending topics</Eyebrow>
          <Icon icon={TrendingUp} size="xsm" className="text-secondary" />
        </HStack>

        <VStack gap={0}>
          {trendingTags.map((tag, index) => (
            <HStack
              key={tag.slug}
              justify="between"
              vAlign="center"
              className="border-b border-border py-2.5 last:border-b-0 last:pb-0"
            >
              <HStack gap={2} vAlign="center" className="min-w-0">
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <Link
                  
                  href={`/explore?tag=${tag.slug}`}
                  color="inherit"
                  hasUnderline={false}
                  onClick={() => onTagSelect?.(tag.slug)}
                >
                  <Text
                    size="sm"
                    weight={activeTag === tag.slug ? "semibold" : "medium"}
                    className={activeTag === tag.slug ? "text-accent" : undefined}
                  >
                    #{tag.slug}
                  </Text>
                </Link>
              </HStack>
              <HStack gap={2} vAlign="center">
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  {tag.posts} {tag.posts === 1 ? "post" : "posts"}
                </Text>
              </HStack>
            </HStack>
          ))}
        </VStack>

        <Button
          label="Browse all tags"
          variant="secondary"
          size="sm"
          width="100%"
          href="/tags"
          
        />
      </VStack>

      <VStack
        gap={4}
        paddingInline={5}
        paddingBlock={5}
        className={`border-b border-border ${peopleToFollow.length === 0 ? "hidden" : ""}`}
      >
        <HStack justify="between" vAlign="center">
          <Eyebrow>Popular developers</Eyebrow>
          <Link
            
            href="/explore#people"
            color="secondary"
            size="sm"
            hasUnderline={false}
          >
            All
          </Link>
        </HStack>

        <VStack gap={3}>
          {peopleToFollow.map((author) => {
            const isFollowed = followed.has(author.handle ?? author.id);
            return (
              <HStack key={author.id} gap={2} justify="between" vAlign="center">
                <HStack gap={2} vAlign="center" className="min-w-0">
                  <Link  href={`/profile/${author.handle ?? author.id}`} hasUnderline={false}>
                    <Avatar
                      name={author.name ?? "Author"}
                      src={author.avatarUrl ?? undefined}
                      size="sm"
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
                      {author.followers > 0
                        ? `${formatCompactNumber(author.followers)} followers`
                        : "New member"}
                    </Text>
                  </VStack>
                </HStack>
                <Button
                  label={isFollowed ? "Following" : "Follow"}
                  variant={isFollowed ? "ghost" : "secondary"}
                  size="sm"
                  tooltip={isFollowed ? "Unfollow" : `Follow ${author.name}`}
                  onClick={() => toggleFollow(author.handle)}
                  aria-pressed={isFollowed}
                />
              </HStack>
            );
          })}
        </VStack>
      </VStack>

      <VStack
        gap={4}
        paddingInline={5}
        paddingBlock={5}
        className={`border-b border-border ${topContributors.length === 0 ? "hidden" : ""}`}
      >
        <HStack justify="between" vAlign="center">
          <Eyebrow>Top contributors</Eyebrow>
          <Icon icon={Trophy} size="xsm" className="text-secondary" />
        </HStack>
        <Text type="supporting" color="secondary" className="k-pretty">
          Most active authors this week, ranked by reactions and replies.
        </Text>
        <VStack gap={0}>
          {topContributors.map((contributor, index) => {
            const author = contributor.author;
            return (
              <HStack
                key={contributor.authorId}
                gap={2}
                justify="between"
                vAlign="center"
                className="border-b border-border py-2.5 last:border-b-0 last:pb-0"
              >
                <HStack gap={2} vAlign="center" className="min-w-0">
                  <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </Text>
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
                </HStack>
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  {formatCompactNumber(contributor.points)} pts
                </Text>
              </HStack>
            );
          })}
        </VStack>
      </VStack>

      {hasLoadError ? (
        <VStack
          gap={2}
          paddingInline={5}
          paddingBlock={5}
          className="border-b border-border"
          role="status"
        >
          <Eyebrow>Community updates</Eyebrow>
          <Text type="supporting" color="secondary" className="k-pretty">
            Topics and member activity aren’t available right now.
          </Text>
          <Link href="/explore" color="accent" size="sm" hasUnderline={false}>
            Browse articles
          </Link>
        </VStack>
      ) : null}

      <VStack gap={3} paddingInline={5} paddingBlock={5}>
        <Eyebrow>Weekly digest</Eyebrow>
        {isSubscribed ? (
          <HStack gap={2} vAlign="center" className="pt-1">
            <Icon icon={Check} size="sm" className="text-success" />
            <Text type="supporting">You are on the list. See you Thursday.</Text>
          </HStack>
        ) : (
          <>
            <Text type="supporting" color="secondary" className="k-pretty">
              The five best articles and one good argument, every Thursday. No
              spam, unsubscribe anytime.
            </Text>
            <TextInput
              label="Email address"
              placeholder="you@devmail.com"
              value={email}
              onChange={setEmail}
              size="sm"
            />
            <Button
              label="Subscribe"
              icon={<Icon icon={Mail} size="sm" />}
              variant="primary"
              size="sm"
              width="100%"
              isDisabled={!email.includes("@")}
              onClick={() => setIsSubscribed(true)}
            />
          </>
        )}
        <Divider />
        <Heading level={4} className="text-xs tracking-tight">
          Built by the community
        </Heading>
        <Text type="supporting" color="secondary" className="k-pretty">
          Kernel is open source and reader-funded. Every article here was
          written by a developer sharing what they learned.
        </Text>
      </VStack>
    </VStack>
  );
}
