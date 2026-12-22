import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";

const updateRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["customer", "admin"]),
});

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const store = getStore();
  const users = await store.listUsers();
  return NextResponse.json({ users });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const json = await request.json();
  const parsed = updateRoleSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user role update." }, { status: 400 });
  }

  if (parsed.data.userId === auth.user.id && parsed.data.role !== "admin") {
    return NextResponse.json(
      { error: "Cannot demote your own active administrator session." },
      { status: 400 }
    );
  }

  const store = getStore();
  const updated = await store.updateUserRole(parsed.data.userId, parsed.data.role);
  if (!updated) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({ user: updated });
}
