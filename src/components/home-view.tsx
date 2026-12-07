"use client";

import NextLink from "next/link";
import Image from "next/image";
import { useMemo } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Section } from "@astryxdesign/core/Section";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import {
  BookmarkCheck,
  CircleAlert,
  Compass,
  History,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { PostCard } from "@/components/post-card";
import { Eyebrow } from "@/components/eyebrow";
import {
  formatDate,
  coverUrl,
  communityNotes,
} from "@/lib/content";
import { formatCompactNumber } from "@/lib/format";
import type { Post } from "@/lib/api";

export type FeedTab = "for-you" | "following" | "latest" | "trending";
export type ExtraTab = "bookmarks" | "history";
export type HomeTab = FeedTab | ExtraTab;

export const feedTabs: { value: FeedTab; label: string }[] = [
  { value: "for-you", label: "For you" },
  { value: "following", label: "Following" },
  { value: "latest", label: "Latest" },
  { value: "trending", label: "Trending" },
];

export const PAGE_SIZE = 6;

type HomeViewProps = {
  tab: HomeTab;
  posts: Post[];
  topic?: string;
  page: number;
  followedCount: number;
  hasLoadError: boolean;
  onChangeTab: (tab: FeedTab) => void;
  onChangePage: (page: number) => void;
  onClearTopic: () => void;
};

export default function HomeView({
  tab,
  posts,
  topic,
  page,
  followedCount,
  hasLoadError,
  onChangeTab,
  onChangePage,
  onClearTopic,
}: HomeViewProps) {
  const featured = useMemo(() => posts.find((post) => post.isFeatured), [posts]);
  const stream = useMemo(
    () => posts.filter((post) => post.slug !== featured?.slug),
    [posts, featured],
  );

  const totalPages = Math.max(1, Math.ceil(stream.length / PAGE_SIZE));
  const pagePosts = stream.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const showFeatured = !topic && (tab === "for-you" || tab === "latest") && page === 1 && featured;

  return (
    <VStack gap={0} className="min-w-0">
      <Section variant="transparent" paddingBlock={5} paddingInline={4}>
        <VStack gap={2} className="min-w-0">
          <Heading level={1} className="text-2xl tracking-tight">
            Good to see you, developer
          </Heading>
          <Text color="secondary" maxLines={2} className="k-pretty max-w-2xl">
            Kernel is where 12,000 developers publish what they learn: the
            migration that worked, the bug that taught them something, and the
            tool they cannot live without. Read, write, and argue kindly.
          </Text>
          <HStack gap={3} vAlign="center" wrap="wrap" className="pt-1">
            {communityNotes.map((note) => (
              <Text key={note} type="code" size="2xs" color="secondary">
                {note}
              </Text>
            ))}
          </HStack>
        </VStack>
      </Section>

      {topic ? (
        <Section variant="transparent" paddingBlock={3} paddingInline={4}>
          <HStack gap={2} vAlign="center" className="min-w-0">
            <Eyebrow>Topic</Eyebrow>
            <Badge label={`#${topic}`} variant="info" />
            <Button
              label="Clear"
              icon={<Icon icon={X} size="xsm" />}
              variant="ghost"
              size="sm"
              onClick={onClearTopic}
            />
          </HStack>
        </Section>
      ) : null}

      {showFeatured ? (
        <Section variant="transparent" paddingBlock={4} paddingInline={4}>
          <VStack gap={3} className="min-w-0">
            <HStack justify="between" vAlign="center" className="min-w-0">
              <Eyebrow>Featured article</Eyebrow>
            </HStack>
            <article className="group overflow-hidden rounded-xl border border-border bg-surface">
              <HStack
                gap={4}
                vAlign="stretch"
                className="min-w-0 flex-col lg:flex-row"
              >
                <Link
                  
                  href={`/post/${featured.slug}`}
                  className="relative block h-44 w-full shrink-0 overflow-hidden lg:h-auto lg:w-72"
                  hasUnderline={false}
                >
                  {featured.cover ? (
                    <Image
                      src={coverUrl(featured.cover.seed, 640, 480)}
                      alt={featured.cover.alt}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 288px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : null}
                </Link>
                <VStack
                  gap={2}
                  paddingInline={5}
                  paddingBlock={5}
                  className="min-w-0 flex-1"
                >
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Badge label="Editor's pick" variant="info" />
                    {featured.tags.slice(0, 2).map((tag) => (
                      <Link
                        key={tag}
                        
                        href={`/explore?tag=${tag}`}
                        color="secondary"
                        size="sm"
                        hasUnderline={false}
                      >
                        <Text type="code" size="2xs">
                          #{tag}
                        </Text>
                      </Link>
                    ))}
                  </HStack>
                  <Heading level={2} className="k-balance text-2xl tracking-tight">
                    <Link  href={`/post/${featured.slug}`} color="inherit">
                      {featured.title}
                    </Link>
                  </Heading>
                  <Text color="secondary" maxLines={3} className="k-pretty">
                    {featured.dek}
                  </Text>
                  <Divider className="my-1" />
                  <HStack justify="between" vAlign="center" wrap="wrap" className="min-w-0">
                    <HStack gap={2} vAlign="center" className="min-w-0">
                      <Avatar name={featured.author?.name ?? "Author"} size="xsm" tooltip={false} />
                      <Text type="supporting" maxLines={1}>
                        {featured.author?.name ?? "Author"}
                      </Text>
                      <Text type="code" size="2xs" color="secondary">
                        {featured.publishedAt ? formatDate(featured.publishedAt) : "—"} · {featured.readMinutes} min
                      </Text>
                    </HStack>
                    <HStack gap={2} vAlign="center">
                      <Text type="code" size="2xs" color="accent" className="tabular-nums">
                        ♥ {formatCompactNumber(featured.reactions)}
                      </Text>
                      <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                        {formatCompactNumber(featured.comments)} comments
                      </Text>
                    </HStack>
                  </HStack>
                </VStack>
              </HStack>
            </article>
          </VStack>
        </Section>
      ) : null}

      <Section variant="transparent" paddingBlock={4} paddingInline={4} id="feed">
        <VStack gap={4} className="min-w-0">
          {pagePosts.length === 0 && (tab === "bookmarks" || tab === "history") ? null : (
            <TabList
              value={tab}
              onChange={(value) => onChangeTab(value as FeedTab)}
              size="sm"
              hasDivider
              aria-label="Feed filters"
            >
              {feedTabs.map((feedTab) => (
                <Tab key={feedTab.value} value={feedTab.value} label={feedTab.label} />
              ))}
            </TabList>
          )}

          {pagePosts.length > 0 ? (
            <VStack gap={0}>
              {pagePosts.map((post) => (
                <PostCard
                  key={post.slug}
                  post={post}
                />
              ))}
            </VStack>
          ) : hasLoadError ? (
            <EmptyState
              icon={<CircleAlert className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title="The feed couldn’t load"
              description="We couldn’t reach the article feed. Try again, or explore while we reconnect."
              actions={
                <Button
                  label="Try again"
                  variant="secondary"
                  onClick={() => window.location.reload()}
                />
              }
            />
          ) : tab === "following" && followedCount === 0 ? (
            <EmptyState
              icon={<Users className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title="Follow a few developers to build this feed"
              description="Articles from people you follow will show up here, newest first."
              actions={
                <Button
                  label="Find people to follow"
                  variant="secondary"
                  href="/explore#people"
                  
                />
              }
            />
          ) : tab === "following" ? (
            <EmptyState
              icon={<Sparkles className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title="No new articles from your circle yet"
              description="The developers you follow have not published in the last few days."
              actions={
                <Button
                  label="Browse the latest"
                  variant="secondary"
                  onClick={() => onChangeTab("latest")}
                />
              }
            />
          ) : topic ? (
            <EmptyState
              icon={<Compass className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title={`No articles tagged #${topic} on this feed yet`}
              description="Try the Latest tab or browse the tag in Explore."
              actions={
                <Button
                  label={`Explore #${topic}`}
                  variant="secondary"
                  href={`/explore?tag=${topic}`}
                  
                />
              }
            />
          ) : (
            <EmptyState
              icon={
                tab === "history" ? (
                  <History className="h-8 w-8 text-secondary" strokeWidth={1.5} />
                ) : tab === "bookmarks" ? (
                  <BookmarkCheck className="h-8 w-8 text-secondary" strokeWidth={1.5} />
                ) : (
                  <Compass className="h-8 w-8 text-secondary" strokeWidth={1.5} />
                )
              }
              title={
                tab === "history"
                  ? "Your reading history is empty"
                  : tab === "bookmarks"
                  ? "No bookmarks yet"
                  : "No articles yet"
              }
              description={
                tab === "history"
                  ? "Articles you open will be listed here so you can pick up where you left off."
                  : tab === "bookmarks"
                  ? "Tap the bookmark icon on any article to save it for later."
                  : "New articles will appear here as developers share what they learn."
              }
              actions={
                <Button
                  label="Explore articles"
                  variant="secondary"
                  href="/explore"
                  
                />
              }
            />
          )}

          {pagePosts.length > 0 && totalPages > 1 ? (
            <VStack paddingBlock={4} align="center">
              <Pagination
                page={page}
                onChange={onChangePage}
                totalPages={totalPages}
                variant="pages"
                size="sm"
                label="Feed pagination"
              />
            </VStack>
          ) : null}
        </VStack>
      </Section>

      <Section variant="transparent" paddingBlock={6} paddingInline={4}>
        <VStack gap={2} className="items-start">
          <Divider />
          <HStack gap={2} vAlign="center">
            <Icon icon={Compass} size="xsm" className="text-secondary" />
            <Link
              
              href="/explore"
              color="secondary"
              size="sm"
              hasUnderline={false}
            >
              Looking for something specific? Explore every article, tag, and
              discussion on Kernel.
            </Link>
          </HStack>
        </VStack>
      </Section>
    </VStack>
  );
}
