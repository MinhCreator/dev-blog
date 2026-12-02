"use client";

import NextLink from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { Markdown } from "@astryxdesign/core/Markdown";
import {
  Popover,
} from "@astryxdesign/core/Popover";
import { RadioList } from "@astryxdesign/core/RadioList";
import { RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import {
  ArrowLeft,
  Check,
  Clock,
  Code,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  PenLine,
  Quote,
  Send,
  SquarePen,
  Bold as BoldIcon,
} from "lucide-react";
import { listTags, createPost } from "@/lib/api";

type SaveState = "idle" | "saving" | "saved";

type InsertSpec = {
  label: string;
  tooltip: string;
  icon: React.ReactNode;
  wrap?: [string, string];
  block?: string;
  placeholder: string;
};

const insertSpecs: InsertSpec[] = [
  {
    label: "Heading",
    tooltip: "Heading",
    icon: <Heading2 className="h-4 w-4" strokeWidth={1.8} />,
    block: "## ",
    placeholder: "heading",
  },
  {
    label: "Bold",
    tooltip: "Bold",
    icon: <BoldIcon className="h-4 w-4" strokeWidth={1.8} />,
    wrap: ["**", "**"],
    placeholder: "bold text",
  },
  {
    label: "Italic",
    tooltip: "Italic",
    icon: <Italic className="h-4 w-4" strokeWidth={1.8} />,
    wrap: ["*", "*"],
    placeholder: "italic text",
  },
  {
    label: "Link",
    tooltip: "Link",
    icon: <Link2 className="h-4 w-4" strokeWidth={1.8} />,
    wrap: ["[", "](https://example.com)"],
    placeholder: "link text",
  },
  {
    label: "Image",
    tooltip: "Image",
    icon: <ImagePlus className="h-4 w-4" strokeWidth={1.8} />,
    wrap: ["![", "](https://picsum.photos/seed/your-image/800/450)"],
    placeholder: "image alt text",
  },
  {
    label: "Code",
    tooltip: "Code block",
    icon: <Code className="h-4 w-4" strokeWidth={1.8} />,
    wrap: ["\n```ts\n", "\n```\n"],
    placeholder: "// your code here",
  },
  {
    label: "Quote",
    tooltip: "Blockquote",
    icon: <Quote className="h-4 w-4" strokeWidth={1.8} />,
    block: "> ",
    placeholder: "a quote worth keeping",
  },
  {
    label: "Bullets",
    tooltip: "Bullet list",
    icon: <List className="h-4 w-4" strokeWidth={1.8} />,
    block: "- ",
    placeholder: "first item",
  },
  {
    label: "Numbers",
    tooltip: "Numbered list",
    icon: <ListOrdered className="h-4 w-4" strokeWidth={1.8} />,
    block: "1. ",
    placeholder: "first step",
  },
];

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);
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
          setTags((data as any[] ?? []).map((t) => ({ slug: t.slug, label: t.label })));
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
    }
  }, [coverUrl]);

  const insertMarkdown = useCallback((spec: InsertSpec) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? body.length;
    const end = textarea.selectionEnd ?? body.length;
    const selected = body.slice(start, end) || spec.placeholder;
    const insertion = spec.wrap
      ? `${spec.wrap[0]}${selected}${spec.wrap[1]}`
      : `${spec.block}${selected}`;
    const next = `${body.slice(0, start)}${insertion}${body.slice(end)}`;
    setBody(next);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + insertion.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }, [body]);

  const canPublish = title.trim().length > 0 && description.trim().length > 0 && activeTags.size > 0;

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
        readMinutes: Math.ceil(body.split(/\s+/).length / 200) || 1,
      });
      setIsPublished(true);
      setPublishStatus("published");
      router.push(`/post/${post.slug}`);
    } catch (err: any) {
      setPublishError(err?.message ?? "Publish failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <VStack gap={0} className="k-tab-safe mx-auto min-w-0 max-w-3xl">
      {mode === "write" ? (
        <VStack gap={0} paddingBlock={4}>
          <VStack gap={4} paddingInline={4}>
            <TextInput
              label="Article title"
              placeholder="A title a tired reviewer can predict"
              value={title}
              onChange={setTitle}
              size="lg"
              isLabelHidden
              status={title.trim().length === 0 ? { type: "error" } : undefined}
            />
            {title.trim().length === 0 ? (
              <Text type="supporting" color="secondary" size="2xs">
                Title is required
              </Text>
            ) : null}
            <TextInput
              label="Short description"
              placeholder="One or two sentences that tell readers what they will learn"
              value={description}
              onChange={setDescription}
              isLabelHidden
              status={
                description.trim().length === 0 ? { type: "error" } : undefined
              }
            />
            {description.trim().length === 0 ? (
              <Text type="supporting" color="secondary" size="2xs">
                Description is required
              </Text>
            ) : null}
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
                <FileInput
                  label="Upload a cover image"
                  accept="image/png,image/jpeg,image/webp"
                  value={cover}
                  onChange={handleCover}
                  isOptional
                  placeholder="Choose image"
                  description="Optional. 1200×675 works best."
                />
              )}
            </VStack>
          </VStack>

          <VStack paddingBlock={3} paddingInline={4}>
            <Toolbar
              label="Formatting"
              size="sm"
              dividers={["top", "bottom"]}
              startContent={insertSpecs.map((spec) => (
                <Tooltip key={spec.label} content={spec.tooltip}>
                  <IconButton
                    label={spec.label}
                    variant="ghost"
                    size="sm"
                    icon={spec.icon}
                    onClick={() => insertMarkdown(spec)}
                  />
                </Tooltip>
              ))}
              endContent={
                <Text type="code" size="2xs" color="secondary">
                  Markdown
                </Text>
              }
            />
          </VStack>

          <VStack paddingInline={4}>
            <TextArea
              ref={textareaRef}
              label="Article body"
              value={body}
              onChange={setBody}
              rows={20}
              placeholder="Write in markdown. Your article renders exactly like it will when published."
              containerClassName="font-mono text-sm"
            />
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
        <VStack gap={0} paddingBlock={4}>
          <VStack gap={3} paddingInline={4} paddingBlock={4}>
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
            <Divider className="my-2" />
          </VStack>
          <VStack paddingInline={4}>
            <Markdown
              contentWidth={720}
              headingLevelStart={2}
              className="k-article"
            >
              {body}
            </Markdown>
          </VStack>
          <VStack paddingBlock={5} paddingInline={4}>
            <Divider className="mb-4" />
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Icon icon={PenLine} size="xsm" className="text-secondary" />
              <Text type="supporting" color="secondary">
                This is exactly how the article will render on Kernel.
              </Text>
            </HStack>
            <Link
              href="/post/the-quiet-architecture"
              color="accent"
              size="sm"
              hasUnderline={false}
              className="mt-2 inline-flex items-center gap-1 font-medium"
            >
              See a published example
            </Link>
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
            onChange={(value) => setMode(value as "write" | "preview")}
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
