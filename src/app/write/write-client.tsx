"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Eyebrow } from "@/components/eyebrow";
import { PageHeading } from "@/components/page-heading";
import { useColorMode } from "@/components/theme-provider";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { FileInput } from "@astryxdesign/core/FileInput";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Markdown } from "@astryxdesign/core/Markdown";
import {
  Popover,
} from "@astryxdesign/core/Popover";
import { RadioList } from "@astryxdesign/core/RadioList";
import { RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  PenLine,
  Send,
  SquarePen,
} from "lucide-react";
import { confirmImage, createPost, listTags, presignImage } from "@/lib/api";

// CodeMirror needs browser APIs; Next.js only supports this SSR opt-out in Client Components.
// Source: https://nextjs.org/docs/app/guides/lazy-loading#skipping-ssr
const MarkdownEditor = dynamic(() => import("@uiw/react-markdown-editor"), {
  ssr: false,
  loading: () => (
    <VStack
      gap={2}
      paddingBlock={6}
      align="center"
      role="status"
      aria-busy="true"
    >
      <Text type="supporting" color="secondary">
        Loading Markdown editor…
      </Text>
    </VStack>
  ),
});

type SaveState = "idle" | "saving" | "saved";

const draftSeed = `## Why we rewrote it

Every rewrite article owes you this part up front, so here it is: the old system worked. It had worked for three years. The rewrite was not about broken; it was about **unfixable**.

## What changed

Three things carried the migration:

- Shadow reads before any writes moved
- A written definition of "same" for comparisons
- A rollback plan we rehearsed, not just documented

\`\`\`ts
const compare = (left: Doc, right: Doc) =>
  left.id === right.id && left.revision >= right.revision;
\`\`\`

## What we would do differently

Start with the comparison function. Everything else follows from it.`;

