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
  Table,
  Text,
  TextInput,
  VStack,
} from "@astryxdesign/core";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import type { TableColumn } from "@astryxdesign/core/Table";
import { useToast } from "@astryxdesign/core/Toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createTag,
  deleteTag,
  listTags,
  updateTag,
  type TagItem,
} from "@/lib/api";
import { PAGE_SIZE, PaginationControls } from "./helpers";

type TagEditForm = {
  slug: string;
  label: string;
  description: string;
  tone: string;
  isEdit: boolean;
};

export function TagsTab() {
  const showToast = useToast();
  const [tags, setTags] = useState<TagItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<TagEditForm | null>(null);
  const [isSavingTag, setIsSavingTag] = useState(false);

  const loadTags = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listTags({ page, limit: PAGE_SIZE });
      setTags(data as TagItem[]);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tags");
    } finally {
      setIsLoading(false);
    }
  }, [page]);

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
      showToast({ type: "error", body: "Slug and label are required" });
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
        showToast({ body: `Updated tag "${updated.slug}"` });
      } else {
        const created = await createTag({
          slug: editingTag.slug.trim(),
          label: editingTag.label.trim(),
          description: editingTag.description.trim() || undefined,
          tone: editingTag.tone.trim() || "blue",
        });
        setTags((current) => [created, ...current]);
        showToast({ body: `Created tag "${created.slug}"` });
      }
      setEditingTag(null);
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not save tag",
      });
    } finally {
      setIsSavingTag(false);
    }
  };

  const removeTag = async (tag: TagItem) => {
    setBusySlug(tag.slug);
    try {
      await deleteTag(tag.slug);
      setTags((current) => current.filter((item) => item.slug !== tag.slug));
      showToast({ body: `Deleted tag "${tag.slug}"` });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not delete tag",
      });
    } finally {
      setBusySlug(null);
    }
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
          <IconButton
            label={`Edit ${row.slug}`}
            icon={<Icon icon={Pencil} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busySlug === row.slug}
            onClick={() => openEditTag(row)}
          />
          <IconButton
            label={`Delete ${row.slug}`}
            icon={<Icon icon={Trash2} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busySlug === row.slug}
            onClick={() => void removeTag(row)}
          />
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
      <Card padding={0}>
        <Table
          data={tags}
          columns={columns}
          idKey="slug"
          density="compact"
          hasHover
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