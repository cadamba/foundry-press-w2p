"use client";

import Link from "next/link";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { AlertBanner, Button, Card, FormField, TextInput } from "@/components/ui";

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
      <Card padding="lg" className="shadow-sm">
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
          <AlertBanner tone="error" className="mt-4 py-2.5 text-xs">
            {error}
          </AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <FormField id="reg-fullname" label="Full Name">
            <TextInput
              id="reg-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Patel"
              className="py-2.5"
            />
          </FormField>

          <FormField id="reg-company" label="Company / Club (Optional)">
            <TextInput
              id="reg-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ridgeway Trail Collective"
              className="py-2.5"
            />
          </FormField>

          <FormField id="reg-email" label="Email Address">
            <TextInput
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="py-2.5"
            />
          </FormField>

          <FormField
            id="reg-password"
            label="Password (8+ chars, upper, lower & number)"
          >
            <TextInput
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="py-2.5"
            />
          </FormField>

          <Button type="submit" fullWidth disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </Button>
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
      </Card>
    </div>
  );
}
