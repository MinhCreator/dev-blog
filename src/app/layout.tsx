import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import { AppTheme } from "@/components/theme-provider";
import { AppLinkProvider } from "@/components/link-provider";
import { SessionProvider, FollowProvider } from "@/components/session";
import { SiteShell } from "@/components/site-shell";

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
    <div className="flex min-h-dvh flex-col">
      <nav className="h-14 border-b border-border bg-surface px-4">
        <span className="h-6 w-24 rounded bg-muted" />
      </nav>
      <main className="flex-1">
        <div className="mb-3 h-4 w-1/3 rounded bg-muted" />
        <div className="mb-3 h-4 w-full rounded bg-muted" />
        <div className="mb-3 h-4 w-full rounded bg-muted" />
        <div className="mb-3 h-4 w-full rounded bg-muted" />
      </main>
    </div>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-dvh">
        <AppTheme>
          <AppLinkProvider>
            <SessionProvider>
              <FollowProvider>
                <Suspense fallback={<ShellSkeleton />}>
                  <SiteShell>{children}</SiteShell>
                </Suspense>
              </FollowProvider>
            </SessionProvider>
          </AppLinkProvider>
        </AppTheme>
      </body>
    </html>
  );
}
