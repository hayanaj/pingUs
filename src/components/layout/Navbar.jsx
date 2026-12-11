"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import NotificationBell from "@/components/layout/NotificationBell";

function NavbarContent() {
const pathname = usePathname();
const { user, profile, role, signOut } = useAuth();
const { theme, toggleTheme } = useTheme();
const [mobileOpen, setMobileOpen] = useState(false);

const navLinks = [
    { href: "/events", label: "Explore Events" },
    { href: "/teammates", label: "Teammate Finder" },
    { href: "/after-event", label: "Reviews" },
    ...(role === "organiser" || role === "admin"
    ? [{ href: "/organiser", label: "Organiser" }]
    : []),
    ...(role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
];

const isActive = (href) =>
    pathname === href || pathname?.startsWith(`${href}/`);

return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        {/* Brand */}
        <Link
        href="/"
        className="text-xl font-extrabold tracking-tight text-[#C6A0D4]"
        >
        ping<span className="text-[#E879F9]">Us</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex">
        {navLinks.map((link) => (
            <Link
            key={link.href}
            href={link.href}
            className={`text-xs font-semibold transition ${
                isActive(link.href)
                ? "text-[#E879F9]"
                : "text-[var(--text-secondary)] hover:text-[#C6A0D4]"
            }`}
            >
            {link.label}
            </Link>
        ))}
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
        {user && role !== "guest" && <NotificationBell key={user.id} userId={user.id} />}
        {/* Right Controls */}
        <div className="hidden items-center gap-3 md:flex">
        <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[#C6A0D4]"
        >
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>

        {user && role !== "guest" ? (
            <>
            <Link
                href="/profile"
                className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold transition hover:border-[#C6A0D4]"
            >
                <span className="max-w-[130px] truncate">
                {profile?.full_name || "My Profile"}
                </span>
                <span className="rounded-full bg-[#B55DD5]/20 px-2 py-0.5 text-[10px] uppercase text-[#E879F9]">
                {role}
                </span>
            </Link>
            <button
                type="button"
                onClick={signOut}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-red-400/40 hover:text-red-300"
            >
                Sign Out
            </button>
            </>
        ) : (
            <div className="flex items-center gap-2">
            <Link
                href="/auth?mode=login"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#C6A0D4]"
            >
                Log In
            </Link>
            <Link
                href="/auth?mode=signup"
                className="rounded-xl bg-[#B55DD5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
                Sign Up
            </Link>
            </div>
        )}
        </div>

        {/* Mobile Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
        <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
        >
            {theme === "dark" ? "☀️" : "🌙"}
        </button>
        <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
        >
            {mobileOpen ? "✕" : "☰"}
        </button>
        </div>
        </div>
    </div>

    {/* Mobile Drawer */}
    {mobileOpen && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 md:hidden">
        <nav className="flex flex-col gap-2.5">
            {navLinks.map((link) => (
            <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`text-xs font-semibold ${
                isActive(link.href)
                    ? "text-[#E879F9]"
                    : "text-[var(--text-secondary)]"
                }`}
            >
                {link.label}
            </Link>
            ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)] pt-3">
            {user && role !== "guest" ? (
            <div className="flex items-center justify-between gap-2">
                <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="text-xs font-semibold text-[#C6A0D4]"
                >
                {profile?.full_name || "My Profile"} ({role})
                </Link>
                <button
                type="button"
                onClick={() => {
                    setMobileOpen(false);
                    signOut();
                }}
                className="text-xs text-red-300"
                >
                Sign Out
                </button>
            </div>
            ) : (
            <div className="grid grid-cols-2 gap-2">
                <Link
                href="/auth?mode=login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 text-center text-xs font-semibold"
                >
                Log In
                </Link>
                <Link
                href="/auth?mode=signup"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#B55DD5] py-2 text-center text-xs font-semibold text-white"
                >
                Sign Up
                </Link>
            </div>
            )}
        </div>
        </div>
    )}
    </header>
);
}

export default function Navbar() {
return (
    <Suspense
    fallback={
        <header className="sticky top-0 z-40 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md" />
    }
    >
    <NavbarContent />
    </Suspense>
);
}