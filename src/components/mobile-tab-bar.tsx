"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, PenLine, Search, User } from "lucide-react";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useSession } from "@/components/session";

type MobileTabBarProps = {
  onOpenSearch: () => void;
};

export function MobileTabBar({ onOpenSearch }: MobileTabBarProps) {
  const pathname = usePathname();
  const { isSignedIn, user, signIn } = useSession();

  if (pathname.startsWith("/write")) {
    return null;
  }

  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label="Primary, mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <HStack gap={0} vAlign="stretch" className="mx-auto max-w-lg">
        <TabLink
          href="/"
          label="Home"
          icon={<Home className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />}
          isCurrent={isCurrent("/")}
        />
        <TabLink
          href="/explore"
          label="Explore"
          icon={<Compass className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />}
          isCurrent={isCurrent("/explore")}
        />
        <TabButton
          label="Search"
          icon={<Search className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />}
          onClick={onOpenSearch}
        />
        <TabLink
          href="/write"
          label="Write"
          icon={<PenLine className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />}
          isCurrent={isCurrent("/write")}
        />
        {isSignedIn && user ? (
          <TabLink
            href={`/profile/${user.handle}`}
            label="Profile"
            icon={<User className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />}
            isCurrent={isCurrent(`/profile/${user.handle}`)}
          />
        ) : (
          <TabButton
            label="Sign in"
            icon={<User className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />}
            onClick={signIn}
          />
        )}
      </HStack>
    </nav>
  );
}

type TabProps = {
  label: string;
  icon: React.ReactNode;
  isCurrent?: boolean;
  onClick?: () => void;
};

function TabLink({
  href,
  label,
  icon,
  isCurrent,
  onClick,
}: TabProps & { href: string }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={label}
      aria-current={isCurrent ? "page" : undefined}
      className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-[current=page]:text-accent"
    >
      {icon}
      <Text size="2xs" maxLines={1}>
        {label}
      </Text>
    </Link>
  );
}

function TabButton({ label, icon, onClick }: TabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      {icon}
      <Text size="2xs" maxLines={1}>
        {label}
      </Text>
    </button>
  );
}
