"use client";

import { useMemo, useState } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { Markdown } from "@astryxdesign/core/Markdown";
import {
  Outline,
  parseOutlineFromMarkdown,
} from "@astryxdesign/core/Outline";
import { createMarkdownHeadingLinks } from "@astryxdesign/core/Markdown/plugins";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Text } from "@astryxdesign/core/Text";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Badge } from "@astryxdesign/core/Badge";
import {
  Bookmark,
  Check,
  Heart,
  Link2,
  MessageSquare,
  Send,
  Share2,
} from "lucide-react";
import { useFollow } from "@/components/session";
import {
  authors,
  comments as allComments,
  formatDate,
} from "@/lib/content";
import { formatCompactNumber } from "@/lib/format";
import type { Comment, Post } from "@/lib/content";

const HEADING_PREFIX = "kernel-post";

// Created inside this client module: plugin entries carry symbol keys and
// cannot cross the server-to-client boundary.
const headingLinks = createMarkdownHeadingLinks({
  headingIdPrefix: HEADING_PREFIX,
});

function authorById(id: string) {
  return authors[id];
}

export function ArticleBody({ body }: { body: string }) {
  return (
    <Markdown
      id={HEADING_PREFIX}
      plugins={[headingLinks]}
      contentWidth={720}
      headingLevelStart={2}
      className="k-article"
    >
      {body}
    </Markdown>
  );
}

export function ArticleRailOutline({
  body,
  label,
}: {
  body: string;
  label: string;
}) {
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const items = useMemo(
    () => parseOutlineFromMarkdown(body, { plugins: [headingLinks] }),
    [body],
  );

  return (
    <Outline
      items={items}
      label={label}
      density="compact"
      activeId={activeId}
      onActiveIdChange={setActiveId}
      offset={64}
    />
  );
}

export function AuthorFollowCard({ authorId }: { authorId: string }) {
  const author = authorById(authorId);
  const { followed, toggleFollow } = useFollow();
  const isFollowed = followed.has(authorId);

  return (
    <VStack gap={3} paddingInline={5} paddingBlock={5} className="rounded-xl border border-border bg-surface">
      <HStack justify="between" vAlign="center" wrap="wrap" className="min-w-0">
        <HStack gap={3} vAlign="center" className="min-w-0">
          <Avatar name={author.name} size="lg" tooltip={false} />
          <VStack gap={0.5} className="min-w-0">
            <Link
              
              href={`/profile/${author.handle}`}
              color="inherit"
              hasUnderline={false}
            >
              <Text weight="semibold">{author.name}</Text>
            </Link>
            <Text type="supporting" color="secondary" maxLines={1}>
              {author.role}
            </Text>
          </VStack>
        </HStack>
        <HStack gap={2}>
          <Button
            label={isFollowed ? "Following" : "Follow"}
            variant={isFollowed ? "ghost" : "primary"}
            size="sm"
            onClick={() => toggleFollow(authorId)}
          />
          <Button
            label="Message"
            icon={<Icon icon={MessageSquare} size="sm" />}
            variant="secondary"
            size="sm"
            href={`/profile/${author.handle}`}
            
          />
        </HStack>
      </HStack>
      <Divider />
      <Text type="supporting" color="secondary" className="k-pretty">
        {author.bio}
      </Text>
    </VStack>
  );
}

export function ReactionsBar({ post }: { post: Post }) {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 1600);
    } catch {
      // Clipboard unavailable; nothing to do.
    }
  };

  const share = async () => {
    if (navigator.share) {
      await navigator.share({
        title: post.title,
        text: post.dek,
        url: window.location.href,
      });
    } else {
      await copyLink();
    }
  };

  return (
    <HStack gap={4} vAlign="center" wrap="wrap" className="min-w-0">
      <HStack gap={1.5} vAlign="center">
        <IconButton
          label={isLiked ? "Unlike" : "Like"}
          tooltip={isLiked ? "Liked" : "Like this article"}
          variant="secondary"
          size="sm"
          icon={
            <Icon
              icon={Heart}
              size="sm"
              className={isLiked ? "fill-accent text-accent" : "text-secondary"}
            />
          }
          onClick={() => setIsLiked(!isLiked)}
        />
        <Text type="code" size="2xs" color={isLiked ? "accent" : "secondary"} className="tabular-nums">
          {formatCompactNumber(post.reactions + (isLiked ? 1 : 0))} likes
        </Text>
      </HStack>
      <HStack gap={1.5} vAlign="center">
        <IconButton
          label={isSaved ? "Remove bookmark" : "Bookmark"}
          tooltip={isSaved ? "Saved to bookmarks" : "Save to bookmarks"}
          variant="secondary"
          size="sm"
          icon={
            <Icon
              icon={Bookmark}
              size="sm"
              className={isSaved ? "fill-accent text-accent" : "text-secondary"}
            />
          }
          onClick={() => setIsSaved(!isSaved)}
        />
        <Text type="code" size="2xs" color={isSaved ? "accent" : "secondary"}>
          {isSaved ? "Saved" : "Save"}
        </Text>
      </HStack>
      <HStack gap={1.5} vAlign="center">
        <IconButton
          label="Share"
          tooltip="Share this article"
          variant="secondary"
          size="sm"
          icon={<Icon icon={Share2} size="sm" />}
          onClick={share}
        />
        <IconButton
          label="Copy link"
          tooltip="Copy link to this article"
          variant="ghost"
          size="sm"
          icon={<Icon icon={isCopied ? Check : Link2} size="sm" />}
          onClick={copyLink}
        />
        {isCopied ? (
          <Text type="code" size="2xs" className="text-success">
            Link copied
          </Text>
        ) : null}
      </HStack>
    </HStack>
  );
}

