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
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Table } from "@astryxdesign/core/Table";
import type { TableColumn } from "@astryxdesign/core/Table";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Images,
  LayoutDashboard,
  Lock,
  MessagesSquare,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShieldX,
  Trash2,
  Users,
} from "lucide-react";
import {
  deleteDiscussion,
  deleteImage,
  deletePost,
  getAdminStats,
  listAdminPosts,
  listAuditEvents,
  listDiscussions,
  listImages,
  listUsers,
  revokeUserSessions,
  setDiscussionAnswered,
  updateUser,
  type AdminStats,
  type AdminUser,
  type AuditEvent,
  type DiscussionItem,
  type ImageItem,
  type Post,
} from "@/lib/api";

const ROLES = ["ADMIN", "MANAGER", "VIEWER", "AUTHOR"];
const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: role }));
const PAGE_SIZE = 10;

const POST_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
];

const IMAGE_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "COMPLETED", label: "Completed" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "EXPIRED", label: "Expired" },
];

type TabValue = "overview" | "users" | "posts" | "discussions" | "images" | "audit";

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

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function displayName(user: AdminUser) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return user.name || full || user.email;
}

function authorName(post: Post) {
  return post.author?.name || post.author?.handle || "Unknown";
}

function PaginationControls({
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
  const [activeTab, setActiveTab] = useState<TabValue>("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    const nextStats = await getAdminStats();
    setStats(nextStats);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const nextStats = await getAdminStats();
        if (cancelled) return;
        setStats(nextStats);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh");
    } finally {
      setIsRefreshing(false);
    }
  };

  const tiles = useMemo(() => {
    if (!stats) return [];
    return [
      {
        label: "Total users",
        value: stats.users.total,
        detail: `${stats.users.active} active`,
        icon: Users,
      },
      {
        label: "Administrators",
        value: stats.users.byRole.ADMIN ?? 0,
        detail: `${stats.users.byRole.MANAGER ?? 0} managers`,
        icon: Shield,
      },
      {
        label: "Published posts",
        value: stats.posts.published,
        detail: `${stats.posts.drafts} drafts · ${stats.posts.total} total`,
        icon: MessagesSquare,
      },
      {
        label: "Comments",
        value: stats.comments.total,
        detail: "Across all posts",
        icon: MessagesSquare,
      },
      {
        label: "Discussions",
        value: stats.discussions.total,
        detail: "Community threads",
        icon: MessagesSquare,
      },
      {
        label: "Tags",
        value: stats.tags.total,
        detail: "Taxonomy labels",
        icon: LayoutDashboard,
      },
    ];
  }, [stats]);

  return (
    <VStack gap={0} className="k-tab-safe mx-auto min-w-0 max-w-6xl">
      <VStack gap={5} paddingBlock={6} paddingInline={4} className="min-w-0">
        <PageHeading
          title="Admin dashboard"
          description="Site overview, user administration, and content management."
          eyebrow="Administration"
          actions={
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              icon={<Icon icon={RefreshCw} size="sm" />}
              isDisabled={isRefreshing}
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

        <Card padding={0}>
          <TabList
            value={activeTab}
            onChange={(value) => setActiveTab(value as TabValue)}
            size="sm"
            hasDivider
          >
            <Tab value="overview" label="Overview" icon={<Icon icon={LayoutDashboard} size="sm" />} />
            <Tab value="users" label="Users" icon={<Icon icon={Users} size="sm" />} />
            <Tab value="posts" label="Posts" icon={<Icon icon={MessagesSquare} size="sm" />} />
            <Tab value="discussions" label="Discussions" icon={<Icon icon={MessagesSquare} size="sm" />} />
            <Tab value="images" label="Images" icon={<Icon icon={Images} size="sm" />} />
            <Tab value="audit" label="Audit log" icon={<Icon icon={Shield} size="sm" />} />
          </TabList>
        </Card>

        {activeTab === "overview" ? (
          <OverviewTab tiles={tiles} />
        ) : null}
        {activeTab === "users" ? (
          <UsersTab currentUserId={currentUserId} onStatsChange={loadStats} />
        ) : null}
        {activeTab === "posts" ? <PostsTab /> : null}
        {activeTab === "discussions" ? <DiscussionsTab /> : null}
        {activeTab === "images" ? <ImagesTab /> : null}
        {activeTab === "audit" ? <AuditTab /> : null}
      </VStack>
    </VStack>
  );
}

function OverviewTab({
  tiles,
}: {
  tiles: { label: string; value: number; detail: string; icon: typeof Users }[];
}) {
  return (
    <Grid columns={{ minWidth: 190, max: 3, repeat: "fit" }} gap={4}>
      {tiles.map((tile) => (
        <Card key={tile.label}>
          <HStack justify="between" vAlign="start" gap={3} className="min-w-0">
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
            <StackItem className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-muted">
              <Icon icon={tile.icon} size="sm" className="text-accent" />
            </StackItem>
          </HStack>
        </Card>
      ))}
    </Grid>
  );
}

function UsersTab({
  currentUserId,
  onStatsChange,
}: {
  currentUserId: string;
  onStatsChange: () => Promise<void>;
}) {
  const showToast = useToast();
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
      showToast({ body: `${displayName(target)} is now ${role}` });
      void onStatsChange();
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
      void onStatsChange();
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
        <IconButton
          label={`Revoke sessions for ${displayName(row)}`}
          icon={<Icon icon={ShieldX} size="sm" />}
          variant="ghost"
          size="sm"
          isDisabled={busyUserId === row.id}
          onClick={() => void revokeSessions(row)}
        />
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
    </VStack>
  );
}

