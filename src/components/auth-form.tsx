/* eslint-disable @typescript-eslint/no-explicit-any */
// This form intentionally uses `any` for flexible API response handling,
// matching the pattern in src/lib/api.ts.

"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authLogin, authRegister, type Author } from "@/lib/api";
import { useSession } from "@/components/session";
import { X, Eye, EyeOff, Check } from "lucide-react";
import { checkStrength, getStrengthText } from "@/lib/strengthChecker";
import { cn } from "@/lib/utils";
import {
  Divider,
  Heading,
  StackItem,
  Text,
  VStack,
  HStack,
} from "@astryxdesign/core";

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
    coverUrl: user.coverUrl ?? null,
    links: {
      github: user.github ?? user.links?.github ?? null,
      website: user.website ?? user.links?.website ?? null,
      twitter: user.twitter ?? user.links?.twitter ?? null,
    },
    followers: user.followers ?? 0,
    following: user.following ?? 0,
    notificationsEnabled: user.notificationsEnabled ?? true,
    joined: user.joined ?? user.createdAt ?? "",
  };
}

type Mode = "signin" | "register";

type FieldErrors = {
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
};

export function AuthForm({ onClose }: { onClose: () => void }) {
  const { login } = useSession();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  // reveal password
  const [isVisible, setIsVisible] = useState(false);
  const toggleVisibility = () => setIsVisible((prevState) => !prevState);
  // track which fields the user has touched (for on-blur validation)
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  // field-level validation errors
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const markTouched = useCallback((field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const switchMode = () => {
    setMode((prev) => (prev === "signin" ? "register" : "signin"));
    setPassword("");
    setIsVisible(false);
    setServerError("");
    setFieldErrors({});
    setTouched({});
  };

  // check password strength
  const strength = checkStrength(password);
  const strengthScore = useMemo(() => {
    return strength.filter((req) => req.met).length;
  }, [strength]);

  // validate a single field on blur
  const validateField = useCallback(
    (name: string, value: string): string | undefined => {
      if (name === "email") {
        if (!value.trim()) return "Email is required";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          return "Enter a valid email address";
        return undefined;
      }
      if (name === "password") {
        if (!value.trim()) return "Password is required";
        if (mode === "register" && strengthScore < 5)
          return "Password doesn't meet all requirements";
        return undefined;
      }
      if (name === "firstName" && mode === "register") {
        if (!value.trim()) return "First name is required";
        return undefined;
      }
      if (name === "lastName" && mode === "register") {
        if (!value.trim()) return "Last name is required";
        return undefined;
      }
      return undefined;
    },
    [mode, strengthScore],
  );

  // validate all fields; returns true if form is valid
  const validateAll = useCallback((): boolean => {
    const next: FieldErrors = {};
    if (!email.trim()) next.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      next.email = "Enter a valid email address";
    if (!password.trim()) next.password = "Password is required";
    else if (mode === "register" && strengthScore < 5)
      next.password = "Password doesn't meet all requirements";
    if (mode === "register" && !firstName.trim())
      next.firstName = "First name is required";
    if (mode === "register" && !lastName.trim())
      next.lastName = "Last name is required";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }, [email, password, firstName, lastName, mode, strengthScore]);

  const errorSummaryId = "auth-form-error-summary";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    const valid = validateAll();
    if (!valid) return;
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
      router.push(`/profile/${user.handle}`);
      onClose();
    } catch (err: any) {
      setServerError(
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

  const widthClasses: Record<number, string> = {
    0: "w-0",
    1: "w-1/5",
    2: "w-2/5",
    3: "w-3/5",
    4: "w-4/5",
    5: "w-full",
  };

  const fillClass =
    strengthScore <= 2
      ? "bg-[var(--color-error)]"
      : strengthScore <= 4
        ? "bg-[var(--color-accent)]"
        : "bg-[var(--color-success)]";

  return (
    <Form
      onSubmit={submit}
      className={
        "flex flex-col gap-4 p-5 min-w-0 max-w-md w-full rounded-md bg-[var(--color-background-card)] overflow-y-auto max-h-full no-scrollbar"
      }
    >
      <VStack gap={0}>
        <HStack
          justify="between"
          vAlign="center"
          wrap="wrap"
          gap={2}
          className="min-w-0"
        >
          <VStack gap={0} className="min-w-0">
            <Heading
              level={3}
              className="text-sm font-semibold leading-none text-[var(--color-text-primary)]"
            >
              {mode === "signin" ? "Sign in" : "Create account"}
            </Heading>
            {serverError && (
              <div
                id={errorSummaryId}
                role="alert"
                aria-live="polite"
                className="min-w-0 mt-1"
              >
                <Text className="text-error" size="sm">
                  {serverError}
                </Text>
              </div>
            )}
          </VStack>
          <StackItem className="shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close"
              className="h-8 w-8 p-0"
            >
              <X size={18} aria-hidden="true" />
            </Button>
          </StackItem>
        </HStack>
      </VStack>

      <VStack gap={2} className="min-w-0">
        <VStack gap={1} className="min-w-0">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => {
              markTouched("email");
              const err = validateField("email", email);
              setFieldErrors((prev) => ({ ...prev, email: err }));
            }}
            required
            aria-invalid={touched.email ? !!fieldErrors.email : undefined}
            aria-describedby={
              touched.email && fieldErrors.email ? "email-error" : undefined
            }
          />
          {touched.email && fieldErrors.email ? (
            <Text
              id="email-error"
              size="2xs"
              color="secondary"
              className="text-[var(--color-error)]"
            >
              {fieldErrors.email}
            </Text>
          ) : null}
        </VStack>

        {mode === "register" && (
          <>
            <VStack gap={1} className="min-w-0">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                onBlur={() => {
                  markTouched("firstName");
                  const err = validateField("firstName", firstName);
                  setFieldErrors((prev) => ({ ...prev, firstName: err }));
                }}
                aria-invalid={
                  touched.firstName ? !!fieldErrors.firstName : undefined
                }
                aria-describedby={
                  touched.firstName && fieldErrors.firstName
                    ? "firstName-error"
                    : undefined
                }
              />
              {touched.firstName && fieldErrors.firstName ? (
                <Text
                  id="firstName-error"
                  size="2xs"
                  color="secondary"
                  className="text-[var(--color-error)]"
                >
                  {fieldErrors.firstName}
                </Text>
              ) : null}
            </VStack>
            <VStack gap={1} className="min-w-0">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                onBlur={() => {
                  markTouched("lastName");
                  const err = validateField("lastName", lastName);
                  setFieldErrors((prev) => ({ ...prev, lastName: err }));
                }}
                aria-invalid={
                  touched.lastName ? !!fieldErrors.lastName : undefined
                }
                aria-describedby={
                  touched.lastName && fieldErrors.lastName
                    ? "lastName-error"
                    : undefined
                }
              />
              {touched.lastName && fieldErrors.lastName ? (
                <Text
                  id="lastName-error"
                  size="2xs"
                  color="secondary"
                  className="text-[var(--color-error)]"
                >
                  {fieldErrors.lastName}
                </Text>
              ) : null}
            </VStack>
          </>
        )}

        <VStack gap={1} className="min-w-0">
          <Label htmlFor="password">Password</Label>
          <StackItem className="relative min-w-0">
            <Input
              id="password"
              type={isVisible ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => {
                markTouched("password");
                const err = validateField("password", password);
                setFieldErrors((prev) => ({ ...prev, password: err }));
              }}
              required
              aria-invalid={
                touched.password ? !!fieldErrors.password : undefined
              }
              aria-label="Password"
              aria-describedby={
                [
                  touched.password && fieldErrors.password
                    ? "password-error"
                    : null,
                  mode === "register" ? "password-strength" : null,
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
            />

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleVisibility}
              aria-label={isVisible ? "Hide password" : "Show password"}
              aria-pressed={isVisible}
              aria-controls="password"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-1 text-[var(--color-text-secondary)] rounded-md focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] transition-colors hover:text-[var(--color-text-primary)] hover:bg-[var(--color-background-muted)]"
            >
              {isVisible ? (
                <EyeOff size={20} aria-hidden="true" />
              ) : (
                <Eye size={20} aria-hidden="true" />
              )}
            </Button>
          </StackItem>
          {touched.password && fieldErrors.password ? (
            <Text
              id="password-error"
              size="2xs"
              color="secondary"
              className="text-[var(--color-error)]"
            >
              {fieldErrors.password}
            </Text>
          ) : null}
          {mode === "register" && (
            <>
              <div
                role="progressbar"
                aria-valuenow={strengthScore}
                aria-valuemin={0}
                aria-valuemax={5}
                aria-label="Password strength"
                className="mb-4 h-1 w-full overflow-hidden rounded-full bg-[var(--color-background-muted)]"
              >
                <div
                  className={cn(
                    "h-full transition-all duration-500 ease-out",
                    fillClass,
                    widthClasses[strengthScore],
                  )}
                />
              </div>

              <Text
                id="password-strength"
                type="supporting"
                size="sm"
                className="mb-[-1px] mt-[-1em] text-[var(--color-text-primary)]"
              >
                {getStrengthText(strengthScore)}. Must contain:
              </Text>

              <ul className="space-y-[-1px]" aria-label="Password requirements">
                {strength.map((req, index) => (
                  <li key={index} className="flex items-center space-x-2">
                    {req.met ? (
                      <Check
                        size={16}
                        className="text-[var(--color-success)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <X
                        size={16}
                        className="text-[var(--color-text-secondary)]"
                        aria-hidden="true"
                      />
                    )}
                    <Text
                      type="code"
                      size="2xs"
                      className={cn(
                        req.met
                          ? "text-[var(--color-success)]"
                          : "text-[var(--color-text-secondary)]",
                      )}
                    >
                      {req.text}
                      <Text className="sr-only">
                        {req.met
                          ? " - Requirement met"
                          : " - Requirement not met"}
                      </Text>
                    </Text>
                  </li>
                ))}
              </ul>
            </>
          )}
        </VStack>

        <Button
          type="submit"
          variant="default"
          size="sm"
          className="w-full"
          disabled={loading || !email || !password}
          aria-busy={loading}
        >
          {loading
            ? mode === "signin"
              ? "Signing in…"
              : "Creating account…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </Button>
      </VStack>

      <Divider className="my-0" />

      {/* <VStack gap={1} className="min-w-0">
        <HStack
          gap={1}
          vAlign="center"
          className={cn(
            mode === "signin" ? "hidden" : "",
            "text-sm text-[var(--color-text-secondary)] mt-2",
          )}
        >
          <Text>Already have an account?</Text>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode("signin")}
            disabled={mode === "signin"}
          >
            Sign in
          </Button>
        </HStack>
      </VStack>

      <VStack gap={1} className="min-w-0">
        <HStack
          gap={1}
          vAlign="center"
          className={cn(
            mode === "register" ? "hidden" : "",
            "text-sm text-[var(--color-text-secondary)]",
          )}
        >
          <Text>New to Kernel?</Text>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode("register")}
            disabled={mode === "register"}
          >
            Create account
          </Button>
        </HStack>
      </VStack> */}

      <VStack gap={1} className="min-w-0">
        <HStack
          gap={1}
          vAlign="center"
          className={"text-sm text-[var(--color-text-secondary)] mt-1"}
        >
          <Text>
            {mode === "register"
              ? "Already have an account?"
              : "New to Kernel?"}
          </Text>
          <Button variant="outline" size="sm" onClick={switchMode}>
            {mode === "register" ? "Sign in" : "Create account"}
          </Button>
        </HStack>
      </VStack>
    </Form>
  );
}
