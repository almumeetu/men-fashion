import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "./server";
import { createSupabaseAdminClient } from "./admin";

export async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      user: null,
      response: NextResponse.json({ message: "Authentication required." }, { status: 401 }),
    };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: admin, error: adminError } = await adminClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    console.error("Could not verify admin access:", adminError.message);
    return {
      user: null,
      response: NextResponse.json({ message: "Could not verify admin access." }, { status: 500 }),
    };
  }

  if (!admin) {
    return {
      user: null,
      response: NextResponse.json({ message: "Admin access required." }, { status: 403 }),
    };
  }

  return { user, response: null };
}
