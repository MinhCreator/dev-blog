"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authors, currentUser } from "@/lib/content";
import type { Author } from "@/lib/content";

type SessionContextValue = {
  isSignedIn: boolean;
  user: Author;
  signIn: () => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);

  const signIn = useCallback(() => setIsSignedIn(true), []);
  const signOut = useCallback(() => setIsSignedIn(false), []);

  const value = useMemo(
    () => ({
      isSignedIn,
      user: authors[currentUser.authorId],
      signIn,
      signOut,
    }),
    [isSignedIn, signIn, signOut],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used inside SessionProvider");
  }
  return context;
}

type FollowContextValue = {
  followed: ReadonlySet<string>;
  toggleFollow: (authorId: string) => void;
};

const FollowContext = createContext<FollowContextValue | null>(null);

export function FollowProvider({ children }: { children: ReactNode }) {
  const [followed, setFollowed] = useState<ReadonlySet<string>>(
    new Set(["kenji", "lila"]),
  );

  const toggleFollow = useCallback((authorId: string) => {
    setFollowed((current) => {
      const next = new Set(current);
      if (next.has(authorId)) next.delete(authorId);
      else next.add(authorId);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ followed, toggleFollow }), [followed, toggleFollow]);

  return (
    <FollowContext.Provider value={value}>{children}</FollowContext.Provider>
  );
}

export function useFollow() {
  const context = useContext(FollowContext);
  if (!context) {
    throw new Error("useFollow must be used inside FollowProvider");
  }
  return context;
}
