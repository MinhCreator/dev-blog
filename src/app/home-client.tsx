"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import HomeView, { type FeedTab, PAGE_SIZE } from "@/components/home-view";
import { HomeRail } from "@/components/home-rail";
import { posts } from "@/lib/content";
import { useFollow } from "@/components/session";
import type { Post } from "@/lib/content";

const TAB_VALUES: FeedTab[] = ["for-you", "following", "latest", "trending"];
const EXTRA_TABS = ["bookmarks", "history"] as const;
type ExtraTab = (typeof EXTRA_TABS)[number];

function score(post: Post): number {
  return post.reactions + post.comments * 4;
}

function byDate(a: Post, b: Post): number {
  return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
}

export default function HomeClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { followed } = useFollow();

  const rawTab = searchParams.get("tab") ?? searchParams.get("sort") ?? "for-you";
  const tab: FeedTab | ExtraTab = (
    [...TAB_VALUES, ...EXTRA_TABS] as string[]
  ).includes(rawTab)
    ? (rawTab as FeedTab | ExtraTab)
    : "for-you";
  const topic = searchParams.get("topic") ?? undefined;

  // Page resets whenever the feed changes; derived instead of an effect.
  const [pageState, setPageState] = useState({
    tab: rawTab,
    topic,
    page: 1,
  });
  const page =
    pageState.tab === rawTab && pageState.topic === topic ? pageState.page : 1;
  const setPage = useCallback(
    (next: number) => setPageState({ tab: rawTab, topic, page: next }),
    [rawTab, topic],
  );

  const visiblePosts = useMemo(() => {
    let list = [...posts];
    if (topic) {
      list = list.filter((post) => post.tags.includes(topic));
    }
    switch (tab) {
      case "following": {
        if (followed.size === 0) return [];
        return list
          .filter((post) => followed.has(post.authorId))
          .sort(byDate);
      }
      case "latest":
        return list.sort(byDate);
      case "trending":
        return list.sort((a, b) => score(b) - score(a));
      case "bookmarks":
      case "history":
        return [];
      case "for-you":
      default:
        return list.sort((a, b) => {
          const aBoost = (a.isStaffPick ? 2 : 0) + (a.isFeatured ? 1 : 0);
          const bBoost = (b.isStaffPick ? 2 : 0) + (b.isFeatured ? 1 : 0);
          if (aBoost !== bBoost) return bBoost - aBoost;
          return byDate(a, b);
        });
    }
  }, [tab, topic, followed]);

  const feedTab: FeedTab = (
    TAB_VALUES as string[]
  ).includes(tab as string)
    ? (tab as FeedTab)
    : "latest";

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const url = new URL(window.location.href);
      if (value === null) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, value);
      }
      router.replace(`${url.pathname}${url.search}`, { scroll: false });
    },
    [router],
  );

  return (
    <Layout
      height="fill"
      padding={0}
      content={
        <LayoutContent padding={4}>
          <HomeView
            tab={feedTab}
            posts={visiblePosts}
            topic={topic}
            page={page}
            followedCount={followed.size}
            onChangeTab={(next) => setParam("tab", next)}
            onChangePage={setPage}
            onClearTopic={() => setParam("topic", null)}
          />
        </LayoutContent>
      }
      end={
        <LayoutPanel width={300} label="Community rail" role="complementary" padding={0}>
          <HomeRail activeTag={topic} onTagSelect={(slug) => setParam("topic", slug)} />
        </LayoutPanel>
      }
    />
  );
}

export { PAGE_SIZE };
