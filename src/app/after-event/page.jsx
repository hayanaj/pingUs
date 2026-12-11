"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getPublishedEvents } from "@/services/eventsService";
import {
deleteReview,
getAllReviews,
getUserAttendedEvents,
submitEventReview,
} from "@/services/reviewsAndAdminService";
import StudentVerifyModal from "@/components/ui/StudentVerifyModal";

function AfterEventContent() {
const { user, role } = useAuth();

const [reviews, setReviews] = useState([]);
const [reviewOrder, setReviewOrder] = useState("recent");
const [reviewCategory, setReviewCategory] = useState("");

const reviewCategories = [...new Set(reviews.map((review) => review.events?.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
const visibleReviews = reviews
    .filter((review) => !reviewCategory || review.events?.category === reviewCategory)
    .sort((a, b) => {
    const first = Date.parse(a.created_at) || 0;
    const second = Date.parse(b.created_at) || 0;
    return reviewOrder === "oldest" ? first - second : second - first;
    });
const [selectableEvents, setSelectableEvents] = useState([]);
const [selectedEventId, setSelectedEventId] = useState("");
const [rating, setRating] = useState(5);
const [comment, setComment] = useState("");

const [loading, setLoading] = useState(true);
const [submitting, setSubmitting] = useState(false);
const [errorMsg, setErrorMsg] = useState("");
const [successMsg, setSuccessMsg] = useState("");
const [verifyModalOpen, setVerifyModalOpen] = useState(false);

useEffect(() => {
    let active = true;

    const loadInitial = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
        const [allReviews, published] = await Promise.all([
        getAllReviews(),
        getPublishedEvents(),
        ]);

        if (!active) return;
        setReviews(allReviews || []);

        let eventChoices = published || [];
        if (user?.id && role !== "guest") {
        const attended = await getUserAttendedEvents(user.id);
        if (attended && attended.length > 0) {
            eventChoices = attended;
        }
        }

        if (!active) return;
        const now = Date.now();
        const endedEvents = eventChoices.filter((event) => Date.parse(event.ends_at) <= now);
        setSelectableEvents(endedEvents);
        setSelectedEventId((prev) =>
            endedEvents.some((event) => String(event.id) === prev)
            ? prev
            : String(endedEvents[0]?.id ?? "")
        );
    } catch (err) {
        if (active) {
        setErrorMsg(err.message || "Could not load post-event reviews.");
        }
    } finally {
        if (active) setLoading(false);
    }
    };

    loadInitial();
    return () => {
    active = false;
    };
}, [user?.id, role]);

const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user || role === "guest") {
    setVerifyModalOpen(true);
    return;
    }

    if (!selectableEvents.some((event) => String(event.id) === selectedEventId)) {
    setErrorMsg("Please choose an event that has ended.");
    return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
    const saved = await submitEventReview({
        eventId: selectedEventId,
        userId: user.id,
        rating,
        comment,
    });

    setReviews((prev) => {
        const filtered = prev.filter((r) => r.id !== saved.id);
        return [saved, ...filtered];
    });
    setComment("");
    setRating(5);
    setSuccessMsg("Thank you! Your post-event review has been published.");
    } catch (err) {
    setErrorMsg(err.message || "Failed to submit review.");
    } finally {
    setSubmitting(false);
    }
};

