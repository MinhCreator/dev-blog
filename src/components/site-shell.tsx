"use client";

import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import { SideNav, SideNavSection } from "@astryxdesign/core/SideNav";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Text } from "@astryxdesign/core/Text";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { useToast } from "@astryxdesign/core/Toast";
import { Divider } from "@astryxdesign/core/Divider";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from "@astryxdesign/core/DropdownMenu";
import { Popover } from "@astryxdesign/core/Popover";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { CommandPalette } from "@astryxdesign/core/CommandPalette";
import { createCombinedSearchSource } from "@/lib/search";
import type { TypedSearchEntry } from "@/lib/search";
import { useHotkeys } from "@astryxdesign/core/hooks";
import {
  Bell,
  Bookmark,
  Compass,
  Flame,
  History,
  Home,
  LogOut,
  MessagesSquare,
  Moon,
  PenLine,
  Search,
  X,
  Settings,
  Shield,
  Sun,
  Tag,
  User,
  Users,
} from "lucide-react";
import { KernelMark } from "@/components/logo";
import { useColorMode } from "@/components/theme-provider";
import { useSession, useFollow } from "@/components/session";
import { AuthForm } from "@/components/auth-form";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { formatDate } from "@/lib/content";
import { matchesHref } from "@/lib/searchParams";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  deleteNotification,
} from "@/lib/api";
import { Notifications } from "@/types/navType";
import { Badge } from "@/components/ui/badge";
import { SidebarNavItem } from "@/components/ui/sidebar-nav-item";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Layout } from "@astryxdesign/core/Layout";

const POLL_INTERVAL_MS = 60_000;

