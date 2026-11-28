import { notFound } from "next/navigation";
import ProfileClient from "@/app/profile/[handle]/profile-client";
import { getProfile } from "@/lib/api";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  let author;
  try {
    author = await getProfile(handle);
  } catch {
    return { title: "Not found" };
  }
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
  let author;
  try {
    author = await getProfile(handle);
  } catch {
    notFound();
  }
  if (!author) {
    notFound();
  }
  return <ProfileClient author={author} />;
}
