"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Button, HStack, NumberInput, Text, TextInput } from "@astryxdesign/core";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import type { AdminUser, Post } from "@/lib/api";

/** Debounce a rapidly-changing value (e.g. search box input). */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/** Wrap a table action button so hovering shows its label as a tooltip. */
export function ActionTooltip({
  label,
  children,
}: {
  label: string;
  children: ReactElement;
}) {
  return (
    <Tooltip content={label}>
      {children}
    </Tooltip>
  );
}

export function SearchInput({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <TextInput
      label={label}
      isLabelHidden
      type="search"
      size="sm"
      placeholder={placeholder}
      value={value}
      hasClear
      onChange={onChange}
    />
  );
}

/** Confirm bar shown while rows are selected: count, bulk delete, clear. */
export function BulkDeleteBar({
  selectedCount,
  unit,
  isDeleting,
  onDelete,
  onClear,
}: {
  selectedCount: number;
  unit: string;
  isDeleting: boolean;
  onDelete: () => void;
  onClear: () => void;
}) {
  if (selectedCount === 0) return null;
  return (
    <HStack gap={2} vAlign="center" wrap="wrap">
      <Text type="code" size="sm" color="secondary">
        {selectedCount} {selectedCount === 1 ? unit : `${unit}s`} selected
      </Text>
      <Button
        label={`Delete ${selectedCount} ${selectedCount === 1 ? unit : `${unit}s`}`}
        variant="destructive"
        size="sm"
        isLoading={isDeleting}
        onClick={onDelete}
      />
      <Button
        label="Clear selection"
        variant="ghost"
        size="sm"
        isDisabled={isDeleting}
        onClick={onClear}
      />
    </HStack>
  );
}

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
  const [target, setTarget] = useState(String(page));
  const goToPage = () => {
    const parsed = Number.parseInt(target, 10);
    if (!Number.isNaN(parsed)) {
      setTarget(String(Math.min(Math.max(parsed, 1), Math.max(pages, 1))));
      onChange(Math.min(Math.max(parsed, 1), Math.max(pages, 1)));
    } else {
      setTarget(String(page));
    }
  };
  const handlePageChange = (next: number) => {
    setTarget(String(next));
    onChange(next);
  };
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
          onClick={() => handlePageChange(Math.max(1, page - 1))}
        />
        <NumberInput
          label="Go to page"
          isLabelHidden
          size="sm"
          min={1}
          max={Math.max(pages, 1)}
          isIntegerOnly
          value={Number.parseInt(target, 10) || page}
          placeholder={String(page)}
          onChange={(value) => setTarget(String(value))}
          onEnter={goToPage}
          width={64}
        />
        <Button
          label="Next"
          variant="secondary"
          size="sm"
          isDisabled={page >= pages}
          onClick={() => handlePageChange(Math.min(pages, page + 1))}
        />
      </HStack>
    </HStack>
  );
}