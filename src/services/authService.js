import { createClient } from "@/lib/supabase/client";

export const SISWAMAIL_DOMAIN = "@siswa.um.edu.my";

export function isSiswaMail(email = "") {
return email.trim().toLowerCase().endsWith(SISWAMAIL_DOMAIN);
}

export async function signUpWithEmail({
fullName,
email,
password,
role = "student",
nextPath = "/events",
}) {
const supabase = createClient();
const normalizedEmail = email.trim().toLowerCase();
const normalizedRole = role === "organiser" ? "organiser" : "student";

if (normalizedRole === "student" && !isSiswaMail(normalizedEmail)) {
    throw new Error(
    "Student accounts require a valid UM SiswaMail address (@siswa.um.edu.my)."
    );
}

const origin = typeof window !== "undefined" ? window.location.origin : "";
const callbackUrl = `${origin}/auth/callback?next=${encodeURIComponent(
    nextPath
)}&role=${encodeURIComponent(normalizedRole)}`;

const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
    emailRedirectTo: callbackUrl,
    data: {
        full_name: fullName.trim(),
        role: normalizedRole,
    },
    },
});

if (error) throw error;

if (data?.user?.id) {
    await supabase.from("profiles").upsert(
    {
        id: data.user.id,
        full_name: fullName.trim() || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        role: normalizedRole,
    },
    { onConflict: "id" }
    );
}

return data;
}

export async function signInWithEmail({ email, password }) {
const supabase = createClient();
const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
});

if (error) throw error;
return data;
}

export async function signInWithGoogle({
nextPath = "/events",
role = "student",
restrictToSiswaMail = false,
} = {}) {
const supabase = createClient();
const normalizedRole = role === "organiser" ? "organiser" : "student";
const origin = typeof window !== "undefined" ? window.location.origin : "";

const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(
    nextPath
)}&role=${encodeURIComponent(normalizedRole)}`;

const queryParams =
    restrictToSiswaMail || normalizedRole === "student"
    ? { hd: "siswa.um.edu.my", prompt: "select_account" }
    : { prompt: "select_account" };

const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
    redirectTo,
    queryParams,
    },
});

if (error) throw error;
return data;
}