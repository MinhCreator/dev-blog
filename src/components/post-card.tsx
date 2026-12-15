"use client";

import { useState } from "react";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Bookmark, Heart, MessageCircle } from "lucide-react";
import type { Post } from "@/lib/api";
import { formatDate } from "@/lib/content";
import { formatCompactNumber } from "@/lib/format";
import { togglePostReaction } from "@/lib/api";
import { ArticleCover } from "@/components/article-cover";
import { useSession } from "@/components/session";

type PostCardProps = {
  post: Post;
};

export function PostCard({ post }: PostCardProps) {
  const author = post.author;
  const postId = post.id;
  const { toggleBookmark, isBookmarked } = useSession();
  const [isLiked, setIsLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  const isSaved = isBookmarked(post.id ?? post.slug);
  const published = post.publishedAt ? formatDate(post.publishedAt) : null;

  return (
    <article className="group border-b border-border py-5 transition-colors first:pt-0 last:border-b-0">
      <HStack gap={4} vAlign="start" className="min-w-0">
        <VStack gap={2} className="min-w-0 flex-1">
          <HStack gap={2} vAlign="center" wrap="wrap" className="min-w-0">
            <HStack gap={1.5} vAlign="center" className="min-w-0">
              <Avatar
                name={author?.name ?? "Author"}
                src={author?.avatarUrl ?? undefined}
                size="xsm"
                tooltip={false}
              />
              <Link
                
                href={`/profile/${author?.handle}`}
                color="inherit"
                hasUnderline={false}
                maxLines={1}
              >
                <Text size="sm" weight="medium">
                  {author?.name ?? "Author"}
                </Text>
              </Link>
            </HStack>
            <Text type="code" size="2xs" color="secondary">
              ·
            </Text>
            {published ? (
              <>
                <Text type="code" size="2xs" color="secondary">
                  {published}
                </Text>
                <Text type="code" size="2xs" color="secondary">
                  ·
                </Text>
              </>
            ) : null}
            <Text type="code" size="2xs" color="secondary">
              {post.readMinutes} min read
            </Text>
            {post.isStaffPick ? <Badge label="Staff pick" variant="info" /> : null}
          </HStack>

          <Heading
            level={3}
            className="k-balance text-xl tracking-tight transition-colors group-hover:text-accent"
          >
            <Link  href={`/post/${post.slug}`} color="inherit">
              {post.title}
            </Link>
          </Heading>

          <Text color="secondary" maxLines={2} className="k-pretty max-w-2xl">
            {post.dek}
          </Text>

          <HStack gap={1.5} vAlign="center" wrap="wrap">
            {post.tags.slice(0, 3).map((tag) => (
              <Link
                key={tag}
                
                href={`/explore?tag=${tag}`}
                color="secondary"
                size="sm"
                hasUnderline={false}
                className="rounded-full bg-muted px-2.5 py-1 text-xs transition-colors hover:bg-accent-muted hover:text-accent"
              >
                #{tag}
              </Link>
            ))}
          </HStack>

          <HStack gap={3} vAlign="center" className="pt-0.5">
            <HStack gap={1.5} vAlign="center">
              <IconButton
                label={isLiked ? "Unlike" : "Like"}
                tooltip={isLiked ? "Liked" : "Like this article"}
                variant="ghost"
                size="sm"
                isDisabled={liking}
                icon={
                  <Icon
                    icon={Heart}
                    size="xsm"
                    className={isLiked ? "fill-accent text-accent" : "text-secondary"}
                  />
                }
                onClick={async () => {
                  if (!postId) return;
                  const previouslyLiked = isLiked;
                  setIsLiked(!isLiked);
                  setLiking(true);
                  try {
                    await togglePostReaction(postId, "LIKE");
                  } catch {
                    // Roll back optimistic update on failure.
                    setIsLiked(previouslyLiked);
                  } finally {
                    setLiking(false);
                  }
                }}
              />
              <Text
                type="code"
                size="2xs"
                color={isLiked ? "accent" : "secondary"}
                className="tabular-nums"
              >
                {formatCompactNumber(post.reactions + (isLiked ? 1 : 0))}
              </Text>
            </HStack>
            <Link
              
              href={`/post/${post.slug}#comments`}
              color="secondary"
              hasUnderline={false}
            >
              <HStack gap={1.5} vAlign="center">
                <Icon icon={MessageCircle} size="xsm" />
                <Text type="code" size="2xs" className="tabular-nums">
                  {formatCompactNumber(post.comments)}
                </Text>
              </HStack>
            </Link>
            <IconButton
              label={isSaved ? "Remove bookmark" : "Bookmark"}
              tooltip={isSaved ? "Saved to bookmarks" : "Save to bookmarks"}
              variant="ghost"
              size="sm"
              icon={
                <Icon
                  icon={Bookmark}
                  size="xsm"
                  className={isSaved ? "fill-accent text-accent" : "text-secondary"}
                />
              }
              onClick={() => toggleBookmark(post)}
            />
          </HStack>
        </VStack>

        <Link
          
          href={`/post/${post.slug}`}
          aria-hidden="true"
          tabIndex={-1}
          className="relative hidden h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-border sm:block"
          hasUnderline={false}
        >
          <ArticleCover post={post} variant="thumb" />
        </Link>
      </HStack>
    </article>
  );
}
