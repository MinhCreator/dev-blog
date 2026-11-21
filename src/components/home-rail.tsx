"use client";

import NextLink from "next/link";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import { Avatar } from "@astryxdesign/core/Avatar";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import {
  ArrowRight,
  Check,
  Mail,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Eyebrow } from "@/components/eyebrow";
import { useFollow } from "@/components/session";
import {
  authors,
  peopleToFollow,
  topContributors,
  trendingTags,
  weeklyHighlights,
} from "@/lib/content";
import { formatCompactNumber } from "@/lib/format";

type HomeRailProps = {
  activeTag?: string;
  onTagSelect?: (slug: string) => void;
};

export function HomeRail({ activeTag, onTagSelect }: HomeRailProps = {}) {
  const { followed, toggleFollow } = useFollow();
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);

  return (
    <VStack gap={0} className="min-h-full min-w-0">
      <VStack
        gap={4}
        paddingInline={5}
        paddingBlock={5}
        className="border-b border-border"
      >
        <HStack justify="between" vAlign="center">
          <Eyebrow>Trending topics</Eyebrow>
          <Icon icon={TrendingUp} size="xsm" className="text-secondary" />
        </HStack>

        <VStack gap={0}>
          {trendingTags.map((tag, index) => (
            <HStack
              key={tag.slug}
              justify="between"
              vAlign="center"
              className="border-b border-border py-2.5 last:border-b-0 last:pb-0"
            >
              <HStack gap={2} vAlign="center" className="min-w-0">
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <Link
                  
                  href={`/explore?tag=${tag.slug}`}
                  color="inherit"
                  hasUnderline={false}
                  onClick={() => onTagSelect?.(tag.slug)}
                >
                  <Text
                    size="sm"
                    weight={activeTag === tag.slug ? "semibold" : "medium"}
                    className={activeTag === tag.slug ? "text-accent" : undefined}
                  >
                    #{tag.slug}
                  </Text>
                </Link>
              </HStack>
              <HStack gap={2} vAlign="center">
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  {tag.posts}
                </Text>
                <Text type="code" size="2xs" className="text-success tabular-nums">
                  {tag.delta}
                </Text>
              </HStack>
            </HStack>
          ))}
        </VStack>

        <Button
          label="Browse all tags"
          variant="secondary"
          size="sm"
          width="100%"
          href="/tags"
          
        />
      </VStack>

      <VStack
        gap={4}
        paddingInline={5}
        paddingBlock={5}
        className="border-b border-border"
      >
        <HStack justify="between" vAlign="center">
          <Eyebrow>Popular developers</Eyebrow>
          <Link
            
            href="/explore#people"
            color="secondary"
            size="sm"
            hasUnderline={false}
          >
            All
          </Link>
        </HStack>

        <VStack gap={3}>
          {peopleToFollow.map((authorId) => {
            const author = authors[authorId];
            const isFollowed = followed.has(authorId);

            return (
              <HStack key={authorId} gap={2} justify="between" vAlign="center">
                <HStack gap={2} vAlign="center" className="min-w-0">
                  <Link  href={`/profile/${author.handle}`} hasUnderline={false}>
                    <Avatar name={author.name} size="sm" tooltip={false} />
                  </Link>
                  <VStack gap={0} className="min-w-0">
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
                    <Text type="code" size="2xs" color="secondary" maxLines={1}>
                      {formatCompactNumber(author.followers)} followers
                    </Text>
                  </VStack>
                </HStack>
                <Button
                  label={isFollowed ? "Following" : "Follow"}
                  variant={isFollowed ? "ghost" : "secondary"}
                  size="sm"
                  tooltip={isFollowed ? "Unfollow" : `Follow ${author.name}`}
                  onClick={() => toggleFollow(authorId)}
                />
              </HStack>
            );
          })}
        </VStack>
      </VStack>

      <VStack
        gap={4}
        paddingInline={5}
        paddingBlock={5}
        className="border-b border-border"
      >
        <HStack justify="between" vAlign="center">
          <Eyebrow>Top contributors</Eyebrow>
          <Icon icon={Trophy} size="xsm" className="text-secondary" />
        </HStack>
        <Text type="supporting" color="secondary" className="k-pretty">
          Most-read authors this week, ranked by reactions and replies.
        </Text>
        <VStack gap={0}>
          {topContributors.map((contributor, index) => {
            const author = authors[contributor.authorId];
            return (
              <HStack
                key={contributor.authorId}
                gap={2}
                justify="between"
                vAlign="center"
                className="border-b border-border py-2.5 last:border-b-0 last:pb-0"
              >
                <HStack gap={2} vAlign="center" className="min-w-0">
                  <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </Text>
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
                </HStack>
                <Text type="code" size="2xs" color="secondary" className="tabular-nums">
                  {formatCompactNumber(contributor.points)} pts
                </Text>
              </HStack>
            );
          })}
        </VStack>
      </VStack>

      <VStack
        gap={3}
        paddingInline={5}
        paddingBlock={5}
        className="border-b border-border"
      >
        <Eyebrow>This week on Kernel</Eyebrow>
        <VStack gap={3}>
          {weeklyHighlights.map((highlight) => (
            <VStack key={highlight.label} gap={0.5} className="min-w-0">
              <Text size="sm" weight="medium">
                {highlight.label}
              </Text>
              <Text type="supporting" color="secondary" className="k-pretty">
                {highlight.detail}
              </Text>
              <Link
                
                href={highlight.href}
                color="accent"
                size="sm"
                hasUnderline={false}
                className="flex items-center gap-1 font-medium"
              >
                Open <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </VStack>
          ))}
        </VStack>
      </VStack>

      <VStack gap={3} paddingInline={5} paddingBlock={5}>
        <Eyebrow>Weekly digest</Eyebrow>
        {isSubscribed ? (
          <HStack gap={2} vAlign="center" className="pt-1">
            <Icon icon={Check} size="sm" className="text-success" />
            <Text type="supporting">You are on the list. See you Thursday.</Text>
          </HStack>
        ) : (
          <>
            <Text type="supporting" color="secondary" className="k-pretty">
              The five best articles and one good argument, every Thursday. No
              spam, unsubscribe anytime.
            </Text>
            <TextInput
              label="Email address"
              placeholder="you@devmail.com"
              value={email}
              onChange={setEmail}
              size="sm"
            />
            <Button
              label="Subscribe"
              icon={<Icon icon={Mail} size="sm" />}
              variant="primary"
              size="sm"
              width="100%"
              isDisabled={!email.includes("@")}
              onClick={() => setIsSubscribed(true)}
            />
          </>
        )}
        <Divider />
        <Heading level={4} className="text-xs tracking-tight">
          Built by the community
        </Heading>
        <Text type="supporting" color="secondary" className="k-pretty">
          Kernel is open source and reader-funded. Every article you read was
          written by a developer who shipped something this month.
        </Text>
      </VStack>
    </VStack>
  );
}
