"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authLogin, authRegister, type Author } from "@/lib/api";
import { useSession } from "@/components/session";
import { X, Eye, EyeOff, Check } from "lucide-react";
import {
  checkStrength,
  getStrengthColor,
  getStrengthText,
} from "@/lib/strengthChecker";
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
  // reveal password
  const [isVisible, setIsVisible] = useState(false);
  const toggleVisibility = () => setIsVisible((prevState) => !prevState);

  // check password strength
  const strength = checkStrength(password);

  const strengthScore = useMemo(() => {
    return strength.filter((req) => req.met).length;
  }, [strength]);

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
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          aria-label="Close"
          className={cn("h-sm w-auto", mode === "signin" ? "hidden" : "")}
        >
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
        </div>
        <div className="flex flex-col gap-1 relative">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type={isVisible ? "text" : "password"}
            placeholder="••••••••"
            value={password}
            aria-invalid={strengthScore < 5}
            aria-label="Password"
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            className="absolute inset-y-[2.3rem] end-0 flex items-center z-20 px-2.5 cursor-pointer text-gray-400 rounded-e-md focus:outline-none focus-visible:text-indigo-500 hover:text-indigo-500 transition-colors"
            type="button"
            onClick={toggleVisibility}
            aria-label={isVisible ? "Hide password" : "Show password"}
            aria-pressed={isVisible}
            aria-controls="password"
          >
            {isVisible ? (
              <EyeOff size={20} aria-hidden="true" />
            ) : (
              <Eye size={20} aria-hidden="true" />
            )}
          </button>
          {/* Password strength progress bar */}
          <div
            className={cn(
              mode === "register" ? "" : "hidden",
              "h-1 w-full bg-gray-200 rounded-full overflow-hidden mb-4",
            )}
            role="progressbar"
            aria-valuenow={strengthScore}
            aria-valuemin={0}
            aria-valuemax={5}
            aria-label="Password strength"
          >
            <div
              className={`h-full ${getStrengthColor(strengthScore)} transition-all duration-500 ease-out`}
              style={{ width: `${(strengthScore / 5) * 100}%` }}
            ></div>
          </div>

          {/* Password strength description */}
          <p
            id="password-strength"
            className={cn(
              mode === "register" ? "" : "hidden",
              "text-sm font-medium text-gray-700 mb-2",
            )}
          >
            {getStrengthText(strengthScore)}. Must contain:
          </p>

          {/* Password requirements list */}
          <ul
            className={cn(mode === "register" ? "" : "hidden", "space-y-1")}
            aria-label="Password requirements"
          >
            {strength.map((req, index) => (
              <li key={index} className="flex items-center space-x-2">
                {req.met ? (
                  <Check
                    size={16}
                    className="text-emerald-500"
                    aria-hidden="true"
                  />
                ) : (
                  <X size={16} className="text-gray-400" aria-hidden="true" />
                )}
                <span
                  className={`text-xs ${req.met ? "text-emerald-600" : "text-gray-500"}`}
                >
                  {req.text}
                  <span className="sr-only">
                    {req.met ? " - Requirement met" : " - Requirement not met"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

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
