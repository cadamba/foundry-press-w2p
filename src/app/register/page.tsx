"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, UserPlus } from "lucide-react";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, companyName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed.");
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Flush RSC Router Cache across auth cookie boundary
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-[#DFDAD0] bg-white p-6 shadow-sm sm:p-8">
        <div className="font-mono-tech flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#176B4E]">
          <UserPlus className="h-4 w-4" />
          New Customer Account
        </div>
        <h1 className="font-display mt-2 text-2xl font-bold">
          Create your print account
        </h1>
        <p className="mt-1 text-sm text-[#5A606A]">
          Save templates, review versioned proofs, download tax invoices, and
          reorder in one click.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-fullname" className="mb-1 block text-xs font-semibold">Full Name</label>
            <input
              id="reg-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Patel"
              className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2.5 text-sm focus:border-[#176B4E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-company" className="mb-1 block text-xs font-semibold">
              Company / Club (Optional)
            </label>
            <input
              id="reg-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ridgeway Trail Collective"
              className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2.5 text-sm focus:border-[#176B4E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2.5 text-sm focus:border-[#176B4E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1 block text-xs font-semibold">
              Password (8+ chars, upper, lower &amp; number)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2.5 text-sm focus:border-[#176B4E] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#B83B14] py-2.5 text-sm font-semibold text-white transition hover:bg-[#9D3110] disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#5A606A]">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#176B4E] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
