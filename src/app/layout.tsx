import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@uiw/react-markdown-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";
import "./globals.css";
import { AppTheme } from "@/components/theme-provider";
import { AppLinkProvider } from "@/components/link-provider";
import { BannerPopupProvider } from "@/components/banner-popups";
import { SessionProvider, FollowProvider } from "@/components/session";
import { SiteShell } from "@/components/site-shell";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { ToastViewport } from "@astryxdesign/core/Toast";

export const metadata: Metadata = {
  title: {
    default: "Kernel — where developers ship what they learn",
    template: "%s · Kernel",
  },
  description:
    "A developer community for technical articles, tutorials, open-source write-ups, and discussions. Publish what you learn.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

function ShellSkeleton() {
  return (
    <VStack gap={0} className="min-h-dvh">
      <HStack gap={0} className="h-14 border-b border-border bg-surface px-4">
        <StackItem className="h-6 w-24 rounded bg-muted" />
      </HStack>
      <VStack gap={3} className="flex-1 p-4">
        <StackItem className="mb-3 h-4 w-1/3 rounded bg-muted" />
        <StackItem className="mb-3 h-4 w-full rounded bg-muted" />
        <StackItem className="mb-3 h-4 w-full rounded bg-muted" />
        <StackItem className="mb-3 h-4 w-full rounded bg-muted" />
      </VStack>
    </VStack>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-dvh">
        <AppTheme>
          <AppLinkProvider>
            <BannerPopupProvider>
              <SessionProvider>
                <FollowProvider>
                  <Suspense fallback={<ShellSkeleton />}>
                    <SiteShell>{children}</SiteShell>
                    <ToastViewport />
                  </Suspense>
                </FollowProvider>
              </SessionProvider>
            </BannerPopupProvider>
          </AppLinkProvider>
        </AppTheme>
      </body>
    </html>
  );
}
