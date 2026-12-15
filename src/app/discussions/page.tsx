"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { MessageSquare, CheckCircle2 } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { createDiscussion, listDiscussions} from "@/lib/api";

type DiscussionAuthor = {
  id: string;
  name?: string | null;
  handle?: string | null;
  avatarUrl?: string | null;
};

type DiscussionItem = {
  id: string;
  title: string;
  authorId: string;
  author?: DiscussionAuthor | null;
  tagSlugs: string[];
  replies: number;
  isAnswered: boolean;
  activity: string;
};

export default function DiscussionsPage() {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [tagSlugs, setTagSlugs] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [discussions, setDiscussions] = useState<DiscussionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const d = await createDiscussion({ title, tagSlugs });
      router.push(`/discussions/${d.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Create failed. Try again.",
      );
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        // Fetch discussions
        const { data: discussionsData } = await listDiscussions({
          page: 1,
          limit: 20,
        });
        const items: DiscussionItem[] = (
          (discussionsData as Array<{
            id: string;
            title: string;
            authorId: string;
            author?: DiscussionAuthor | null;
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
          setDiscussions(items);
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

  return (
    <Layout
      height="fill"
      padding={0}
      content={
        <LayoutContent padding={4} className="k-tab-safe">
          <VStack gap={4} className="min-w-0">
            <PageHeading
              title="Discussions"
              description="Ask, argue, and learn with the community. Best threads rise to the top."
              eyebrow="Community"
              actions={
                <Button
                  label={createOpen ? "Cancel" : "Start a discussion"}
                  icon={<Icon icon={MessageSquare} size="sm" />}
                  variant={createOpen ? "ghost" : "primary"}
                  size="sm"
                  onClick={() => setCreateOpen(!createOpen)}
                />
              }
            />
            {createOpen && (
              <VStack
                gap={3}
                paddingInline={4}
                paddingBlock={4}
                className="min-w-0 max-w-lg rounded-xl border border-border bg-surface"
              >
                <Text weight="semibold" size="sm">
                  Start a discussion
                </Text>
                {error && (
                  <Text className="text-error" size="sm" role="alert">
                    {error}
                  </Text>
                )}
                <form onSubmit={handleCreate}>
                  <VStack gap={3} className="min-w-0">
                    <TextInput
                      label="Title"
                      placeholder="What do you want to discuss?"
                      value={title}
                      onChange={(v) => setTitle(v)}
                      size="sm"
                      isRequired
                    />
                    <TextInput
                      label="Tags"
                      description="Comma-separated, e.g. typescript, react"
                      value={tagSlugs.join(", ")}
                      onChange={(v) =>
                        setTagSlugs(
                          v
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean),
                        )
                      }
                      size="sm"
                    />
                    <HStack gap={2} vAlign="center">
                      <Button
                        label="Create discussion"
                        variant="primary"
                        size="sm"
                        type="submit"
                        isDisabled={creating || !title.trim()}
                        isLoading={creating}
                      />
                      <Button
                        label="Cancel"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCreateOpen(false)}
                      />
                    </HStack>
                  </VStack>
                </form>
              </VStack>
            )}
            <Divider />
            {loading ? (
              <VStack
                gap={3}
                className="min-w-0"
                role="status"
                aria-busy="true"
                aria-label="Loading discussions"
              >
                {[0, 1, 2].map((row) => (
                  <VStack
                    key={row}
                    gap={2}
                    paddingInline={4}
                    paddingBlock={4}
                    className="rounded-xl border border-border bg-surface"
                  >
                    <HStack gap={2} vAlign="center">
                      <StackItem className="h-6 w-6 rounded-full bg-muted" />
                      <StackItem className="h-3 w-36 rounded bg-muted" />
                    </HStack>
                    <StackItem className="h-5 w-2/3 rounded bg-muted" />
                    <StackItem className="h-4 w-1/3 rounded bg-muted" />
                  </VStack>
                ))}
              </VStack>
            ) : hasLoadError ? (
              <EmptyState
                title="Discussions couldn’t load"
                description="We couldn’t reach the discussion list. Try again in a moment."
                actions={
                  <Button
                    label="Try again"
                    variant="secondary"
                    onClick={() => window.location.reload()}
                  />
                }
              />
            ) : discussions.length === 0 ? (
              <EmptyState
                title="Start the first discussion"
                description="Ask a focused question or share a problem you’re working through. The community can help you move forward."
                actions={
                  <Button
                    label="Start a discussion"
                    variant="primary"
                    onClick={() => setCreateOpen(true)}
                  />
                }
              />
            ) : (
              <VStack gap={3} className="min-w-0">
                {discussions.map((d) => {
                  const author = d.author;
                  return (
                    <VStack
                      gap={2}
                      key={d.id}
                      paddingInline={4}
                      paddingBlock={4}
                      className="rounded-xl border border-border bg-surface transition-colors hover:border-accent/40"
                    >
                      <HStack
                        gap={2}
                        vAlign="center"
                        wrap="wrap"
                        className="min-w-0"
                      >
                        <Avatar
                          name={author?.name ?? "Author"}
                          src={author?.avatarUrl ?? undefined}
                          size="sm"
                        />
                        <Link
                          href={`/profile/${author?.handle ?? d.authorId}`}
                          color="inherit"
                          hasUnderline={false}
                          maxLines={1}
                        >
                          <Text size="sm" weight="medium">
                            {author?.name ?? "Author"}
                          </Text>
                        </Link>
                        {d.activity ? (
                          <Text type="code" size="2xs" color="secondary">
                            · {d.activity}
                          </Text>
                        ) : null}
                        {d.isAnswered ? (
                          <Badge
                            label="Answered"
                            variant="success"
                            icon={<Icon icon={CheckCircle2} size="xsm" />}
                          />
                        ) : null}
                      </HStack>
                      <Link
                        href={`/discussions/${d.id}`}
                        color="inherit"
                        hasUnderline={true}
                      >
                        <Text
                          size="base"
                          weight="semibold"
                          className="k-pretty"
                        >
                          {d.title}
                        </Text>
                      </Link>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        {d.tagSlugs.map((t) => (
                          <Link
                            key={t}
                            href={`/explore?tag=${t}`}
                            color="secondary"
                            hasUnderline={false}
                            className="rounded-full bg-muted px-2 py-0.5 text-xs"
                          >
                            #{t}
                          </Link>
                        ))}
                        <HStack
                          gap={1.5}
                          vAlign="center"
                          className="text-secondary"
                        >
                          <Icon icon={MessageSquare} size="xsm" />
                          <Text type="code" size="2xs" color="secondary">
                            {d.replies} {d.replies === 1 ? "reply" : "replies"}
                          </Text>
                        </HStack>
                      </HStack>
                    </VStack>
                  );
                })}
              </VStack>
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
