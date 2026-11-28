import type { Metadata } from "next";
import SettingsClient from "./settings-client";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your Kernel account settings.",
};

export default function SettingsPage() {
  return <SettingsClient />;
}
