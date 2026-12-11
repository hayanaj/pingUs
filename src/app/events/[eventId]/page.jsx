"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getEventById, getEventExtras, isTeamEvent } from "@/services/eventsService";
import { useRegistrationClosed } from "@/lib/useRegistrationClosed";
import StudentVerifyModal from "@/components/ui/StudentVerifyModal";

function EventDetailContent() {
const params = useParams();
const router = useRouter();
const searchParams = useSearchParams();
const eventId = params?.eventId;

const { user, role } = useAuth();
const initialTab = searchParams.get("tab") || "overview";

const [activeTab, setActiveTab] = useState(initialTab);
const [event, setEvent] = useState(null);
const pastRegistrationDeadline = useRegistrationClosed(event?.registration_closes_at ?? event?.event_date);
const registrationClosed = !event?.event_date || pastRegistrationDeadline;
const [extras, setExtras] = useState({
    teammatePosts: [],
    reviews: [],
    registeredCount: 0,
    userRegistration: null,
});
const [loading, setLoading] = useState(true);
const [errorMsg, setErrorMsg] = useState("");
const [verifyModalOpen, setVerifyModalOpen] = useState(false);
const [verifyActionLabel, setVerifyActionLabel] = useState("continue");

useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["overview", "teammates", "reviews"].includes(tabParam)) {
    setActiveTab(tabParam);
    }
}, [searchParams]);

useEffect(() => {
    if (!eventId) return;
    let active = true;

    const loadEventPage = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
        const [evData, extraData] = await Promise.all([
        getEventById(eventId),
        getEventExtras(eventId, user?.id ?? null),
        ]);

        if (!active) return;
        setEvent(evData);
        setExtras(extraData);
    } catch (err) {
        if (active) {
        setErrorMsg(err.message || "Could not load event details.");
        }
    } finally {
        if (active) setLoading(false);
    }
    };

    loadEventPage();
    return () => {
    active = false;
    };
}, [eventId, user?.id]);

const handleRegisterClick = () => {
    if (!user || role === "guest") {
    setVerifyActionLabel("register for this event");
    setVerifyModalOpen(true);
    return;
    }
    router.push(`/events/${eventId}/register`);
};

const handlePostTeammateClick = () => {
    if (!user || role === "guest") {
    setVerifyActionLabel("post a teammate request");
    setVerifyModalOpen(true);
    return;
    }
    router.push(`/teammates?eventId=${eventId}`);
};

if (loading) {
    return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
    </main>
    );
}

if (errorMsg || !event) {
    return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <h1 className="text-xl font-bold">Event Not Found</h1>
        <p className="mt-2 text-xs text-[var(--text-muted)]">
            {errorMsg || "This event may have been removed or is not published yet."}
        </p>
        <Link
            href="/events"
            className="mt-5 inline-block rounded-xl bg-[#B55DD5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
        >
            Back to Events
        </Link>
        </div>
    </main>
    );
}

const teamAllowed = isTeamEvent(event);
const isRegistered =
    extras.userRegistration && extras.userRegistration.status !== "cancelled";
const seatsLeft =
    typeof event.capacity === "number"
    ? Math.max(0, event.capacity - extras.registeredCount)
    : null;

const tabs = [
    { id: "overview", label: "Overview" },
    ...(teamAllowed
    ? [{ id: "teammates", label: `Teammates (${extras.teammatePosts.length})` }]
    : []),
    { id: "reviews", label: `Reviews (${extras.reviews.length})` },
];

