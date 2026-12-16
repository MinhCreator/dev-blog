"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { ArrowLeft, CircleAlert, MessageSquare } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { useSession } from "@/components/session";
import { formatDate } from "@/lib/content";
import {
  createDiscussionReply,
  getDiscussion,
} from "@/lib/api";

type ReplyAuthor = {
  id: string;
  name?: string | null;
  handle?: string | null;
  avatarUrl?: string | null;
};

type Reply = {
  id: string;
  body: string;
  createdAt: string;
  author?: ReplyAuthor | null;
};

type Discussion = {
  id: string;
  title: string;
  tagSlugs: string[];
  replies: Reply[];
  createdAt: string;
  author?: ReplyAuthor | null;
};

export default function DiscussionPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { isSignedIn } = useSession();
  const [discussion, setDiscussion] = useState<Discussion | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [reply, setReply] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyError, setReplyError] = useState("");

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getDiscussion(id);
      setDiscussion(data as Discussion);
      setHasLoadError(false);
    } catch {
      setHasLoadError(true);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getDiscussion(id)
      .then((data) => {
        if (!cancelled) {
          setDiscussion(data as Discussion);
          setHasLoadError(false);
        }
      })
      .catch(() => {
        if (!cancelled) setHasLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !reply.trim()) return;
    setPosting(true);
    setReplyError("");
    try {
      await createDiscussionReply(id, { body: reply.trim() });
      setReply("");
      await refresh();
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "The reply could not be posted.",
      );
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <VStack
        gap={4}
        paddingBlock={6}
        paddingInline={4}
        className="k-tab-safe mx-auto min-w-0 max-w-3xl"
        role="status"
        aria-busy="true"
        aria-label="Loading discussion"
      >
        <StackItem className="h-3 w-32 rounded bg-muted" />
        <StackItem className="h-9 w-3/4 rounded bg-muted" />
        <HStack gap={2} vAlign="center">
          <StackItem className="h-6 w-6 rounded-full bg-muted" />
          <StackItem className="h-3 w-40 rounded bg-muted" />
        </HStack>
        <Divider />
        {[0, 1].map((row) => (
          <VStack key={row} gap={2} className="rounded-xl border border-border p-4">
            <HStack gap={2} vAlign="center">
              <StackItem className="h-6 w-6 rounded-full bg-muted" />
              <StackItem className="h-3 w-32 rounded bg-muted" />
            </HStack>
            <StackItem className="h-4 w-full rounded bg-muted" />
            <StackItem className="h-4 w-2/3 rounded bg-muted" />
          </VStack>
        ))}
      </VStack>
    );
  }

  if (hasLoadError || !discussion) {
    return (
      <VStack
        gap={4}
        paddingBlock={6}
        paddingInline={4}
        className="k-tab-safe mx-auto min-w-0 max-w-3xl"
      >
        <Link href="/discussions" color="secondary" size="sm" hasUnderline={false}>
          <HStack gap={1.5} vAlign="center">
            <Icon icon={ArrowLeft} size="xsm" />
            All discussions
          </HStack>
        </Link>
        <EmptyState
          icon={<CircleAlert className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
          title="Discussion unavailable"
          description="This thread may have been removed, or the community feed is reconnecting."
          actions={
            <Button label="Back to discussions" variant="secondary" href="/discussions" />
          }
        />
      </VStack>
    );
  }

  return (
    <VStack
      gap={5}
      paddingBlock={6}
      paddingInline={4}
      className="k-tab-safe mx-auto min-w-0 max-w-3xl"
    >
      <Link href="/discussions" color="secondary" size="sm" hasUnderline={false}>
        <HStack gap={1.5} vAlign="center">
          <Icon icon={ArrowLeft} size="xsm" />
          All discussions
        </HStack>
      </Link>

      <VStack gap={3} className="min-w-0">
        <PageHeading title={discussion.title} eyebrow="Discussion" />
        <HStack gap={2} vAlign="center" wrap="wrap" className="min-w-0">
          <Avatar
            name={discussion.author?.name ?? "Author"}
            src={discussion.author?.avatarUrl ?? undefined}
            size="sm"
          />
          <Link
            href={`/profile/${discussion.author?.handle ?? ""}`}
            color="inherit"
            hasUnderline={false}
          >
            <Text size="sm" weight="medium">
              {discussion.author?.name ?? "Author"}
            </Text>
          </Link>
          <Text type="code" size="2xs" color="secondary">
            · {formatDate(discussion.createdAt)}
          </Text>
          <HStack gap={1.5} vAlign="center">
            <Icon icon={MessageSquare} size="xsm" className="text-secondary" />
            <Text type="code" size="2xs" color="secondary">
              {discussion.replies.length}{" "}
              {discussion.replies.length === 1 ? "reply" : "replies"}
            </Text>
          </HStack>
          {discussion.tagSlugs.map((tag) => (
            <Link
              key={tag}
              href={`/explore?tag=${tag}`}
              color="secondary"
              hasUnderline={false}
            >
              <Badge label={`#${tag}`} variant="neutral" />
            </Link>
          ))}
        </HStack>
      </VStack>

      <Divider />

      <VStack gap={4} className="min-w-0">
        {discussion.replies.length === 0 ? (
          <Text type="supporting" color="secondary" className="py-4">
            No replies yet. Add the first response below.
          </Text>
        ) : (
          discussion.replies.map((item) => (
            <HStack key={item.id} gap={3} vAlign="start" className="min-w-0">
              <Avatar
                name={item.author?.name ?? "Author"}
                src={item.author?.avatarUrl ?? undefined}
                size="sm"
              />
              <VStack gap={1} className="min-w-0 flex-1">
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Link
                    href={`/profile/${item.author?.handle ?? ""}`}
                    color="inherit"
                    hasUnderline={false}
                  >
                    <Text size="sm" weight="medium">
                      {item.author?.name ?? "Author"}
                    </Text>
                  </Link>
                  <Text type="code" size="2xs" color="secondary">
                    {formatDate(item.createdAt)}
                  </Text>
                </HStack>
                <Text className="k-pretty">{item.body}</Text>
              </VStack>
            </HStack>
          ))
        )}
      </VStack>

      <Divider />

      {isSignedIn ? (
        <form onSubmit={submitReply}>
          <VStack gap={3} className="min-w-0">
            <TextArea
              label="Reply"
              placeholder="Add to the discussion…"
              value={reply}
              onChange={setReply}
              status={
                replyError
                  ? { type: "error", message: replyError }
                  : undefined
              }
            />
            <HStack justify="end">
              <Button
                label="Post reply"
                type="submit"
                size="sm"
                isDisabled={!reply.trim() || posting}
                isLoading={posting}
              />
            </HStack>
          </VStack>
        </form>
      ) : (
        <EmptyState
          icon={<MessageSquare className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
          title="Join the discussion"
          description="Sign in to reply to this thread and follow the conversation."
          actions={
            <Button
              label="Sign in"
              size="sm"
              onClick={() => window.dispatchEvent(new Event("devblog:signin"))}
            />
          }
        />
      )}
    </VStack>
  );
}
