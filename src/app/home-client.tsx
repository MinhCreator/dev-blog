"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import HomeView, { type FeedTab, PAGE_SIZE } from "@/components/home-view";
import { HomeRail } from "@/components/home-rail";
import { listPosts, type Post } from "@/lib/api";
import { useFollow, useSession } from "@/components/session";

const TAB_VALUES: FeedTab[] = ["for-you", "following", "latest", "trending"];
const EXTRA_TABS = ["bookmarks", "history"] as const;
type ExtraTab = (typeof EXTRA_TABS)[number];

function score(post: Post): number {
  return post.reactions + post.comments * 4;
}

function byDate(a: Post, b: Post): number {
  return (
    new Date(b.publishedAt ?? "").getTime() -
    new Date(a.publishedAt ?? "").getTime()
  );
}

export default function HomeClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { followed } = useFollow();
  const { bookmarks, history, addToHistory } = useSession();

  const rawTab = searchParams.get("tab") ?? searchParams.get("sort") ?? "for-you";
  const tab: FeedTab | ExtraTab = (
    [...TAB_VALUES, ...EXTRA_TABS] as string[]
  ).includes(rawTab)
    ? (rawTab as FeedTab | ExtraTab)
    : "for-you";
  const topic = searchParams.get("topic") ?? undefined;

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

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  // For bookmarks/history tabs, use session-stored posts instead of the API.
  const storedPosts = tab === "bookmarks" ? bookmarks : history;

  useEffect(() => {
    // Skip API fetch for bookmarks/history — data lives in session/localStorage.
    if (tab === "bookmarks" || tab === "history") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    listPosts({
      tag: topic,
      sort: tab === "trending" ? "trending" : "latest",
      page,
      limit: PAGE_SIZE,
    })
      .then(({ data }) => {
        if (!cancelled) {
          setPosts(data);
          setHasLoadError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPosts([]);
          setHasLoadError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, topic, page]);

  const visiblePosts = useMemo(() => {
    // For bookmarks/history, use stored posts directly.
    const list = tab === "bookmarks" || tab === "history" ? storedPosts : [...posts];
    switch (tab) {
      case "following": {
        if (followed.size === 0) return [];
        return list
          .filter((post) => post.author && followed.has(post.author.handle))
          .sort(byDate);
      }
      case "latest":
        return list.sort(byDate);
      case "trending":
        return list.sort((a, b) => score(b) - score(a));
      case "bookmarks":
        return [...list].sort(byDate);
      case "history":
        return [...list].sort(byDate);
      case "for-you":
      default:
        return list.sort((a, b) => {
          const aBoost = (a.isStaffPick ? 2 : 0) + (a.isFeatured ? 1 : 0);
          const bBoost = (b.isStaffPick ? 2 : 0) + (b.isFeatured ? 1 : 0);
          if (aBoost !== bBoost) return bBoost - aBoost;
          return byDate(a, b);
        });
    }
  }, [tab, posts, followed, storedPosts]);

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

  if (loading) {
    return (
      <Layout height="fill" padding={0} content={<LayoutContent padding={4} />}>
        <HomeRail activeTag={topic} onTagSelect={(slug) => setParam("topic", slug)} />
      </Layout>
    );
  }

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
            hasLoadError={hasLoadError && tab !== "bookmarks" && tab !== "history"}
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
