"use client";

import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { MessageSquare, CheckCircle2 } from "lucide-react";
import { discussions, authors } from "@/lib/content";
import { createDiscussion } from "@/lib/api";

export default function DiscussionsPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [tagSlugs, setTagSlugs] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const d = await createDiscussion({ title, tagSlugs });
      window.location.href = `/discussions/${d.id}`;
    } catch (err: any) {
      setError(err?.message ?? "Create failed. Try again.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Layout height="fill" padding={0} content={
      <LayoutContent padding={4}>
        <VStack gap={4} className="min-w-0">
          <HStack justify="between" vAlign="center" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1} className="text-2xl tracking-tight">Discussions</Heading>
              <Text type="supporting" color="secondary">Ask, argue, and learn with the community. Best threads rise to the top.</Text>
            </VStack>
            <Button
              label={createOpen ? "Cancel" : "Start a discussion"}
              icon={<Icon icon={MessageSquare} size="sm" />}
              variant={createOpen ? "ghost" : "primary"}
              size="sm"
              onClick={() => setCreateOpen(!createOpen)}
            />
          </HStack>
          {createOpen && (
            <VStack gap={2} className="min-w-0 max-w-lg">
              {error && <Text color="secondary" size="sm">{error}</Text>}
              <form onSubmit={handleCreate}>
                <TextInput
                  label="Title"
                  placeholder="What do you want to discuss?"
                  value={title}
                  onChange={(v) => setTitle(v)}
                  size="sm"
                  isRequired
                />
                <Text type="supporting" color="secondary" size="sm">
                  Tags (comma-separated, e.g. typescript, react)
                </Text>
                <TextInput
                  label="Tags"
                  value={tagSlugs.join(", ")}
                  onChange={(v) => setTagSlugs(v.split(",").map((t) => t.trim()).filter(Boolean))}
                  size="sm"
                />
                <HStack gap={2} vAlign="center" className="mt-2">
                  <Button label="Create discussion" variant="primary" size="sm" type="submit" isDisabled={creating || !title.trim()} />
                  <Button label="Cancel" variant="ghost" size="sm" onClick={() => setCreateOpen(false)} />
                </HStack>
              </form>
            </VStack>
          )}
          <Divider />
          <VStack gap={3} className="min-w-0">
            {discussions.map((d) => {
              const author = authors[d.authorId];
              return (
                <VStack gap={2} key={d.id} paddingInline={3} paddingBlock={3} className="rounded-xl border border-border bg-surface hover:bg-tint-hover transition-colors">
                  <HStack gap={2} vAlign="center" wrap="wrap" className="min-w-0">
                    <Avatar name={author.name} size="sm" />
                    <Link href={`/profile/${author.handle}`} color="inherit" hasUnderline={false} maxLines={1}>
                      <Text size="sm" weight="medium">{author.name}</Text>
                    </Link>
                    <Text type="code" size="2xs" color="secondary">· {d.activity}</Text>
                    {d.isAnswered ? (
                      <Badge label="Answered" variant="success" icon={<Icon icon={CheckCircle2} size="xsm" />} />
                    ) : null}
                  </HStack>
                  <Link href={`/explore#discussion-${d.id}`} color="inherit" hasUnderline={true}>
                    <Text size="sm" weight="medium" className="k-pretty">{d.title}</Text>
                  </Link>
                  <HStack gap={1.5} vAlign="center" wrap="wrap">
                    {d.tagSlugs.map((t) => (
                      <Link key={t} href={`/explore?tag=${t}`} color="secondary" hasUnderline={false} className="text-xs">
                        #{t}
                      </Link>
                    ))}
                    <Text type="code" size="2xs" color="secondary">· {d.replies} replies</Text>
                  </HStack>
                </VStack>
              );
            })}
          </VStack>
        </VStack>
      </LayoutContent>
    } />
  );
}
