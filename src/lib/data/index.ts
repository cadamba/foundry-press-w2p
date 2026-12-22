import { LocalFileDataStore } from "./local-store";
import { SupabaseDataStore } from "./supabase-store";
import { DataStore } from "./types";

let cachedStore: DataStore | null = null;
let cachedMode: "supabase" | "local" | null = null;

export function isSupabaseConfigured(): boolean {
  if (process.env.FORCE_LOCAL_STORE === "true") return false;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getStore(): DataStore {
  const desiredMode = isSupabaseConfigured() ? "supabase" : "local";
  if (cachedStore && cachedMode === desiredMode) return cachedStore;

  if (desiredMode === "supabase") {
    cachedStore = new SupabaseDataStore(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  } else {
    cachedStore = new LocalFileDataStore();
  }
  cachedMode = desiredMode;
  return cachedStore;
}
