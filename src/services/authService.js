import { createClient } from "@/lib/supabase/client";

export async function signUpWithEmail({
fullName,
email,
password,
role = "student",
nextPath = "/events",
}) {
const supabase = createClient();
const safeRole = role === "organiser" ? "organiser" : "student";

const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
    data: {
        full_name: fullName,
        role: safeRole,
    },
    emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    },
});

if (error) throw error;
return data;
}

export async function signInWithEmail({ email, password }) {
const supabase = createClient();
const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
});

if (error) throw error;
return data;
}

export async function signInWithGoogle(nextPath = "/events") {
const supabase = createClient();
const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
    redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    queryParams: {
        prompt: "select_account",
    },
    },
});

if (error) throw error;
return data;
}

export async function signOutUser() {
const supabase = createClient();
const { error } = await supabase.auth.signOut();
if (error) throw error;
}