import type { Metadata } from "next";
import { Suspense } from "react";
import HomeClient from "@/app/home-client";

export const metadata: Metadata = {
  title: "Kernel — where developers ship what they learn",
  description:
    "A developer community for technical articles, tutorials, and discussions. Read, write, and grow with 12,000 developers.",
};

function FeedSkeleton() {
  return (
    <div className="flex min-h-full flex-col gap-4 p-4">
      <div className="h-8 w-64 rounded bg-muted" />
      <div className="h-4 w-full max-w-xl rounded bg-muted" />
      <div className="h-40 w-full rounded-xl bg-muted" />
      <div className="h-10 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <HomeClient />
    </Suspense>
  );
}
