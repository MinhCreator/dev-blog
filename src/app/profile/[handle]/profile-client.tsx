"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Section } from "@astryxdesign/core/Section";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Bookmark,
  Calendar,
  Globe,
  MapPin,
  PenLine,
  Sparkles,
} from "lucide-react";
import { siGithub, siX } from "simple-icons";
import { PostCard } from "@/components/post-card";
import { Eyebrow } from "@/components/eyebrow";
import { useFollow, useSession } from "@/components/session";
import {
  confirmImage,
  listPosts,
  presignImage,
  type Author,
  type Post,
  updateMe,
} from "@/lib/api";
import { formatCompactNumber } from "@/lib/format";

function buildContributionWeeks(posts: Post[]): { week: string; count: number }[] {
  const day = 24 * 60 * 60 * 1000;
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 12 }, (_, index) => {
    const start = new Date(startOfWeek.getTime() - (11 - index) * 7 * day);
    const end = new Date(start.getTime() + 7 * day);
    const count = posts.filter((post) => {
      if (!post.publishedAt) return false;
      const published = new Date(post.publishedAt);
      return published >= start && published < end;
    }).length;
    return {
      week: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      }).format(start),
      count,
    };
  });
}

function weekBarClass(count: number, max: number): string {
  if (count === 0) return "bg-muted h-1.5";
  const ratio = count / Math.max(1, max);
  if (ratio > 0.75) return "bg-accent h-12";
  if (ratio > 0.5) return "bg-accent h-9";
  if (ratio > 0.3) return "bg-accent/75 h-7";
  if (ratio > 0.15) return "bg-accent/50 h-5";
  return "bg-accent/35 h-3.5";
}

function formatJoinedMonth(iso?: string | null): string | null {
  if (!iso) return null;
  // Accept both date-only strings ("2026-11-27") and full ISO timestamps.
  const date = new Date(
    iso.length <= 10 ? `${iso}T12:00:00Z` : iso,
  );
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
}

type ProfileTab = "articles" | "bookmarks" | "about";

