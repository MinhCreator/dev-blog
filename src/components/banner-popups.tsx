"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";

export type BannerPopupStatus = "info" | "success" | "warning" | "error";

export type BannerPopupOptions = {
  status: BannerPopupStatus;
  title: string;
  description?: string;
  /** Auto-dismiss after this many ms. Defaults: info/success 5000, warning/error 0 (manual). */
  durationMs?: number;
};

type BannerPopup = BannerPopupOptions & { id: number };

type BannerPopupFn = (options: BannerPopupOptions) => number;

const BannerPopupContext = createContext<BannerPopupFn | null>(null);

/** Show a dismissable banner popup (info / success / warning / error). */
export function useBannerPopup(): BannerPopupFn {
  const ctx = useContext(BannerPopupContext);
  if (!ctx) {
    throw new Error("useBannerPopup must be used within BannerPopupProvider");
  }
  return ctx;
}

/** Convenience hooks for the common statuses. */
export function useBannerSuccess(): (title: string, description?: string) => number {
  const show = useBannerPopup();
  return useCallback(
    (title, description) => show({ status: "success", title, description }),
    [show],
  );
}

export function useBannerError(): (title: string, description?: string) => number {
  const show = useBannerPopup();
  return useCallback(
    (title, description) => show({ status: "error", title, description }),
    [show],
  );
}

export function BannerPopupProvider({ children }: { children: ReactNode }) {
  const [popups, setPopups] = useState<BannerPopup[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setPopups((current) => current.filter((popup) => popup.id !== id));
  }, []);

  const show = useCallback<BannerPopupFn>((options) => {
    const id = nextId.current++;
    setPopups((current) => [...current, { ...options, id }]);
    const duration =
      options.durationMs ??
      (options.status === "info" || options.status === "success" ? 5000 : 0);
    if (duration > 0) {
      setTimeout(() => dismiss(id), duration);
    }
    return id;
  }, [dismiss]);

  const value = useMemo(() => show, [show]);

  return (
    <BannerPopupContext.Provider value={value}>
      {children}
      {popups.length > 0 ? (
        <VStack
          gap={2}
          className="fixed right-4 top-4 z-50 w-full max-w-sm"
        >
          {popups.map((popup) => (
            <Banner
              key={popup.id}
              status={popup.status}
              title={popup.title}
              description={popup.description}
              isDismissable
              onDismiss={() => dismiss(popup.id)}
            />
          ))}
        </VStack>
      ) : null}
    </BannerPopupContext.Provider>
  );
}