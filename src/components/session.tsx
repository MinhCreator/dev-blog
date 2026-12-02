"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authLogout,
  authMe,
  followProfile,
  getAccessToken,
  setAccessToken,
  type Author,
  type Post,
  unfollowProfile,
} from "@/lib/api";

const TOKEN_STORAGE_KEY = "devblog_access_token";
const BOOKMARKS_STORAGE_KEY = "devblog_bookmarks";
const HISTORY_STORAGE_KEY = "devblog_history";

type SessionContextValue = {
  isSignedIn: boolean;
  token: string | null;
  user: Author | null;
  loading: boolean;
  bookmarks: Post[];
  history: Post[];
  login: (accessToken: string, user: Author) => void;
  logout: () => void;
  signIn: () => void;
  signOut: () => void;
  toggleBookmark: (post: Post) => void;
  addToHistory: (post: Post) => void;
  isBookmarked: (postId: string) => boolean;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Author | null>(null);
  const [loading, setLoading] = useState(true);
  // Hydrate bookmarks/history from localStorage lazily so we never call
  // setState synchronously inside an effect (which React flags as cascading renders).
  const [bookmarks, setBookmarks] = useState<Post[]>(() => {
    if (typeof localStorage === "undefined") return [];
    try {
      const saved = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [history, setHistory] = useState<Post[]>(() => {
    if (typeof localStorage === "undefined") return [];
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Restore session on mount: if we have a stored access token, validate it
  // against /auth/me. This survives page refreshes.
  useEffect(() => {
    let cancelled = false;
    const restoreSession = async () => {
      try {
        const stored =
          typeof localStorage !== "undefined"
            ? localStorage.getItem(TOKEN_STORAGE_KEY)
            : null;
        const current = getAccessToken() || stored;
        if (current) {
          setAccessToken(current);
          setToken(current);
          const { user } = await authMe();
          setMe(user);
          setIsSignedIn(true);
        }
      } catch {
        // Token invalid or expired — clear everything so the user can re-sign in.
        setAccessToken(null);
        setToken(null);
        setMe(null);
        setIsSignedIn(false);
        if (typeof localStorage !== "undefined") {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist bookmarks whenever they change.
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Persist history whenever it changes.
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const login = useCallback(
    (accessToken: string, user: Author) => {
      setAccessToken(accessToken);
      setToken(accessToken);
      setMe(user);
      setIsSignedIn(true);
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authLogout();
    } catch {
      // Logout is idempotent: ignore network errors.
    }
    setAccessToken(null);
    setToken(null);
    setMe(null);
    setIsSignedIn(false);
    setBookmarks([]);
    setHistory([]);
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(BOOKMARKS_STORAGE_KEY);
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
  }, []);

  const signIn = useCallback(() => setIsSignedIn(true), []);
  const signOut = useCallback(() => setIsSignedIn(false), []);

  const toggleBookmark = useCallback(
    (post: Post) => {
      setBookmarks((current) => {
        const exists = current.some((p) => p.slug === post.slug);
        if (exists) {
          return current.filter((p) => p.slug !== post.slug);
        }
        return [...current, post];
      });
    },
    [],
  );

  const addToHistory = useCallback(
    (post: Post) => {
      setHistory((current) => {
        const exists = current.some((p) => p.slug === post.slug);
        if (exists) {
          // Move to front: remove old entry and re-add at top.
          return [post, ...current.filter((p) => p.slug !== post.slug)];
        }
        return [post, ...current];
      });
    },
    [],
  );

  const isBookmarked = useCallback(
    (postId: string) => {
      return bookmarks.some((p) => p.id === postId);
    },
    [bookmarks],
  );

  const value = useMemo(
    () => ({
      isSignedIn,
      token,
      user: me,
      loading,
      bookmarks,
      history,
      login,
      logout,
      signIn,
      signOut,
      toggleBookmark,
      addToHistory,
      isBookmarked,
    }),
    [
      isSignedIn,
      token,
      me,
      loading,
      bookmarks,
      history,
      login,
      logout,
      signIn,
      signOut,
      toggleBookmark,
      addToHistory,
      isBookmarked,
    ],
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
  toggleFollow: (handle: string) => void;
};

const FollowContext = createContext<FollowContextValue | null>(null);

export function FollowProvider({ children }: { children: ReactNode }) {
  const [followed, setFollowed] = useState<ReadonlySet<string>>(new Set());
  const { token } = useSession();

  const toggleFollow = useCallback(
    async (handle: string) => {
      const isCurrentlyFollowed = followed.has(handle);
      // Optimistic update
      setFollowed((current) => {
        const next = new Set(current);
        if (next.has(handle)) next.delete(handle);
        else next.add(handle);
        return next;
      });
      try {
        if (isCurrentlyFollowed) {
          await unfollowProfile(handle);
        } else {
          await followProfile(handle);
        }
      } catch {
        // Revert on failure
        setFollowed((current) => {
          const next = new Set(current);
          if (isCurrentlyFollowed) next.add(handle);
          else next.delete(handle);
          return next;
        });
      }
    },
    [followed, token],
  );

  const value = useMemo(
    () => ({ followed, toggleFollow }),
    [followed, toggleFollow],
  );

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
