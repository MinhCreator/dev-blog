import type { Metadata } from "next";
import { Suspense } from "react";
import HomeClient from "@/app/home-client";
import { StackItem, VStack } from "@astryxdesign/core/Stack";

export const metadata: Metadata = {
  title: "Kernel — where developers ship what they learn",
  description:
    "A developer community for technical articles, tutorials, and discussions. Read, write, and grow with 12,000 developers.",
};

function FeedSkeleton() {
  return (
    <VStack gap={4} className="min-h-full p-4">
      <StackItem className="h-8 w-64 rounded bg-muted" />
      <StackItem className="h-4 w-full max-w-xl rounded bg-muted" />
      <StackItem className="h-40 w-full rounded-xl bg-muted" />
      <StackItem className="h-10 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
      <StackItem className="h-24 w-full rounded bg-muted" />
    </VStack>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <HomeClient />
    </Suspense>
  );
}
