"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function RoleGuard({ allowedRoles = ["student", "organiser", "admin"], children }) {
const { role, loading } = useAuth();
const router = useRouter();

useEffect(() => {
    if (!loading && !allowedRoles.includes(role)) {
    router.replace("/auth");
    }
}, [role, loading, allowedRoles, router]);

if (loading) {
    return <p className="p-6 text-sm text-[var(--text-muted)]">Checking access...</p>;
}

if (!allowedRoles.includes(role)) {
    return null;
}

return children;
}