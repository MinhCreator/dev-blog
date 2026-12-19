"use client";

import { useCallback, useEffect, useState } from "react";
import {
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
import type { TableColumn } from "@astryxdesign/core/Table";
import { useToast } from "@astryxdesign/core/Toast";
import { Trash2 } from "lucide-react";
import { deleteImage, listImages, type ImageItem } from "@/lib/api";
import {
  IMAGE_STATUS_OPTIONS,
  PAGE_SIZE,
  PaginationControls,
  formatBytes,
  formatTimestamp,
} from "./helpers";

export function ImagesTab() {
  const showToast = useToast();
  const [images, setImages] = useState<ImageItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadImages = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listImages({
        status: statusFilter || undefined,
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
  }, [statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadImages();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadImages]);

  const removeImage = async (image: ImageItem) => {
    setBusyId(image.id);
    try {
      await deleteImage(image.id);
      setImages((current) => current.filter((item) => item.id !== image.id));
      showToast({ body: "Image deleted" });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not delete image",
      });
    } finally {
      setBusyId(null);
    }
  };

  const columns: TableColumn<ImageItem>[] = [
    {
      key: "file",
      header: "Image",
      renderCell: (row) => (
        <VStack gap={0} className="min-w-0">
          <Text type="code" size="2xs" className="min-w-0 break-all">
            {row.storagePath}
          </Text>
          <Text type="code" size="2xs" color="secondary">
            {row.purpose} · {row.mime}
          </Text>
        </VStack>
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
        <IconButton
          label={`Delete image ${row.storagePath}`}
          icon={<Icon icon={Trash2} size="sm" />}
          variant="ghost"
          size="sm"
          isDisabled={busyId === row.id}
          onClick={() => void removeImage(row)}
        />
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Images
        </Heading>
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
      <Card padding={0}>
        <Table
          data={images}
          columns={columns}
          idKey="id"
          density="compact"
          hasHover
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
    </VStack>
  );
}