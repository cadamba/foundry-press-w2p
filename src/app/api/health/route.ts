import { NextResponse } from "next/server";
import { getStore, isSupabaseConfigured } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    const divisions = await store.listDivisions();
    return NextResponse.json({
      ok: true,
      storageMode: isSupabaseConfigured() ? "supabase" : "local",
      divisions: divisions.length,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Health check failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
