import type { Metadata } from "next";
import { Suspense } from "react";
import ExploreClient from "@/app/explore/explore-client";
import { StackItem, VStack } from "@astryxdesign/core/Stack";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Search articles, browse trending topics, meet featured developers, and join discussions across the Kernel community.",
};

function ExploreSkeleton() {
  return (
    <VStack gap={4} className="min-h-full p-4">
      <StackItem className="h-8 w-48 rounded bg-muted" />
      <StackItem className="h-11 w-full max-w-2xl rounded-lg bg-muted" />
      <StackItem className="h-10 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
    </VStack>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <ExploreClient />
    </Suspense>
  );
}
