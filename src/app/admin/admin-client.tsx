"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { useSession } from "@/components/session";
import {
  Button,
  Card,
  Heading,
  Icon,
  StackItem,
  Text,
  VStack,
} from "@astryxdesign/core";
import { Banner } from "@astryxdesign/core/Banner";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import {
  Images,
  LayoutDashboard,
  Lock,
  MessagesSquare,
  RefreshCw,
  Shield,
  Tags,
  Users,
} from "lucide-react";
import { getAdminStats, type AdminStats } from "@/lib/api";
import { AuditTab } from "./tabs/audit-tab";
import { DiscussionsTab } from "./tabs/discussions-tab";
import { ImagesTab } from "./tabs/images-tab";
import { OverviewTab, type OverviewTile } from "./tabs/overview-tab";
import { PostsTab } from "./tabs/posts-tab";
import { TagsTab } from "./tabs/tags-tab";
import { UsersTab } from "./tabs/users-tab";

type TabValue =
  | "overview"
  | "users"
  | "posts"
  | "discussions"
  | "tags"
  | "images"
  | "audit";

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

  const tiles = useMemo<OverviewTile[]>(() => {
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
            <Tab value="tags" label="Tags" icon={<Icon icon={Tags} size="sm" />} />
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
        {activeTab === "tags" ? <TagsTab /> : null}
        {activeTab === "images" ? <ImagesTab /> : null}
        {activeTab === "audit" ? <AuditTab /> : null}
      </VStack>
    </VStack>
  );
}