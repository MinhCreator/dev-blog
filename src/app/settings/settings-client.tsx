"use client";

import { useCallback, useRef, useState } from "react";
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
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text as CoreText } from "@astryxdesign/core/Text";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { useToast } from "@astryxdesign/core/Toast";
import { updateMe, presignImage, confirmImage, type Author } from "@/lib/api";
import { Shield, Lock, Bell } from "lucide-react";

export default function SettingsClient() {
  const { user, isSignedIn, loading, logout } = useSession();

  if (loading) {
    return (
      <VStack
        gap={0}
        className="k-tab-safe mx-auto min-w-0 max-w-2xl"
        role="status"
        aria-busy="true"
        aria-label="Loading settings"
      >
        <VStack gap={4} paddingBlock={6} paddingInline={4} className="min-w-0">
          <StackItem className="h-3 w-20 rounded bg-muted" />
          <StackItem className="h-9 w-48 rounded bg-muted" />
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

  return <SettingsForm key={user.id} user={user} logout={logout} />;
}

function SettingsForm({
  user,
  logout,
}: {
  user: Author;
  logout: () => void;
}) {
  const showToast = useToast();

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
  const [saveErrors, setSaveErrors] = useState<Set<string>>(new Set());
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.avatarUrl ?? null,
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.notificationsEnabled ?? true,
  );
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const saveProfileField = async (field: string) => {
    const value = (drafts as Record<string, string>)[field];
    setSavingFields((prev) => {
      const next = new Set(prev);
      next.add(field);
      return next;
    });
    setSaveErrors((prev) => {
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
    try {
      await updateMe({ [field]: value || null });
      setDirtyFields((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
      const label = field.replace(/([A-Z])/g, " $1");
      showToast({
        body: `${label.charAt(0).toUpperCase() + label.slice(1)} saved`,
      });
    } catch {
      setSaveErrors((prev) => {
        const next = new Set(prev);
        next.add(field);
        return next;
      });
    } finally {
      setSavingFields((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
    }
  };

  const uploadAvatar = useCallback(
    async (file: File) => {
      const userId = user?.id;
      if (!userId) {
        setUploadError("Please sign in to change your avatar.");
        return;
      }
      setUploading(true);
      setUploadProgress(0);
      setUploadError(null);
      try {
        const { id: uploadId, uploadUrl, storagePath } = await presignImage({
          purpose: "AVATAR",
          contentType: file.type,
          sizeBytes: file.size,
          entityType: "PROFILE",
          entityId: userId,
        });

        const { promise, resolve, reject } = Promise.withResolvers<void>();
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;
        xhr.open("PUT", uploadUrl, true);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.onload = () => {
          xhrRef.current = null;
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress(92);
            resolve();
          } else {
            reject(
              new Error(`Upload failed (${xhr.status}): ${xhr.responseText || xhr.statusText}`),
            );
          }
        };
        xhr.onerror = () => {
          xhrRef.current = null;
          reject(new Error("Upload failed: network error"));
        };
        xhr.ontimeout = () => {
          xhrRef.current = null;
          reject(new Error("Upload failed: timed out"));
        };
        xhr.send(file);
        await promise;

        await confirmImage(uploadId);
        setUploadProgress(95);

        const imageUrl = `https://wmsos.dpdns.org/${storagePath}`;
        setUploadProgress(98);

        await updateMe({ avatarUrl: imageUrl });
        setAvatarUrl(imageUrl);
        setUploadProgress(100);
        showToast({ body: "Avatar updated" });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setUploadError(message || "Failed to update avatar.");
      } finally {
        xhrRef.current = null;
        setUploading(false);
        setUploadProgress(0);
      }
    },
    [user, showToast],
  );

  const abortUpload = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    setUploading(false);
    setUploadProgress(0);
    setUploadError(null);
  };

  const pickAvatar = () => {
    setUploadError(null);
    avatarFileInputRef.current?.click();
  };

  const initials = user.name
    ? user.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : user.handle.slice(0, 2).toUpperCase();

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
                <Avatar
                  src={avatarUrl ?? undefined}
                  name={user.name ?? initials}
                  size="lg"
                  shape="circle"
                  onClick={pickAvatar}
                />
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
            <HStack gap={2} vAlign="center" wrap="wrap" className="min-w-0">
              <Button
                label="Change avatar"
                variant="secondary"
                size="sm"
                isDisabled={uploading}
                onClick={pickAvatar}
              />
              {uploadError && (
                <Text type="code" size="2xs" className="text-error" role="alert">
                  {uploadError}
                </Text>
              )}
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
            {saveErrors.has("name") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("firstName") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("lastName") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("location") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("bio") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("website") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("twitter") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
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
            {saveErrors.has("github") && (
              <Text type="code" size="2xs" className="text-error" role="alert">
                Failed to save. Try again.
              </Text>
            )}
            <input
              ref={avatarFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadAvatar(file);
                e.target.value = "";
              }}
            />
          </VStack>
        </VStack>

        {uploading && (
          <Dialog
            isOpen={true}
            onOpenChange={() => abortUpload()}
            purpose="required"
          >
            <Layout>
              <DialogHeader title="Uploading avatar" onOpenChange={() => {}} />
              <LayoutContent padding={4} className="k-tab-safe">
                <VStack gap={3}>
                  <Text weight="semibold">Avatar</Text>
                  <ProgressBar
                    value={uploadProgress}
                    label="Upload progress"
                    hasValueLabel
                    variant="accent"
                  />
                  <Text type="code" size="2xs" color="secondary">
                    {uploadProgress}% complete
                  </Text>
                </VStack>
              </LayoutContent>
              <LayoutFooter hasDivider>
                <Button
                  label="Cancel"
                  variant="ghost"
                  size="sm"
                  onClick={abortUpload}
                />
              </LayoutFooter>
            </Layout>
          </Dialog>
        )}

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
                value={notificationsEnabled}
                onChange={(checked) => {
                  const previous = notificationsEnabled;
                  setNotificationsEnabled(checked);
                  setSavingFields((prev) => {
                    const next = new Set(prev);
                    next.add("notificationsEnabled");
                    return next;
                  });
                  void updateMe({ notificationsEnabled: checked })
                    .then(() => {
                      setSavingFields((prev) => {
                        const next = new Set(prev);
                        next.delete("notificationsEnabled");
                        return next;
                      });
                      showToast({
                        body: checked
                          ? "Email notifications enabled"
                          : "Email notifications disabled",
                      });
                    })
                    .catch(() => {
                      setNotificationsEnabled(previous);
                      setSavingFields((prev) => {
                        const next = new Set(prev);
                        next.delete("notificationsEnabled");
                        return next;
                      });
                      showToast({
                        type: "error",
                        body: "Could not update notifications",
                      });
                    });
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
