import type { Metadata } from "next";
import WriteClient from "@/app/write/write-client";

export const metadata: Metadata = {
  title: "Write an article",
  description:
    "A distraction-free markdown editor for publishing technical articles to the Kernel community.",
};

export default function WritePage() {
  return <WriteClient />;
}
