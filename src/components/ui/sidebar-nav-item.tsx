"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/lib/utils";

const sidebarNavItemVariants = cva(
  "k-nav-item flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  {
    variants: {
      isActive: {
        true: "bg-accent-muted font-semibold text-accent",
        false: "text-primary hover:bg-tint-hover",
      },
    },
    defaultVariants: {
      isActive: false,
    },
  },
);

interface SidebarNavItemProps
  extends React.LinkHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof sidebarNavItemVariants> {
  href: string;
  children: React.ReactNode;
}

const SidebarNavItem = React.forwardRef<HTMLAnchorElement, SidebarNavItemProps>(
  ({ href, isActive = false, className, children, ...props }, ref) => {
    return (
      <Link
        href={href}
        ref={ref}
        aria-current={isActive ? "page" : undefined}
        className={cn(sidebarNavItemVariants({ isActive }), className)}
        {...props}
      >
        {children}
      </Link>
    );
  },
);
SidebarNavItem.displayName = "SidebarNavItem";

export { SidebarNavItem, sidebarNavItemVariants };
