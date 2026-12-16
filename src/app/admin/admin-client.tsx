"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { useSession } from "@/components/session";
import {
  Button,
  Heading,
  HStack,
  StackItem,
  Text,
  VStack,
} from "@astryxdesign/core";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Table } from "@astryxdesign/core/Table";
import type { TableColumn } from "@astryxdesign/core/Table";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { Lock, RefreshCw, Shield } from "lucide-react";
import {
  getAdminStats,
  listAuditEvents,
  listUsers,
  revokeUserSessions,
  updateUser,
  type AdminStats,
  type AdminUser,
  type AuditEvent,
} from "@/lib/api";

const ROLES = ["ADMIN", "MANAGER", "VIEWER", "AUTHOR"];
const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: role }));
const USERS_PAGE_SIZE = 10;

function formatTimestamp(iso: string | null | undefined) {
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

function displayName(user: AdminUser) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return user.name || full || user.email;
}

export default function AdminClient() {
  const { user, isSignedIn, loading } = useSession();

  if (loading) {
    return (
      <VStack
        gap={0}
        className="k-tab-safe mx-auto min-w-0 max-w-6xl"
        role="status"
        aria-busy="true"
        aria-label="Loading administration"
      >
        <VStack gap={4} paddingBlock={6} paddingInline={4} className="min-w-0">
          <StackItem className="h-3 w-24 rounded bg-muted" />
          <StackItem className="h-9 w-56 rounded bg-muted" />
          <StackItem className="h-4 w-full max-w-xl rounded bg-muted" />
        </VStack>
      </VStack>
    );
  }

  if (!isSignedIn || !user) {
    return (
      <VStack
        gap={0}
        paddingBlock={6}
        paddingInline={4}
        className="k-tab-safe mx-auto min-w-0 max-w-6xl"
      >
        <VStack
          gap={4}
          paddingBlock={10}
          paddingInline={6}
          className="min-w-0 items-center rounded-2xl border border-border bg-surface text-center"
        >
          <StackItem className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-muted">
            <Icon icon={Lock} size="lg" className="text-accent" />
          </StackItem>
          <Heading level={1} className="text-2xl tracking-tight">
            Sign in to open administration
          </Heading>
          <Text color="secondary" className="k-pretty max-w-md">
            The administration dashboard is restricted to administrators.
          </Text>
          <Button
            label="Sign in"
            size="sm"
            onClick={() => window.dispatchEvent(new Event("devblog:signin"))}
          />
        </VStack>
      </VStack>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <VStack
        gap={0}
        paddingBlock={6}
        paddingInline={4}
        className="k-tab-safe mx-auto min-w-0 max-w-6xl"
      >
        <VStack
          gap={4}
          paddingBlock={10}
          paddingInline={6}
          className="min-w-0 items-center rounded-2xl border border-border bg-surface text-center"
        >
          <StackItem className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-muted">
            <Icon icon={Shield} size="lg" className="text-accent" />
          </StackItem>
          <Heading level={1} className="text-2xl tracking-tight">
            Administrator access required
          </Heading>
          <Text color="secondary" className="k-pretty max-w-md">
            Your account role is {user.role}. This dashboard is only available
            to administrators.
          </Text>
        </VStack>
      </VStack>
    );
  }

  return <AdminDashboard currentUserId={user.id} />;
}

