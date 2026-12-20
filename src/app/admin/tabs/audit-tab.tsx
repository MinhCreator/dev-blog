"use client";

import { useEffect, useState } from "react";
import {
  Banner,
  Card,
  HStack,
  Heading,
  StackItem,
  Table,
  Text,
  VStack,
} from "@astryxdesign/core";
import type { TableColumn } from "@astryxdesign/core/Table";
import { listAuditEvents, type AuditEvent } from "@/lib/api";
import {
  PAGE_SIZE,
  PaginationControls,
  SearchInput,
  formatTimestamp,
  useDebouncedValue,
} from "./helpers";

export function AuditTab() {
  const [audits, setAudits] = useState<AuditEvent[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      try {
        const { data, meta: nextMeta } = await listAuditEvents({
          action: debouncedSearch.trim() || undefined,
          page,
          limit: PAGE_SIZE,
        });
        if (cancelled) return;
        setAudits(data);
        setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load audit log");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, page]);

  const columns: TableColumn<AuditEvent>[] = [
    {
      key: "time",
      header: "Time",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {formatTimestamp(row.createdAt)}
        </Text>
      ),
    },
    {
      key: "action",
      header: "Action",
      renderCell: (row) => (
        <Text size="sm" weight="medium">
          {row.action}
        </Text>
      ),
    },
    {
      key: "entity",
      header: "Entity",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.entityType}
          {row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ""}
        </Text>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.actorUserId ? row.actorUserId.slice(0, 8) : "system"}
        </Text>
      ),
    },
    {
      key: "ip",
      header: "IP",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.ip ?? "—"}
        </Text>
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Audit log
        </Heading>
        <StackItem className="w-full max-w-xs">
          <SearchInput
            label="Search audit log"
            placeholder="Search action…"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </StackItem>
      </HStack>
      {error ? (
        <Banner status="error" title="Could not load audit log" description={error} />
      ) : null}
      <Card padding={0}>
        <Table
          data={audits}
          columns={columns}
          idKey="id"
          density="compact"
          hasHover
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading audit events…" : "No audit events recorded yet."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="event"
        onChange={setPage}
      />
    </VStack>
  );
}