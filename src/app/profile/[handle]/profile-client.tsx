"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Section } from "@astryxdesign/core/Section";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import {
  Calendar,
  Globe,
  Lock,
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
  getImageContentUrl,
  listPosts,
  presignImage,
  type Author,
  type Post,
  updateMe,
} from "@/lib/api";
import { formatCompactNumber } from "@/lib/format";

const contributionWeeks = [
  { week: "Sep 1", count: 3 },
  { week: "Sep 8", count: 5 },
  { week: "Sep 15", count: 2 },
  { week: "Sep 22", count: 8 },
  { week: "Sep 29", count: 6 },
  { week: "Oct 6", count: 4 },
  { week: "Oct 13", count: 9 },
  { week: "Oct 20", count: 7 },
  { week: "Oct 27", count: 5 },
  { week: "Nov 3", count: 10 },
  { week: "Nov 10", count: 8 },
  { week: "Nov 17", count: 12 },
];

function weekBarClass(count: number): string {
  if (count >= 10) return "bg-accent h-12";
  if (count >= 8) return "bg-accent h-9";
  if (count >= 6) return "bg-accent/75 h-7";
  if (count >= 4) return "bg-accent/50 h-5";
  if (count >= 2) return "bg-accent/30 h-3";
  return "bg-accent/20 h-1.5";
}

type ProfileTab = "articles" | "bookmarks" | "about";

