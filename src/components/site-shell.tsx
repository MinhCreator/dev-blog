"use client";

import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import { SideNav } from "@astryxdesign/core/SideNav";
import { Heading } from "@astryxdesign/core/Heading";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Stack";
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
  Settings,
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
import {
  getTrendingTags,
  getTrendingTopics,
  getPopularDevelopers,
  getWeeklyHighlights,
} from "@/lib/content-api";

import { matchesHref } from "@/lib/searchParams";
import { Notifications } from "@/types/navType";
import { cn } from "@/lib/utils";
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Badge } from "@/components/ui/badge";
import { SidebarNavItem } from "@/components/ui/sidebar-nav-item";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Layout } from "@astryxdesign/core/Layout";

const notifications: Notifications[] = [];

const mainNavItems = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Tags", href: "/tags" },
  { label: "Discussions", href: "/discussions" },
];

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { resolvedMode, toggleMode } = useColorMode();
  const { isSignedIn, user, logout } = useSession();
  const { followed } = useFollow();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [fetchedTrendingTags, setFetchedTrendingTags] = useState<
    Array<{ slug: string; label: string; posts: string; delta: string }>
  >([]);
  const [fetchedTrendingTopics, setFetchedTrendingTopics] = useState<
    Array<{ slug: string; label: string; description: string; posts: string; tone: string }>
  >([]);
  const [fetchedPopularDevelopers, setFetchedPopularDevelopers] = useState<
    Array<{
      id: string;
      name: string;
      handle: string;
      bio: string | null;
      avatarUrl: string | null;
      followers: number;
      following: number;
      postCount: number;
    }>
  >([]);
  const [fetchedWeeklyHighlights, setFetchedWeeklyHighlights] = useState<
    Array<{
      type: string;
      label: string;
      title: string;
      author: string;
      slug: string;
      reactions: number;
    }>
  >([]);

  // Allow any page (e.g. /settings) to request opening the sign-in dialog.
  useEffect(() => {
    const onRequestSignIn = () => setIsAuthOpen(true);
    window.addEventListener("devblog:signin", onRequestSignIn);
    return () => window.removeEventListener("devblog:signin", onRequestSignIn);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getTrendingTags(5),
      getTrendingTopics(5),
      getPopularDevelopers(5),
      getWeeklyHighlights(3),
    ]).then(([tags, topics, developers, highlights]) => {
      if (!cancelled) {
        setFetchedTrendingTags(tags);
        setFetchedTrendingTopics(topics);
        setFetchedPopularDevelopers(developers);
        setFetchedWeeklyHighlights(highlights);
      }
    }).catch(() => {
      if (!cancelled) {
        setFetchedTrendingTags([]);
        setFetchedTrendingTopics([]);
        setFetchedPopularDevelopers([]);
        setFetchedWeeklyHighlights([]);
      }
    });
    return () => {
      cancelled = true;
    };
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

  const unreadCount = notifications.filter((n) => n.isUnread).length;
  const feedNav = (
    <>
      <NavigationMenu>
        <NavigationMenuList className="flex flex-col gap-1 p-2">
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem href="/" isActive={isRouteSelected("/")}>
                <Icon icon={Home} size="sm" className="shrink-0" />
                {!isCollapsed && "Home feed"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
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
            </NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem
                href="/?tab=trending"
                isActive={isRouteSelected("/?tab=trending")}
              >
                <Icon icon={Flame} size="sm" className="shrink-0" />
                {!isCollapsed && "Popular articles"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem
                href="/?tab=bookmarks"
                isActive={isRouteSelected("/?tab=bookmarks")}
              >
                <Icon icon={Bookmark} size="sm" className="shrink-0" />
                {!isCollapsed && "Bookmarks"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem
                href="/?tab=history"
                isActive={isRouteSelected("/?tab=history")}
              >
                <Icon icon={History} size="sm" className="shrink-0" />
                {!isCollapsed && "Reading history"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      
      <Heading
        level={3}
        className={cn(
          "px-2 pt-4 text-xs font-semibold uppercase tracking-widest text-secondary",
          isCollapsed && "hidden",
        )}
      >
        Discover
      </Heading>
      <NavigationMenu>
        <NavigationMenuList className="flex flex-col gap-1 p-2">
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem href="/explore" isActive={isRouteSelected("/explore")}>
                <Icon icon={Compass} size="sm" className="shrink-0" />
                {!isCollapsed && "Explore topics"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem
                href="/discussions"
                isActive={isRouteSelected("/discussions")}
              >
                <Icon icon={MessagesSquare} size="sm" className="shrink-0" />
                {!isCollapsed && "Discussions"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger asChild>
              <SidebarNavItem href="/tags" isActive={isRouteSelected("/tags")}>
                <Icon icon={Tag} size="sm" className="shrink-0" />
                {!isCollapsed && "All tags"}
              </SidebarNavItem>
            </NavigationMenuTrigger>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      
      {!isCollapsed && fetchedTrendingTags.length > 0 && (
        <>
          <Heading
            level={3}
            className="px-2 pt-4 text-xs font-semibold uppercase tracking-widest text-secondary"
          >
            Popular tags
          </Heading>
          <NavigationMenu>
            <NavigationMenuList className="flex flex-col gap-1 p-2">
              {fetchedTrendingTags.slice(0, 5).map((tag) => (
                <NavigationMenuItem key={tag.slug}>
                  <NavigationMenuTrigger asChild>
                    <SidebarNavItem
                      href={`/explore?tag=${tag.slug}`}
                      isActive={isRouteSelected(`/explore?tag=${tag.slug}`)}
                      className="justify-between"
                    >
                      <span className="flex items-center gap-2 shrink-0">
                        #{tag.slug}
                      </span>
                      <Text type="code" size="2xs" color="secondary">
                        {tag.posts}
                      </Text>
                    </SidebarNavItem>
                  </NavigationMenuTrigger>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </>
      )}
      {!isCollapsed && fetchedTrendingTopics.length > 0 && (
        <>
          <Heading
            level={3}
            className={cn(
              "px-2 pt-4 text-xs font-semibold uppercase tracking-widest text-secondary",
              isCollapsed && "hidden",
            )}
          >
            Trending topics
          </Heading>
          <NavigationMenu>
            <NavigationMenuList className="flex flex-col gap-1 p-2">
              {fetchedTrendingTopics.slice(0, 5).map((topic) => (
                <NavigationMenuItem key={topic.slug}>
                  <NavigationMenuTrigger asChild>
                    <SidebarNavItem
                      href={`/explore?tag=${topic.slug}`}
                      isActive={isRouteSelected(`/explore?tag=${topic.slug}`)}
                      className="justify-between"
                    >
                      <span className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-medium shrink-0 ${
                            topic.tone === "blue"
                              ? "bg-blue-100 text-blue-700"
                              : topic.tone === "teal"
                              ? "bg-teal-100 text-teal-700"
                              : topic.tone === "orange"
                              ? "bg-orange-100 text-orange-700"
                              : topic.tone === "purple"
                              ? "bg-purple-100 text-purple-700"
                              : topic.tone === "green"
                              ? "bg-green-100 text-green-700"
                              : topic.tone === "pink"
                              ? "bg-pink-100 text-pink-700"
                              : topic.tone === "yellow"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {topic.label.charAt(0).toUpperCase()}
                        </span>
                        {topic.label}
                      </span>
                      <Text type="code" size="2xs" color="secondary">
                        {topic.posts}
                      </Text>
                    </SidebarNavItem>
                  </NavigationMenuTrigger>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </>
      )}
      {!isCollapsed && fetchedPopularDevelopers.length > 0 && (
        <>
          <Heading
            level={3}
            className={cn(
              "px-2 pt-4 text-xs font-semibold uppercase tracking-widest text-secondary",
              isCollapsed && "hidden",
            )}
          >
            Popular developers
          </Heading>
          <NavigationMenu>
            <NavigationMenuList className="flex flex-col gap-1 p-2">
              {fetchedPopularDevelopers.slice(0, 5).map((dev) => (
                <NavigationMenuItem key={dev.id}>
                  <NavigationMenuTrigger asChild>
                    <SidebarNavItem
                      href={`/profile/${dev.handle}`}
                      isActive={isRouteSelected(`/profile/${dev.handle}`)}
                      className="justify-between"
                    >
                      <div className="flex items-center gap-2 shrink-0">
                        <Avatar
                          size="xsm"
                          src={dev.avatarUrl ?? undefined}
                          alt={dev.name}
                          fallbackSrc={dev.name?.charAt(0).toUpperCase() ?? "?"}
                        />
                        <span className="flex flex-col min-w-0">
                          <span className="truncate font-medium">{dev.name}</span>
                          <Text type="code" size="2xs" color="secondary">
                            @{dev.handle}
                          </Text>
                        </span>
                      </div>
                      <Text type="code" size="2xs" color="secondary">
                        {dev.followers}
                      </Text>
                    </SidebarNavItem>
                  </NavigationMenuTrigger>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </>
      )}
      {!isCollapsed && fetchedWeeklyHighlights.length > 0 && (
        <>
          <Heading
            level={3}
            className={cn(
              "px-2 pt-4 text-xs font-semibold uppercase tracking-widest text-secondary",
              isCollapsed && "hidden",
            )}
          >
            This week on Kernel
          </Heading>
          <NavigationMenu>
            <NavigationMenuList className="flex flex-col gap-1 p-2">
              {fetchedWeeklyHighlights.slice(0, 3).map((highlight, index) => (
                <NavigationMenuItem key={index}>
                  <NavigationMenuTrigger asChild>
                    <SidebarNavItem
                      href={`/post/${highlight.slug}`}
                      isActive={isRouteSelected(`/post/${highlight.slug}`)}
                      className="justify-between py-2"
                    >
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <span className="text-xs font-medium text-accent">{highlight.label}</span>
                        <Text size="sm" weight="medium" className="truncate">
                          {highlight.title}
                        </Text>
                        <HStack gap={1.5} vAlign="center">
                          <Text type="code" size="2xs" color="secondary">
                            by {highlight.author}
                          </Text>
                          <Text type="code" size="2xs" color="secondary">
                            {highlight.reactions} reactions
                          </Text>
                        </HStack>
                      </div>
                    </SidebarNavItem>
                  </NavigationMenuTrigger>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </>
      )}
    </>
  );

  const notificationsPanel = (
    <VStack gap={0} className="w-80">
      <HStack
        justify="between"
        vAlign="center"
        paddingInline={3}
        paddingBlock={2}
      >
        <Text weight="semibold" size="sm">
          Notifications
        </Text>
        <Text type="code" size="2xs" color="secondary">
          {unreadCount} new
        </Text>
      </HStack>
      <Divider />
      <VStack gap={0}>
        {notifications.map((notification) => (
          <Link
            key={notification.id}
            href={notification.href}
            className="flex gap-2.5 px-3 py-2.5 transition-colors hover:bg-tint-hover"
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
                  {notification.time} ago
                </Text>
              </HStack>
            </VStack>
          </Link>
        ))}
      </VStack>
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
            startContent={mainNavItems.map((item) => (
              <TopNavItem
                key={item.href}
                label={item.label}
                href={item.href}
                isSelected={isRouteSelected(item.href)}
              />
            ))}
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
                <IconButton
                  label="Search"
                  tooltip="Search (⌘K)"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={Search} size="sm" />}
                  onClick={() => setIsPaletteOpen(true)}
                  className="lg:hidden"
                />
                <Popover
                  label="Notifications"
                  placement="below"
                  alignment="end"
                  padding={0}
                  content={notificationsPanel}
                >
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
                        <DropdownMenuItem
                          label="Settings"
                          icon={<Icon icon={Settings} size="sm" />}
                          href="/settings"
                        />
                        <DropdownMenuItem
                          label="Sign out"
                          icon={<Icon icon={LogOut} size="sm" />}
                          onClick={logout}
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
                      content={<AuthForm onClose={() => setIsAuthOpen(false)} />}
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
