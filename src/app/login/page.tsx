"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { AlertCircle, Eye, EyeOff, KeyRound } from "lucide-react";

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
      <div className="rounded-xl border border-[#DFDAD0] bg-white p-6 shadow-sm sm:p-8">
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
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-xs font-semibold text-[#121417]"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2.5 text-sm focus:border-[#176B4E] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-xs font-semibold text-[#121417]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#DFDAD0] py-2.5 pl-3 pr-10 text-sm focus:border-[#176B4E] focus:outline-none"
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
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#B83B14] py-2.5 text-sm font-semibold text-white transition hover:bg-[#9D3110] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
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
      </div>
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
