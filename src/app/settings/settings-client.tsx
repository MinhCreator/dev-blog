"use client";

import { useState } from "react";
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
  TextInput,
} from "@astryxdesign/core";
import { updateMe } from "@/lib/api";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text as CoreText } from "@astryxdesign/core/Text";
import { User, Shield, Lock, Bell } from "lucide-react";

export default function SettingsClient() {
  const { user, isSignedIn, logout } = useSession();

  const [drafts, setDrafts] = useState({
    name: user?.name ?? "",
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    location: user?.location ?? "",
    bio: user?.bio ?? "",
    website: user?.links?.website ?? "",
    twitter: user?.links?.twitter ?? "",
    github: user?.links?.github ?? "",
  });
  const [dirtyFields, setDirtyFields] = useState<Set<string>>(new Set());
  const [savingFields, setSavingFields] = useState<Set<string>>(new Set());

  const saveProfileField = async (field: string) => {
    const value = (drafts as Record<string, string>)[field];
    setSavingFields((prev) => {
      const next = new Set(prev);
      next.add(field);
      return next;
    });
    try {
      await updateMe({ [field]: value || null });
      setDirtyFields((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
    } catch {
      // keep field dirty so the user can retry
    } finally {
      setSavingFields((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
    }
  };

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
            <TextInput
              label="Name"
              value={drafts.name}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, name: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("name");
                  return next;
                });
              }}
            />
            {dirtyFields.has("name") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("name")}
                onClick={() => saveProfileField("name")}
              />
            )}
            <TextInput
              label="First name"
              value={drafts.firstName}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, firstName: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("firstName");
                  return next;
                });
              }}
            />
            {dirtyFields.has("firstName") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("firstName")}
                onClick={() => saveProfileField("firstName")}
              />
            )}
            <TextInput
              label="Last name"
              value={drafts.lastName}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, lastName: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("lastName");
                  return next;
                });
              }}
            />
            {dirtyFields.has("lastName") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("lastName")}
                onClick={() => saveProfileField("lastName")}
              />
            )}
            <TextInput
              label="Location"
              value={drafts.location}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, location: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("location");
                  return next;
                });
              }}
            />
            {dirtyFields.has("location") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("location")}
                onClick={() => saveProfileField("location")}
              />
            )}
            <TextInput
              label="Bio"
              value={drafts.bio}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, bio: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("bio");
                  return next;
                });
              }}
            />
            {dirtyFields.has("bio") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("bio")}
                onClick={() => saveProfileField("bio")}
              />
            )}
            <TextInput
              label="Website"
              type="url"
              value={drafts.website}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, website: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("website");
                  return next;
                });
              }}
            />
            {dirtyFields.has("website") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("website")}
                onClick={() => saveProfileField("website")}
              />
            )}
            <TextInput
              label="Twitter"
              value={drafts.twitter}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, twitter: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("twitter");
                  return next;
                });
              }}
            />
            {dirtyFields.has("twitter") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("twitter")}
                onClick={() => saveProfileField("twitter")}
              />
            )}
            <TextInput
              label="GitHub"
              value={drafts.github}
              onChange={(value) => {
                setDrafts((prev) => ({ ...prev, github: value }));
                setDirtyFields((prev) => {
                  const next = new Set(prev);
                  next.add("github");
                  return next;
                });
              }}
            />
            {dirtyFields.has("github") && (
              <Button
                label="Save"
                size="sm"
                variant="ghost"
                isDisabled={savingFields.has("github")}
                onClick={() => saveProfileField("github")}
              />
            )}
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
