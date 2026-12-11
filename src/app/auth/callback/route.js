import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request) {
const { searchParams, origin } = new URL(request.url);
const code = searchParams.get("code");
const next = searchParams.get("next") ?? "/events";
const requestedRole = searchParams.get("role");

if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
        cookies: {
        getAll() {
            return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
            );
        },
        },
    }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.user) {
    const email = (data.user.email || "").toLowerCase();
    const isSiswa = email.endsWith("@siswa.um.edu.my");

    // Strict check: if signing up as student, must be @siswa.um.edu.my
    if (requestedRole === "student" && !isSiswa) {
        await supabase.auth.signOut();
        return NextResponse.redirect(
        `${origin}/auth?mode=signup&error=siswamail_required`
        );
    }

    const assignedRole =
        requestedRole === "organiser"
        ? "organiser"
        : isSiswa
        ? "student"
        : "organiser";

    await supabase.from("profiles").upsert(
        {
        id: data.user.id,
        full_name:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            email.split("@")[0] ||
            "User",
        email,
        role: assignedRole,
        },
        { onConflict: "id" }
    );

    return NextResponse.redirect(`${origin}${next}`);
    }
}

return NextResponse.redirect(`${origin}/auth?error=auth_callback_failed`);
}