function CommentComposer() {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);

  return (
    <VStack gap={2} className="min-w-0">
      <TextArea
        label="Add to the discussion"
        placeholder="Share what you think, ask a question, or add context from your own work…"
        value={value}
        onChange={setValue}
        rows={4}
      />
      <HStack justify="between" vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary">
          Be kind. Kernel is a community, not a comment section.
        </Text>
        <Button
          label={submitted ? "Comment posted" : "Post comment"}
          icon={<Icon icon={Send} size="sm" />}
          variant="primary"
          size="sm"
          isDisabled={value.trim().length === 0 || submitted !== null}
          onClick={() => setSubmitted(value)}
        />
      </HStack>
      {submitted ? (
        <VStack gap={2} paddingInline={4} paddingBlock={4} className="rounded-lg border border-border bg-body">
          <HStack gap={2} vAlign="center">
            <Avatar name="You" size="xsm" tooltip={false} />
            <Text size="sm" weight="medium">
              You
            </Text>
            <Badge label="Just now" variant="success" />
          </HStack>
          <Text className="k-pretty">{submitted}</Text>
        </VStack>
      ) : null}
    </VStack>
  );
}

function CommentItem({
  comment,
  isReply = false,
}: {
  comment: Comment;
  isReply?: boolean;
}) {
  const author = authorById(comment.authorId);
  const [isLiked, setIsLiked] = useState(false);

  return (
    <VStack gap={2} className={`min-w-0 ${isReply ? "ms-8 border-s border-border ps-4" : ""}`}>
      <HStack gap={2} vAlign="center" className="min-w-0">
        <Avatar name={author.name} size="xsm" tooltip={false} />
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
        <Text type="code" size="2xs" color="secondary">
          {author.role}
        </Text>
        <Text type="code" size="2xs" color="secondary">
          ·
        </Text>
        <Text type="code" size="2xs" color="secondary">
          {formatDate(comment.postedAt)}
        </Text>
      </HStack>
      <Text className="k-pretty">{comment.body}</Text>
      <HStack gap={2} vAlign="center">
        <HStack gap={1} vAlign="center">
          <IconButton
            label={isLiked ? "Unlike" : "Like comment"}
            tooltip={isLiked ? "Liked" : "Like this comment"}
            variant="ghost"
            size="sm"
            icon={
              <Icon
                icon={Heart}
                size="xsm"
                className={isLiked ? "fill-accent text-accent" : "text-secondary"}
              />
            }
            onClick={() => setIsLiked(!isLiked)}
          />
          <Text type="code" size="2xs" color="secondary" className="tabular-nums">
            {comment.reactions + (isLiked ? 1 : 0)}
          </Text>
        </HStack>
        {!isReply ? (
          <Button
            label="Reply"
            variant="ghost"
            size="sm"
            tooltip="Reply to this comment"
          />
        ) : null}
      </HStack>
      {comment.replies?.length ? (
        <VStack gap={4} paddingBlock={1}>
          {comment.replies.map((reply) => (
            <CommentItem key={reply.id} comment={reply} isReply />
          ))}
        </VStack>
      ) : null}
    </VStack>
  );
}

export function CommentsSection({ post }: { post: Post }) {
  const comments = allComments[post.slug] ?? [];

  return (
    <VStack gap={5} className="min-w-0">
      <HStack justify="between" vAlign="center" className="min-w-0">
        <Heading level={2} className="text-lg tracking-tight">
          Discussion ({post.comments})
        </Heading>
        <Text type="code" size="2xs" color="secondary">
          Showing {comments.length} top comments
        </Text>
      </HStack>
      <CommentComposer />
      <Divider />
      {comments.length === 0 ? (
        <Text type="supporting" color="secondary" className="py-8 text-center">
          No comments yet. Be the first to respond.
        </Text>
      ) : (
        <VStack gap={6}>
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </VStack>
      )}
    </VStack>
  );
}
