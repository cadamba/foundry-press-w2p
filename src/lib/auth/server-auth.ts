import { NextResponse } from "next/server";
import { getStore } from "@/lib/data";
import { UserProfile } from "@/lib/domain/types";
import { readSessionFromCookies } from "./session";

export async function getCurrentUser(): Promise<UserProfile | null> {
  const session = await readSessionFromCookies();
  if (!session) return null;
  const store = getStore();
  const user = await store.findUserById(session.userId);
  return user;
}

export async function requireUser(): Promise<
  { user: UserProfile; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export async function requireAdmin(): Promise<
  { user: UserProfile; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const auth = await requireUser();
  if (auth.errorResponse) return auth;
  if (auth.user.role !== "admin") {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: Administrator role required." },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user, errorResponse: null };
}
