"use client";

import * as React from "react";
import * as NavigationMenuPrimitive from "@radix-ui/react-navigation-menu";
import { cn } from "@/lib/utils";

export const NavigationMenu = NavigationMenuPrimitive.Root;
export const NavigationMenuList = NavigationMenuPrimitive.List;
export const NavigationMenuItem = NavigationMenuPrimitive.Item;
export const NavigationMenuTrigger = NavigationMenuPrimitive.Trigger;
export const NavigationMenuContent = NavigationMenuPrimitive.Content;

export const NavigationMenuContentComp = ({
  className,
  children,
  ...props
}: {
  className?: string;
  children?: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<typeof NavigationMenuContent>, "className">) =>
  React.createElement(
    NavigationMenuContent,
    { className: cn("flex w-64 flex-col gap-1 p-1", className), ...props },
    children,
  );

export const NavigationMenuItemComp = ({
  className,
  ...props
}: {
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<typeof NavigationMenuItem>, "className">) =>
  React.createElement(
    NavigationMenuItem,
    { className: cn("relative", className), ...props },
  );

export const NavigationMenuTriggerComp = ({
  className,
  children,
  ...props
}: {
  className?: string;
  children?: React.ReactNode;
} & Omit<
  React.ComponentPropsWithoutRef<typeof NavigationMenuTrigger>,
  "className" | "children" | "asChild"
>) =>
  React.createElement(
    NavigationMenuTrigger,
    {
      className: cn(
        "rounded-md px-3 py-2 text-sm font-medium transition-colors focus:bg-accent focus:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground",
        className,
      ),
      ...props,
    },
    children,
  );
