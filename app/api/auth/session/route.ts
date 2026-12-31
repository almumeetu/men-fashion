import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

export async function GET() {
  const { user, response } = await requireAdmin();
  if (response) return response;
  return NextResponse.json({ user: { id: user!.id, email: user!.email } });
}
