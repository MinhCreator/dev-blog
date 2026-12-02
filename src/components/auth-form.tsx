"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authLogin, authRegister, type Author } from "@/lib/api";
import { useSession } from "@/components/session";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

function toAuthor(user: any): Author {
  const name =
    user.name ??
    ((user.firstName ?? "") + " " + (user.lastName ?? "")).trim() ??
    user.email ??
    "User";
  return {
    id: user.id,
    email: user.email ?? null,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    name,
    handle: user.handle ?? user.email ?? String(user.id),
    role: user.role,
    bio: user.bio ?? "",
    location: user.location ?? "",
    avatarUrl: user.avatarUrl ?? null,
    links: {
      github: user.github ?? user.links?.github ?? null,
      website: user.website ?? user.links?.website ?? null,
      twitter: user.twitter ?? user.links?.twitter ?? null,
    },
    followers: user.followers ?? 0,
    following: user.following ?? 0,
    joined: user.joined ?? user.createdAt ?? "",
  };
}

type Mode = "signin" | "register";

export function AuthForm({ onClose }: { onClose: () => void }) {
  const { login } = useSession();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let user: Author;
      if (mode === "signin") {
        const { accessToken, user: loggedInUser } = await authLogin({
          email,
          password,
        });
        user = toAuthor(loggedInUser);
        login(accessToken, user);
      } else {
        const { accessToken, user: registeredUser } = await authRegister({
          email,
          password,
          firstName: firstName || undefined,
          lastName: lastName || undefined,
        });
        user = toAuthor(registeredUser);
        login(accessToken, user);
      }
      // Redirect to the user's profile after successful sign in / sign up.
      router.push(`/profile/${user.handle}`);
      onClose();
    } catch (err: any) {
      // setError(err?.message ?? "Something went wrong. Try again.");
      setError(
        err?.details
          ? err.details
              .map(
                (d: { field: string; message: string }) =>
                  `${d.field}: ${d.message}`,
              )
              .join(" ")
          : (err?.message ?? "Something went wrong. Try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form
      onSubmit={submit}
      className="flex flex-col gap-4 p-6 min-w-0 max-w-md w-full rounded-l bg-[var(--color-background-card)]"
    >
      {/* <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold leading-none text-[var(--color-text-primary)]">
          {mode === "signin" ? "Sign in" : "Create account"}
        </h3>
        {error && (
          <p className="text-sm text-[var(--color-text-secondary)]">{error}</p>
        )}
      </div> */}
      <div className="flex flex-col gap-0 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-sm font-semibold leading-none text-[var(--color-text-primary)]">
            {mode === "signin" ? "Sign in" : "Create account"}
          </h3>
          {error && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              {error}
            </p>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close" className={cn("h-sm w-auto", mode === "signin" ? "hidden" : "")}>
          <X size={25} />
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {mode === "register" && (
          <>
            <div className="flex flex-col gap-1">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </>
        )}
        <Button
          type="submit"
          variant="default"
          size="sm"
          className="w-full"
          disabled={loading || !email || !password}
        >
          {mode === "signin" ? "Sign in" : "Create account"}
        </Button>
      </div>
      <div className="h-px bg-[var(--color-border)] my-0" />
      <div className="flex items-center gap-1 text-sm text-[var(--color-text-secondary)] mt-[-1em]">
        <span>Already have an account?</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMode("signin")}
          disabled={mode === "signin"}
        >
          Sign in
        </Button>
      </div>
      <div className="flex items-center gap-1 text-sm text-[var(--color-text-secondary)] mt-0">
        <span>New to Kernel?</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMode("register")}
          disabled={mode === "register"}
        >
          Create account
        </Button>
      </div>
      <div className="flex justify-end mt-1">
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </Form>
  );
}
