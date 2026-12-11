"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
isSiswaMail,
signInWithEmail,
signInWithGoogle,
signUpWithEmail,
} from "@/services/authService";

const CALLBACK_ERRORS = {
siswamail_required:
    "Student sign-up strictly requires a @siswa.um.edu.my SiswaMail account.",
auth_callback_failed:
    "Sign-in could not be completed. Please try again.",
};

function AuthForm() {
const router = useRouter();
const searchParams = useSearchParams();
const nextPath = searchParams.get("next") || "/events";
const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";
const callbackError = searchParams.get("error");

const [mode, setMode] = useState(initialMode); // "login" | "signup"
const [signupTab, setSignupTab] = useState("student"); // "student" | "organiser"
const [fullName, setFullName] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [submitting, setSubmitting] = useState(false);
const [message, setMessage] = useState("");
const [errorMsg, setErrorMsg] = useState(
    callbackError ? CALLBACK_ERRORS[callbackError] || CALLBACK_ERRORS.auth_callback_failed : ""
);

useEffect(() => {
    const queryMode = searchParams.get("mode");
    if (queryMode === "signup" || queryMode === "login") {
    setMode(queryMode);
    setErrorMsg("");
    setMessage("");
    }
}, [searchParams]);

const handleSignupEmailSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setMessage("");

    if (signupTab === "student" && !isSiswaMail(email)) {
    setErrorMsg(
        "Student accounts must use a @siswa.um.edu.my SiswaMail address."
    );
    return;
    }

    setSubmitting(true);
    try {
    const res = await signUpWithEmail({
        fullName,
        email,
        password,
        role: signupTab,
        nextPath,
    });

    if (res.session) {
        router.push(nextPath);
    } else {
        setMessage(
        signupTab === "student"
            ? "Student account created! Check your @siswa.um.edu.my inbox to confirm your account, then log in."
            : "Organiser account created! Check your email inbox to confirm your account, then log in."
        );
    }
    } catch (err) {
    setErrorMsg(err.message || "Sign up failed.");
    } finally {
    setSubmitting(false);
    }
};

const handleLoginEmailSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setMessage("");

    try {
    await signInWithEmail({ email, password });
    router.push(nextPath);
    } catch (err) {
    setErrorMsg(err.message || "Invalid email or password.");
    } finally {
    setSubmitting(false);
    }
};

const handleSiswaMailGoogle = async (targetRole = "student", enforceSiswa = true) => {
    setSubmitting(true);
    setErrorMsg("");
    try {
    await signInWithGoogle({
        nextPath,
        role: targetRole,
        restrictToSiswaMail: enforceSiswa,
    });
    } catch (err) {
    setErrorMsg(err.message || "SiswaMail sign-in failed.");
    setSubmitting(false);
    }
};

return (
    <main className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-10">
    <div className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
        {/* Top Mode Switcher */}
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
            Log In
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

        {mode === "login" ? (
        /* LOG IN VIEW: Choose SiswaMail or Email & Password */
        <div>
            <h1 className="text-2xl font-bold">Log in to pingUs</h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
            Choose how you want to log in: with your UM{" "}
            <span className="text-[#C6A0D4]">SiswaMail</span> or with{" "}
            <span className="text-[#C6A0D4]">email and password</span>.
            </p>

            <button
            type="button"
            disabled={submitting}
            onClick={() => handleSiswaMailGoogle("student", false)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold transition hover:border-[#C6A0D4] disabled:opacity-50"
            >
            Log in with SiswaMail
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span>or log in with email &amp; password</span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <form onSubmit={handleLoginEmailSubmit} className="space-y-4">
            <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Email
                </label>
                <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@siswa.um.edu.my or organiser@email.com"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                />
            </div>

            <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Password
                </label>
                <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                />
            </div>

            {errorMsg && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {errorMsg}
                </p>
            )}

            <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#B55DD5] py-2.5 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
            >
                {submitting ? "Logging in..." : "Log In with Email & Password"}
            </button>
            </form>
        </div>
        ) : (
        /* SIGN UP VIEW: Two Tabs (Student vs Organiser) */
        <div>
            <h1 className="text-2xl font-bold">Create your pingUs account</h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
            Select whether you are signing up as a student or an event organiser.
            </p>

            {/* Student / Organiser Tabs */}
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
            <button
                type="button"
                onClick={() => {
                setSignupTab("student");
                setErrorMsg("");
                setMessage("");
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                signupTab === "student"
                    ? "bg-[#B55DD5] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
            >
                Student
            </button>
            <button
                type="button"
                onClick={() => {
                setSignupTab("organiser");
                setErrorMsg("");
                setMessage("");
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                signupTab === "organiser"
                    ? "bg-[#B55DD5] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
            >
                Organiser
            </button>
            </div>

            {signupTab === "student" ? (
            /* STUDENT TAB: Strictly @siswa.um.edu.my */
            <div className="mt-4 space-y-4">
                <p className="rounded-xl border border-[#C6A0D4]/30 bg-[#B55DD5]/10 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                Student sign-up is strictly for{" "}
                <span className="font-semibold text-[#E879F9]">
                    @siswa.um.edu.my
                </span>{" "}
                accounts only.
                </p>

                <button
                type="button"
                disabled={submitting}
                onClick={() => handleSiswaMailGoogle("student", true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold transition hover:border-[#C6A0D4] disabled:opacity-50"
                >
                Continue with SiswaMail
                </button>

                <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span>or sign up with SiswaMail &amp; password</span>
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                </div>

                <form onSubmit={handleSignupEmailSubmit} className="space-y-3.5">
                <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Full Name
                    </label>
                    <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    SiswaMail (@siswa.um.edu.my)
                    </label>
                    <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourid@siswa.um.edu.my"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Password
                    </label>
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
                    {submitting ? "Creating account..." : "Sign Up as Student"}
                </button>
                </form>
            </div>
            ) : (
            /* ORGANISER TAB: SiswaMail or Regular Email */
            <div className="mt-4 space-y-4">
                <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
                Organisers can sign up using{" "}
                <span className="font-semibold text-[#C6A0D4]">SiswaMail</span> or a{" "}
                <span className="font-semibold text-[#C6A0D4]">regular email</span>.
                </p>

                <button
                type="button"
                disabled={submitting}
                onClick={() => handleSiswaMailGoogle("organiser", false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold transition hover:border-[#C6A0D4] disabled:opacity-50"
                >
                Continue with SiswaMail / Google
                </button>

                <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span>or sign up with email &amp; password</span>
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                </div>

                <form onSubmit={handleSignupEmailSubmit} className="space-y-3.5">
                <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Full Name / Club Name
                    </label>
                    <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Organiser or club name"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Email (SiswaMail or Regular Email)
                    </label>
                    <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="organiser@siswa.um.edu.my or club@gmail.com"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Password
                    </label>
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
                    {submitting ? "Creating account..." : "Sign Up as Organiser"}
                </button>
                </form>
            </div>
            )}
        </div>
        )}
    </div>
    </main>
);
}

export default function AuthPage() {
return (
    <Suspense
    fallback={<p className="p-6 text-sm text-[var(--text-muted)]">Loading...</p>}
    >
    <AuthForm />
    </Suspense>
);
}