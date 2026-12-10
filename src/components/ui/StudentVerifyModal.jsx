"use client";

import Link from "next/link";
import { signInWithGoogle } from "@/services/authService";

export default function StudentVerifyModal({
isOpen,
onClose,
redirectTo = "/events",
actionLabel = "register for this event",
}) {
if (!isOpen) return null;

const handleGoogleVerify = async () => {
    await signInWithGoogle(redirectTo);
};

return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
    <div className="w-full max-w-md rounded-2xl border border-[#C6A0D4]/30 bg-[var(--bg-surface)] p-6 shadow-2xl">
        <span className="inline-block rounded-full bg-[#B55DD5]/20 px-3 py-1 text-xs font-semibold text-[#C6A0D4]">
        Student Verification Required
        </span>

        <h2 className="mt-3 text-xl font-bold">Verify your UM student account</h2>

        <p className="mt-2 text-sm text-[var(--text-muted)]">
        You&apos;re browsing as a guest. Please sign in with your SiswaMail (
        <span className="text-[#C6A0D4]">@siswa.um.edu.my</span>) or student account to{" "}
        {actionLabel}.
        </p>

        <div className="mt-6 space-y-3">
        <button
            type="button"
            onClick={handleGoogleVerify}
            className="w-full rounded-xl bg-[#B55DD5] py-2.5 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
        >
            Continue with Google (SiswaMail)
        </button>

        <Link
            href="/auth"
            className="block w-full rounded-xl border border-[var(--border-subtle)] py-2.5 text-center text-sm font-medium hover:border-[#C6A0D4]"
        >
            Sign In / Sign Up with Email
        </Link>
        </div>

        <button
        type="button"
        onClick={onClose}
        className="mt-4 w-full text-center text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
        Keep browsing as guest
        </button>
    </div>
    </div>
);
}