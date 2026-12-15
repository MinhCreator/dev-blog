"use client";

import { PageHeading } from "@/components/page-heading";
import { useSession } from "@/components/session";
import {
  Button,
  Divider,
  Heading,
  Text,
  VStack,
  HStack,
  StackItem,
  CheckboxInput,
} from "@astryxdesign/core";
import { updateMe } from "@/lib/api";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text as CoreText } from "@astryxdesign/core/Text";
import { User, Shield, Lock, Bell } from "lucide-react";

export default function SettingsClient() {
  const { user, isSignedIn, logout } = useSession();

  if (!isSignedIn || !user) {
    return (
      <VStack
        gap={0}
        paddingBlock={6}
        paddingInline={4}
        className="k-tab-safe mx-auto min-w-0 max-w-2xl"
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
            Sign in to manage your account
          </Heading>
          <CoreText color="secondary" className="k-pretty max-w-md">
            Settings cover your profile, security, and notification
            preferences. Sign in and everything stays in one place.
          </CoreText>
          <Button
            label="Sign in"
            size="sm"
            onClick={() => window.dispatchEvent(new Event("devblog:signin"))}
          />
        </VStack>
      </VStack>
    );
  }

  return (
    <VStack gap={0} className="k-tab-safe mx-auto min-w-0 max-w-2xl">
      <VStack paddingBlock={6} paddingInline={4} className="min-w-0">
        <PageHeading
          title="Settings"
          description="Manage your account preferences and profile settings."
          eyebrow="Account"
        />

        <Divider className="my-6" />

        {/* Profile section */}
        <VStack gap={3} className="min-w-0">
          <Heading level={2} className="text-sm uppercase tracking-widest text-secondary">
            Profile
          </Heading>
          <VStack gap={2} paddingBlock={4} paddingInline={4} className="rounded-lg border border-border bg-surface min-w-0">
            <HStack gap={3} vAlign="center" className="min-w-0">
              <StackItem className="shrink-0">
                <Icon icon={User} size="lg" className="text-secondary" />
              </StackItem>
              <VStack gap={0.5} className="min-w-0 flex-1">
                <Text weight="semibold">{user.name ?? "Unknown"}</Text>
                <CoreText type="code" size="2xs" color="secondary">
                  @{user.handle}
                </CoreText>
                <CoreText type="supporting" size="2xs" color="secondary">
                  {user.role}
                </CoreText>
              </VStack>
              <Link
                href={`/profile/${user.handle}`}
                color="accent"
                hasUnderline={false}
                className="ml-auto"
              >
                <CoreText size="2xs">View profile</CoreText>
              </Link>
            </HStack>
            {user.bio ? (
              <VStack gap={1} className="mt-3 min-w-0">
                <CoreText type="supporting" color="secondary" size="sm">
                  Bio
                </CoreText>
                <CoreText className="k-pretty">{user.bio}</CoreText>
              </VStack>
            ) : null}
            {user.location ? (
              <VStack gap={1} className="mt-3 min-w-0">
                <CoreText type="supporting" color="secondary" size="sm">
                  Location
                </CoreText>
                <CoreText className="k-pretty">{user.location}</CoreText>
              </VStack>
            ) : null}
          </VStack>
        </VStack>

        <Divider className="my-6" />

        {/* Account section */}
        <VStack gap={3} className="min-w-0">
          <Heading level={2} className="text-sm uppercase tracking-widest text-secondary">
            Account
          </Heading>
          <VStack gap={0} paddingBlock={4} paddingInline={4} className="rounded-lg border border-border bg-surface min-w-0">
            <HStack gap={3} vAlign="center" className="min-w-0">
              <StackItem className="shrink-0">
                <Icon icon={Shield} size="sm" className="text-secondary" />
              </StackItem>
              <VStack gap={0.5} className="min-w-0 flex-1">
                <Text weight="semibold">Sign out</Text>
                <CoreText type="supporting" size="2xs" color="secondary">
                  Sign out of your Kernel account
                </CoreText>
              </VStack>
              <Button
                label="Sign out"
                variant="destructive"
                size="sm"
                onClick={logout}
              />
            </HStack>
              </VStack>
            </VStack>

        <Divider className="my-6" />

        {/* Notifications section */}
        <VStack gap={3} className="min-w-0">
          <Heading level={2} className="text-sm uppercase tracking-widest text-secondary">
            Notifications
          </Heading>
          <VStack gap={0} paddingBlock={4} paddingInline={4} className="rounded-lg border border-border bg-surface min-w-0">
            <HStack gap={3} vAlign="center" className="min-w-0">
              <StackItem className="shrink-0">
                <Icon icon={Bell} size="sm" className="text-secondary" />
              </StackItem>
              <CheckboxInput
                label="Email notifications"
                description="Get notified when someone reacts to your post, comments, or follows you."
                value={user.notificationsEnabled ?? true}
                onChange={(checked) => {
                  void updateMe({ notificationsEnabled: checked }).catch(() => {});
                }}
              />
            </HStack>
          </VStack>
        </VStack>

        <VStack gap={4} paddingBlock={4} paddingInline={4} className="min-w-0">
          <Link href="/" color="secondary" hasUnderline={false}>
            <CoreText size="2xs">Back to feed</CoreText>
          </Link>
        </VStack>
      </VStack>
    </VStack>
  );
}
