import { notFound } from "next/navigation";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { getPost, listPosts, type Post } from "@/lib/api";
import { formatDate } from "@/lib/content";
import { ArticleCover } from "@/components/article-cover";
import {
  ArticleBody,
  ArticleRailOutline,
  AuthorFollowCard,
  ReactionsBar,
  CommentsSection,
} from "@/app/post/[slug]/article-client";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let post;
  try {
    post = await getPost(slug);
  } catch {
    return { title: "Not found" };
  }
  if (!post) return { title: "Not found" };
  return {
    title: post.title,
    description: post.dek,
    openGraph: {
      title: post.title,
      description: post.dek,
      type: "article",
      publishedTime: post.publishedAt,
      authors: [post.author?.name],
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
  let post;
  try {
    post = await getPost(slug);
  } catch {
    notFound();
  }
  if (!post) {
    notFound();
  }
  const author = post.author;
  const [related, more] = await Promise.all([
    listPosts({ tag: post.tags[0], page: 1, limit: 6 }).then(({ data }) =>
      data.filter((p: Post) => p.slug !== post.slug).slice(0, 4),
    ),
    listPosts({ author: post.authorId, page: 1, limit: 6 }).then(({ data }) =>
      data.filter((p: Post) => p.slug !== post.slug).slice(0, 3),
    ),
  ]);

  return (
    <Layout
      height="fill"
      padding={0}
      content={
        <LayoutContent padding={4} className="k-tab-safe">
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
                <Avatar
                  name={author?.name ?? "Author"}
                  src={author?.avatarUrl ?? undefined}
                  size="sm"
                  tooltip={false}
                />
                <VStack gap={0.5} className="min-w-0">
                  <Link
                    href={`/profile/${author?.handle}`}
                    color="inherit"
                    hasUnderline={false}
                    maxLines={1}
                  >
                    <Text size="sm" weight="medium">
                      {author?.name ?? "Author"}
                    </Text>
                  </Link>
                  {author?.role ? (
                    <Text type="code" size="2xs" color="secondary">
                      {author.role}
                    </Text>
                  ) : null}
                </VStack>
                {post.publishedAt ? (
                  <>
                    <Text type="code" size="2xs" color="secondary">·</Text>
                    <Text type="code" size="2xs" color="secondary">
                      {formatDate(post.publishedAt)}
                    </Text>
                    <Text type="code" size="2xs" color="secondary">·</Text>
                  </>
                ) : null}
                <Text type="code" size="2xs" color="secondary">
                  {post.readMinutes} min read
                </Text>
              </HStack>
            </VStack>

            <VStack paddingBlock={2} paddingInline={4} className="min-w-0">
              <StackItem className="relative aspect-[16/7] w-full overflow-hidden rounded-xl border border-border">
                <ArticleCover
                  post={post}
                  variant="hero"
                  sizes="(max-width: 1024px) 100vw, 720px"
                  isPriority
                />
              </StackItem>
            </VStack>

            <VStack paddingBlock={4} paddingInline={4} className="min-w-0">
              <ArticleBody body={post.body} />
            </VStack>

            <VStack paddingBlock={2} paddingInline={4}>
              <ReactionsBar post={post} />
            </VStack>

            {author ? (
              <VStack paddingBlock={2} paddingInline={4}>
                <AuthorFollowCard author={author} />
              </VStack>
            ) : null}

            <VStack paddingBlock={6} paddingInline={4} id="comments">
              <CommentsSection post={post} />
            </VStack>
            </VStack>
        </LayoutContent>
      }
      end={
        <LayoutPanel
          width={280}
          label="Article rail"
          role="complementary"
          className="hidden xl:block"
        >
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
              <ArticleRailOutline body={post.body} label="Table of contents" />
            </VStack>
            {related.length > 0 ? (
              <>
                <Divider />
                <VStack gap={3}>
                  <Heading level={3} className="text-sm tracking-tight">
                    Related reading
                  </Heading>
                  <VStack gap={3}>
                    {related.map((post: Post) => (
                      <RelatedLink key={post.slug} post={post} />
                    ))}
                  </VStack>
                </VStack>
              </>
            ) : null}
            {more.length > 0 ? (
              <>
                <Divider />
                <VStack gap={3}>
                  <Heading level={3} className="text-sm tracking-tight">
                    More from {author?.name ?? "Author"}
                  </Heading>
                  <VStack gap={3}>
                    {more.map((post: Post) => (
                      <RelatedLink key={post.slug} post={post} />
                    ))}
                  </VStack>
                </VStack>
              </>
            ) : null}
          </VStack>
        </LayoutPanel>
      }
    />
  );
}

function RelatedLink({ post }: { post: Post }) {
  return (
    <HStack key={post.slug} gap={2} vAlign="start" className="min-w-0">
      <VStack gap={0.5} className="min-w-0 flex-1">
        <Link
          href={`/post/${post.slug}`}
          color="inherit"
          hasUnderline={false}
          maxLines={2}
        >
          <Text size="sm" weight="medium" className="k-pretty">
            {post.title}
          </Text>
        </Link>
        <Text type="code" size="2xs" color="secondary">
          {post.readMinutes} min · {post.author?.name}
        </Text>
      </VStack>
    </HStack>
  );
}
