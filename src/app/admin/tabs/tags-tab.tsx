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
  StackItem,
  Table,
  Text,
  TextInput,
  VStack,
} from "@astryxdesign/core";
import { useImperativeAlertDialog } from "@astryxdesign/core/AlertDialog";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import {
  useTableSelection,
  useTableSelectionState,
  type TableColumn,
} from "@astryxdesign/core/Table";
import { useBannerError, useBannerSuccess } from "@/components/banner-popups";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  bulkDeleteTags,
  createTag,
  deleteTag,
  listTags,
  updateTag,
  type TagItem,
} from "@/lib/api";
import {
  ActionTooltip,
  BulkDeleteBar,
  PAGE_SIZE,
  PaginationControls,
  SearchInput,
  useDebouncedValue,
} from "./helpers";

type TagEditForm = {
  slug: string;
  label: string;
  description: string;
  tone: string;
  isEdit: boolean;
};

export function TagsTab() {
  const showSuccess = useBannerSuccess();
  const showError = useBannerError();
  const [tags, setTags] = useState<TagItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<TagEditForm | null>(null);
  const [isSavingTag, setIsSavingTag] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const confirmDialog = useImperativeAlertDialog();

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const { selectionConfig, selectionState } = useTableSelectionState<TagItem>({
    data: tags,
    idKey: "slug",
    selectedKeys,
    setSelectedKeys,
  });
  const selectionPlugin = useTableSelection<TagItem>(selectionConfig);

  const loadTags = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listTags({
        q: debouncedSearch.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setTags(data as TagItem[]);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tags");
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, page]);


  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTags();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTags]);

  const openCreateTag = () => {
    setEditingTag({ slug: "", label: "", description: "", tone: "blue", isEdit: false });
  };

  const openEditTag = (tag: TagItem) => {
    setEditingTag({
      slug: tag.slug,
      label: tag.label,
      description: tag.description ?? "",
      tone: tag.tone,
      isEdit: true,
    });
  };

  const saveTag = async () => {
    if (!editingTag) return;
    if (!editingTag.slug.trim() || !editingTag.label.trim()) {
      showError("Validation failed", "Slug and label are required");
      return;
    }
    setIsSavingTag(true);
    try {
      if (editingTag.isEdit) {
        const updated = await updateTag(editingTag.slug, {
          label: editingTag.label.trim(),
          description: editingTag.description.trim() || null,
          tone: editingTag.tone.trim() || "blue",
        });
        setTags((current) =>
          current.map((item) => (item.slug === updated.slug ? updated : item)),
        );
        showSuccess(`Updated tag "${updated.slug}"`);
      } else {
        const created = await createTag({
          slug: editingTag.slug.trim(),
          label: editingTag.label.trim(),
          description: editingTag.description.trim() || undefined,
          tone: editingTag.tone.trim() || "blue",
        });
        setTags((current) => [created, ...current]);
        showSuccess(`Created tag "${created.slug}"`);
      }
      setEditingTag(null);
    } catch (err) {
      showError("Could not save tag", err instanceof Error ? err.message : undefined);
    } finally {
      setIsSavingTag(false);
    }
  };

  const bulkDeleteSelected = () => {
    const slugs = [...selectedKeys];
    if (slugs.length === 0) return;
    confirmDialog.show({
      title: `Delete ${slugs.length} ${slugs.length === 1 ? "tag" : "tags"}?`,
      description: "Posts tagged with these tags will keep the tag reference. This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setIsBulkDeleting(true);
        try {
          await bulkDeleteTags(slugs);
          setTags((current) => current.filter((item) => !slugs.includes(item.slug)));
          showSuccess(`Deleted ${slugs.length} ${slugs.length === 1 ? "tag" : "tags"}`);
          setSelectedKeys(new Set());
          void loadTags();
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete tags", err instanceof Error ? err.message : undefined);
        } finally {
          setIsBulkDeleting(false);
        }
      },
    });
  };

  const removeTag = async (tag: TagItem) => {
    confirmDialog.show({
      title: `Delete tag "${tag.slug}"?`,
      description: "Posts tagged with this tag will keep the tag reference. This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setBusySlug(tag.slug);
        try {
          await deleteTag(tag.slug);
          setTags((current) => current.filter((item) => item.slug !== tag.slug));
          showSuccess(`Deleted tag "${tag.slug}"`);
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete tag", err instanceof Error ? err.message : undefined);
        } finally {
          setBusySlug(null);
        }
      },
    });
  };

  const columns: TableColumn<TagItem>[] = [
    {
      key: "slug",
      header: "Tag",
      renderCell: (row) => (
        <VStack gap={0} className="min-w-0">
          <Text size="sm" weight="medium">
            {row.label}
          </Text>
          <Text type="code" size="2xs" color="secondary">
            #{row.slug}
          </Text>
        </VStack>
      ),
    },
    {
      key: "description",
      header: "Description",
      renderCell: (row) => (
        <Text size="sm" color="secondary" maxLines={2}>
          {row.description ?? "—"}
        </Text>
      ),
    },
    {
      key: "posts",
      header: "Posts",
      align: "end",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.postCount}
        </Text>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      renderCell: (row) => (
        <HStack gap={1} vAlign="center" justify="end">
          <ActionTooltip label={`Edit "${row.slug}"`}>
            <IconButton
              label={`Edit ${row.slug}`}
              icon={<Icon icon={Pencil} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={busySlug === row.slug}
              onClick={() => openEditTag(row)}
            />
          </ActionTooltip>
          <ActionTooltip label={`Delete "${row.slug}"`}>
            <IconButton
              label={`Delete ${row.slug}`}
              icon={<Icon icon={Trash2} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={busySlug === row.slug}
              onClick={() => void removeTag(row)}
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
          Tags
        </Heading>
        <StackItem className="w-full max-w-xs">
          <SearchInput
            label="Search tags"
            placeholder="Search slug, label, description…"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </StackItem>
        <Button
          label="New tag"
          size="sm"
          icon={<Icon icon={Plus} size="sm" />}
          onClick={openCreateTag}
        />
      </HStack>
      {error ? (
        <Banner status="error" title="Could not load tags" description={error} />
      ) : null}
      <BulkDeleteBar
        selectedCount={selectionState.selectedCount}
        unit="tag"
        isDeleting={isBulkDeleting}
        onDelete={bulkDeleteSelected}
        onClear={selectionState.clearSelection}
      />
      <Card padding={0}>
        <Table
          data={tags}
          columns={columns}
          idKey="slug"
          density="compact"
          hasHover
          plugins={{ selection: selectionPlugin }}
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading tags…" : "No tags yet."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="tag"
        onChange={setPage}
      />
      {confirmDialog.element}

      {editingTag ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setEditingTag(null);
          }}
          purpose="form"
          width={480}
        >
          <Layout
            header={
              <DialogHeader
                title={editingTag.isEdit ? `Edit tag "${editingTag.slug}"` : "New tag"}
                onOpenChange={() => setEditingTag(null)}
              />
            }
            content={
              <LayoutContent padding={4}>
                <VStack gap={3}>
                  <TextInput
                    label="Slug"
                    description="Lowercase, hyphen-separated"
                    size="sm"
                    value={editingTag.slug}
                    isRequired
                    isDisabled={editingTag.isEdit}
                    onChange={(value) =>
                      setEditingTag((current) =>
                        current ? { ...current, slug: value } : current,
                      )
                    }
                  />
                  <TextInput
                    label="Label"
                    size="sm"
                    value={editingTag.label}
                    isRequired
                    onChange={(value) =>
                      setEditingTag((current) =>
                        current ? { ...current, label: value } : current,
                      )
                    }
                  />
                  <TextInput
                    label="Description"
                    size="sm"
                    value={editingTag.description}
                    onChange={(value) =>
                      setEditingTag((current) =>
                        current ? { ...current, description: value } : current,
                      )
                    }
                  />
                  <TextInput
                    label="Tone"
                    description="Badge color token, e.g. blue, green"
                    size="sm"
                    value={editingTag.tone}
                    onChange={(value) =>
                      setEditingTag((current) =>
                        current ? { ...current, tone: value } : current,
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
                    onClick={() => setEditingTag(null)}
                  />
                  <Button
                    label="Save changes"
                    size="sm"
                    isLoading={isSavingTag}
                    onClick={() => void saveTag()}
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