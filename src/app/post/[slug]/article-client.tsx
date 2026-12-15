"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { DropdownMenu, DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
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
import { useToast } from "@astryxdesign/core/Toast";
import {
  Bookmark,
  Check,
  Heart,
  Link2,
  Send,
  Share2,
} from "lucide-react";
import { useFollow, useSession } from "@/components/session";
import {
  createComment,
  listComments,
  toggleCommentReaction,
  togglePostReaction,
  type Author,
  type Comment,
  type Post,
} from "@/lib/api";
import { formatDate } from "@/lib/content";
import { formatCompactNumber } from "@/lib/format";

const HEADING_PREFIX = "kernel-post";

// Created inside this client module: plugin entries carry symbol keys and
// cannot cross the server-to-client boundary.
const headingLinks = createMarkdownHeadingLinks({
  headingIdPrefix: HEADING_PREFIX,
});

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

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible && visible.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: [0, 1] }
    );
    const ids = Array.from(document.querySelectorAll(`[id^="${HEADING_PREFIX}--"]`));
    ids.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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

export function AuthorFollowCard({ author }: { author: Author }) {
  const { followed, toggleFollow } = useFollow();
  const isFollowed = followed.has(author.handle);

  return (
    <VStack gap={3} paddingInline={5} paddingBlock={5} className="rounded-xl border border-border bg-surface">
      <HStack justify="between" vAlign="center" wrap="wrap" className="min-w-0">
        <HStack gap={3} vAlign="center" className="min-w-0">
          <Avatar
            name={author.name ?? undefined}
            src={author.avatarUrl ?? undefined}
            size="lg"
            tooltip={false}
          />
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
            onClick={() => toggleFollow(author.handle)}
          />
          <Button
            label="View profile"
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
  const postId = post.id;
  const [isLiked, setIsLiked] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [liking, setLiking] = useState(false);
  const { toggleBookmark, isBookmarked, addToHistory } = useSession();

  // Track this article in reading history when viewed.
  useEffect(() => {
    addToHistory(post);
  }, [addToHistory, post]);

  const isSaved = isBookmarked(post.id ?? post.slug);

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
        text: post.dek ?? undefined,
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
          isDisabled={liking || !postId}
          icon={
            <Icon
              icon={Heart}
              size="sm"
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
              setIsLiked(previouslyLiked);
            } finally {
              setLiking(false);
            }
          }}
        />
        <Text type="code" size="2xs" color={isLiked ? "accent" : "secondary"} className="tabular-nums">
          {formatCompactNumber(post.reactions + (isLiked ? 1 : 0))}{" "}
          {post.reactions + (isLiked ? 1 : 0) === 1 ? "like" : "likes"}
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
          onClick={() => toggleBookmark(post)}
        />
        <Text type="code" size="2xs" color={isSaved ? "accent" : "secondary"}>
          {isSaved ? "Saved" : "Save"}
        </Text>
      </HStack>
      <HStack gap={1.5} vAlign="center">
        <DropdownMenu
          renderTrigger={(triggerProps) => (
            <IconButton
              label="Share"
              tooltip="Share this article"
              variant="secondary"
              size="sm"
              icon={<Icon icon={Share2} size="sm" />}
              {...triggerProps}
            />
          )}
          menuWidth={200}
          placement="below"
          alignment="end"
        >
          <DropdownMenuItem
            label="Copy link"
            icon={<Icon icon={Link2} size="sm" />}
            onClick={copyLink}
          />
          <DropdownMenuItem
            label="Share via Web Share"
            icon={<Icon icon={Share2} size="sm" />}
            onClick={share}
          />
          <DropdownMenuItem
            label="Share to Twitter"
            icon={<Icon icon={Share2} size="sm" />}
            onClick={() => window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(post.title)}`, '_blank')}
          />
        </DropdownMenu>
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

function CommentComposer({
  postId,
  onCreated,
}: {
  postId: string;
  onCreated: () => void;
}) {
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const showToast = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      await createComment({ postId, body: value.trim() });
      setValue("");
      onCreated();
      showToast({ body: "Comment posted" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Comment failed. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <VStack gap={2} className="min-w-0">
      {error && (
        <Text id="comment-error" className="text-error" size="sm" role="alert">
          {error}
        </Text>
      )}
      <TextArea
        label="Add to the discussion"
        placeholder="Share what you think, ask a question, or add context from your own work…"
        value={value}
        onChange={setValue}
        rows={4}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? "comment-error" : undefined}
      />
      <HStack justify="between" vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary">
          Be kind. Kernel is a community, not a comment section.
        </Text>
        <Button
          label="Post comment"
          icon={<Icon icon={Send} size="sm" />}
          variant="primary"
          size="sm"
          isDisabled={value.trim().length === 0 || submitting}
          onClick={handleSubmit}
          type="button"
        />
      </HStack>
    </VStack>
  );
}

function countComments(comments: Comment[]): number {
  return comments.reduce(
    (total, comment) =>
      total + 1 + (comment.replies ? countComments(comment.replies) : 0),
    0,
  );
}

function CommentItem({
  comment,
  isReply = false,
  onCreated,
}: {
  comment: Comment;
  isReply?: boolean;
  onCreated: () => void;
}) {
  const author = comment.author;
  const [isLiked, setIsLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [postingReply, setPostingReply] = useState(false);
  const [replyError, setReplyError] = useState("");

  const toggleLike = async () => {
    const previous = isLiked;
    setIsLiked(!previous);
    setLiking(true);
    try {
      await toggleCommentReaction(comment.id, "LIKE");
    } catch {
      setIsLiked(previous);
    } finally {
      setLiking(false);
    }
  };

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setPostingReply(true);
    setReplyError("");
    try {
      await createComment({
        postId: comment.postId,
        body: replyBody.trim(),
        parentId: comment.id,
      });
      setReplyBody("");
      setIsReplying(false);
      onCreated();
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "Reply failed. Try again.",
      );
    } finally {
      setPostingReply(false);
    }
  };

  return (
    <VStack
      gap={2}
      className={`min-w-0 ${
        isReply
          ? "ms-4 border-s border-border ps-3 sm:ms-8 sm:ps-4"
          : ""
      }`}
    >
      <HStack gap={2} vAlign="center" className="min-w-0">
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
        <Text type="code" size="2xs" color="secondary">
          {author?.role}
        </Text>
        <Text type="code" size="2xs" color="secondary">
          ·
        </Text>
        <Text type="code" size="2xs" color="secondary">
          {formatDate(comment.createdAt ?? undefined)}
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
            isDisabled={liking}
            icon={
              <Icon
                icon={Heart}
                size="xsm"
                className={isLiked ? "fill-accent text-accent" : "text-secondary"}
              />
            }
            onClick={toggleLike}
          />
          <Text type="code" size="2xs" color="secondary" className="tabular-nums">
            {comment.reactions + (isLiked ? 1 : 0)}
          </Text>
        </HStack>
        {!isReply ? (
          <Button
            label={isReplying ? "Cancel reply" : "Reply"}
            variant="ghost"
            size="sm"
            aria-expanded={isReplying}
            onClick={() => setIsReplying((open) => !open)}
          />
        ) : null}
      </HStack>
      {isReplying ? (
        <form onSubmit={submitReply}>
          <VStack gap={2} className="min-w-0">
            <TextArea
              label={`Reply to ${author?.name ?? "comment"}`}
              value={replyBody}
              onChange={setReplyBody}
              rows={2}
              status={
                replyError ? { type: "error", message: replyError } : undefined
              }
            />
            <HStack justify="end" gap={2}>
              <Button
                label="Cancel"
                variant="ghost"
                size="sm"
                onClick={() => setIsReplying(false)}
              />
              <Button
                label="Post reply"
                type="submit"
                size="sm"
                isDisabled={!replyBody.trim() || postingReply}
                isLoading={postingReply}
              />
            </HStack>
          </VStack>
        </form>
      ) : null}
      {comment.replies?.length ? (
        <VStack gap={4} paddingBlock={1}>
          {comment.replies.map((reply: Comment) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              isReply
              onCreated={onCreated}
            />
          ))}
        </VStack>
      ) : null}
    </VStack>
  );
}

export function CommentsSection({ post }: { post: Post }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchComments = useCallback(() => {
    if (!post.id) return;
    listComments(post.id)
      .then(({ data }) => {
        setComments(data);
      })
      .catch(() => {
        setComments([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [post.id]);

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  const commentCount = useMemo(() => countComments(comments), [comments]);

  return (
    <VStack gap={5} className="min-w-0">
      <HStack justify="between" vAlign="center" className="min-w-0">
        <Heading level={2} className="text-lg tracking-tight">
          Discussion ({loading ? post.comments : commentCount})
        </Heading>
        {!loading && comments.length > 0 ? (
          <Text type="code" size="2xs" color="secondary">
            {comments.length} {comments.length === 1 ? "thread" : "threads"}
          </Text>
        ) : null}
      </HStack>
      {loading ? null : post.id ? (
        <CommentComposer postId={post.id} onCreated={fetchComments} />
      ) : null}
      <Divider />
      {comments.length === 0 ? (
        <Text type="supporting" color="secondary" className="py-8 text-center">
          No comments yet. Be the first to respond.
        </Text>
      ) : (
        <VStack gap={6}>
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onCreated={fetchComments}
            />
          ))}
        </VStack>
      )}
    </VStack>
  );
}
