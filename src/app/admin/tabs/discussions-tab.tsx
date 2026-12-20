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
import { useImperativeAlertDialog } from "@astryxdesign/core/AlertDialog";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import {
  useTableSelection,
  useTableSelectionState,
  type TableColumn,
} from "@astryxdesign/core/Table";
import { useBannerError, useBannerSuccess } from "@/components/banner-popups";
import { Pencil, ShieldCheck, ShieldX, Trash2 } from "lucide-react";
import {
  bulkDeleteDiscussions,
  deleteDiscussion,
  listDiscussions,
  setDiscussionAnswered,
  updateDiscussion,
  type DiscussionItem,
} from "@/lib/api";
import {
  ActionTooltip,
  BulkDeleteBar,
  PAGE_SIZE,
  PaginationControls,
  SearchInput,
  formatTimestamp,
  useDebouncedValue,
} from "./helpers";

export function DiscussionsTab() {
  const showSuccess = useBannerSuccess();
  const showError = useBannerError();
  const [discussions, setDiscussions] = useState<DiscussionItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [answeredFilter, setAnsweredFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingDiscussion, setEditingDiscussion] = useState<{
    id: string;
    title: string;
    tagsText: string;
  } | null>(null);
  const [isSavingDiscussion, setIsSavingDiscussion] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const confirmDialog = useImperativeAlertDialog();

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const { selectionConfig, selectionState } = useTableSelectionState<DiscussionItem>({
    data: discussions,
    idKey: "id",
    selectedKeys,
    setSelectedKeys,
  });
  const selectionPlugin = useTableSelection<DiscussionItem>(selectionConfig);

  const loadDiscussions = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listDiscussions({
        answered: answeredFilter || undefined,
        q: debouncedSearch.trim() || undefined,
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
  }, [answeredFilter, debouncedSearch, page]);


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
      showSuccess(
        updated.isAnswered
          ? `Marked "${discussion.title}" as answered`
          : `Reopened "${discussion.title}"`,
      );
    } catch (err) {
      showError("Could not update discussion", err instanceof Error ? err.message : undefined);
    } finally {
      setBusyId(null);
    }
  };

  const bulkDeleteSelected = () => {
    const ids = [...selectedKeys];
    if (ids.length === 0) return;
    confirmDialog.show({
      title: `Delete ${ids.length} ${ids.length === 1 ? "discussion" : "discussions"}?`,
      description: "All replies will be removed too. This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setIsBulkDeleting(true);
        try {
          await bulkDeleteDiscussions(ids);
          setDiscussions((current) => current.filter((item) => !ids.includes(item.id)));
          showSuccess(`Deleted ${ids.length} ${ids.length === 1 ? "discussion" : "discussions"}`);
          setSelectedKeys(new Set());
          void loadDiscussions();
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete discussions", err instanceof Error ? err.message : undefined);
        } finally {
          setIsBulkDeleting(false);
        }
      },
    });
  };

  const removeDiscussion = async (discussion: DiscussionItem) => {
    confirmDialog.show({
      title: `Delete "${discussion.title}"?`,
      description: "All replies will be removed too. This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setBusyId(discussion.id);
        try {
          await deleteDiscussion(discussion.id);
          setDiscussions((current) =>
            current.filter((item) => item.id !== discussion.id),
          );
          showSuccess(`Deleted "${discussion.title}"`);
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete discussion", err instanceof Error ? err.message : undefined);
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const saveDiscussion = async () => {
    if (!editingDiscussion) return;
    const title = editingDiscussion.title.trim();
    if (!title) {
      showError("Validation failed", "Title is required");
      return;
    }
    setIsSavingDiscussion(true);
    try {
      const tagSlugs = editingDiscussion.tagsText
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 5);
      const updated = await updateDiscussion(editingDiscussion.id, {
        title,
        tagSlugs,
      });
      setDiscussions((current) =>
        current.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                title: updated.title,
                tagSlugs: updated.tagSlugs,
                updatedAt: updated.updatedAt,
              }
            : item,
        ),
      );
      showSuccess(`Updated "${updated.title}"`);
      setEditingDiscussion(null);
    } catch (err) {
      showError("Could not update discussion", err instanceof Error ? err.message : undefined);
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
          <ActionTooltip label={`Edit "${row.title}"`}>
            <IconButton
              label={`Edit ${row.title}`}
              icon={<Icon icon={Pencil} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={busyId === row.id}
              onClick={() =>
                setEditingDiscussion({
                  id: row.id,
                  title: row.title,
                  tagsText: row.tagSlugs.join(", "),
                })
              }
            />
          </ActionTooltip>
          <ActionTooltip
            label={row.isAnswered ? `Reopen "${row.title}"` : `Mark "${row.title}" answered`}
          >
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
          </ActionTooltip>
          <ActionTooltip label={`Delete "${row.title}"`}>
            <IconButton
              label={`Delete ${row.title}`}
              icon={<Icon icon={Trash2} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={busyId === row.id}
              onClick={() => void removeDiscussion(row)}
            />
          </ActionTooltip>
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
        <StackItem className="w-full max-w-xs">
          <SearchInput
            label="Search discussions"
            placeholder="Search title, tag, author…"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </StackItem>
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
      <BulkDeleteBar
        selectedCount={selectionState.selectedCount}
        unit="discussion"
        isDeleting={isBulkDeleting}
        onDelete={bulkDeleteSelected}
        onClear={selectionState.clearSelection}
      />
      <Card padding={0}>
        <Table
          data={discussions}
          columns={columns}
          idKey="id"
          density="compact"
          hasHover
          plugins={{ selection: selectionPlugin }}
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
      {confirmDialog.element}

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
                  <TextInput
                    label="Tags (comma separated, max 5)"
                    size="sm"
                    value={editingDiscussion.tagsText}
                    onChange={(value) =>
                      setEditingDiscussion((current) =>
                        current ? { ...current, tagsText: value } : current,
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