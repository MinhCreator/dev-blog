import type { Metadata } from "next";
import { Suspense } from "react";
import ExploreClient from "@/app/explore/explore-client";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Search articles, browse trending topics, meet featured developers, and join discussions across the Kernel community.",
};

function ExploreSkeleton() {
  return (
    <div className="flex min-h-full flex-col gap-4 p-4">
      <div className="h-8 w-48 rounded bg-muted" />
      <div className="h-11 w-full max-w-2xl rounded-lg bg-muted" />
      <div className="h-10 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <ExploreClient />
    </Suspense>
  );
}
