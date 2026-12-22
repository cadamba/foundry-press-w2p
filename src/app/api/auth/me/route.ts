import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  companyName: z.string().max(120).optional(),
  vatNumber: z.string().max(40).optional(),
  phone: z.string().max(40).optional(),
  shippingAddress: z.string().max(300).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json(
    { user },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  const json = await request.json();
  const parsed = updateProfileSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile update." },
      { status: 400 }
    );
  }

  const store = getStore();
  const updated = await store.updateUserProfile(auth.user.id, parsed.data);
  return NextResponse.json({ user: updated });
}
