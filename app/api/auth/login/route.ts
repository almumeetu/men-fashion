import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) {
      return NextResponse.json({ message: "Email and password are required." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return NextResponse.json(
        {
          message:
            "Email or password is incorrect. Check that this email is confirmed in the Supabase project connected to this deployment.",
        },
        { status: 401 },
      );
    }

    const adminClient = createSupabaseAdminClient();
    const { data: admin, error: adminError } = await adminClient
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (adminError) {
      await supabase.auth.signOut();
      console.error("Could not verify admin login:", adminError.message);
      return NextResponse.json({ message: "Could not verify admin access." }, { status: 500 });
    }
    if (!admin) {
      await supabase.auth.signOut();
      return NextResponse.json({ message: "This account does not have admin access." }, { status: 403 });
    }

    return NextResponse.json({ user: { id: data.user.id, email: data.user.email } });
  } catch (error) {
    console.error("Admin login failed:", error);
    return NextResponse.json({ message: "Admin login is not configured correctly." }, { status: 500 });
  }
}
