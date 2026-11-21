"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import {
  SideNav,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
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
import { createStaticSource } from "@astryxdesign/core/Typeahead";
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
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { posts, trendingTags } from "@/lib/content";

type SearchEntry = {
  id: string;
  label: string;
  description: string;
  href: string;
  group: string;
};

type Notification = {
  id: string;
  actor: string;
  action: string;
  target: string;
  href: string;
  time: string;
  isUnread: boolean;
};

const searchEntries: SearchEntry[] = [
  ...posts.map((post) => ({
    id: `post-${post.slug}`,
    label: post.title,
    description: `${post.readMinutes} min read · #${post.tags[0]}`,
    href: `/post/${post.slug}`,
    group: "Articles",
  })),
  {
    id: "page-explore",
    label: "Explore and search",
    description: "Find articles, people, and discussions",
    href: "/explore",
    group: "Pages",
  },
  {
    id: "page-tags",
    label: "Browse tags",
    description: "Every topic on Kernel",
    href: "/tags",
    group: "Pages",
  },
  {
    id: "page-write",
    label: "Write an article",
    description: "Open the editor",
    href: "/write",
    group: "Pages",
  },
];

const notifications: Notification[] = [
  {
    id: "n1",
    actor: "Priya Raman",
    action: "replied to your comment on",
    target: "What 300 code reviews taught me about naming",
    href: "/post/what-three-hundred-code-reviews-taught-me-about-naming",
    time: "12m",
    isUnread: true,
  },
  {
    id: "n2",
    actor: "Kernel",
    action: "your articles passed",
    target: "1,000 total reactions",
    href: "/profile/marachen",
    time: "1h",
    isUnread: true,
  },
  {
    id: "n3",
    actor: "Ada Nwosu",
    action: "started following you",
    target: "",
    href: "/profile/adanwosu",
    time: "3h",
    isUnread: true,
  },
  {
    id: "n4",
    actor: "Kenji Sato",
    action: "mentioned you in",
    target: "Is anyone actually happy with their monorepo CI times?",
    href: "/explore#discussions",
    time: "1d",
    isUnread: false,
  },
];

const mainNavItems = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Tags", href: "/tags" },
  { label: "Discussions", href: "/explore#discussions" },
];

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedMode, toggleMode } = useColorMode();
  const { isSignedIn, user, signIn, signOut } = useSession();
  const { followed } = useFollow();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const searchSource = useMemo(
    () =>
      createStaticSource(
        searchEntries.map((entry) => ({
          ...entry,
          auxiliaryData: { group: entry.group },
        })),
      ),
    [],
  );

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

  const isSelected = (href: string) => {
    // Anchored links (e.g. Discussions) never claim the page highlight.
    if (href.includes("#")) return false;
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  };

  const unreadCount = notifications.filter((n) => n.isUnread).length;

  const feedNav = (
    <>
      <SideNavSection title="Feed">
        <SideNavItem
          label="Home feed"
          icon={<Icon icon={Home} size="sm" />}
          href="/"
          
          isSelected={pathname === "/"}
        />
        <SideNavItem
          label="Following"
          icon={<Icon icon={Users} size="sm" />}
          href="/?tab=following"
          
          endContent={
            followed.size > 0 ? (
              <Badge label={String(followed.size)} variant="neutral" />
            ) : undefined
          }
        />
        <SideNavItem
          label="Popular articles"
          icon={<Icon icon={Flame} size="sm" />}
          href="/?tab=trending"
          
        />
        <SideNavItem
          label="Bookmarks"
          icon={<Icon icon={Bookmark} size="sm" />}
          href="/?tab=bookmarks"
          
        />
        <SideNavItem
          label="Reading history"
          icon={<Icon icon={History} size="sm" />}
          href="/?tab=history"
          
        />
      </SideNavSection>

      <SideNavSection title="Discover">
        <SideNavItem
          label="Explore topics"
          icon={<Icon icon={Compass} size="sm" />}
          href="/explore"
          
          isSelected={isSelected("/explore")}
        />
        <SideNavItem
          label="Discussions"
          icon={<Icon icon={MessagesSquare} size="sm" />}
          href="/explore#discussions"
          
        />
        <SideNavItem
          label="All tags"
          icon={<Icon icon={Tag} size="sm" />}
          href="/tags"
          
          isSelected={isSelected("/tags")}
        />
      </SideNavSection>

      <SideNavSection title="Popular tags">
        {trendingTags.slice(0, 5).map((tag) => (
          <SideNavItem
            key={tag.slug}
            label={`#${tag.slug}`}
            href={`/explore?tag=${tag.slug}`}
            
            endContent={
              <Text type="code" size="2xs" color="secondary">
                {tag.posts}
              </Text>
            }
          />
        ))}
      </SideNavSection>
    </>
  );

  const notificationsPanel = (
    <VStack gap={0} className="w-80">
      <HStack justify="between" vAlign="center" paddingInline={3} paddingBlock={2}>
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
                
                isSelected={isSelected(item.href)}
              />
            ))}
            endContent={
              <>
                <Button
                  label="Search articles, tags, people"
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
                    <Icon icon={resolvedMode === "dark" ? Sun : Moon} size="sm" />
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
                            name={user.name}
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
                          label={user.name}
                          description={`@${user.handle} · ${user.role}`}
                          icon={<Icon icon={User} size="sm" />}
                          href={`/profile/${user.handle}`}
                        />
                        <DropdownMenuDivider />
                        <DropdownMenuItem
                          label="Your profile"
                          icon={<Icon icon={User} size="sm" />}
                          href={`/profile/${user.handle}`}
                        />
                        <DropdownMenuItem
                          label="Your articles"
                          icon={<Icon icon={PenLine} size="sm" />}
                          href={`/profile/${user.handle}#articles`}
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
                          href="/write"
                        />
                        <DropdownMenuItem
                          label="Sign out"
                          icon={<Icon icon={LogOut} size="sm" />}
                          onClick={signOut}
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
                        onClick={signIn}
                      />
                    </StackItem>
                    <StackItem>
                      <Button
                        label="Get started"
                        variant="primary"
                        size="sm"
                        onClick={signIn}
                      />
                    </StackItem>
                  </>
                )}
              </>
            }
          />
        }
        sideNav={
          <SideNav
            aria-label="Kernel sections"
            collapsible={{ defaultIsCollapsed: false }}
            footer={
              <VStack gap={2} paddingInline={3} paddingBlock={3}>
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
          >
            {feedNav}
          </SideNav>
        }
      >
        {children}
      </AppShell>

      <MobileTabBar onOpenSearch={() => setIsPaletteOpen(true)} />

      <CommandPalette<SearchEntry>
        isOpen={isPaletteOpen}
        onOpenChange={setIsPaletteOpen}
        searchSource={searchSource}
        label="Search Kernel"
        onValueChange={(value) => {
          const entry = searchEntries.find((item) => item.id === value);
          setIsPaletteOpen(false);
          if (entry) router.push(entry.href);
        }}
        renderItem={(item) => (
          <VStack gap={0.5}>
            <Text size="sm" weight="medium">
              {item.label}
            </Text>
            <Text type="supporting" color="secondary">
              {item.description}
            </Text>
          </VStack>
        )}
      />
    </>
  );
}
