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
    return;
    }

    const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", authUser.id)
    .single();

    if (!error && data && VALID_ROLES.includes(data.role)) {
    setProfile(data);
    } else {
    const metaRole = authUser.user_metadata?.role;
    setProfile({
        id: authUser.id,
        full_name: authUser.user_metadata?.full_name || authUser.email?.split("@")[0] || "Student",
        role: VALID_ROLES.includes(metaRole) ? metaRole : "student",
    });
    }
};

useEffect(() => {
    let active = true;

    const init = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!active) return;
    const currentUser = session?.user ?? null;
    setUser(currentUser);
    await loadRoleProfile(currentUser);
    if (active) setLoading(false);
    };

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!active) return;
    const currentUser = session?.user ?? null;
    setUser(currentUser);
    await loadRoleProfile(currentUser);
    setLoading(false);
    });

    return () => {
    active = false;
    subscription.unsubscribe();
    };
}, [supabase]);

const role = !user ? "guest" : (profile?.role || "student");

const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
};

return (
    <AuthContext.Provider value={{ user, profile, role, loading, signOut, supabase }}>
    {children}
    </AuthContext.Provider>
);
}

export function useAuth() {
const ctx = useContext(AuthContext);
if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
return ctx;
}