export default function ProfileClient({ author }: { author: Author }) {
  const { followed, toggleFollow } = useFollow();
  const { user, isSignedIn } = useSession();
  const [tab, setTab] = useState<ProfileTab>("articles");
  const isFollowed = followed.has(author.handle);
  const isOwnProfile = isSignedIn && user?.handle === author.handle;

  const [authorPosts, setAuthorPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [profile, setProfile] = useState<Author>(author);
  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const avatarFileInputRef = useRef<HTMLInputElement>(null);

  async function uploadImage(kind: "avatar" | "cover", file: File) {
    setUploading(kind);
    setUploadError(null);
    try {
      const purpose = kind === "avatar" ? "AVATAR" : "POST_COVER";
      const { id: uploadId, uploadUrl } = await presignImage({
        purpose,
        contentType: file.type,
        sizeBytes: file.size,
        entityType: "PROFILE",
        entityId: author.id,
      });

      // 2. PUT the bytes directly to R2 (exact Content-Type from the presign).
      await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      // 3. Confirm the upload so it is marked COMPLETED.
      await confirmImage(uploadId);

      // 4. Resolve the signed content URL.
      const imageUrl = await getImageContentUrl(uploadId);

      // 5. Persist the URL on the user record (self-service /users/me).
      const field = kind === "avatar" ? "avatarUrl" : "coverUrl";
      const updated = await updateMe({ [field]: imageUrl });
      setProfile((prev) => ({ ...prev, [field]: updated[field] }));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setUploadError(message || `Failed to update ${kind}.`);
    } finally {
      setUploading(null);
    }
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
      .then(({ data, meta }) => {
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

  const stats = [
    { label: "Articles", value: String(authorPosts.length) },
    { label: "Followers", value: formatCompactNumber(author.followers) },
    { label: "Following", value: String(author.following) },
    { label: "Reactions", value: formatCompactNumber(totalReactions) },
  ];

  return (
    <VStack gap={0} className="k-tab-safe min-w-0">
      {/* Cover band */}
      <StackItem className="relative h-32 w-full shrink-0 bg-accent-muted md:h-40 overflow-hidden">
        {profile.coverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.coverUrl}
              alt={`Cover photo for ${profile.name ?? profile.handle}`}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </>
        )}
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
        <Text type="code" size="2xs" color="secondary" className="mt-1">
          {uploading === "avatar" ? "Avatar: " : "Cover: "}{uploadError}
        </Text>
      )}

      <Section variant="transparent" paddingBlock={4} paddingInline={4}>
        <VStack gap={5} className="min-w-0">
          <VStack gap={4} className="min-w-0">
            <HStack
              gap={4}
              vAlign="start"
              wrap="wrap"
              className="min-w-0 -mt-14 md:-mt-16"
            >
              <StackItem className="relative rounded-full border-4 border-body bg-surface">
                <Avatar
                  src={profile.avatarUrl ?? undefined}
                  name={profile.name ?? undefined}
                  size="xl"
                  tooltip={false}
                />
                {isOwnProfile && (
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
              <VStack gap={1} className="min-w-0 flex-1 pt-3">
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={1} className="text-2xl tracking-tight">
                    {author.name}
                  </Heading>
                  <Badge label={`@${author.handle}`} variant="neutral" />
                  {isFollowed ? null : (
                    <Text type="code" size="2xs" color="secondary">
                      {formatCompactNumber(author.followers)} followers
                    </Text>
                  )}
                </HStack>
                <Text type="supporting" color="secondary">
                  {author.role}
                </Text>
                <HStack gap={3} vAlign="center" wrap="wrap">
                  <HStack gap={1} vAlign="center">
                    <Icon icon={MapPin} size="xsm" className="text-secondary" />
                    <Text type="code" size="2xs" color="secondary">
                      {author.location}
                    </Text>
                  </HStack>
                  <HStack gap={1} vAlign="center">
                    <Icon icon={Calendar} size="xsm" className="text-secondary" />
                    <Text type="code" size="2xs" color="secondary">
                      Joined {author.joined}
                    </Text>
                  </HStack>
                </HStack>
              </VStack>
              <HStack gap={2} vAlign="center" className="pt-3">
                <Button
                  label={isFollowed ? "Following" : "Follow"}
                  variant={isFollowed ? "ghost" : "primary"}
                  size="sm"
                  onClick={() => toggleFollow(author.handle)}
                />
              </HStack>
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
          <HStack gap={0} vAlign="stretch" wrap="wrap" className="min-w-0">
            {stats.map((stat, index) => (
              <VStack
                key={stat.label}
                gap={0.5}
                paddingInline={4}
                paddingBlock={3}
                className={`min-w-24 flex-1 rounded-lg border border-border bg-surface ${
                  index > 0 ? "ms-2" : ""
                }`}
              >
                <Text type="code" size="lg" weight="semibold" className="tabular-nums">
                  {stat.value}
                </Text>
                <Text type="code" size="2xs" color="secondary" className="uppercase tracking-widest">
                  {stat.label}
                </Text>
              </VStack>
            ))}
          </HStack>

          {/* Contribution activity */}
          <VStack gap={3} paddingInline={4} paddingBlock={4} className="rounded-lg border border-border bg-surface">
            <HStack justify="between" vAlign="center" wrap="wrap">
              <VStack gap={0.5}>
                <Text weight="semibold" size="sm">
                  Contribution activity
                </Text>
                <Text type="supporting" color="secondary">
                  Articles, comments, and reviews over the last 12 weeks.
                </Text>
              </VStack>
              <Badge
                label={`${contributionWeeks.reduce((sum, week) => sum + week.count, 0)} contributions`}
                variant="info"
              />
            </HStack>
            <HStack gap={1.5} vAlign="end" className="min-w-0">
              {contributionWeeks.map((week) => (
                <VStack key={week.week} gap={1} className="min-w-0 flex-1 items-center">
                  <VStack className={`w-full max-w-8 rounded-sm ${weekBarClass(week.count)}`} />
                  <Text type="code" size="2xs" color="secondary" maxLines={1}>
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
            <Tab value="bookmarks" label="Bookmarks" />
            <Tab value="about" label="About" />
          </TabList>

          {tab === "articles" ? (
            authorPosts.length > 0 ? (
              <VStack gap={0}>
                {authorPosts.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </VStack>
            ) : (
              <EmptyState
                icon={<PenLine className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
                title={`@${author.handle} has not published yet`}
                description="Their first article will show up here, and on the community feed."
                actions={
                  <Button label="Read the latest on Kernel" variant="secondary" href="/"  />
                }
              />
            )
          ) : tab === "bookmarks" ? (
            <EmptyState
              icon={<Lock className="h-8 w-8 text-secondary" strokeWidth={1.5} />}
              title="This reading list is private"
              description={`Only ${author.name} can see the articles they have saved.`}
              actions={
                <Button
                  label="Save your own reading list"
                  variant="secondary"
                  href="/?tab=bookmarks"
                  
                />
              }
            />
          ) : (
            <VStack gap={4} className="min-w-0">
              <VStack gap={2}>
                <Eyebrow>{`About ${(author.name ?? "").split(" ")[0]}`}</Eyebrow>
                <Text className="k-pretty">{author.bio}</Text>
                <Text color="secondary" className="k-pretty">
                  {(author.name ?? "").split(" ")[0]} writes at a pace of about one
                  article a month: long enough to be useful, short enough to
                  finish. Every piece is edited after the comments come in.
                </Text>
              </VStack>
              <VStack gap={2}>
                <Eyebrow>Writes about</Eyebrow>
                <HStack gap={1.5} vAlign="center" wrap="wrap">
                  {[...new Set(authorPosts.flatMap((post) => post.tags))].map((tag) => (
                    <Link
                      key={tag}
                      
                      href={`/explore?tag=${tag}`}
                      color="secondary"
                      hasUnderline={false}
                      className="rounded-full bg-muted px-2.5 py-1 text-xs transition-colors hover:bg-accent-muted hover:text-accent"
                    >
                      #{tag}
                    </Link>
                  ))}
                </HStack>
              </VStack>
              <HStack gap={2} vAlign="center" className="pt-1">
                <Icon icon={Sparkles} size="xsm" className="text-accent" />
                <Text type="supporting" color="secondary">
                  Member since {author.joined} · {formatCompactNumber(author.followers)} followers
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
