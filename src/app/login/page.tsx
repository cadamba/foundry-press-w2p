"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { AlertBanner, Button, Card, FormField, TextInput } from "@/components/ui";

function LoginFormInner() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Invalid credentials.");

      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get("redirect");
      const target =
        redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : data.user.role === "admin"
            ? "/admin"
            : "/dashboard";
      window.location.assign(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card padding="lg" className="shadow-sm">
        <div className="font-mono-tech flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#176B4E]">
          <KeyRound className="h-4 w-4" />
          Secure Account Access
        </div>
        <h1 className="font-display mt-2 text-2xl font-bold text-[#121417]">
          Sign in to Foundry Press
        </h1>
        <p className="mt-1 text-sm text-[#5A606A]">
          Access saved designs, proof approvals, VAT invoices, and one-click
          reordering.
        </p>

        {error && (
          <AlertBanner tone="error" className="mt-4 py-2.5 text-xs">
            {error}
          </AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <FormField id="login-email" label="Email Address">
            <TextInput
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="py-2.5"
            />
          </FormField>

          <FormField id="login-password" label="Password">
            <div className="relative">
              <TextInput
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="py-2.5 pl-3 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-2.5 text-[#5A606A] hover:text-[#121417]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </FormField>

          <Button type="submit" fullWidth disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 border-t border-[#DFDAD0] pt-4 text-center text-xs text-[#5A606A]">
          New customer?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#176B4E] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
