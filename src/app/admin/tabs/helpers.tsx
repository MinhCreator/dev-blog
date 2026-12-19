"use client";

import { Button, HStack, Text } from "@astryxdesign/core";
import type { AdminUser, Post } from "@/lib/api";

export const PAGE_SIZE = 10;

export const ROLES = ["ADMIN", "MANAGER", "VIEWER", "AUTHOR"];
export const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: role }));

export const POST_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
];

export const IMAGE_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "COMPLETED", label: "Completed" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "EXPIRED", label: "Expired" },
];

export function formatTimestamp(iso: string | null | undefined) {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function displayName(user: AdminUser) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return user.name || full || user.email;
}

export function authorName(post: Post) {
  return post.author?.name || post.author?.handle || "Unknown";
}

export function PaginationControls({
  page,
  pages,
  total,
  unit,
  onChange,
}: {
  page: number;
  pages: number;
  total: number;
  unit: string;
  onChange: (page: number) => void;
}) {
  return (
    <HStack justify="between" vAlign="center" gap={2}>
      <Text type="code" size="2xs" color="secondary">
        {total} {total === 1 ? unit : `${unit}s`} · page {page} of {pages}
      </Text>
      <HStack gap={2} vAlign="center">
        <Button
          label="Previous"
          variant="secondary"
          size="sm"
          isDisabled={page <= 1}
          onClick={() => onChange(Math.max(1, page - 1))}
        />
        <Button
          label="Next"
          variant="secondary"
          size="sm"
          isDisabled={page >= pages}
          onClick={() => onChange(Math.min(pages, page + 1))}
        />
      </HStack>
    </HStack>
  );
}