return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
    <Link
        href="/events"
        className="inline-block text-xs font-medium text-[var(--text-muted)] hover:text-[#C6A0D4]"
    >
        ← Back to all events
    </Link>

    {/* Event Header Card */}
    <section className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="h-48 w-full bg-gradient-to-r from-[#B55DD5]/30 via-[var(--bg-canvas)] to-[#E879F9]/20">
        {event.banner_url && (
            <img
            src={event.banner_url}
            alt={event.title}
            className="h-full w-full object-cover"
            />
        )}
        </div>

        <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#B55DD5]/20 px-3 py-1 text-xs font-semibold text-[#C6A0D4]">
            {event.category || "FCSIT Event"}
            </span>
            <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs text-[var(--text-secondary)]">
            {teamAllowed ? "Team" : "Individual"}
            </span>
            {seatsLeft !== null && (
            <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs text-[#E879F9]">
                {seatsLeft} / {event.capacity} seats available
            </span>
            )}
        </div>

        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{event.title}</h1>

        <div className="mt-4 grid gap-3 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
            <p>
            📅{" "}
            {event.event_date
                ? new Date(event.event_date).toLocaleString("en-MY", {
                    dateStyle: "full",
                    timeStyle: "short",
                })
                : "Date & time TBA"}
            </p>
            <p>📍 {event.location || "FCSIT, Universiti Malaya"}</p>
        </div>

        {/* Primary Action Bar */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-6">
            {isRegistered ? (
            <Link
                href={teamAllowed ? `/events/${eventId}/register` : "/profile"}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-5 py-2.5 text-xs font-semibold text-emerald-300"
            >
                {teamAllowed ? "View team registration" : "✓ Registered (Manage in Profile)"}
            </Link>
            ) : (
            <button
                type="button"
                disabled={registrationClosed || seatsLeft === 0}
                onClick={handleRegisterClick}
                className="rounded-xl bg-[#B55DD5] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
            >
                {registrationClosed ? "Registration closed" : seatsLeft === 0 ? "Event Full" : teamAllowed ? "Register team" : "Register Now"}
            </button>
            )}

            {teamAllowed && (
            <button
                type="button"
                onClick={handlePostTeammateClick}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-2.5 text-xs font-semibold transition hover:border-[#C6A0D4]"
            >
                Find / Post Teammates
            </button>
            )}
        </div>
        </div>
    </section>

    {/* Sub-Navigation Tabs */}
    <div className="flex gap-2 border-b border-[var(--border-subtle)] pb-2">
        {tabs.map((tab) => (
        <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === tab.id
                ? "bg-[#B55DD5] text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
        >
            {tab.label}
        </button>
        ))}
    </div>

    {/* Tab 1: Overview */}
    {activeTab === "overview" && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-lg font-bold">About This Event</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
            {event.description || "No detailed description provided by the organiser yet."}
        </p>
        </section>
    )}

    {/* Tab 2: Teammates (Team-based events only) */}
    {teamAllowed && activeTab === "teammates" && (
        <section className="space-y-4">
        <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Looking for Teammates</h2>
            <button
            type="button"
            onClick={handlePostTeammateClick}
            className="rounded-xl bg-[#B55DD5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
            + Post Teammate Request
            </button>
        </div>

        {extras.teammatePosts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
                No teammate posts for this event yet. Be the first to form a squad!
            </p>
            </div>
        ) : (
            <div className="space-y-3">
            {extras.teammatePosts.map((post) => {
                const isClosed = (post.spots_open ?? 0) <= 0;
                return (
                <div
                    key={post.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-[#C6A0D4]">
                        {post.title || post.role_needed}
                    </h3>
                    <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isClosed
                            ? "bg-zinc-800 text-zinc-400"
                            : "bg-[#B55DD5]/20 text-[#E879F9]"
                        }`}
                    >
                        {isClosed
                        ? "Squad Full"
                        : `${post.spots_open} spot${post.spots_open === 1 ? "" : "s"} open`}
                    </span>
                    </div>

                    {Array.isArray(post.skills_needed) && post.skills_needed.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {post.skills_needed.map((skill) => (
                        <span
                            key={skill}
                            className="rounded-md bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[#E879F9]"
                        >
                            {skill}
                        </span>
                        ))}
                    </div>
                    )}

                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    {post.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                    <span>Posted by {post.profiles?.full_name || "FCSIT Student"}</span>
                    {post.contact_info && (
                        <span className="font-medium text-[#C6A0D4]">
                        Contact: {post.contact_info}
                        </span>
                    )}
                    </div>
                </div>
                );
            })}
            </div>
        )}
        </section>
    )}

    {/* Tab 3: Reviews */}
    {activeTab === "reviews" && (
        <section className="space-y-4">
        <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Student Reviews</h2>
            <Link
            href={`/after-event?eventId=${eventId}`}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:border-[#C6A0D4]"
            >
            Write a Review
            </Link>
        </div>

        {extras.reviews.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
                No reviews for this event yet.
            </p>
            </div>
        ) : (
            <div className="space-y-3">
            {extras.reviews.map((rev) => (
                <div
                key={rev.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">
                    {rev.profiles?.full_name || "FCSIT Student"}
                    </span>
                    <span className="text-xs font-semibold text-[#E879F9]">
                    {"★".repeat(rev.rating)}
                    {"☆".repeat(5 - rev.rating)} ({rev.rating}/5)
                    </span>
                </div>
                {rev.comment && (
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    {rev.comment}
                    </p>
                )}
                </div>
            ))}
            </div>
        )}
        </section>
    )}

    {/* Guest Student Verification Pop-Up */}
    <StudentVerifyModal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        actionLabel={verifyActionLabel}
    />
    </main>
);
}

export default function EventDetailsPage() {
return (
    <Suspense fallback={<p className="p-6 text-sm text-[var(--text-muted)]">Loading event...</p>}>
    <EventDetailContent />
    </Suspense>
);
}