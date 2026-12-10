"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
signInWithEmail,
signInWithGoogle,
signUpWithEmail,
} from "@/services/authService";

function AuthForm() {
const router = useRouter();
const searchParams = useSearchParams();
const nextPath = searchParams.get("next") || "/events";
const callbackError = searchParams.get("error");

const [mode, setMode] = useState("login"); // "login" | "signup"
const [fullName, setFullName] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [role, setRole] = useState("student"); // "student" | "organiser"
const [submitting, setSubmitting] = useState(false);
const [message, setMessage] = useState("");
const [errorMsg, setErrorMsg] = useState(
    callbackError ? "Google sign-in could not be completed. Please try again." : ""
);

const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setMessage("");

    try {
    if (mode === "signup") {
        const res = await signUpWithEmail({
        fullName,
        email,
        password,
        role,
        nextPath,
        });

        if (res.session) {
        router.push(nextPath);
        } else {
        setMessage(
            "Account created! Check your SiswaMail / email inbox to confirm your account, then log in."
        );
        }
    } else {
        await signInWithEmail({ email, password });
        router.push(nextPath);
    }
    } catch (err) {
    setErrorMsg(err.message || "Authentication failed.");
    } finally {
    setSubmitting(false);
    }
};

const handleGoogleLogin = async () => {
    setSubmitting(true);
    setErrorMsg("");
    try {
    await signInWithGoogle(nextPath);
    } catch (err) {
    setErrorMsg(err.message || "Google sign-in failed.");
    setSubmitting(false);
    }
};

return (
    <main className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-10">
    <div className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
        {/* Login / Sign Up Toggle */}
        <div className="mb-6 flex rounded-xl bg-[var(--bg-canvas)] p-1">
        <button
            type="button"
            onClick={() => {
            setMode("login");
            setErrorMsg("");
            setMessage("");
            }}
            className={`w-1/2 rounded-lg py-2 text-sm font-medium transition ${
            mode === "login"
                ? "bg-[#B55DD5] text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
        >
            Login
        </button>
        <button
            type="button"
            onClick={() => {
            setMode("signup");
            setErrorMsg("");
            setMessage("");
            }}
            className={`w-1/2 rounded-lg py-2 text-sm font-medium transition ${
            mode === "signup"
                ? "bg-[#B55DD5] text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
        >
            Sign Up
        </button>
        </div>

        <h1 className="text-2xl font-bold">
        {mode === "login" ? "Welcome back to pingUs" : "Create your pingUs account"}
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
        Sign in with your UM SiswaMail (<span className="text-[#C6A0D4]">@siswa.um.edu.my</span>) or Google account.
        </p>

        {/* Google / SiswaMail OAuth */}
        <button
        type="button"
        disabled={submitting}
        onClick={handleGoogleLogin}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium transition hover:border-[#C6A0D4] disabled:opacity-50"
        >
        Continue with Google (SiswaMail)
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
        <div className="h-px flex-1 bg-[var(--border-subtle)]" />
        <span>or with email</span>
        <div className="h-px flex-1 bg-[var(--border-subtle)]" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-4">
        {mode === "signup" && (
            <>
            <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Full Name
                </label>
                <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Name"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                />
            </div>

            <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Account Type
                </label>
                <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                >
                <option value="student">Student (Register, Teammates, Reviews)</option>
                <option value="organiser">Event Organiser (Create &amp; Manage Events)</option>
                </select>
            </div>
            </>
        )}

        <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Email</label>
            <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@siswa.um.edu.my"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
            />
        </div>

        <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Password</label>
            <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
            />
        </div>

        {errorMsg && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {errorMsg}
            </p>
        )}
        {message && (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {message}
            </p>
        )}

        <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#B55DD5] py-2.5 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
        >
            {submitting
            ? "Please wait..."
            : mode === "login"
            ? "Log In"
            : "Create Account"}
        </button>
        </form>
    </div>
    </main>
);
}

export default function AuthPage() {
return (
    <Suspense fallback={<p className="p-6 text-sm text-[var(--text-muted)]">Loading sign in...</p>}>
    <AuthForm />
    </Suspense>
);
}