const handleDeleteOwnReview = async (reviewId) => {
    try {
    await deleteReview(reviewId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err) {
    setErrorMsg(err.message || "Could not delete review.");
    }
};

return (
    <div className="mx-auto max-w-5xl space-y-8">
    {/* Header */}
    <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
        After-Event Hub
        </span>
        <h1 className="mt-1 text-3xl font-bold">Student Reviews</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
        Rate the events you attended to help FCSIT organisers improve future events.
        </p>
    </div>

    {/* Review Submission Card */}
    <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Leave a Review</h2>
        {(!user || role === "guest") && (
            <button
            type="button"
            onClick={() => setVerifyModalOpen(true)}
            className="text-xs font-semibold text-[#E879F9] hover:underline"
            >
            Verify SiswaMail to post →
            </button>
        )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Select Event
            </label>
            <select
                disabled={loading || selectableEvents.length === 0}
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
            >
                {selectableEvents.length === 0 ? (
                <option value="">No completed events available</option>
                ) : (
                selectableEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                    {ev.title}
                    </option>
                ))
                )}
            </select>
            </div>

            <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Rating
            </label>
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`text-xl transition ${
                    star <= rating
                        ? "text-[#E879F9]"
                        : "text-[var(--text-muted)] opacity-40"
                    }`}
                    aria-label={`Rate ${star} stars`}
                >
                    ★
                </button>
                ))}
            </div>
            </div>
        </div>

        <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
            Your Feedback
            </label>
            <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What did you enjoy most? Any suggestions for the organising committee?"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm focus:border-[#C6A0D4] focus:outline-none"
            />
        </div>

        {errorMsg && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {errorMsg}
            </p>
        )}
        {successMsg && (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            {successMsg}
            </p>
        )}

        <button
            type="submit"
            disabled={loading || submitting || selectableEvents.length === 0}
            className="rounded-xl bg-[#B55DD5] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
        >
            {submitting ? "Submitting..." : "Submit Review"}
        </button>
        </form>
    </section>

    {/* Community Reviews Feed */}
    <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-bold">Event Reviews ({visibleReviews.length})</h2>
        <div className="flex flex-wrap gap-3">
            <label className="grid gap-1 text-xs font-semibold">
            Sort by
            <select
                value={reviewOrder}
                onChange={(e) => setReviewOrder(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            >
                <option value="recent">Most recent</option>
                <option value="oldest">Oldest first</option>
            </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold">
            Event category
            <select
                value={reviewCategory}
                onChange={(e) => setReviewCategory(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            >
                <option value="">All categories</option>
                {reviewCategory && !reviewCategories.includes(reviewCategory) && (
                <option value={reviewCategory}>{reviewCategory}</option>
                )}
                {reviewCategories.map((category) => (
                <option key={category} value={category}>{category}</option>
                ))}
            </select>
            </label>
        </div>
        </div>

        {loading ? (
        <div className="space-y-3">
            {[1, 2, 3].map((n) => (
            <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            />
            ))}
        </div>
        ) : visibleReviews.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">
            {reviewCategory
                ? "No reviews in this category."
                : "No reviews yet. Be the first student to share feedback!"}
            </p>
        </div>
        ) : (
        <div className="space-y-4">
            {visibleReviews.map((rev) => {
            const isOwn = user?.id === rev.user_id;

            return (
                <article
                key={rev.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
                >
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                    {rev.events && (
                        <Link
                        href={`/events/${rev.event_id}`}
                        className="text-sm font-bold text-[#C6A0D4] hover:underline"
                        >
                        {rev.events.title}
                        </Link>
                    )}
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        Reviewed by {rev.profiles?.full_name || "FCSIT Student"}
                        {rev.created_at
                        ? ` · ${new Date(rev.created_at).toLocaleDateString("en-MY")}`
                        : ""}
                    </p>
                    </div>

                    <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-[#E879F9]">
                        {"★".repeat(rev.rating)}
                        <span className="opacity-30">
                        {"★".repeat(Math.max(0, 5 - rev.rating))}
                        </span>
                    </span>

                    {isOwn && (
                        <button
                        type="button"
                        onClick={() => handleDeleteOwnReview(rev.id)}
                        className="rounded-lg border border-red-400/30 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/10"
                        >
                        Delete
                        </button>
                    )}
                    </div>
                </div>

                {rev.comment && (
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {rev.comment}
                    </p>
                )}
                </article>
            );
            })}
        </div>
        )}
    </section>

    <StudentVerifyModal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        actionLabel="submit a post-event review"
    />
    </div>
);
}

export default function AfterEventPage() {
return (
    <main className="px-4 py-10">
    <Suspense
        fallback={
        <div className="mx-auto max-w-5xl space-y-4">
            <div className="h-64 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </div>
        }
    >
        <AfterEventContent />
    </Suspense>
    </main>
);
}