import type { Metadata } from "next";
import AdminClient from "./admin-client";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Kernel administration overview, users, and audit log.",
};

export default function AdminPage() {
  return <AdminClient />;
}