export default function ProfileClient({ author }: { author: Author }) {
  const { followed, toggleFollow } = useFollow();
  const { user, isSignedIn, bookmarks } = useSession();
  const [tab, setTab] = useState<ProfileTab>("articles");
  const isFollowed = followed.has(author.handle);
  const isOwnProfile = isSignedIn && user?.handle === author.handle;

  const [authorPosts, setAuthorPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [profile, setProfile] = useState<Author>(author);
  const joinedLabel = formatJoinedMonth(profile.joined ?? author.joined);
  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const showToast = useToast();
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  // async function uploadImage(kind: "avatar" | "cover", file: File) {
  //   if (!isSignedIn) {
  //     window.dispatchEvent(new Event("devblog:signin")); // mở dialog đăng nhập
  //     return;
  //   }
  //   setUploading(kind);
  //   setUploadProgress(0);
  //   setUploadError(null);
  //   try {
  //     const purpose = kind === "avatar" ? "AVATAR" : "POST_COVER";
  //     const { id: uploadId, uploadUrl } = await presignImage({
  //       purpose,
  //       contentType: file.type,
  //       sizeBytes: file.size,
  //       entityType: "PROFILE",
  //       entityId: author.id,
  //     });
  //     setUploadProgress(10); // presigned URL obtained

  //     // 2. PUT the bytes directly to R2 (exact Content-Type from the presign).
  //     // Use XMLHttpRequest so we can report real upload progress; fetch has no
  //     // onProgress and, crucially, does not throw on non-2xx responses, which
  //     // previously left the FileUpload row stuck at PENDING.
  //     await new Promise<void>((resolve, reject) => {
  //       const xhr = new XMLHttpRequest();
  //       xhrRef.current = xhr;
  //       xhr.open("PUT", uploadUrl, true);
  //       xhr.setRequestHeader("Content-Type", file.type);
  //       let lastPercent = 0;
  //       xhr.upload.onprogress = (e) => {
  //         if (!e.lengthComputable) return;
  //         const percent = 10 + Math.round((e.loaded / e.total) * 80); // 10% → 90%
  //         if (percent !== lastPercent) {
  //           lastPercent = percent;
  //           setUploadProgress(percent);
  //         }
  //       };
  //       xhr.onload = () => {
  //         xhrRef.current = null;
  //         if (xhr.status >= 200 && xhr.status < 300) {
  //           setUploadProgress(92); // bytes landed in R2
  //           resolve();
  //         } else {
  //           reject(
  //             new Error(
  //               `Upload to storage failed (${xhr.status}): ${xhr.responseText || xhr.statusText}`,
  //             ),
  //           );
  //         }
  //       };
  //       xhr.onerror = () => {
  //         xhrRef.current = null;
  //         reject(new Error("Upload to storage failed: network error"));
  //       };
  //       xhr.ontimeout = () => {
  //         xhrRef.current = null;
  //         reject(new Error("Upload to storage failed: timed out"));
  //       };
  //       xhr.send(file);
  //     });

  //     // 3. Confirm the upload so it is marked COMPLETED.
  //     await confirmImage(uploadId);
  //     setUploadProgress(95);

  //     // 4. Resolve the signed content URL.
  //     const imageUrl = await getImageContentUrl(uploadId);
  //     setUploadProgress(98);

  //     // 5. Persist the URL on the user record (self-service /users/me).
  //     const field = kind === "avatar" ? "avatarUrl" : "coverUrl";
  //     const updated = await updateMe({ [field]: imageUrl });
  //     setProfile((prev) => ({ ...prev, [field]: updated[field] }));
  //     setUploadProgress(100);
  //   } catch (err) {
  //     const message = err instanceof Error ? err.message : String(err);
  //     setUploadError(
  //       message.includes("401") || message.includes("unauthorized")
  //         ? "Please sign in to change your avatar."
  //         : message || `Failed to update ${kind}.`,
  //     );
  //   } finally {
  //     xhrRef.current = null;
  //     setUploading(null);
  //     setUploadProgress(0);
  //   }
  // }

  async function uploadImage(kind: "avatar" | "cover", file: File) {
    setUploading(kind);
    setUploadProgress(0);
    setUploadError(null);
    try {
      // console.log("[DEBUG] 1. presignImage start");
      const purpose = kind === "avatar" ? "AVATAR" : "POST_COVER";
      const { id: uploadId, uploadUrl, storagePath } = await presignImage({
        purpose,
        contentType: file.type,
        sizeBytes: file.size,
        entityType: "PROFILE",
        entityId: author.id,
      });
      // console.log("[DEBUG] 1. presign done:", { uploadId });

      // console.log("[DEBUG] 2. PUT bytes to R2 start");
      await new Promise<void>((resolve, reject) => {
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
            reject(new Error(`Upload to storage failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => {
          xhrRef.current = null;
          reject(new Error("Upload to storage failed: network error"));
        };
        xhr.send(file);
      });
      // console.log("[DEBUG] 2. PUT to R2 done");

      // console.log("[DEBUG] 3. confirmImage start");
      await confirmImage(uploadId);
      // console.log("[DEBUG] 3. confirm done");
      setUploadProgress(95);

      // console.log("[DEBUG] 4. getImageContentUrl start");
      // const imageUrl = await getImageContentUrl(uploadId);
      // const imageUrl = `https://wmsos.dpdns.org/${storagePath}`;
      // console.log("[DEBUG] 4. getImageContentUrl done:", imageUrl);
      // setUploadProgress(98);

      // console.log("[DEBUG] 5. updateMe start");
      const field = kind === "avatar" ? "avatarUrl" : "coverUrl";
      // const updated = await updateMe({ [field]: imageUrl });
      const updated = await updateMe({ [field]: storagePath });
      // console.log("[DEBUG] 5. updateMe done:", updated);
      setProfile((prev) => ({ ...prev, [field]: updated[field] }));
      setUploadProgress(100);
      showToast({ body: `${kind === "avatar" ? "Avatar" : "Cover photo"} updated` });
    } catch (err) {
      // console.error("[DEBUG] ERROR:", err);
      const message = err instanceof Error ? err.message : String(err);
      setUploadError(
        `${kind === "avatar" ? "Avatar" : "Cover"}: ${message || `Failed to update ${kind}.`}`,
      );
    } finally {
      xhrRef.current = null;
      setUploading(null);
      setUploadProgress(0);
    }
  }

  function abortUpload() {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    setUploading(null);
    setUploadProgress(0);
    setUploadError(null);
  }

  function pickFile(kind: "avatar" | "cover") {
    setUploadError(null);
    if (kind === "cover") {
      coverFileInputRef.current?.click();
    } else {
      avatarFileInputRef.current?.click();
    }
  }

  useEffect(() => {
    let cancelled = false;
    listPosts({ author: author.id, page: 1, limit: 50 })
      .then(({ data }) => {
        if (!cancelled) {
          setAuthorPosts(data);
          setPostsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthorPosts([]);
          setPostsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [author.id]);

  const totalReactions = authorPosts.reduce(
    (sum, post) => sum + (post.reactions ?? 0),
    0,
  );

  const contributionWeeks = useMemo(
    () => buildContributionWeeks(authorPosts),
    [authorPosts],
  );
  const maxWeeklyArticles = Math.max(
    1,
    ...contributionWeeks.map((week) => week.count),
  );

  const stats = [
    { label: "Articles", value: String(authorPosts.length) },
    { label: "Followers", value: formatCompactNumber(author.followers) },
    { label: "Following", value: String(author.following) },
    { label: "Reactions", value: formatCompactNumber(totalReactions) },
  ];

  return (
    <VStack gap={0} className="k-tab-safe min-w-0">
      {uploading !== null && (
        <Dialog
          isOpen={uploading !== null}
          onOpenChange={(open) => {
            if (!open) abortUpload();
          }}
          purpose="required"
        >
          <Layout
            header={
              <DialogHeader title="Uploading image" onOpenChange={() => {}} />
            }
            content={
              <LayoutContent padding={4} className="k-tab-safe">
                <VStack gap={3}>
                  <Text weight="semibold">
                    {uploading === "avatar" ? "Avatar" : "Cover photo"}
                  </Text>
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
            }
            footer={
              <LayoutFooter hasDivider>
                <Button
                  label="Cancel"
                  variant="ghost"
                  size="sm"
                  onClick={abortUpload}
                />
              </LayoutFooter>
            }
          />
        </Dialog>
      )}
      {/* Cover band */}
      <StackItem className="k-grid relative h-32 w-full shrink-0 overflow-hidden border-b border-border bg-accent-muted md:h-40">
        {profile.coverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.coverUrl ?? undefined}
              alt={`Cover photo for ${profile.name ?? profile.handle}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </>
        )}
        {!profile.coverUrl ? (
          <HStack
            gap={2}
            vAlign="center"
            className="absolute inset-x-0 top-0 p-4"
          >
            <Text
              type="code"
              size="2xs"
              color="secondary"
              className="uppercase tracking-widest"
            >
              Kernel member / @{profile.handle}
            </Text>
          </HStack>
        ) : null}
        {isOwnProfile && (
          <Button
            label="Change cover"
            variant="secondary"
            size="sm"
            isDisabled={uploading === "cover"}
            onClick={() => pickFile("cover")}
            className="absolute right-3 top-3"
          />
        )}
        <input
          ref={coverFileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadImage("cover", file);
            e.target.value = "";
          }}
        />
      </StackItem>
      {uploadError && (
        <Text type="code" size="2xs" className="text-error mt-1" role="alert">
          {uploadError}
        </Text>
      )}

      <Section variant="transparent" paddingBlock={4} paddingInline={4}>
        <VStack gap={5} className="min-w-0">
          <VStack gap={4} className="min-w-0">
            <HStack gap={4} vAlign="start" wrap="wrap" className="min-w-0">
              <StackItem className="relative -mt-16 rounded-full border-4 border-body bg-surface">
                <Avatar
                  src={profile.avatarUrl ?? undefined}
                  name={profile.name ?? undefined}
                  size="xl"
                  tooltip={false}
                />
                
                {isOwnProfile && isSignedIn && (
                  <Button
                    label="Change avatar"
                    variant="secondary"
                    size="sm"
                    isDisabled={uploading === "avatar"}
                    onClick={() => pickFile("avatar")}
                    className="absolute -bottom-2 left-1/2 -translate-x-1/2"
                  />
                )}
                <input
                  ref={avatarFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadImage("avatar", file);
                    e.target.value = "";
                  }}
                />
              </StackItem>
              <VStack gap={1.5} className="min-w-0 flex-1 pt-1">
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={1} className="text-2xl tracking-tight">
                    {author.name}
                  </Heading>
                  <Badge label={`@${author.handle}`} variant="neutral" />
                  {author.followers > 0 ? (
                    <Text type="code" size="2xs" color="secondary">
                      {formatCompactNumber(author.followers)} followers
                    </Text>
                  ) : null}
                </HStack>
                <Text
                  type="supporting"
                  color="secondary"
                  className="uppercase tracking-wide"
                >
                  {author.role}
                </Text>
                <HStack gap={3} vAlign="center" wrap="wrap">
                  {author.location ? (
                    <HStack gap={1} vAlign="center">
                      <Icon
                        icon={MapPin}
                        size="xsm"
                        className="text-secondary"
                      />
                      <Text type="code" size="2xs" color="secondary">
                        {author.location}
                      </Text>
                    </HStack>
                  ) : null}
                  {joinedLabel ? (
                    <HStack gap={1} vAlign="center">
                      <Icon
                        icon={Calendar}
                        size="xsm"
                        className="text-secondary"
                      />
                      <Text type="code" size="2xs" color="secondary">
                        Joined {joinedLabel}
                      </Text>
                    </HStack>
                  ) : null}
                </HStack>
              </VStack>
              {isSignedIn && !isOwnProfile && (
                <HStack gap={2} vAlign="center" className="pt-2">
                  <Button
                    label={isFollowed ? "Following" : "Follow"}
                    variant={isFollowed ? "ghost" : "primary"}
                    size="sm"
                    onClick={() => toggleFollow(author.handle)}
                  />
                </HStack>
              )}
            </HStack>

            <Text color="secondary" maxLines={3} className="k-pretty max-w-2xl">
              {author.bio}
            </Text>

            <HStack gap={2} vAlign="center" wrap="wrap">
              {author.links?.github ? (
                <Tooltip content={`github.com/${author.links.github}`}>
                  <Link
                    href={`https://github.com/${author.links.github}`}
                    color="secondary"
                    hasUnderline={false}
                  >
                    <HStack gap={1.5} vAlign="center">
                      <GithubMark />
                      <Text type="code" size="2xs">
                        {author.links.github}
                      </Text>
                    </HStack>
                  </Link>
                </Tooltip>
              ) : null}
              {author.links?.website ? (
                <Tooltip content={author.links.website}>
                  <Link
                    href={`https://${author.links.website}`}
                    color="secondary"
                    hasUnderline={false}
                  >
                    <HStack gap={1.5} vAlign="center">
                      <Icon icon={Globe} size="xsm" />
                      <Text type="code" size="2xs">
                        {author.links.website}
                      </Text>
                    </HStack>
                  </Link>
                </Tooltip>
              ) : null}
              {author.links?.twitter ? (
                <Tooltip content={`x.com/${author.links.twitter}`}>
                  <Link
                    href={`https://x.com/${author.links.twitter}`}
                    color="secondary"
                    hasUnderline={false}
                  >
                    <HStack gap={1.5} vAlign="center">
                      <XMark />
                      <Text type="code" size="2xs">
                        @{author.links.twitter}
                      </Text>
                    </HStack>
                  </Link>
                </Tooltip>
              ) : null}
            </HStack>
          </VStack>

          {/* Stats */}
          <Grid columns={{ minWidth: 130, max: 4 }} gap={2} className="min-w-0">
            {stats.map((stat) => (
              <VStack
                key={stat.label}
                gap={0.5}
                paddingInline={4}
                paddingBlock={3}
                className="min-w-0 rounded-lg border border-border bg-surface"
              >
                <Text
                  type="code"
                  size="lg"
                  weight="semibold"
                  className="tabular-nums"
                >
                  {stat.value}
                </Text>
                <Text
                  type="code"
                  size="2xs"
                  color="secondary"
                  className="uppercase tracking-widest"
                >
                  {stat.label}
                </Text>
              </VStack>
            ))}
          </Grid>

          {/* Contribution activity */}
          <VStack
            gap={3}
            paddingInline={4}
            paddingBlock={4}
            className="rounded-lg border border-border bg-surface"
          >
            <HStack justify="between" vAlign="center" wrap="wrap">
              <VStack gap={0.5}>
                <Text weight="semibold" size="sm">
                  Publishing activity
                </Text>
                <Text type="supporting" color="secondary">
                  Articles published over the last 12 weeks.
                </Text>
              </VStack>
              <Badge
                label={`${authorPosts.length} ${authorPosts.length === 1 ? "article" : "articles"}`}
                variant="info"
              />
            </HStack>
            <HStack gap={1.5} vAlign="end" className="min-w-0">
              {contributionWeeks.map((week) => (
                <VStack
                  key={week.week}
                  gap={1}
                  className="min-w-0 flex-1 items-center"
                >
                  <VStack
                    className={`w-full max-w-8 rounded-sm ${weekBarClass(week.count, maxWeeklyArticles)}`}
                  />
                  <Text
                    type="code"
                    size="2xs"
                    color="secondary"
                    maxLines={1}
                    className="hidden sm:block"
                  >
                    {week.week}
                  </Text>
                </VStack>
              ))}
            </HStack>
          </VStack>

          <Divider />

          {/* Tabs */}
          <TabList
            value={tab}
            onChange={(value) => setTab(value as ProfileTab)}
            size="sm"
            hasDivider
            aria-label="Profile sections"
          >
            <Tab value="articles" label={`Articles (${authorPosts.length})`} />
            {isOwnProfile ? <Tab value="bookmarks" label="Bookmarks" /> : null}
            <Tab value="about" label="About" />
          </TabList>

          {tab === "articles" ? (
            postsLoading ? (
              <VStack
                gap={0}
                role="status"
                aria-busy="true"
                aria-label="Loading articles"
              >
                {[0, 1].map((row) => (
                  <VStack
                    key={row}
                    gap={2}
                    className="border-b border-border py-5 first:pt-0 last:border-b-0"
                  >
                    <HStack gap={2} vAlign="center">
                      <StackItem className="h-6 w-6 rounded-full bg-muted" />
                      <StackItem className="h-3 w-40 rounded bg-muted" />
                    </HStack>
                    <StackItem className="h-5 w-2/3 rounded bg-muted" />
                    <StackItem className="h-4 w-full rounded bg-muted" />
                  </VStack>
                ))}
              </VStack>
            ) : authorPosts.length > 0 ? (
              <VStack gap={0}>
                {authorPosts.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </VStack>
            ) : (
              <EmptyState
                icon={
                  <PenLine
                    className="h-8 w-8 text-secondary"
                    strokeWidth={1.5}
                  />
                }
                title={`@${author.handle} has not published yet`}
                description="Their first article will show up here, and on the community feed."
                actions={
                  <Button
                    label="Read the latest on Kernel"
                    variant="secondary"
                    href="/"
                  />
                }
              />
            )
          ) : tab === "bookmarks" && isOwnProfile ? (
            bookmarks.length > 0 ? (
              <VStack gap={0}>
                {bookmarks.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </VStack>
            ) : (
              <EmptyState
                icon={
                  <Bookmark
                    className="h-8 w-8 text-secondary"
                    strokeWidth={1.5}
                  />
                }
                title="No bookmarks yet"
                description="Tap the bookmark icon on any article to save it here."
                actions={
                  <Button
                    label="Explore articles"
                    variant="secondary"
                    href="/explore"
                  />
                }
              />
            )
          ) : (
            <VStack gap={4} className="min-w-0">
              <VStack gap={2}>
                <Eyebrow>{`About ${(author.name ?? "").split(" ")[0]}`}</Eyebrow>
                <Text className="k-pretty">{author.bio}</Text>
              </VStack>
              <VStack gap={2}>
                <Eyebrow>Writes about</Eyebrow>
                <HStack gap={1.5} vAlign="center" wrap="wrap">
                  {[...new Set(authorPosts.flatMap((post) => post.tags))].map(
                    (tag) => (
                      <Link
                        key={tag}
                        href={`/explore?tag=${tag}`}
                        color="secondary"
                        hasUnderline={false}
                        className="rounded-full bg-muted px-2.5 py-1 text-xs transition-colors hover:bg-accent-muted hover:text-accent"
                      >
                        #{tag}
                      </Link>
                    ),
                  )}
                </HStack>
              </VStack>
              <HStack gap={2} vAlign="center" className="pt-1">
                <Icon icon={Sparkles} size="xsm" className="text-accent" />
                <Text type="supporting" color="secondary">
                  Member since {joinedLabel ?? "the beginning"} ·{" "}
                  {author.followers > 0
                    ? `${formatCompactNumber(author.followers)} followers`
                    : "New member"}
                </Text>
              </HStack>
            </VStack>
          )}
        </VStack>
      </Section>
    </VStack>
  );
}

function GithubMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 fill-current">
      <path d={siGithub.path} />
    </svg>
  );
}

function XMark() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 fill-current">
      <path d={siX.path} />
    </svg>
  );
}
