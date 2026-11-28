"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/lib/utils";

const sidebarNavItemVariants = cva(
  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
  {
    variants: {
      isActive: {
        true: "bg-accent text-accent-foreground",
        false: "",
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