function PostsTab() {
  const showToast = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listAdminPosts({
        status: statusFilter || undefined,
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
  }, [statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPosts();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadPosts]);

  const removePost = async (post: Post) => {
    if (!post.id) return;
    setBusyPostId(post.id);
    try {
      await deletePost(post.id);
      setPosts((current) => current.filter((item) => item.id !== post.id));
      showToast({ body: `Deleted "${post.title}"` });
      void loadPosts();
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not delete post",
      });
    } finally {
      setBusyPostId(null);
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
        <IconButton
          label={`Delete ${row.title}`}
          icon={<Icon icon={Trash2} size="sm" />}
          variant="ghost"
          size="sm"
          isDisabled={busyPostId === row.id}
          onClick={() => void removePost(row)}
        />
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Posts
        </Heading>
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
      <Card padding={0}>
        <Table
          data={posts}
          columns={postColumns}
          idKey="id"
          density="compact"
          hasHover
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
    </VStack>
  );
}

function DiscussionsTab() {
  const showToast = useToast();
  const [discussions, setDiscussions] = useState<DiscussionItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [answeredFilter, setAnsweredFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDiscussions = useCallback(async () => {
    try {
      const { data, meta: nextMeta } = await listDiscussions({
        answered: answeredFilter || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setDiscussions(data as DiscussionItem[]);
      setMeta({ total: nextMeta.total, pages: nextMeta.pages ?? 1 });
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load discussions",
      );
    } finally {
      setIsLoading(false);
    }
  }, [answeredFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDiscussions();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDiscussions]);

  const toggleAnswered = async (discussion: DiscussionItem) => {
    setBusyId(discussion.id);
    try {
      const updated = await setDiscussionAnswered(
        discussion.id,
        !discussion.isAnswered,
      );
      setDiscussions((current) =>
        current.map((item) =>
          item.id === discussion.id ? { ...item, isAnswered: updated.isAnswered } : item,
        ),
      );
      showToast({
        body: updated.isAnswered
          ? `Marked "${discussion.title}" as answered`
          : `Reopened "${discussion.title}"`,
      });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not update discussion",
      });
    } finally {
      setBusyId(null);
    }
  };

  const removeDiscussion = async (discussion: DiscussionItem) => {
    setBusyId(discussion.id);
    try {
      await deleteDiscussion(discussion.id);
      setDiscussions((current) =>
        current.filter((item) => item.id !== discussion.id),
      );
      showToast({ body: `Deleted "${discussion.title}"` });
    } catch (err) {
      showToast({
        type: "error",
        body: err instanceof Error ? err.message : "Could not delete discussion",
      });
    } finally {
      setBusyId(null);
    }
  };

  const columns: TableColumn<DiscussionItem>[] = [
    {
      key: "title",
      header: "Discussion",
      renderCell: (row) => (
        <VStack gap={0} className="min-w-0">
          <Text size="sm" weight="medium" maxLines={1}>
            {row.title}
          </Text>
          <Text type="code" size="2xs" color="secondary">
            {row.author?.name || row.author?.handle || "Unknown"} ·{" "}
            {formatTimestamp(row.createdAt)}
          </Text>
        </VStack>
      ),
    },
    {
      key: "tags",
      header: "Tags",
      renderCell: (row) =>
        row.tagSlugs.length ? (
          <HStack gap={1} wrap="wrap">
            {row.tagSlugs.slice(0, 3).map((tag) => (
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
      key: "replies",
      header: "Replies",
      align: "end",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {row.replies}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (row) =>
        row.isAnswered ? (
          <Badge label="Answered" variant="success" />
        ) : (
          <Badge label="Open" variant="neutral" />
        ),
    },
    {
      key: "activity",
      header: "Last activity",
      renderCell: (row) => (
        <Text type="code" size="2xs" color="secondary">
          {formatTimestamp(row.activity ?? row.updatedAt)}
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
            label={row.isAnswered ? `Reopen ${row.title}` : `Mark ${row.title} answered`}
            icon={
              <Icon icon={row.isAnswered ? ShieldX : ShieldCheck} size="sm" />
            }
            variant="ghost"
            size="sm"
            isDisabled={busyId === row.id}
            onClick={() => void toggleAnswered(row)}
          />
          <IconButton
            label={`Delete ${row.title}`}
            icon={<Icon icon={Trash2} size="sm" />}
            variant="ghost"
            size="sm"
            isDisabled={busyId === row.id}
            onClick={() => void removeDiscussion(row)}
          />
        </HStack>
      ),
    },
  ];

  return (
    <VStack gap={3} className="min-w-0">
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2} className="text-lg tracking-tight">
          Discussions
        </Heading>
        <StackItem className="w-full max-w-48">
          <Selector
            label="Filter by answered status"
            isLabelHidden
            size="sm"
            value={answeredFilter}
            options={[
              { value: "", label: "All" },
              { value: "true", label: "Answered" },
              { value: "false", label: "Open" },
            ]}
            onChange={(value) => {
              setAnsweredFilter(value);
              setPage(1);
            }}
          />
        </StackItem>
      </HStack>
      {error ? (
        <Banner
          status="error"
          title="Could not load discussions"
          description={error}
        />
      ) : null}
      <Card padding={0}>
        <Table
          data={discussions}
          columns={columns}
          idKey="id"
          density="compact"
          hasHover
          emptyState={
            <Text type="supporting" color="secondary">
              {isLoading ? "Loading discussions…" : "No discussions match this filter."}
            </Text>
          }
        />
      </Card>
      <PaginationControls
        page={page}
        pages={meta.pages}
        total={meta.total}
        unit="discussion"
        onChange={setPage}
      />
    </VStack>
  );
}

function ImagesTab() {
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

function AuditTab() {
  const [audits, setAudits] = useState<AuditEvent[]>([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      try {
        const { data, meta: nextMeta } = await listAuditEvents({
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
  }, [page]);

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
      <Heading level={2} className="text-lg tracking-tight">
        Audit log
      </Heading>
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