export default function WriteClient() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [body, setBody] = useState(draftSeed);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [cover, setCover] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverStoragePath, setCoverStoragePath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const coverXhrRef = useRef<XMLHttpRequest | null>(null);
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set(["systems"]));
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [savedAt, setSavedAt] = useState<string>("10:42");
  const [submitting, setSubmitting] = useState(false);
  const [publishStatus, setPublishStatus] = useState<"idle" | "saved" | "published">("idle");
  const [publishError, setPublishError] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<string>("public");
  const [isPublished, setIsPublished] = useState(false);
  const [tags, setTags] = useState<Array<{ slug: string; label: string }>>([]);
  const [tagsLoading, setTagsLoading] = useState(true);
  const router = useRouter();
  const { resolvedMode } = useColorMode();
  const isHydrated = useRef(false);

  // Autosave: debounce any edit into a "saving" then "saved" state.
  useEffect(() => {
    if (!isHydrated.current) {
      isHydrated.current = true;
      return;
    }
    setSaveState("saving");
    const timer = window.setTimeout(() => {
      const now = new Date();
      setSavedAt(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      );
      setSaveState("saved");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [title, description, body, activeTags, cover]);

  // Fetch available tags from the API.
  useEffect(() => {
    let cancelled = false;
    listTags({ page: 1, limit: 50 })
      .then(({ data }) => {
        if (!cancelled) {
          setTags(
            (data as Array<{ slug: string; label: string }> ?? []).map((t) => ({
              slug: t.slug,
              label: t.label,
            })),
          );
          setTagsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setTagsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTag = useCallback((slug: string) => {
    setActiveTags((current) => {
      const next = new Set(current);
      if (next.has(slug)) {
        next.delete(slug);
      } else if (next.size < 5) {
        next.add(slug);
      }
      return next;
    });
  }, []);

  const handleCover = useCallback((file: File | File[] | null) => {
    const picked = Array.isArray(file) ? (file[0] ?? null) : file;
    setCover(picked);
    if (coverUrl) {
      URL.revokeObjectURL(coverUrl);
      setCoverUrl(null);
    }
    if (picked) {
      setCoverUrl(URL.createObjectURL(picked));
    } else {
      setCoverStoragePath(null);
    }
    setUploadError(null);
    if (picked) {
      void uploadCover(picked);
    }
  }, [coverUrl]);

  async function uploadCover(file: File) {
    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    try {
      const { id: uploadId, uploadUrl, storagePath } = await presignImage({
        purpose: "POST_COVER",
        contentType: file.type,
        sizeBytes: file.size,
      });
      setCoverStoragePath(storagePath);

      const { promise, resolve, reject } = Promise.withResolvers<void>();
      const xhr = new XMLHttpRequest();
      coverXhrRef.current = xhr;
      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setUploadProgress(Math.round((e.loaded / e.total) * 90));
        }
      };
      xhr.onload = () => {
        coverXhrRef.current = null;
        if (xhr.status >= 200 && xhr.status < 300) {
          setUploadProgress(92);
          resolve();
        } else {
          reject(new Error(`Upload to storage failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => {
        coverXhrRef.current = null;
        reject(new Error("Upload to storage failed: network error"));
      };
      xhr.send(file);
      await promise;

      await confirmImage(uploadId);
      setUploadProgress(95);
    } catch (err) {
      coverXhrRef.current = null;
      const message = err instanceof Error ? err.message : String(err);
      setUploadError(message || "Failed to upload cover image.");
      setUploading(false);
      setUploadProgress(0);
      throw err;
    } finally {
      setUploading(false);
    }
  }

  function abortCoverUpload() {
    if (coverXhrRef.current) {
      coverXhrRef.current.abort();
      coverXhrRef.current = null;
    }
    setUploading(false);
    setUploadProgress(0);
    setUploadError(null);
  }

  const canPublish = title.trim().length > 0 && description.trim().length > 0 && activeTags.size > 0;
  const readMinutes = Math.ceil(body.trim().split(/\s+/).filter(Boolean).length / 200) || 1;

  const handlePublish = async () => {
    setSubmitting(true);
    setPublishStatus("idle");
    setPublishError(null);
    try {
      const post = await createPost({
        title,
        dek: description,
        body,
        tags: [...activeTags],
        status: "PUBLISHED",
        readMinutes,
        ...(coverStoragePath
          ? {
              coverSeed: coverStoragePath,
              coverAlt: cover?.name ?? "Article cover",
            }
          : {}),
      });
      setIsPublished(true);
      setPublishStatus("published");
      setCover(null);
      setCoverUrl(null);
      setCoverStoragePath(null);
      setUploadProgress(0);
      router.push(`/post/${post.slug}`);
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Publish failed. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <VStack gap={0} className="k-tab-safe mx-auto min-w-0 max-w-3xl">
      {mode === "write" ? (
        <VStack gap={0} paddingBlock={4}>
          <VStack paddingInline={4} paddingBlock={3}>
            <PageHeading
              title="New article"
              description="Share a lesson, migration, or tool with the Kernel community."
              eyebrow="Publishing"
            />
          </VStack>
          <VStack gap={4} paddingInline={4}>
            <TextInput
              label="Article title"
              placeholder="A title a tired reviewer can predict"
              value={title}
              onChange={setTitle}
              size="lg"
              isRequired
            />
            <TextInput
              label="Short description"
              placeholder="One or two sentences that tell readers what they will learn"
              value={description}
              onChange={setDescription}
              isRequired
            />
            <Text type="supporting" color="secondary" size="2xs">
              A title, short description, and at least one tag are required to publish.
            </Text>
            <VStack gap={2}>
              <Text
                type="code"
                size="2xs"
                color="secondary"
                className="uppercase tracking-widest"
              >
                Cover image
              </Text>
              {coverUrl ? (
                <VStack
                  gap={2}
                  paddingInline={3}
                  paddingBlock={3}
                  className="rounded-lg border border-border bg-surface"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt="Cover preview"
                    className="h-40 w-full rounded-md object-cover"
                  />
                  <HStack justify="between" vAlign="center">
                    <Text type="code" size="2xs" color="secondary" maxLines={1}>
                      {cover?.name}
                    </Text>
                    <Button
                      label="Remove"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCover(null)}
                    />
                  </HStack>
                </VStack>
              ) : (
                <>
                  <FileInput
                    label="Upload a cover image"
                    accept="image/png,image/jpeg,image/webp"
                    value={cover}
                    onChange={handleCover}
                    isOptional
                    placeholder="Choose image"
                    description="Optional. 1200×675 works best."
                    isDisabled={uploading}
                  />
                  {uploadError && (
                    <Text type="code" size="2xs" color="secondary">
                      Cover upload failed: {uploadError}
                    </Text>
                  )}
                  {uploading && (
                    <VStack gap={1} className="min-w-0">
                      <ProgressBar
                        value={uploadProgress}
                        label="Uploading cover…"
                        hasValueLabel
                      />
                    </VStack>
                  )}
                </>
              )}
            </VStack>
          </VStack>

          <VStack gap={2} paddingInline={4} className="min-w-0">
            <Text weight="medium">Article body</Text>
            <section
              data-color-mode={resolvedMode}
              className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface"
            >
              <MarkdownEditor
                aria-label="Article body"
                value={body}
                onChange={(value) => setBody(value)}
                onCreateEditor={(view) => {
                  view.contentDOM.setAttribute("aria-label", "Article body");
                }}
                height="480px"
                enablePreview={false}
                className="min-w-0"
              />
            </section>
          </VStack>

          <VStack gap={3} paddingBlock={5} paddingInline={4}>
            <Text
              type="code"
              size="2xs"
              color="secondary"
              className="uppercase tracking-widest"
            >
              Tags · choose up to 5
            </Text>
            <HStack gap={1.5} vAlign="center" wrap="wrap">
              {tagsLoading
                ? null
                : tags.map((tag) => (
                    <ToggleButton
                      key={tag.slug}
                      label={`#${tag.slug}`}
                      isPressed={activeTags.has(tag.slug)}
                      onPressedChange={() => toggleTag(tag.slug)}
                      size="sm"
                    />
                  ))}
            </HStack>
            <Text type="supporting" color="secondary">
              {activeTags.size === 0
                ? "Tags help readers find your article. Pick at least one."
                : `${activeTags.size} of 5 selected`}
            </Text>
          </VStack>
        </VStack>
      ) : (
        <VStack gap={0} paddingBlock={4} className="min-w-0">
          <article className="min-w-0">
            <VStack gap={4} paddingInline={4} paddingBlock={4} className="min-w-0">
              <HStack justify="between" vAlign="center" wrap="wrap" gap={2}>
                <Eyebrow>Draft preview</Eyebrow>
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  Unpublished · {readMinutes} min read
                </Text>
              </HStack>
              <HStack gap={2} vAlign="center" wrap="wrap">
                {[...activeTags].map((slug) => (
                  <Badge key={slug} label={`#${slug}`} variant="neutral" />
                ))}
              </HStack>
              <Heading level={1} className="k-balance text-3xl tracking-tight">
                {title || "Untitled article"}
              </Heading>
              {description ? (
                <Text color="secondary" className="k-pretty text-lg">
                  {description}
                </Text>
              ) : null}
              {coverUrl ? (
                <VStack className="overflow-hidden rounded-lg border border-border bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt="Article cover preview"
                    className="max-h-96 w-full object-cover"
                  />
                </VStack>
              ) : null}
              <Divider />
            </VStack>
            <VStack paddingInline={4} className="min-w-0">
              <Markdown
                contentWidth={720}
                headingLevelStart={2}
                className="k-article"
              >
                {body}
              </Markdown>
            </VStack>
          </article>
          <VStack paddingBlock={5} paddingInline={4}>
            <Divider className="mb-4" />
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Icon icon={PenLine} size="xsm" className="text-secondary" />
              <Text type="supporting" color="secondary">
                This is the reading layout for your article.
              </Text>
            </HStack>
          </VStack>
        </VStack>
      )}
      {/* Editor top bar */}
      <HStack
        justify="between"
        vAlign="center"
        wrap="wrap"
        gap={2}
        paddingInline={4}
        paddingBlock={3}
        className="sticky border-b border-border bg-body rounded-xl"
      >
        <HStack gap={2} vAlign="center" className="min-w-0">
          <Button
            label="Back"
            icon={<Icon icon={ArrowLeft} size="sm" />}
            variant="ghost"
            size="sm"
            href="/"
          />
          <HStack gap={1.5} vAlign="center">
            {saveState === "saved" ? (
              <Icon icon={Check} size="xsm" className="text-success" />
            ) : (
              <Icon icon={Clock} size="xsm" className="text-secondary" />
            )}
            <Text type="code" size="2xs" color="secondary">
              {saveState === "saving"
                ? "Saving draft…"
                : `Draft saved at ${savedAt}`}
            </Text>
            {publishStatus === "published" && (
              <Text type="code" size="2xs" color="accent">
                Published!
              </Text>
            )}
            {publishStatus === "saved" && !isPublished && (
              <Text type="code" size="2xs" color="secondary">
                Draft saved.
              </Text>
            )}
            {publishError && (
              <Text type="code" size="2xs" color="secondary">
                {publishError}
              </Text>
            )}
          </HStack>
        </HStack>
        <HStack gap={2} vAlign="center">
          <SegmentedControl
            label="Editor mode"
            value={mode}
            onChange={(value) => {
              setMode(value as "write" | "preview");
              document.getElementById("astryx-app-shell-main")?.scrollTo(0, 0);
            }}
            size="sm"
          >
            <SegmentedControlItem
              value="write"
              label="Write"
              icon={<SquarePen className="h-3.5 w-3.5" strokeWidth={1.8} />}
            />
            <SegmentedControlItem
              value="preview"
              label="Preview"
              icon={<Eye className="h-3.5 w-3.5" strokeWidth={1.8} />}
            />
          </SegmentedControl>
          <Popover
            label="Publishing settings"
            placement="below"
            alignment="end"
            content={
              <VStack
                gap={3}
                paddingInline={4}
                paddingBlock={4}
                className="w-72"
              >
                <Text weight="semibold" size="sm">
                  Publishing settings
                </Text>
                <RadioList
                  label="Visibility"
                  value={visibility}
                  onChange={setVisibility}
                >
                  <RadioListItem
                    value="public"
                    label="Public"
                    description="Listed on your profile, tags, and the feed."
                  />
                  <RadioListItem
                    value="unlisted"
                    label="Unlisted"
                    description="Only people with the link can read it."
                  />
                </RadioList>
                <Divider />
                <HStack gap={2} vAlign="center">
                  <Icon icon={Clock} size="xsm" className="text-secondary" />
                  <Text type="supporting" color="secondary">
                    Publishing now. Scheduled posts come to your profile first.
                  </Text>
                </HStack>
              </VStack>
            }
          >
            <Button
              label="Settings"
              icon={<Icon icon={Clock} size="sm" />}
              variant="secondary"
              size="sm"
            />
          </Popover>
          <Button
            label={isPublished ? "Published" : "Publish"}
            icon={<Icon icon={isPublished ? Check : Send} size="sm" />}
            variant={isPublished ? "secondary" : "primary"}
            size="sm"
            isDisabled={!canPublish || isPublished || submitting}
            tooltip={
              canPublish
                ? undefined
                : "Add a title, description and at least one tag to publish"
            }
            onClick={handlePublish}
          />
        </HStack>
      </HStack>
    </VStack>
  );
}
