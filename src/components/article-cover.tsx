import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import type { Post } from "@/lib/api";
import { coverUrl } from "@/lib/content";
import { imageProxyUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

type CoverPost = Pick<Post, "slug" | "title" | "tags" | "cover" | "readMinutes">;

type ArticleCoverProps = {
  post: CoverPost;
  variant: "feature" | "hero" | "thumb";
  sizes?: string;
  isPriority?: boolean;
  className?: string;
};

const glyphSize = {
  feature: "text-6xl md:text-7xl",
  hero: "text-7xl md:text-8xl",
  thumb: "text-3xl",
};

/**
 * Article artwork. Uses the uploaded cover when present; otherwise renders a
 * deterministic, token-driven cover so an image-less post never leaves a
 * blank media block in the layout.
 */
export function ArticleCover({
  post,
  variant,
  sizes,
  isPriority = false,
  className,
}: ArticleCoverProps) {
  if (post.cover) {
    const uploaded = imageProxyUrl(post.cover.seed);
    const isRemote = uploaded && /^https?:\/\//i.test(uploaded);
    return (
      <span className={cn("relative block h-full w-full", className)}>
        <Image
          src={isRemote ? uploaded : coverUrl(post.cover.seed, variant === "thumb" ? 280 : 1280, variant === "thumb" ? 280 : 720)}
          alt={post.cover.alt}
          fill
          priority={isPriority}
          sizes={sizes ?? (variant === "thumb" ? "112px" : "(max-width: 1024px) 100vw, 720px")}
          className="object-cover"
        />
      </span>
    );
  }

  const tag = post.tags[0] ?? "kernel";
  const index = Math.abs(
    [...post.slug].reduce((sum, char) => sum + char.charCodeAt(0), 0),
  );
  const fileNumber = String((index % 89) + 10).padStart(2, "0");

  if (variant === "thumb") {
    return (
      <VStack
        gap={0}
        align="center"
        justify="center"
        aria-hidden="true"
        className={cn("k-cover h-full w-full overflow-hidden p-2", className)}
      >
        <Text
          weight="semibold"
          className={cn("k-cover-glyph leading-none", glyphSize.thumb)}
        >
          #
        </Text>
        <Text type="code" size="2xs" color="secondary" maxLines={1}>
          {tag}
        </Text>
      </VStack>
    );
  }

  return (
    <VStack
      gap={0}
      justify="between"
      aria-hidden="true"
      className={cn("k-cover h-full w-full overflow-hidden p-5 md:p-6", className)}
    >
      <HStack justify="between" vAlign="center" gap={2} className="min-w-0">
        <Text type="code" size="2xs" color="secondary" className="uppercase tracking-widest">
          Kernel / Field note {fileNumber}
        </Text>
        <Text type="code" size="2xs" color="secondary" className="tabular-nums">
          {String(post.readMinutes).padStart(2, "0")} min
        </Text>
      </HStack>

      <VStack gap={1} className="min-w-0">
        <Text
          weight="semibold"
          className={cn("k-cover-glyph leading-none", glyphSize[variant])}
        >
          #
        </Text>
        <Text
          type="code"
          color="secondary"
          className="text-xs uppercase tracking-[0.2em]"
          maxLines={1}
        >
          {tag}
        </Text>
      </VStack>

      <HStack justify="between" vAlign="center" gap={2} className="min-w-0">
        <Text type="code" size="2xs" color="secondary" maxLines={1}>
          {post.title}
        </Text>
        <Text type="code" size="2xs" color="secondary" className="shrink-0">
          kernel.dev
        </Text>
      </HStack>
    </VStack>
  );
}
