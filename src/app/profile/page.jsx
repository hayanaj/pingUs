"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import RoleGuard from "@/components/layout/RoleGuard";
import { useAuth } from "@/context/AuthContext";

function EventUpdateNotice({ booking }) {
  const updatedAt = booking.events?.details_changed_at;
  if (booking.status === "cancelled" || !(Date.parse(updatedAt) > Date.parse(booking.created_at))) {
    return null;
  }

  return (
    <p className="mt-1 text-xs font-semibold text-[var(--text-secondary)]">
      Event updated · {new Date(updatedAt).toLocaleDateString("en-MY")}
    </p>
  );
}

export default function ProfilePage() {
  const { user, profile, role, supabase, signOut } = useAuth();
  const [fullName, setFullName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [busyBookingId, setBusyBookingId] = useState(null);

  useEffect(() => {
    if (profile?.full_name) {
      setFullName(profile.full_name);
    } else if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user?.id || !supabase) return;

    let active = true;

    const loadProfileActivity = async () => {
      setLoadingData(true);
      setErrorMsg("");

      const [bookingsRes, reviewsRes] = await Promise.all([
        supabase
          .from("registrations")
          .select(`
            id,
            event_id,
            status,
            notes,
            created_at,
            events (
              id,
              title,
              category,
              location,
              event_date,
              details_changed_at
            )
          `)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("reviews")
          .select(`
            id,
            event_id,
            rating,
            comment,
            created_at,
            events (
              id,
              title,
              event_date
            )
          `)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (!active) return;

      if (bookingsRes.error) {
        setErrorMsg(bookingsRes.error.message || "Could not load your event bookings.");
        setBookings([]);
      } else {
        setBookings(bookingsRes.data ?? []);
      }

      if (reviewsRes.error) {
        setErrorMsg((prev) => prev || reviewsRes.error.message || "Could not load your reviews.");
        setReviews([]);
      } else {
        setReviews(reviewsRes.data ?? []);
      }

      setLoadingData(false);
    };

    loadProfileActivity();
    return () => {
      active = false;
    };
  }, [user?.id, supabase]);

const [nowTimestamp, setNowTimestamp] = useState(null);

  useEffect(() => {
    setNowTimestamp(Date.now());
  }, []);

  // Split registrations into Upcoming/Active vs. Past Events
  const { upcomingBookings, pastBookings } = useMemo(() => {
    const upcoming = [];
    const past = [];

    for (const item of bookings) {
      const evTime = item.events?.event_date ? new Date(item.events.event_date).getTime() : null;
      if (nowTimestamp !== null && evTime !== null && evTime < nowTimestamp) {
        past.push(item);
      } else {
        upcoming.push(item);
      }
    }

    return { upcomingBookings: upcoming, pastBookings: past };
  }, [bookings, nowTimestamp]);

  const reviewedEventIds = useMemo(
    () => new Set(reviews.map((r) => r.event_id)),
    [reviews]
  );

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!user?.id || !fullName.trim()) return;

    setSavingName(true);
    setStatusMsg("");
    setErrorMsg("");

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) {
      setErrorMsg(error.message || "Failed to update display name.");
    } else {
      setStatusMsg("Profile name updated.");
    }

    setSavingName(false);
  };

  const handleCancelBooking = async (bookingId) => {
    if (!user?.id || !bookingId) return;

    setBusyBookingId(bookingId);
    setErrorMsg("");
    setStatusMsg("");

    const { error } = await supabase
      .from("registrations")
      .update({ status: "cancelled" })
      .eq("id", bookingId)
      .eq("user_id", user.id);

    if (error) {
      setErrorMsg(error.message || "Could not cancel booking.");
    } else {
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: "cancelled" } : item
        )
      );
      setStatusMsg("Booking cancelled.");
    }

    setBusyBookingId(null);
  };

  return (
    <RoleGuard allowedRoles={["student", "organiser", "admin"]}>
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        {/* 1. Profile Header & Display Name */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-[#B55DD5]/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#C6A0D4]">
                {role}
              </span>
              <h1 className="mt-3 text-2xl font-bold">My Profile</h1>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{user?.email}</p>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)] hover:border-red-400/50 hover:text-red-300"
            >
              Sign Out
            </button>
          </div>

          <form onSubmit={handleSaveName} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="fullName" className="mb-1 block text-xs text-[var(--text-secondary)]">
                Display Name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingName}
              className="rounded-xl bg-[#B55DD5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
            >
              {savingName ? "Saving..." : "Save Name"}
            </button>
          </form>

          {statusMsg && (
            <p className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {statusMsg}
            </p>
          )}
          {errorMsg && (
            <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {errorMsg}
            </p>
          )}
        </section>

        {/* 2. Upcoming & Active Event Bookings */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Upcoming Event Bookings</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Manage your active event registrations or cancel before the event starts.
              </p>
            </div>
            <Link
              href="/events"
              className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium hover:border-[#C6A0D4]"
            >
              Browse Events
            </Link>
          </div>

          {loadingData && (
            <p className="mt-6 text-sm text-[var(--text-muted)]">Loading bookings...</p>
          )}

          {!loadingData && upcomingBookings.length === 0 && (
            <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center">
              <p className="text-sm text-[var(--text-muted)]">
                No upcoming event registrations right now.
              </p>
              <Link
                href="/events"
                className="mt-3 inline-block rounded-xl bg-[#B55DD5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
              >
                Explore Events
              </Link>
            </div>
          )}

          {!loadingData && upcomingBookings.length > 0 && (
            <div className="mt-6 space-y-3">
              {upcomingBookings.map((booking) => {
                const ev = booking.events;
                const isCancelled = booking.status === "cancelled";

                return (
                  <div
                    key={booking.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/events/${booking.event_id}`}
                          className="font-semibold text-[#C6A0D4] hover:underline"
                        >
                          {ev?.title || "FCSIT Event"}
                        </Link>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isCancelled
                              ? "bg-zinc-800 text-zinc-400"
                              : "bg-[#B55DD5]/20 text-[#E879F9]"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {ev?.category ? `${ev.category} · ` : ""}
                        {ev?.location || "FCSIT, Universiti Malaya"}
                        {ev?.event_date
                          ? ` · ${new Date(ev.event_date).toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short" })}`
                          : ""}
                      </p>

                      <EventUpdateNotice booking={booking} />

                      {booking.notes && (
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          Note: {booking.notes}
                        </p>
                      )}
                    </div>

                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={busyBookingId === booking.id}
                        onClick={() => handleCancelBooking(booking.id)}
                        className="self-start rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-50 sm:self-center"
                      >
                        {busyBookingId === booking.id ? "Cancelling..." : "Cancel Booking"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Past Events */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div>
            <h2 className="text-xl font-bold">Past Events</h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Events you registered for that have already ended.
            </p>
          </div>

          {loadingData && (
            <p className="mt-6 text-sm text-[var(--text-muted)]">Loading past events...</p>
          )}

          {!loadingData && pastBookings.length === 0 && (
            <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center">
              <p className="text-sm text-[var(--text-muted)]">
                You don&apos;t have any past events yet.
              </p>
            </div>
          )}

          {!loadingData && pastBookings.length > 0 && (
            <div className="mt-6 space-y-3">
              {pastBookings.map((booking) => {
                const ev = booking.events;
                const alreadyReviewed = reviewedEventIds.has(booking.event_id);

                return (
                  <div
                    key={booking.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/events/${booking.event_id}`}
                          className="font-semibold text-[#C6A0D4] hover:underline"
                        >
                          {ev?.title || "FCSIT Event"}
                        </Link>
                        <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                          {booking.status === "cancelled" ? "Cancelled" : "Attended"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {ev?.category ? `${ev.category} · ` : ""}
                        {ev?.location || "FCSIT, Universiti Malaya"}
                        {ev?.event_date
                          ? ` · ${new Date(ev.event_date).toLocaleDateString()}`
                          : ""}
                      </p>
                      <EventUpdateNotice booking={booking} />
                    </div>

                    {booking.status !== "cancelled" && (
                      alreadyReviewed ? (
                        <span className="self-start rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300 sm:self-center">
                          Reviewed
                        </span>
                      ) : (
                        <Link
                          href={`/after-event?eventId=${booking.event_id}`}
                          className="self-start rounded-lg bg-[#B55DD5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C] sm:self-center"
                        >
                          Leave Review
                        </Link>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. My Reviews */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">My Reviews</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Ratings and feedback you have shared after attending events.
              </p>
            </div>
            <Link
              href="/after-event"
              className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium hover:border-[#C6A0D4]"
            >
              All Reviews
            </Link>
          </div>

          {loadingData && (
            <p className="mt-6 text-sm text-[var(--text-muted)]">Loading reviews...</p>
          )}

          {!loadingData && reviews.length === 0 && (
            <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center">
              <p className="text-sm text-[var(--text-muted)]">
                You haven&apos;t written any event reviews yet.
              </p>
            </div>
          )}

          {!loadingData && reviews.length > 0 && (
            <div className="mt-6 space-y-3">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/events/${review.event_id}`}
                      className="font-semibold text-[#C6A0D4] hover:underline"
                    >
                      {review.events?.title || "FCSIT Event"}
                    </Link>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#E879F9]">
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)} ({review.rating}/5)
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {review.comment && (
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </RoleGuard>
  );
}