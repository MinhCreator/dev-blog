"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogOverlay = DialogPrimitive.Overlay;
const DialogContent = DialogPrimitive.Content;

const DialogContentVariants = cva(
  "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 sm:rounded-lg",
);

const DialogOverlayVariants = cva(
  "fixed inset-0 z-40 bg-background/80 backdrop-blur-sm duration-200",
);

interface SheetProps
  extends DialogPrimitive.DialogProps,
    VariantProps<typeof DialogContentVariants> {
  children?: React.ReactNode;
  className?: string;
}

const Sheet: React.FC<SheetProps> = ({ children, className, ...props }) => (
  <Dialog {...props}>
    <DialogOverlay className={DialogOverlayVariants()} />
    <DialogContent className={cn(DialogContentVariants(), className)}>
      {children}
    </DialogContent>
  </Dialog>
);

Sheet.displayName = "Sheet";

const SheetTrigger = DialogTrigger;
const SheetContent = DialogContent;

export {
  Sheet,
  SheetTrigger,
  SheetContent,
};
