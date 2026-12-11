"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const VALID_ROLES = ["student", "organiser", "admin"];
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
const supabase = useMemo(() => createClient(), []);
const [user, setUser] = useState(null);
const [profile, setProfile] = useState(null);
const [loading, setLoading] = useState(true);

const loadRoleProfile = async (authUser) => {
    if (!authUser) {
    setProfile(null);
    return null;
    }

    const email = (authUser.email || "").toLowerCase();
    const isSiswa = email.endsWith("@siswa.um.edu.my");
    const metaRole = VALID_ROLES.includes(authUser.user_metadata?.role)
    ? authUser.user_metadata.role
    : isSiswa
    ? "student"
    : "organiser";

    const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", authUser.id)
    .maybeSingle();

    if (!error && data && VALID_ROLES.includes(data.role)) {
    if (data.role === "student" && !isSiswa) {
        await supabase.auth.signOut();
        setProfile(null);
        return null;
    }
    setProfile(data);
    return data;
    }

    const fallbackProfile = {
    id: authUser.id,
    full_name:
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        email.split("@")[0] ||
        "User",
    role: metaRole,
    };

    await supabase
    .from("profiles")
    .upsert(
        {
        ...fallbackProfile,
        email,
        },
        { onConflict: "id" }
    );

    setProfile(fallbackProfile);
    return fallbackProfile;
};

useEffect(() => {
    let active = true;

    const init = async () => {
    const {
        data: { session },
    } = await supabase.auth.getSession();
    if (!active) return;

    const currentUser = session?.user ?? null;
    if (!currentUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
    }

    const loaded = await loadRoleProfile(currentUser);
    if (!active) return;
    setUser(loaded ? currentUser : null);
    setLoading(false);
    };

    init();

    const {
    data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!active) return;
    const currentUser = session?.user ?? null;

    if (!currentUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
    }

    const loaded = await loadRoleProfile(currentUser);
    if (!active) return;
    setUser(loaded ? currentUser : null);
    setLoading(false);
    });

    return () => {
    active = false;
    subscription.unsubscribe();
    };
}, [supabase]);

const role = !user ? "guest" : profile?.role || "student";

const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
};

return (
    <AuthContext.Provider
    value={{ user, profile, role, loading, signOut, supabase }}
    >
    {children}
    </AuthContext.Provider>
);
}

export function useAuth() {
const ctx = useContext(AuthContext);
if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
return ctx;
}