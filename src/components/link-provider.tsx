"use client";

import NextLink from "next/link";
import { LinkProvider } from "@astryxdesign/core/Link";
import type { ReactNode } from "react";

// Astryx's SafeLink hands every link component a `to` prop alongside `href`.
// Next's Link forwards unknown props to the rendered anchor, which would add a
// client-only `to` attribute and break hydration. This shim drops it.
function NextLinkShim({
  to,
  ...props
}: React.ComponentProps<typeof NextLink> & { to?: unknown }) {
  void to;
  return <NextLink {...props} />;
}

export function AppLinkProvider({ children }: { children: ReactNode }) {
  return <LinkProvider component={NextLinkShim}>{children}</LinkProvider>;
}
