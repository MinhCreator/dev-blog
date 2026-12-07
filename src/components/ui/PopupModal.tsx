"use client";
import { cn } from "@/lib/utils";
import * as React from "react";

export type PopupModalProps = React.DialogHTMLAttributes<HTMLDialogElement>;

const PopupModal = React.forwardRef<HTMLDialogElement, PopupModalProps>(
  function PopupModal(props, ref) {
    return (
      <dialog
        {...props}
        ref={ref}
        tabIndex={-1}
        className={cn(
          "overflow-y-auto overflow-x-hidden fixed top-0 right-0 left-0 z-50 justify-center items-center w-full md:inset-0 h-[calc(100%-1rem)] max-h-full",
          props.className,
        )}
      >
        {props.children}
      </dialog>
    );
  },
);

PopupModal.displayName = "PopupModal";

export { PopupModal };