function AdminDashboard({ currentUserId }: { currentUserId: string }) {
  const showToast = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersMeta, setUsersMeta] = useState({ total: 0, pages: 1 });
  const [audits, setAudits] = useState<AuditEvent[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const [nextStats, nextAudits] = await Promise.all([
        getAdminStats(),
        listAuditEvents({ limit: 10 }),
      ]);
      setStats(nextStats);
      setAudits(nextAudits.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const { data, meta } = await listUsers({
        search: search.trim() || undefined,
        page,
        limit: USERS_PAGE_SIZE,
      });
      setUsers(data);
      setUsersMeta({ total: meta.total, pages: meta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    }
  }, [search, page]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [nextStats, nextAudits] = await Promise.all([
          getAdminStats(),
          listAuditEvents({ limit: 10 }),
        ]);
        if (cancelled) return;
        setStats(nextStats);
        setAudits(nextAudits.data);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsers();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadUsers, search]);

  const refresh = async () => {
    setIsLoading(true);
    await Promise.all([loadOverview(), loadUsers()]);
    setIsLoading(false);
  };

  const changeRole = async (target: AdminUser, role: string | null) => {
    if (!role || role === target.role) return;
    setBusyUserId(target.id);
    try {
      const updated = await updateUser(target.id, { role });
      setUsers((current) =>
        current.map((item) => (item.id === target.id ? updated : item)),
      );
      showToast({ body: `${displayName(target)} is now ${role}` });
      void loadOverview();
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not update role",
      });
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
      showToast({
        body: `${displayName(target)} ${isActive ? "reactivated" : "deactivated"}`,
      });
      void loadOverview();
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not update account",
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const revokeSessions = async (target: AdminUser) => {
    setBusyUserId(target.id);
    try {
      await revokeUserSessions(target.id);
      showToast({ body: `Sessions revoked for ${displayName(target)}` });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not revoke sessions",
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const tiles = useMemo(() => {
    if (!stats) return [];
    return [
      {
        label: "Total users",
        value: stats.users.total,
        detail: `${stats.users.active} active`,
      },
      {
        label: "Administrators",
        value: stats.users.byRole.ADMIN ?? 0,
        detail: `${stats.users.byRole.MANAGER ?? 0} managers`,
      },
      {
        label: "Published posts",
        value: stats.posts.published,
        detail: `${stats.posts.drafts} drafts · ${stats.posts.total} total`,
      },
      {
        label: "Comments",
        value: stats.comments.total,
        detail: "Across all posts",
      },
      {
        label: "Discussions",
        value: stats.discussions.total,
        detail: "Community threads",
      },
      {
        label: "Tags",
        value: stats.tags.total,
        detail: "Taxonomy labels",
      },
    ];
  }, [stats]);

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
      renderCell: (row) => (
        <Button
          label="Revoke sessions"
          variant="secondary"
          size="sm"
          isDisabled={busyUserId === row.id}
          onClick={() => void revokeSessions(row)}
        />
      ),
    },
  ];

  const auditColumns: TableColumn<AuditEvent>[] = [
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
    <VStack gap={0} className="k-tab-safe mx-auto min-w-0 max-w-6xl">
      <VStack gap={6} paddingBlock={6} paddingInline={4} className="min-w-0">
        <PageHeading
          title="Admin dashboard"
          description="Site overview, user administration, and recent audit activity."
          eyebrow="Administration"
          actions={
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              icon={<Icon icon={RefreshCw} size="sm" />}
              isDisabled={isLoading}
              onClick={() => void refresh()}
            />
          }
        />

        {error ? (
          <Banner
            status="error"
            title="Could not load administration data"
            description={error}
          />
        ) : null}

        <Grid columns={{ minWidth: 190, max: 3, repeat: "fit" }} gap={4}>
          {tiles.map((tile) => (
            <Card key={tile.label}>
              <VStack gap={1} className="min-w-0">
                <Text type="supporting" color="secondary">
                  {tile.label}
                </Text>
                <Heading level={3} className="text-2xl tracking-tight">
                  {tile.value}
                </Heading>
                <Text type="code" size="2xs" color="secondary">
                  {tile.detail}
                </Text>
              </VStack>
            </Card>
          ))}
        </Grid>

        <Divider />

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
          <Card padding={0}>
            <Table
              data={users}
              columns={userColumns}
              idKey="id"
              density="compact"
              hasHover
              emptyState={
                <Text type="supporting" color="secondary">
                  No users match this search.
                </Text>
              }
            />
          </Card>
          <HStack justify="between" vAlign="center" gap={2}>
            <Text type="code" size="2xs" color="secondary">
              {usersMeta.total} {usersMeta.total === 1 ? "user" : "users"} ·
              page {page} of {usersMeta.pages}
            </Text>
            <HStack gap={2} vAlign="center">
              <Button
                label="Previous"
                variant="secondary"
                size="sm"
                isDisabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              />
              <Button
                label="Next"
                variant="secondary"
                size="sm"
                isDisabled={page >= usersMeta.pages}
                onClick={() =>
                  setPage((current) => Math.min(usersMeta.pages, current + 1))
                }
              />
            </HStack>
          </HStack>
        </VStack>

        <Divider />

        <VStack gap={3} className="min-w-0">
          <Heading level={2} className="text-lg tracking-tight">
            Recent audit events
          </Heading>
          <Card padding={0}>
            <Table
              data={audits}
              columns={auditColumns}
              idKey="id"
              density="compact"
              hasHover
              emptyState={
                <Text type="supporting" color="secondary">
                  No audit events recorded yet.
                </Text>
              }
            />
          </Card>
        </VStack>
      </VStack>
    </VStack>
  );
}
