"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getEventById, isTeamEvent } from "@/services/eventsService";
import {
  getUserEventRegistration,
  registerForEvent,
} from "@/services/registrationsService";
import { useRegistrationClosed } from "@/lib/useRegistrationClosed";
import StudentVerifyModal from "@/components/ui/StudentVerifyModal";

function EventRegisterContent() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.eventId;
  const { user, profile, role, loading: authLoading } = useAuth();

  const [event, setEvent] = useState(null);
  const pastRegistrationDeadline = useRegistrationClosed(event?.registration_closes_at ?? event?.event_date);
  const registrationClosed = !event?.event_date || pastRegistrationDeadline;
  const [existingReg, setExistingReg] = useState(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let active = true;

    const loadData = async () => {
      setLoading(true);
      setErrorMsg("");

      try {
        const ev = await getEventById(eventId);
        if (!active) return;
        setEvent(ev);

        if (user?.id && role !== "guest") {
          const existing = await getUserEventRegistration(eventId, user.id);
          if (active) setExistingReg(existing);
        }
      } catch (err) {
        if (active) setErrorMsg(err.message || "Could not load event details.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [eventId, user?.id, role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (registrationClosed) return;

    if (!user || role === "guest") {
      setVerifyModalOpen(true);
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const reg = await registerForEvent({
        eventId,
        userId: user.id,
        notes,
      });
      setExistingReg(reg);
      router.push("/profile");
    } catch (err) {
      setErrorMsg(err.message || "Registration failed. Please try again.");
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="h-80 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-xs text-red-300">
        {errorMsg || "Event not found."}
      </div>
    );
  }

  const teamAllowed = isTeamEvent(event);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/events/${eventId}`}
        className="inline-block text-xs font-medium text-[var(--text-muted)] hover:text-[#C6A0D4]"
      >
        ← Back to Event Details
      </Link>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
          Event Registration
        </span>
        <h1 className="mt-1 text-2xl font-bold">{event.title}</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          📍 {event.location || "FCSIT, Universiti Malaya"}
          {event.event_date
            ? ` · 📅 ${new Date(event.event_date).toLocaleString("en-MY", {
                dateStyle: "medium",
                timeStyle: "short",
              })}`
            : ""}
        </p>

        {existingReg && existingReg.status !== "cancelled" ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
            <p className="text-sm font-bold text-emerald-300">
              You are already registered for this event!
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Status: <span className="font-semibold">{existingReg.status}</span>
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/profile"
                className="rounded-xl bg-[#B55DD5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
              >
                View My Registrations
              </Link>
              {teamAllowed && (
                <Link
                  href={`/teammates?eventId=${eventId}`}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:border-[#C6A0D4]"
                >
                  Find Teammates
                </Link>
              )}
            </div>
          </div>
        ) : registrationClosed ? (
          <p className="mt-6 text-sm font-semibold">Registration closed</p>
        ) : !user || role === "guest" ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
            <p className="text-sm font-semibold">SiswaMail Verification Required</p>
            <p className="text-xs text-[var(--text-muted)]">
              Sign in with your Universiti Malaya Google account (@siswa.um.edu.my) to reserve your seat.
            </p>
            <button
              type="button"
              onClick={() => setVerifyModalOpen(true)}
              className="rounded-xl bg-[#B55DD5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
              Verify Student Account
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-muted)]">
                  Student Name
                </label>
                <input
                  type="text"
                  disabled
                  value={
                    profile?.full_name ||
                    user?.user_metadata?.full_name ||
                    "FCSIT Student"
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm opacity-75"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[var(--text-muted)]">
                  SiswaMail
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm opacity-75"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Additional Notes (Optional — e.g., dietary requirements, team name, matric info)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes for the event organiser..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#B55DD5] py-3 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
            >
              {submitting ? "Confirming Registration..." : "Confirm Registration"}
            </button>
          </form>
        )}
      </section>

      <StudentVerifyModal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        actionLabel="register for this event"
      />
    </div>
  );
}

export default function EventRegisterPage() {
  return (
    <main className="px-4 py-10">
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl">
            <div className="h-80 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          </div>
        }
      >
        <EventRegisterContent />
      </Suspense>
    </main>
  );
}