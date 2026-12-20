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
  Switch,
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
import { TextArea } from "@astryxdesign/core/TextArea";
import { useBannerError, useBannerSuccess } from "@/components/banner-popups";
import { Pencil, Trash2 } from "lucide-react";
import {
  bulkDeletePosts,
  deletePost,
  listAdminPosts,
  updatePost,
  type Post,
} from "@/lib/api";
import {
  ActionTooltip,
  BulkDeleteBar,
  PAGE_SIZE,
  POST_STATUS_OPTIONS,
  PaginationControls,
  SearchInput,
  authorName,
  formatTimestamp,
  useDebouncedValue,
} from "./helpers";

type PostEditForm = {
  id: string;
  title: string;
  dek: string;
  body: string;
  status: "DRAFT" | "PUBLISHED";
  isFeatured: boolean;
  isStaffPick: boolean;
  tags: string;
};

export function PostsTab() {
  const showSuccess = useBannerSuccess();
  const showError = useBannerError();
  const [posts, setPosts] = useState<Post[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<PostEditForm | null>(null);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const confirmDialog = useImperativeAlertDialog();

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const { selectionConfig, selectionState } = useTableSelectionState<Post>({
    data: posts,
    idKey: (post) => post.id ?? "",
    selectedKeys,
    setSelectedKeys,
  });
  // ponytail: config is typed for Post & { id: string }; the plugin is
  // generic over the row type, so this cast is safe at runtime.
  const selectionPlugin = useTableSelection<Post>(
    selectionConfig as unknown as Parameters<typeof useTableSelection<Post>>[0],
  );

  const loadPosts = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listAdminPosts({
        status: statusFilter || undefined,
        q: debouncedSearch.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setPosts(data);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load posts");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);


  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPosts();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadPosts]);

  const bulkDeleteSelected = () => {
    const ids = [...selectedKeys];
    if (ids.length === 0) return;
    confirmDialog.show({
      title: `Delete ${ids.length} ${ids.length === 1 ? "post" : "posts"}?`,
      description: "This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setIsBulkDeleting(true);
        try {
          await bulkDeletePosts(ids);
          setPosts((current) => current.filter((item) => !ids.includes(item.id ?? "")));
          showSuccess(`Deleted ${ids.length} ${ids.length === 1 ? "post" : "posts"}`);
          setSelectedKeys(new Set());
          void loadPosts();
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete posts", err instanceof Error ? err.message : undefined);
        } finally {
          setIsBulkDeleting(false);
        }
      },
    });
  };

  const removePost = async (post: Post) => {
    if (!post.id) return;
    const postId = post.id;
    confirmDialog.show({
      title: `Delete "${post.title}"?`,
      description: "This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setBusyPostId(postId);
        try {
          await deletePost(postId);
          setPosts((current) => current.filter((item) => item.id !== postId));
          showSuccess(`Deleted "${post.title}"`);
          void loadPosts();
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete post", err instanceof Error ? err.message : undefined);
        } finally {
          setBusyPostId(null);
        }
      },
    });
  };

  const openEditPost = (post: Post) => {
    if (!post.id) return;
    setEditingPost({
      id: post.id,
      title: post.title,
      dek: post.dek ?? "",
      body: post.body,
      status: post.publishedAt ? "PUBLISHED" : "DRAFT",
      isFeatured: post.isFeatured === true,
      isStaffPick: post.isStaffPick === true,
      tags: post.tags.join(", "),
    });
  };

  const savePost = async () => {
    if (!editingPost) return;
    if (!editingPost.title.trim() || !editingPost.body.trim()) {
      showError("Validation failed", "Title and body are required");
      return;
    }
    setIsSavingPost(true);
    try {
      const updated = await updatePost(editingPost.id, {
        title: editingPost.title.trim(),
        dek: editingPost.dek.trim() || null,
        body: editingPost.body,
        status: editingPost.status,
        isFeatured: editingPost.isFeatured,
        isStaffPick: editingPost.isStaffPick,
        tags: editingPost.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });
      setPosts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      showSuccess(`Updated "${updated.title}"`);
      setEditingPost(null);
    } catch (err) {
      showError("Could not update post", err instanceof Error ? err.message : undefined);
    } finally {
      setIsSavingPost(false);
    }
  };

  const postColumns: TableColumn<Post>[] = [
    {
      key: "title",
      header: "Post",
      renderCell: (row) => (
        <VStack gap={0} className="min-w-0">
          <Text size="sm" weight="medium" maxLines={1}>
            {row.title}
          </Text>
          <Text type="code" size="2xs" color="secondary">
            /{row.slug}
          </Text>
        </VStack>
      ),
    },
    {
      key: "author",
      header: "Author",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {authorName(row)}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) =>
        row.isFeatured ? (
          <Badge label="Featured" variant="info" />
        ) : row.isStaffPick ? (
          <Badge label="Staff pick" variant="purple" />
        ) : row.publishedAt ? (
          <Badge label="Published" variant="success" />
        ) : (
          <Badge label="Draft" variant="neutral" />
        ),
    },
    {
      key: "tags",
      header: "Tags",
      renderCell: (row) =>
        row.tags.length ? (
          <HStack gap={1} wrap="wrap">
            {row.tags.slice(0, 3).map((tag) => (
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
      key: "published",
      header: "Published",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.publishedAt ? formatTimestamp(row.publishedAt) : "—"}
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
              isDisabled={busyPostId === row.id}
              onClick={() => openEditPost(row)}
            />
          </ActionTooltip>
          <ActionTooltip label={`Delete "${row.title}"`}>
            <IconButton
              label={`Delete ${row.title}`}
              icon={<Icon icon={Trash2} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={busyPostId === row.id}
              onClick={() => void removePost(row)}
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
          Posts
        </Heading>
        <StackItem className="w-full max-w-xs">
          <SearchInput
            label="Search posts"
            placeholder="Search title, slug, author…"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </StackItem>
        <StackItem className="w-full max-w-48">
          <Selector
            label="Filter by status"
            isLabelHidden
            size="sm"
            value={statusFilter}
            options={POST_STATUS_OPTIONS}
            onChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          />
        </StackItem>
      </HStack>
      {error ? (
        <Banner status="error" title="Could not load posts" description={error} />
      ) : null}
      <BulkDeleteBar
        selectedCount={selectionState.selectedCount}
        unit="post"
        isDeleting={isBulkDeleting}
        onDelete={bulkDeleteSelected}
        onClear={selectionState.clearSelection}
      />
      <Card padding={0}>
        <Table
          data={posts}
          columns={postColumns}
          idKey="id"
          density="compact"
          hasHover
          plugins={{ selection: selectionPlugin }}
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading posts…" : "No posts match this filter."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="post"
        onChange={setPage}
      />
      {confirmDialog.element}

      {editingPost ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setEditingPost(null);
          }}
          purpose="form"
          width={640}
          maxHeight="85dvh"
        >
          <Layout
            header={
              <DialogHeader
                title={`Edit "${editingPost.title}"`}
                onOpenChange={() => setEditingPost(null)}
              />
            }
            content={
              <LayoutContent padding={4}>
                <VStack gap={3}>
                  <TextInput
                    label="Title"
                    size="sm"
                    value={editingPost.title}
                    isRequired
                    onChange={(value) =>
                      setEditingPost((current) =>
                        current ? { ...current, title: value } : current,
                      )
                    }
                  />
                  <TextInput
                    label="Description"
                    size="sm"
                    value={editingPost.dek}
                    onChange={(value) =>
                      setEditingPost((current) =>
                        current ? { ...current, dek: value } : current,
                      )
                    }
                  />
                  <TextArea
                    label="Body (Markdown)"
                    value={editingPost.body}
                    isRequired
                    onChange={(value) =>
                      setEditingPost((current) =>
                        current ? { ...current, body: value } : current,
                      )
                    }
                  />
                  <HStack gap={3} wrap="wrap" vAlign="end">
                    <StackItem className="w-full max-w-48">
                      <Selector
                        label="Status"
                        size="sm"
                        value={editingPost.status}
                        options={[
                          { value: "DRAFT", label: "Draft" },
                          { value: "PUBLISHED", label: "Published" },
                        ]}
                        onChange={(value) =>
                          setEditingPost((current) =>
                            current
                              ? {
                                  ...current,
                                  status: value === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
                                }
                              : current,
                          )
                        }
                      />
                    </StackItem>
                    <StackItem>
                      <Switch
                        label="Featured"
                        size="sm"
                        value={editingPost.isFeatured}
                        onChange={(checked) =>
                          setEditingPost((current) =>
                            current ? { ...current, isFeatured: checked } : current,
                          )
                        }
                      />
                    </StackItem>
                    <StackItem>
                      <Switch
                        label="Staff pick"
                        size="sm"
                        value={editingPost.isStaffPick}
                        onChange={(checked) =>
                          setEditingPost((current) =>
                            current ? { ...current, isStaffPick: checked } : current,
                          )
                        }
                      />
                    </StackItem>
                  </HStack>
                  <TextInput
                    label="Tags"
                    description="Comma-separated tag slugs"
                    size="sm"
                    value={editingPost.tags}
                    onChange={(value) =>
                      setEditingPost((current) =>
                        current ? { ...current, tags: value } : current,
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
                    onClick={() => setEditingPost(null)}
                  />
                  <Button
                    label="Save changes"
                    size="sm"
                    isLoading={isSavingPost}
                    onClick={() => void savePost()}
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