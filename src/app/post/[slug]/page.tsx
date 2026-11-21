import Image from "next/image";
import { notFound } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { posts as allPosts, coverUrl, formatDate, getAuthor, getPost } from "@/lib/content";
import {
  ArticleBody,
  ArticleRailOutline,
  AuthorFollowCard,
  ReactionsBar,
  CommentsSection,
} from "@/app/post/[slug]/article-client";

export function generateStaticParams() {
  return allPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Not found" };
  const author = getAuthor(post);
  return {
    title: post.title,
    description: post.dek,
    openGraph: {
      title: post.title,
      description: post.dek,
      type: "article",
      publishedTime: post.publishedAt,
      authors: [author.name],
      tags: post.tags,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    notFound();
  }
  const author = getAuthor(post);

  return (
    <Layout
      height="fill"
      padding={0}
      content={
        <LayoutContent padding={4}>
          <VStack gap={0} className="min-w-0">
          <VStack paddingBlock={6} paddingInline={4}>
            <HStack gap={1.5} vAlign="center" wrap="wrap">
              {post.tags.map((tag) => (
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
              {post.isStaffPick ? <Badge label="Staff pick" variant="info" /> : null}
            </HStack>
            <Heading level={1} className="k-balance text-3xl tracking-tight md:text-4xl">
              {post.title}
            </Heading>
            <Text color="secondary" maxLines={3} className="k-pretty text-lg">
              {post.dek}
            </Text>
            <Divider className="my-5" />
            <HStack gap={3} vAlign="center" wrap="wrap" className="min-w-0">
              <Avatar name={author.name} size="sm" tooltip={false} />
              <VStack gap={0.5} className="min-w-0">
                <Link
                  
                  href={`/profile/${author.handle}`}
                  color="inherit"
                  hasUnderline={false}
                  maxLines={1}
                >
                  <Text size="sm" weight="medium">
                    {author.name}
                  </Text>
                </Link>
                <Text type="code" size="2xs" color="secondary">
                  {author.role}
                </Text>
              </VStack>
              <Text type="code" size="2xs" color="secondary">
                ·
              </Text>
              <Text type="code" size="2xs" color="secondary">
                {formatDate(post.publishedAt)}
              </Text>
              <Text type="code" size="2xs" color="secondary">
                ·
              </Text>
              <Text type="code" size="2xs" color="secondary">
                {post.readMinutes} min read
              </Text>
            </HStack>
          </VStack>

          {post.cover ? (
            <VStack paddingBlock={2} paddingInline={4} className="min-w-0">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border">
                <Image
                  src={coverUrl(post.cover.seed, 1280, 720)}
                  alt={post.cover.alt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 720px"
                  className="object-cover"
                />
              </div>
            </VStack>
          ) : null}

          <VStack paddingBlock={4} paddingInline={4} className="min-w-0">
            <ArticleBody body={post.body} />
          </VStack>

          <VStack paddingBlock={2} paddingInline={4}>
            <ReactionsBar post={post} />
          </VStack>

          <VStack paddingBlock={4} paddingInline={4}>
            <AuthorFollowCard authorId={post.authorId} />
          </VStack>

          <VStack paddingBlock={6} paddingInline={4} id="comments">
            <CommentsSection post={post} />
          </VStack>
          </VStack>
        </LayoutContent>
      }
      end={
        <LayoutPanel width={280} label="Article rail" role="complementary">
          <VStack gap={5} paddingInline={5} paddingBlock={5}>
            <VStack gap={2}>
              <Text
                type="code"
                size="2xs"
                color="secondary"
                className="uppercase tracking-widest"
              >
                On this page
              </Text>
              <ArticleRailOutline
                body={post.body}
                label="Table of contents"
              />
            </VStack>
            <Divider />
            <VStack gap={3}>
              <Heading level={3} className="text-sm tracking-tight">
                Related reading
              </Heading>
              <VStack gap={3}>
                {relatedPosts(post).map((related) => (
                  <HStack key={related.slug} gap={2} vAlign="start" className="min-w-0">
                    <VStack gap={0.5} className="min-w-0 flex-1">
                      <Link
                        href={`/post/${related.slug}`}
                        color="inherit"
                        hasUnderline={false}
                        maxLines={2}
                      >
                        <Text size="sm" weight="medium" className="k-pretty">
                          {related.title}
                        </Text>
                      </Link>
                      <Text type="code" size="2xs" color="secondary">
                        {related.readMinutes} min · {getAuthor(related).name}
                      </Text>
                    </VStack>
                  </HStack>
                ))}
              </VStack>
            </VStack>
            <Divider />
            <VStack gap={3}>
              <Heading level={3} className="text-sm tracking-tight">
                More from {author.name}
              </Heading>
              <VStack gap={3}>
                {moreByAuthor(post).map((related) => (
                  <HStack key={related.slug} gap={2} vAlign="start" className="min-w-0">
                    <VStack gap={0.5} className="min-w-0 flex-1">
                      <Link
                        href={`/post/${related.slug}`}
                        color="inherit"
                        hasUnderline={false}
                        maxLines={2}
                      >
                        <Text size="sm" weight="medium" className="k-pretty">
                          {related.title}
                        </Text>
                      </Link>
                      <Text type="code" size="2xs" color="secondary">
                        {related.readMinutes} min
                      </Text>
                    </VStack>
                  </HStack>
                ))}
              </VStack>
            </VStack>
          </VStack>
        </LayoutPanel>
      }
    />
  );
}

function relatedPosts(post: NonNullable<ReturnType<typeof getPost>>) {
  return allPosts
    .filter(
      (candidate) =>
        candidate.slug !== post.slug &&
        candidate.tags.some((tag) => post.tags.includes(tag)),
    )
    .slice(0, 4);
}

function moreByAuthor(post: NonNullable<ReturnType<typeof getPost>>) {
  return allPosts
    .filter(
      (candidate) =>
        candidate.slug !== post.slug && candidate.authorId === post.authorId,
    )
    .slice(0, 3);
}