export function SiteShell({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notifications[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const showToast = useToast();
  const { isSignedIn, user, logout } = useSession();

  const loadNotifications = useCallback(async () => {
    try {
      const { data, unreadCount } = await listNotifications();
      setNotifications(
        data.map((n) => ({
          id: n.id,
          actor: n.actor ?? n.title ?? "Kernel",
          action: n.action ?? "",
          target: n.detail ?? "",
          href: n.link ?? "#",
          time: formatDate(n.createdAt),
          isUnread: !n.read,
        })),
      );
      setUnreadCount(unreadCount);
    } catch {
      // Notifications are a secondary surface; fail silent so shell never crashes.
      setNotifications([]);
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    void (async () => {
      await loadNotifications();
    })();
    const interval = setInterval(loadNotifications, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isSignedIn, loadNotifications]);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { resolvedMode, toggleMode } = useColorMode();
  const { followed } = useFollow();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  // Allow any page (e.g. /settings) to request opening the sign-in dialog.
  useEffect(() => {
    const onRequestSignIn = () => setIsAuthOpen(true);
    window.addEventListener("devblog:signin", onRequestSignIn);
    return () => window.removeEventListener("devblog:signin", onRequestSignIn);
  }, []);

  const searchSource = useMemo(() => createCombinedSearchSource(), []);
  useHotkeys([
    {
      keys: "meta+k",
      onPress: () => setIsPaletteOpen(true),
      allowInInputs: true,
    },
    {
      keys: "ctrl+k",
      onPress: () => setIsPaletteOpen(true),
      allowInInputs: true,
    },
  ]);
  
  const isRouteSelected = (href: string) => matchesHref(pathname, searchParams, href);
  const collapsibleConfig = {
    isCollapsed,
    onCollapsedChange: setIsCollapsed,
    defaultIsCollapsed: false,
    hasButton: false,
  };

  const feedNav = (
    <>
      <SideNavSection title="Your feed">
      <SidebarNavItem href="/" isActive={isRouteSelected("/")}>
        <Icon icon={Home} size="sm" className="shrink-0" />
        {!isCollapsed && "Home feed"}
      </SidebarNavItem>
      <SidebarNavItem
        href="/?tab=following"
        isActive={isRouteSelected("/?tab=following")}
      >
        <Icon icon={Users} size="sm" className="shrink-0" />
        {!isCollapsed && (
          <>
            Following
            {followed.size > 0 ? (
              <Badge variant="secondary" className="ml-auto">
                {String(followed.size)}
              </Badge>
            ) : null}
          </>
        )}
      </SidebarNavItem>
      <SidebarNavItem
        href="/?tab=trending"
        isActive={isRouteSelected("/?tab=trending")}
      >
        <Icon icon={Flame} size="sm" className="shrink-0" />
        {!isCollapsed && "Popular articles"}
      </SidebarNavItem>
      <SidebarNavItem
        href="/?tab=bookmarks"
        isActive={isRouteSelected("/?tab=bookmarks")}
      >
        <Icon icon={Bookmark} size="sm" className="shrink-0" />
        {!isCollapsed && "Bookmarks"}
      </SidebarNavItem>
      <SidebarNavItem
        href="/?tab=history"
        isActive={isRouteSelected("/?tab=history")}
      >
        <Icon icon={History} size="sm" className="shrink-0" />
        {!isCollapsed && "Reading history"}
      </SidebarNavItem>
    </SideNavSection>
    <SideNavSection title="Discover">
      <SidebarNavItem href="/explore" isActive={isRouteSelected("/explore")}>
        <Icon icon={Compass} size="sm" className="shrink-0" />
        {!isCollapsed && "Explore topics"}
      </SidebarNavItem>
      <SidebarNavItem
        href="/discussions"
        isActive={isRouteSelected("/discussions")}
      >
        <Icon icon={MessagesSquare} size="sm" className="shrink-0" />
        {!isCollapsed && "Discussions"}
      </SidebarNavItem>
      <SidebarNavItem href="/tags" isActive={isRouteSelected("/tags")}>
        <Icon icon={Tag} size="sm" className="shrink-0" />
        {!isCollapsed && "All tags"}
      </SidebarNavItem>
    </SideNavSection>
    {user?.role === "ADMIN" ? (
      <SideNavSection title="Administration">
        <SidebarNavItem href="/admin" isActive={isRouteSelected("/admin")}>
          <Icon icon={Shield} size="sm" className="shrink-0" />
          {!isCollapsed && "Dashboard"}
        </SidebarNavItem>
      </SideNavSection>
    ) : null}
    </>
  );

  const markAllRead = async () => {
    await markAllNotificationsRead().catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isUnread: false })),
    );
    setUnreadCount(0);
    showToast({ body: "All notifications marked as read" });
  };

  const deleteItem = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    try {
      await deleteNotification(id);
    } catch {
      showToast({ type: "error", body: "Could not delete notification" });
      return;
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target?.isUnread) setUnreadCount((prev) => Math.max(0, prev - 1));
    showToast({ body: "Notification deleted" });
  };

  const notificationsPanel = (
    <VStack gap={0} className="w-80 max-w-[85vw]">
      <HStack
        justify="between"
        vAlign="center"
        paddingInline={3}
        paddingBlock={2}
      >
        <Text weight="semibold" size="sm">
          Notifications
        </Text>
        {unreadCount > 0 ? (
          <Button
            label="Mark all as read"
            size="sm"
            variant="ghost"
            onClick={markAllRead}
          />
        ) : null}
      </HStack>
      <Divider />
      {notifications.length === 0 ? (
        <VStack
          gap={2}
          paddingInline={3}
          paddingBlock={4}
          className="items-center text-center"
        >
          <Text type="code" size="2xs" color="secondary">
            No notifications yet
          </Text>
        </VStack>
      ) : (
        <VStack gap={0}>
          {notifications.map((notification) => (
            <HStack key={notification.id} gap={0} vAlign="center" className="min-w-0">
              <Link
                href={notification.href}
                className="flex min-w-0 flex-1 gap-2.5 px-3 py-2.5 transition-colors hover:bg-tint-hover"
                onClick={() => {
                  if (notification.isUnread) {
                    markNotificationRead(notification.id).catch(() => {});
                    setNotifications((prev) =>
                      prev.map((n) =>
                        n.id === notification.id ? { ...n, isUnread: false } : n,
                      ),
                    );
                    setUnreadCount((prev) => Math.max(0, prev - 1));
                  }
                }}
              >
                <VStack gap={0.5} className="min-w-0 flex-1 text-start">
                  <Text size="sm" className="k-pretty" maxLines={2}>
                    <span className="font-medium">{notification.actor}</span>{" "}
                    <span className="text-secondary">{notification.action}</span>{" "}
                    {notification.target ? (
                      <span className="font-medium">{notification.target}</span>
                    ) : null}
                  </Text>
                  <HStack gap={1.5} vAlign="center">
                    {notification.isUnread ? (
                      <StatusDot variant="accent" label="Unread" />
                    ) : null}
                    <Text type="code" size="2xs" color="secondary">
                      {notification.time}
                    </Text>
                  </HStack>
                </VStack>
              </Link>
              <StackItem className="shrink-0 pe-2">
                <IconButton
                  label="Delete notification"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={X} size="sm" />}
                  onClick={() => void deleteItem(notification.id)}
                />
              </StackItem>
            </HStack>
          ))}
        </VStack>
      )}
    </VStack>
  );

  return (
    <>
      <AppShell
        contentPadding={0}
        topNav={
          <TopNav
            label="Kernel"
            heading={
              <TopNavHeading
                logo={<KernelMark size={20} />}
                heading="kernel"
                headingHref="/"
              />
            }
            startContent={
              <HStack
                gap={0}
                vAlign="center"
                className="hidden min-w-0 md:flex"
              >
                <TopNavItem
                  label="Home"
                  href="/"
                  isSelected={isRouteSelected("/")}
                />
                <TopNavItem
                  label="Explore"
                  href="/explore"
                  isSelected={isRouteSelected("/explore")}
                />
              </HStack>
            }
            endContent={
              <>
                <Button
                  label="Search Kernel"
                  icon={<Icon icon={Search} size="sm" />}
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsPaletteOpen(true)}
                  className="hidden w-56 justify-start text-secondary lg:inline-flex"
                  endContent={<Kbd keys="⌘K" />}
                />
                <Popover
                  label="Notifications"
                  placement="below"
                  alignment="end"
                  padding={0}
                  content={notificationsPanel}
                >
                  <StackItem className="relative">
                    <IconButton
                      label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                      tooltip={
                        unreadCount > 0
                          ? `${unreadCount} new notifications`
                          : "Notifications"
                      }
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={Bell} size="sm" />}
                    />
                    {unreadCount > 0 ? (
                      <StackItem
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-accent"
                      />
                    ) : null}
                  </StackItem>
                </Popover>
                <IconButton
                  label={
                    resolvedMode === "dark"
                      ? "Switch to light mode"
                      : "Switch to dark mode"
                  }
                  tooltip={
                    resolvedMode === "dark"
                      ? "Switch to light mode"
                      : "Switch to dark mode"
                  }
                  variant="ghost"
                  size="sm"
                  icon={
                    <Icon
                      icon={resolvedMode === "dark" ? Sun : Moon}
                      size="sm"
                    />
                  }
                  onClick={toggleMode}
                />
                {isSignedIn ? (
                  <>
                    <StackItem className="hidden sm:block">
                      <Button
                        label="Write"
                        icon={<Icon icon={PenLine} size="sm" />}
                        variant="primary"
                        size="sm"
                        href="/write"
                      />
                    </StackItem>
                    <StackItem>
                      <DropdownMenu
                        renderTrigger={(triggerProps) => (
                          <Avatar
                            src={user?.avatarUrl ?? undefined}
                            name={user?.name ?? undefined}
                            size="sm"
                            tooltip="Account menu"
                            {...triggerProps}
                          />
                        )}
                        menuWidth={248}
                        placement="below"
                        alignment="end"
                      >
                        <DropdownMenuItem
                          label={user?.name ?? "Account"}
                          description={`@${user?.handle ?? ""} · ${user?.role ?? ""}`}
                          icon={<Icon icon={User} size="sm" />}
                          href={`/profile/${user?.handle ?? ""}`}
                        />
                        <DropdownMenuDivider />
                        <DropdownMenuItem
                          label="Your profile"
                          icon={<Icon icon={User} size="sm" />}
                          href={`/profile/${user?.handle ?? ""}`}
                        />
                        <DropdownMenuItem
                          label="Your articles"
                          icon={<Icon icon={PenLine} size="sm" />}
                          href={`/profile/${user?.handle ?? ""}#articles`}
                        />
                        <DropdownMenuItem
                          label="Bookmarks"
                          icon={<Icon icon={Bookmark} size="sm" />}
                          href="/?tab=bookmarks"
                        />
                        <DropdownMenuItem
                          label="Reading history"
                          icon={<Icon icon={History} size="sm" />}
                          href="/?tab=history"
                        />
                        <DropdownMenuDivider />
                        {user?.role === "ADMIN" ? (
                          <DropdownMenuItem
                            label="Administration"
                            icon={<Icon icon={Shield} size="sm" />}
                            href="/admin"
                          />
                        ) : null}
                        <DropdownMenuItem
                          label="Settings"
                          icon={<Icon icon={Settings} size="sm" />}
                          href="/settings"
                        />
                        <DropdownMenuItem
                          label="Sign out"
                          icon={<Icon icon={LogOut} size="sm" />}
                          onClick={() => {
                            setNotifications([]);
                            setUnreadCount(0);
                            logout();
                          }}
                        />
                      </DropdownMenu>
                    </StackItem>
                  </>
                ) : (
                  <>
                    <StackItem className="hidden sm:block">
                      <Button
                        label="Sign in"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsAuthOpen(true)}
                      />
                    </StackItem>
                    <StackItem>
                      <Button
                        label="Get started"
                        variant="primary"
                        size="sm"
                        onClick={() => setIsAuthOpen(true)}
                      />
                    </StackItem>
                  </>
                )}
                {!isSignedIn && isAuthOpen ? (
                  <Dialog
                    isOpen={isAuthOpen}
                    onOpenChange={setIsAuthOpen}
                    purpose="form"
                    width={440}
                  >
                    <Layout
                      content={
                        <AuthForm onClose={() => setIsAuthOpen(false)} />
                      }
                    />
                  </Dialog>
                ) : null}
              </>
            }
          />
        }
        sideNav={
          <SideNav
            aria-label="Kernel sections"
            collapsible={collapsibleConfig}
            footer={
              <VStack
                gap={2}
                paddingInline={3}
                paddingBlock={3}
                className={isCollapsed ? "hidden" : ""}
              >
                <Divider />
                <Text
                  type="code"
                  size="2xs"
                  color="secondary"
                  className="uppercase tracking-widest"
                >
                  Community-owned
                </Text>
                <Text type="supporting" color="secondary" className="k-pretty">
                  No growth team, no engagement tricks. Funded by the developers
                  who read it.
                </Text>
              </VStack>
            }
            footerIcons={
              <button
                type="button"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="relative flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:text-primary hover:bg-tint-hover transition-colors"
              >
                {isCollapsed ? "›" : "‹"}
              </button>
            }
          >
            {feedNav}
          </SideNav>
        }
      >
        {children}
      </AppShell>

      <MobileTabBar onOpenSearch={() => setIsPaletteOpen(true)} />

      <CommandPalette<TypedSearchEntry>
        isOpen={isPaletteOpen}
        onOpenChange={setIsPaletteOpen}
        searchSource={searchSource}
        label="Search Kernel"
        onValueChange={(value: string) => {
          setIsPaletteOpen(false);
          // Look up the entry by ID from the search source's last results
          // The search source is async, so we need to trigger a search to get the item
          // For simplicity, we'll navigate directly using the known URL patterns
          // The ID format is: post-{slug}, tag-{slug}, user-{handle}, discussion-{id}
          if (value.startsWith("post-")) {
            router.push(`/post/${value.slice(5)}`);
          } else if (value.startsWith("tag-")) {
            router.push(`/explore?tag=${value.slice(4)}`);
          } else if (value.startsWith("user-")) {
            router.push(`/profile/${value.slice(5)}`);
          } else if (value.startsWith("discussion-")) {
            router.push(`/discussions/${value.slice(11)}`);
          }
        }}
        renderItem={(item) => (
          <VStack gap={0.5}>
            <Text size="sm" weight="medium">
              {item.label}
            </Text>
            <Text type="supporting" color="secondary">
              {item.auxiliaryData?.description}
            </Text>
          </VStack>
        )}
      />
    </>
  );
}
