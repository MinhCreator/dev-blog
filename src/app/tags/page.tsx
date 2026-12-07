import type { Metadata } from "next";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { PageHeading } from "@/components/page-heading";
import { listPosts, listTags, type Author } from "@/lib/api";
import { formatCompactNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Tags",
  description:
    "Browse every topic on Kernel: languages, systems, careers, and craft.",
};

function TagCard({ tag }: { tag: { slug: string; label: string; description?: string; postCount?: number } }) {
  return (
    <VStack gap={2} className="min-w-0">
      <HStack justify="between" vAlign="center" className="min-w-0">
        <Link
          
          href={`/explore?tag=${tag.slug}`}
          color="inherit"
          hasUnderline={false}
          maxLines={1}
        >
          <Text size="sm" weight="medium" className="k-pretty">
            #{tag.slug}
          </Text>
        </Link>
        <Text type="code" size="2xs" color="secondary" className="tabular-nums">
          {tag.postCount ?? 0}
        </Text>
      </HStack>
      <Text type="supporting" color="secondary" maxLines={2} className="k-pretty">
        {tag.description ?? ""}
      </Text>
      <Text type="code" size="2xs" className="text-success tabular-numbers">
        this week
      </Text>
    </VStack>
  );
}

function PersonCard({ author }: { author: Author }) {
  return (
    <HStack gap={2} vAlign="center" className="min-w-0">
      <Link  href={`/profile/${author.handle ?? author.id}`} hasUnderline={false}>
        <Avatar name={author.name ?? "Author"} size="md" tooltip={false} />
      </Link>
      <VStack gap={0} className="min-w-0 flex-1">
        <Link
          
          href={`/profile/${author.handle ?? author.id}`}
          color="inherit"
          hasUnderline={false}
          maxLines={1}
        >
          <Text size="sm" weight="medium">
            {author.name ?? "Author"}
          </Text>
        </Link>
        <Text type="code" size="2xs" color="secondary" maxLines={1}>
          {author.role}
        </Text>
      </VStack>
      <Text type="code" size="2xs" color="secondary" className="tabular-nums">
        {formatCompactNumber(author.followers)}
      </Text>
    </HStack>
  );
}

export default async function TagsPage() {
  const tagsResponse = await listTags().catch(() => null);
  if (!tagsResponse) {
    return (
      <VStack gap={0} className="k-tab-safe min-w-0">
        <VStack gap={4} paddingBlock={6} paddingInline={4}>
          <PageHeading
            title="Tags"
            description="Browse topics to find the conversations and articles you care about."
            eyebrow="Discover"
          />
          <EmptyState
            title="Tags couldn’t load"
            description="We couldn’t reach the topic directory. Browse articles while we reconnect."
            actions={
              <Button label="Browse articles" variant="secondary" href="/explore" />
            }
          />
        </VStack>
      </VStack>
    );
  }

  const tags = tagsResponse.data ?? [];
  const trending = tags.slice(0, 4);

  // Fetch posts to derive author profiles for "People to follow"
  const postsResponse = await listPosts({ page: 1, limit: 50 }).catch(() => null);
  const posts = postsResponse?.data ?? [];
  const authorMap: Record<string, Author> = {};
  for (const post of posts) {
    if (post.author && !authorMap[post.author.id]) {
      authorMap[post.author.id] = post.author as Author;
    }
  }
  const peopleToFollow = Object.values(authorMap).slice(0, 4);

  return (
    <VStack gap={0} className="k-tab-safe min-w-0">
      <VStack paddingBlock={6} paddingInline={4}>
        <PageHeading
          title="Tags"
          description="Every topic on Kernel, with its volume and this week’s movement. Follow a tag to tune your feed."
          eyebrow="Discover"
        />
        {tags.length === 0 ? (
          <EmptyState
            title="No topics yet"
            description="Topics will appear here as developers publish and discuss their work."
            actions={
              <Button label="Explore articles" variant="secondary" href="/explore" />
            }
          />
        ) : (
          <>
            <Divider className="my-6" />
            <Heading level={2} className="text-lg tracking-tight">
              Trending this week
            </Heading>
            <Grid columns={{ minWidth: 200, max: 4 }} gap={3} className="min-w-0">
              {trending.map((tag) => (
                <TagCard key={tag.slug} tag={tag} />
              ))}
            </Grid>

            <Divider className="my-8" />
            <Heading level={2} className="text-lg tracking-tight">
              All tags
            </Heading>
            <Grid columns={{ minWidth: 200, max: 4 }} gap={3} className="min-w-0">
              {tags.map((tag) => (
                <TagCard key={tag.slug} tag={tag} />
              ))}
            </Grid>
          </>
        )}
      </VStack>

      {peopleToFollow.length > 0 ? (
        <VStack paddingBlock={6} paddingInline={4} id="people">
          <HStack justify="between" vAlign="center" className="min-w-0">
            <Heading level={2} className="text-lg tracking-tight">
              People to follow
            </Heading>
            <Button
              label="Explore more people"
              variant="ghost"
              size="sm"
              href="/explore#people"
            />
          </HStack>
          <Text type="supporting" color="secondary" className="k-pretty">
            Developers worth reading, from systems to design.
          </Text>
          <Divider className="my-5" />
          <VStack gap={4}>
            {peopleToFollow.map((author) => (
              <PersonCard key={author.id} author={author} />
            ))}
          </VStack>
        </VStack>
      ) : null}
    </VStack>
  );
}
