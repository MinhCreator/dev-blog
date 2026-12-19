"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  Button,
  Card,
  HStack,
  Heading,
  Icon,
  IconButton,
  Selector,
  StackItem,
  Table,
  Text,
  TextInput,
  VStack,
} from "@astryxdesign/core";
import { Badge } from "@astryxdesign/core/Badge";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import type { TableColumn } from "@astryxdesign/core/Table";
import { useToast } from "@astryxdesign/core/Toast";
import { Pencil, ShieldCheck, ShieldX, Trash2 } from "lucide-react";
import {
  deleteDiscussion,
  listDiscussions,
  setDiscussionAnswered,
  updateDiscussion,
  type DiscussionItem,
} from "@/lib/api";
import {
  PAGE_SIZE,
  PaginationControls,
  formatTimestamp,
} from "./helpers";

export function DiscussionsTab() {
  const showToast = useToast();
  const [discussions, setDiscussions] = useState<DiscussionItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [answeredFilter, setAnsweredFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingDiscussion, setEditingDiscussion] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isSavingDiscussion, setIsSavingDiscussion] = useState(false);

  const loadDiscussions = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listDiscussions({
        answered: answeredFilter || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setDiscussions(data as DiscussionItem[]);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load discussions",
      );
    } finally {
      setIsLoading(false);
    }
  }, [answeredFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDiscussions();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDiscussions]);

  const toggleAnswered = async (discussion: DiscussionItem) => {
    setBusyId(discussion.id);
    try {
      const updated = await setDiscussionAnswered(
        discussion.id,
        !discussion.isAnswered,
      );
      setDiscussions((current) =>
        current.map((item) =>
          item.id === discussion.id ? { ...item, isAnswered: updated.isAnswered } : item,
        ),
      );
      showToast({
        body: updated.isAnswered
          ? `Marked "${discussion.title}" as answered`
          : `Reopened "${discussion.title}"`,
      });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not update discussion",
      });
    } finally {
      setBusyId(null);
    }
  };

  const removeDiscussion = async (discussion: DiscussionItem) => {
    setBusyId(discussion.id);
    try {
      await deleteDiscussion(discussion.id);
      setDiscussions((current) =>
        current.filter((item) => item.id !== discussion.id),
      );
      showToast({ body: `Deleted "${discussion.title}"` });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not delete discussion",
      });
    } finally {
      setBusyId(null);
    }
  };

  const saveDiscussion = async () => {
    if (!editingDiscussion) return;
    const title = editingDiscussion.title.trim();
    if (!title) {
      showToast({ type: "error", body: "Title is required" });
      return;
    }
    setIsSavingDiscussion(true);
    try {
      const updated = await updateDiscussion(editingDiscussion.id, { title });
      setDiscussions((current) =>
        current.map((item) =>
          item.id === updated.id
            ? { ...item, title: updated.title, updatedAt: updated.updatedAt }
            : item,
        ),
      );
      showToast({ body: `Updated "${updated.title}"` });
      setEditingDiscussion(null);
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not update discussion",
      });
    } finally {
      setIsSavingDiscussion(false);
    }
  };

  const columns: TableColumn<DiscussionItem>[] = [
    {
      key: "title",
      header: "Discussion",
      renderCell: (row) => (
        <VStack gap={0} className="min-w-0">
          <Text size="sm" weight="medium" maxLines={1}>
            {row.title}
          </Text>
          <Text type="code" size="2xs" color="secondary">
            {row.author?.name || row.author?.handle || "Unknown"} ·{" "}
            {formatTimestamp(row.createdAt)}
          </Text>
        </VStack>
      ),
    },
    {
      key: "tags",
      header: "Tags",
      renderCell: (row) =>
        row.tagSlugs.length ? (
          <HStack gap={1} wrap="wrap">
            {row.tagSlugs.slice(0, 3).map((tag) => (
              <Badge key={tag} label={`#${tag}`} variant="neutral" />
            ))}
          </HStack>
        ) : (
          <Text type="code" size="2xs" color="secondary">
            —
          </Text>
        ),
    },
    {
      key: "replies",
      header: "Replies",
      align: "end",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.replies}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) =>
        row.isAnswered ? (
          <Badge label="Answered" variant="success" />
        ) : (
          <Badge label="Open" variant="neutral" />
        ),
    },
    {
      key: "activity",
      header: "Last activity",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {formatTimestamp(row.activity ?? row.updatedAt)}
        </Text>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      renderCell: (row) => (
        <HStack gap={1} vAlign="center" justify="end">
          <IconButton
            label={`Edit ${row.title}`}
            icon={<Icon icon={Pencil} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busyId === row.id}
            onClick={() =>
              setEditingDiscussion({ id: row.id, title: row.title })
            }
          />
          <IconButton
            label={row.isAnswered ? `Reopen ${row.title}` : `Mark ${row.title} answered`}
            icon={
              <Icon icon={row.isAnswered ? ShieldX : ShieldCheck} size="sm" />
            }
            variant="ghost"
            size="sm"
            isDisabled={busyId === row.id}
            onClick={() => void toggleAnswered(row)}
          />
          <IconButton
            label={`Delete ${row.title}`}
            icon={<Icon icon={Trash2} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busyId === row.id}
            onClick={() => void removeDiscussion(row)}
          />
        </HStack>
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Discussions
        </Heading>
        <StackItem className="w-full max-w-48">
          <Selector
            label="Filter by answered status"
            isLabelHidden
            size="sm"
            value={answeredFilter}
            options={[
              { value: "", label: "All" },
              { value: "true", label: "Answered" },
              { value: "false", label: "Open" },
            ]}
            onChange={(value) => {
              setAnsweredFilter(value);
              setPage(1);
            }}
          />
        </StackItem>
      </HStack>
      {error ? (
        <Banner
          status="error"
          title="Could not load discussions"
          description={error}
        />
      ) : null}
      <Card padding={0}>
        <Table
          data={discussions}
          columns={columns}
          idKey="id"
          density="compact"
          hasHover
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading discussions…" : "No discussions match this filter."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="discussion"
        onChange={setPage}
      />

      {editingDiscussion ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setEditingDiscussion(null);
          }}
          purpose="form"
          width={480}
        >
          <Layout
            header={
              <DialogHeader
                title="Edit discussion"
                onOpenChange={() => setEditingDiscussion(null)}
              />
            }
            content={
              <LayoutContent padding={4}>
                <VStack gap={3}>
                  <TextInput
                    label="Title"
                    size="sm"
                    value={editingDiscussion.title}
                    isRequired
                    onChange={(value) =>
                      setEditingDiscussion((current) =>
                        current ? { ...current, title: value } : current,
                      )
                    }
                  />
                </VStack>
              </LayoutContent>
            }
            footer={
              <LayoutFooter hasDivider>
                <HStack gap={2} justify="end" className="w-full">
                  <Button
                    label="Cancel"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingDiscussion(null)}
                  />
                  <Button
                    label="Save changes"
                    size="sm"
                    isLoading={isSavingDiscussion}
                    onClick={() => void saveDiscussion()}
                  />
                </HStack>
              </LayoutFooter>
            }
          />
        </Dialog>
      ) : null}
    </VStack>
  );
}