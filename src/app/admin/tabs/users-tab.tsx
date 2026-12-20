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
  Switch,
  Table,
  Text,
  TextInput,
  VStack,
} from "@astryxdesign/core";
import type { TableColumn } from "@astryxdesign/core/Table";
import { useImperativeAlertDialog } from "@astryxdesign/core/AlertDialog";
import { useBannerError, useBannerSuccess } from "@/components/banner-popups";
import { ShieldX } from "lucide-react";
import { listUsers, revokeUserSessions, updateUser, type AdminUser } from "@/lib/api";
import {
  PAGE_SIZE,
  ROLE_OPTIONS,
  ActionTooltip,
  PaginationControls,
  displayName,
  formatTimestamp,
} from "./helpers";

export function UsersTab({
  currentUserId,
  onStatsChange,
}: {
  currentUserId: string;
  onStatsChange: () => Promise<void>;
}) {
  const showSuccess = useBannerSuccess();
  const showError = useBannerError();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, meta: nextMeta } = await listUsers({
        search: search.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setUsers(data);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsers();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadUsers, search]);

  const changeRole = async (target: AdminUser, role: string | null) => {
    if (!role || role === target.role) return;
    setBusyUserId(target.id);
    try {
      const updated = await updateUser(target.id, { role });
      setUsers((current) =>
        current.map((item) => (item.id === target.id ? updated : item)),
      );
      showSuccess(`${displayName(target)} is now ${role}`);
      void onStatsChange();
    } catch (err) {
      showError("Could not update role", err instanceof Error ? err.message : undefined);
    } finally {
      setBusyUserId(null);
    }
  };

  const changeActive = async (target: AdminUser, isActive: boolean) => {
    setBusyUserId(target.id);
    try {
      const updated = await updateUser(target.id, { isActive });
      setUsers((current) =>
        current.map((item) => (item.id === target.id ? updated : item)),
      );
      showSuccess(
        `${displayName(target)} ${isActive ? "reactivated" : "deactivated"}`,
      );
      void onStatsChange();
    } catch (err) {
      showError("Could not update account", err instanceof Error ? err.message : undefined);
    } finally {
      setBusyUserId(null);
    }
  };

  const confirmDialog = useImperativeAlertDialog();

  const revokeSessions = async (target: AdminUser) => {
    confirmDialog.show({
      title: `Revoke sessions for ${displayName(target)}?`,
      description: "The user will be signed out of all devices.",
      actionLabel: "Revoke",
      actionVariant: "secondary",
      onAction: async () => {
        setBusyUserId(target.id);
        try {
          await revokeUserSessions(target.id);
          showSuccess(`Sessions revoked for ${displayName(target)}`);
          confirmDialog.hide();
        } catch (err) {
          showError("Could not revoke sessions", err instanceof Error ? err.message : undefined);
        } finally {
          setBusyUserId(null);
        }
      },
    });
  };

  const userColumns: TableColumn<AdminUser>[] = [
    {
      key: "user",
      header: "User",
      renderCell: (row) => (
        <VStack gap={0} className="min-w-0">
          <Text size="sm" weight="medium">
            {displayName(row)}
          </Text>
          <Text type="code" size="2xs" color="secondary">
            {row.handle ? `@${row.handle} · ` : ""}
            {row.email}
          </Text>
        </VStack>
      ),
    },
    {
      key: "role",
      header: "Role",
      renderCell: (row) => (
        <Selector
          label={`Role for ${displayName(row)}`}
          isLabelHidden
          size="sm"
          value={row.role}
          options={ROLE_OPTIONS}
          isDisabled={busyUserId === row.id}
          onChange={(value) => void changeRole(row, value)}
        />
      ),
    },
    {
      key: "status",
      header: "Active",
      renderCell: (row) => (
        <Switch
          label={`Active status for ${displayName(row)}`}
          isLabelHidden
          size="sm"
          value={row.isActive}
          isDisabled={busyUserId === row.id || row.id === currentUserId}
          onChange={(checked) => void changeActive(row, checked)}
        />
      ),
    },
    {
      key: "lastLogin",
      header: "Last login",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {formatTimestamp(row.lastLoginAt)}
        </Text>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      renderCell: (row) => (
        <ActionTooltip label={`Revoke sessions for ${displayName(row)}`}>
          <IconButton
            label={`Revoke sessions for ${displayName(row)}`}
            icon={<Icon icon={ShieldX} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busyUserId === row.id}
            onClick={() => void revokeSessions(row)}
          />
        </ActionTooltip>
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Users
        </Heading>
        <StackItem className="w-full max-w-xs">
          <TextInput
            label="Search users"
            isLabelHidden
            type="search"
            size="sm"
            placeholder="Search email or name"
            value={search}
            hasClear
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </StackItem>
      </HStack>
      {error ? (
        <Banner status="error" title="Could not load users" description={error} />
      ) : null}
      <Card padding={0}>
        <Table
          data={users}
          columns={userColumns}
          idKey="id"
          density="compact"
          hasHover
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading users…" : "No users match this search."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="user"
        onChange={setPage}
      />
      {confirmDialog.element}
    </VStack>
  );
}