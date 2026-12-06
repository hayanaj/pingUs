"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export default function Navbar() {
const { user, profile, role, loading, signOut } = useAuth();
const { theme, toggleTheme } = useTheme();

return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
        <Link href="/" className="text-lg font-bold tracking-tight text-[#C6A0D4]">
            pingUs <span className="text-xs font-medium text-[#B55DD5]">FCSIT</span>
        </Link>

        <nav className="hidden md:flex items-center gap-4 text-sm text-[var(--text-secondary)]">
            <Link href="/events" className="hover:text-[var(--text-primary)]">Events</Link>
            <Link href="/teammates" className="hover:text-[var(--text-primary)]">Teammates</Link>
            <Link href="/after-event" className="hover:text-[var(--text-primary)]">Reviews</Link>
            {(role === "organiser" || role === "admin") && (
            <Link href="/organiser" className="text-[#C6A0D4] hover:underline">Organiser</Link>
            )}
            {role === "admin" && (
            <Link href="/admin" className="text-[#E879F9] hover:underline">Admin</Link>
            )}
        </nav>
        </div>

        <div className="flex items-center gap-3">
        <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
        </button>

        {!loading && !user && (
            <Link
            href="/auth"
            className="rounded-lg bg-[#B55DD5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
            Login / Sign Up
            </Link>
        )}

        {!loading && user && (
            <>
            <Link
                href="/profile"
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:border-[#C6A0D4]"
            >
                {profile?.full_name || user.email} ({role})
            </Link>
            <button
                type="button"
                onClick={signOut}
                className="rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[#F87171]"
            >
                Logout
            </button>
            </>
        )}
        </div>
    </div>
    </header>
);
}