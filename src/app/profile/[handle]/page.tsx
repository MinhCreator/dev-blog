import { notFound } from "next/navigation";
import ProfileClient from "@/app/profile/[handle]/profile-client";
import { authors, getAuthorByHandle } from "@/lib/content";

export function generateStaticParams() {
  return Object.values(authors).map((author) => ({ handle: author.handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const author = getAuthorByHandle(handle);
  if (!author) return { title: "Not found" };
  return {
    title: `${author.name} (@${author.handle})`,
    description: author.bio,
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const author = getAuthorByHandle(handle);
  if (!author) {
    notFound();
  }
  return <ProfileClient author={author} />;
}
