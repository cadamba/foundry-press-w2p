"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Layers,
  LogOut,
  Menu,
  Printer,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { UserProfile } from "@/lib/domain/types";

export function SiteHeader() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const hasFetchedRef = useRef(false);

  const syncUser = useCallback(() => {
    fetch("/api/auth/me", { cache: "no-cache" })
      .then((r) => r.json())
      .then((data) => {
        setUser(data.user ?? null);
      })
      .catch(() => {
        setUser(null);
      });
  }, []);

  useEffect(() => {
    // Sync on first mount or when visiting authenticated/auth-boundary routes
    const isAuthBoundary =
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/admin") ||
      pathname === "/login" ||
      pathname === "/register";
    if (!hasFetchedRef.current || isAuthBoundary) {
      hasFetchedRef.current = true;
      syncUser();
    }
  }, [pathname, syncUser]);

  useEffect(() => {
    const onAuthChanged = () => syncUser();
    window.addEventListener("foundry:auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("foundry:auth-changed", onAuthChanged);
    };
  }, [syncUser]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Flush RSC Router Cache across auth cookie boundary
    window.location.assign("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFDAD0] bg-[#F5F2EB]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#121417] text-[#F5F2EB] transition-transform group-hover:-translate-y-0.5">
              <Printer className="h-4.5 w-4.5 text-[#D65127]" />
            </span>
            <div className="leading-tight">
              <span className="font-display block text-base font-bold tracking-tight text-[#121417]">
                FOUNDRY PRESS
              </span>
              <span className="font-mono-tech block text-[10px] uppercase tracking-[0.16em] text-[#5A606A]">
                Custom Print Studio
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/#divisions"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-[#121417]/80 hover:bg-[#EAE5DB] hover:text-[#121417]"
            >
              Products
            </Link>
            <Link
              href="/#calculator"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-[#121417]/80 hover:bg-[#EAE5DB] hover:text-[#121417]"
            >
              Pricing
            </Link>
            <Link
              href="/#gallery"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-[#121417]/80 hover:bg-[#EAE5DB] hover:text-[#121417]"
            >
              Gallery
            </Link>
            <Link
              href="/configure/tyvek-marathon-bibs"
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                pathname.startsWith("/configure")
                  ? "bg-[#176B4E] text-white"
                  : "text-[#176B4E] hover:bg-[#176B4E]/10"
              }`}
            >
              Design Studio
            </Link>
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#121417] bg-[#121417] px-3 py-1.5 text-xs font-semibold text-[#F5F2EB] hover:bg-[#23272D]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#D65127]" />
                  Production Console
                </Link>
              )}
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#DFDAD0] bg-white px-3 py-1.5 text-xs font-semibold text-[#121417] hover:border-[#121417]"
              >
                <User className="h-3.5 w-3.5 text-[#176B4E]" />
                {user.fullName.split(" ")[0]} · Dashboard
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-[#5A606A] hover:bg-[#EAE5DB] hover:text-[#121417]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-[#121417] hover:bg-[#EAE5DB]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B83B14] px-3.5 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#9D3110]"
              >
                <Layers className="h-3.5 w-3.5" />
                Start Order
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="inline-flex items-center justify-center rounded-md border border-[#DFDAD0] bg-white p-2 text-[#121417] md:hidden"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[#DFDAD0] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/#divisions"
              onClick={() => setMenuOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium hover:bg-[#F5F2EB]"
            >
              Products
            </Link>
            <Link
              href="/#calculator"
              onClick={() => setMenuOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium hover:bg-[#F5F2EB]"
            >
              Instant Pricing
            </Link>
            <Link
              href="/configure/tyvek-marathon-bibs"
              onClick={() => setMenuOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#176B4E] hover:bg-[#F5F2EB]"
            >
              Design Studio
            </Link>
            <div className="my-1 border-t border-[#DFDAD0]" />
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md bg-[#F5F2EB] px-3 py-2 text-sm font-semibold"
                >
                  Customer Dashboard ({user.email})
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md bg-[#121417] px-3 py-2 text-sm font-semibold text-white"
                  >
                    Admin Production Console
                  </Link>
                )}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                  className="rounded-md px-3 py-2 text-left text-sm font-medium text-[#B83B14]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-md border border-[#DFDAD0] py-2 text-center text-sm font-semibold"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-md bg-[#B83B14] py-2 text-center text-sm font-semibold text-white hover:bg-[#9D3110]"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
