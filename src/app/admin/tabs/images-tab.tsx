"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Avatar,
  Banner,
  Card,
  HStack,
  Heading,
  Icon,
  IconButton,
  Selector,
  StackItem,
  Table,
  Text,
  VStack,
} from "@astryxdesign/core";
import { Badge } from "@astryxdesign/core/Badge";
import { useImperativeAlertDialog } from "@astryxdesign/core/AlertDialog";
import {
  useTableSelection,
  useTableSelectionState,
  type TableColumn,
} from "@astryxdesign/core/Table";
import { useBannerError, useBannerSuccess } from "@/components/banner-popups";
import { Trash2 } from "lucide-react";
import { bulkDeleteImages, deleteImage, listImages, type ImageItem } from "@/lib/api";
import {
  ActionTooltip,
  BulkDeleteBar,
  IMAGE_STATUS_OPTIONS,
  PAGE_SIZE,
  PaginationControls,
  SearchInput,
  formatBytes,
  formatTimestamp,
  useDebouncedValue,
} from "./helpers";

export function ImagesTab() {
  const showSuccess = useBannerSuccess();
  const showError = useBannerError();
  const [images, setImages] = useState<ImageItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const confirmDialog = useImperativeAlertDialog();

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const { selectionConfig, selectionState } = useTableSelectionState<ImageItem>({
    data: images,
    idKey: "id",
    selectedKeys,
    setSelectedKeys,
  });
  const selectionPlugin = useTableSelection<ImageItem>(selectionConfig);

  const loadImages = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listImages({
        status: statusFilter || undefined,
        q: debouncedSearch.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setImages(data);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load images");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadImages();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadImages]);

  const bulkDeleteSelected = () => {
    const ids = [...selectedKeys];
    if (ids.length === 0) return;
    confirmDialog.show({
      title: `Delete ${ids.length} ${ids.length === 1 ? "image" : "images"}?`,
      description: "The selected images will be permanently removed. This action cannot be undone.",
      actionLabel: "Delete",
      onAction: async () => {
        setIsBulkDeleting(true);
        try {
          await bulkDeleteImages(ids);
          setImages((current) => current.filter((item) => !ids.includes(item.id)));
          showSuccess(`Deleted ${ids.length} ${ids.length === 1 ? "image" : "images"}`);
          setSelectedKeys(new Set());
          void loadImages();
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete images", err instanceof Error ? err.message : undefined);
        } finally {
          setIsBulkDeleting(false);
        }
      },
    });
  };

  const removeImage = async (image: ImageItem) => {
    confirmDialog.show({
      title: "Delete image?",
      description: `"${image.storagePath}" will be permanently removed. This action cannot be undone.`,
      actionLabel: "Delete",
      onAction: async () => {
        setBusyId(image.id);
        try {
          await deleteImage(image.id);
          setImages((current) => current.filter((item) => item.id !== image.id));
          showSuccess("Image deleted");
          confirmDialog.hide();
        } catch (err) {
          showError("Could not delete image", err instanceof Error ? err.message : undefined);
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const columns: TableColumn<ImageItem>[] = [
    {
      key: "file",
      header: "Image",
      renderCell: (row) => (
        <HStack gap={2} vAlign="center" className="min-w-0">
          {row.status === "COMPLETED" ? (
            <Avatar
              src={`https://wmsos.dpdns.org/${row.storagePath}`}
              alt={row.storagePath}
              shape="rounded"
              size="sm"
            />
          ) : null}
          <VStack gap={0} className="min-w-0">
            <Text type="code" size="2xs" className="min-w-0 break-all">
              {row.storagePath}
            </Text>
            <Text type="code" size="2xs" color="secondary">
              {row.purpose} · {row.mime}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: "size",
      header: "Size",
      align: "end",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {formatBytes(row.sizeBytes)}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) => {
        const variant =
          row.status === "COMPLETED"
            ? "success"
            : row.status === "PENDING"
              ? "info"
              : row.status === "FAILED"
                ? "error"
                : "neutral";
        return <Badge label={row.status.toLowerCase()} variant={variant} />;
      },
    },
    {
      key: "uploaded",
      header: "Uploaded",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {formatTimestamp(row.createdAt)}
        </Text>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      renderCell: (row) => (
        <ActionTooltip label={`Delete "${row.storagePath}"`}>
          <IconButton
            label={`Delete image ${row.storagePath}`}
            icon={<Icon icon={Trash2} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busyId === row.id}
            onClick={() => void removeImage(row)}
          />
        </ActionTooltip>
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Images
        </Heading>
        <StackItem className="w-full max-w-xs">
          <SearchInput
            label="Search images"
            placeholder="Search path, mime, uploader…"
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
            options={IMAGE_STATUS_OPTIONS}
            onChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          />
        </StackItem>
      </HStack>
      {error ? (
        <Banner status="error" title="Could not load images" description={error} />
      ) : null}
      <BulkDeleteBar
        selectedCount={selectionState.selectedCount}
        unit="image"
        isDeleting={isBulkDeleting}
        onDelete={bulkDeleteSelected}
        onClear={selectionState.clearSelection}
      />
      <Card padding={0}>
        <Table
          data={images}
          columns={columns}
          idKey="id"
          density="compact"
          hasHover
          plugins={{ selection: selectionPlugin }}
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading images…" : "No images match this filter."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="image"
        onChange={setPage}
      />
      {confirmDialog.element}
    </VStack>
  );
}