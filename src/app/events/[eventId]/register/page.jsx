"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getEventById, isTeamEvent } from "@/services/eventsService";
import {
  getUserEventRegistration,
  registerForEvent,
  registerNamedEventTeam,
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
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState([]);
  const nextMemberKey = useRef(0);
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
      setExistingReg(null);
      setTeamName("");
      setMembers([]);

      try {
        const ev = await getEventById(eventId);
        if (!active) return;
        setEvent(ev);
        if (isTeamEvent(ev)) {
          setMembers(Array.from({ length: Math.max(0, (ev.min_team_size ?? 2) - 1) }, (_, key) => ({
            key, name: "", email: "",
          })));
          nextMemberKey.current = Math.max(0, (ev.min_team_size ?? 2) - 1);
        }

        if (user?.id && role !== "guest") {
          const existing = await getUserEventRegistration(eventId, user.id, isTeamEvent(ev));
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
      if (isTeamEvent(event)) {
        await registerNamedEventTeam({
          eventId,
          teamName,
          members: members.map(({ name, email }) => ({ name, email })),
          notes,
        });
      } else {
        await registerForEvent({ eventId, userId: user.id, notes });
      }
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
  const savedTeam = existingReg?.team_registrations;
  const minTeamSize = event.min_team_size ?? 2;
  const maxTeamSize = event.max_team_size ?? 4;
  const existingBooking = existingReg && existingReg.status !== "cancelled";
  const showBooking = existingBooking && (!teamAllowed || savedTeam || registrationClosed);

  function updateMember(key, field, value) {
    setMembers((list) => list.map((member) => member.key === key ? { ...member, [field]: value } : member));
  }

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

        {showBooking ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
            <p className="text-sm font-bold text-emerald-300">
              {savedTeam ? `Team registered: ${savedTeam.team_name}` : "You are already registered for this event!"}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Status: <span className="font-semibold">{existingReg.status}</span>
            </p>
            {savedTeam && (
              <ul className="space-y-1 text-sm">
                <li>You (team leader)</li>
                {savedTeam.members.map((member) => <li key={member.email}>{member.name} · {member.email}</li>)}
              </ul>
            )}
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
                  {teamAllowed ? "Team leader name" : "Student Name"}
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

            {teamAllowed && (
              <fieldset className="space-y-4 rounded-2xl border border-[var(--border-subtle)] p-4">
                <legend className="px-1 text-sm font-semibold">Team details</legend>
                <label className="grid gap-1 text-sm">
                  Team name
                  <input
                    required maxLength={100} value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  />
                </label>
                <p className="text-xs text-[var(--text-muted)]">
                  {members.length + 1} members including you. This event allows {minTeamSize}–{maxTeamSize} members.
                </p>
                {members.map((member, index) => (
                  <fieldset key={member.key} className="space-y-2">
                    <legend className="text-xs font-semibold">Member {index + 2}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="grid gap-1 text-xs">
                        Full name
                        <input
                          required maxLength={120} value={member.name}
                          onChange={(e) => updateMember(member.key, "name", e.target.value)}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                        />
                      </label>
                      <label className="grid gap-1 text-xs">
                        SiswaMail address
                        <input
                          required type="email" maxLength={254} value={member.email}
                          onChange={(e) => updateMember(member.key, "email", e.target.value)}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                        />
                      </label>
                    </div>
                    {members.length + 1 > minTeamSize && (
                      <button
                        type="button"
                        onClick={() => setMembers((list) => list.filter((entry) => entry.key !== member.key))}
                        className="text-xs underline"
                      >
                        Remove member {index + 2}
                      </button>
                    )}
                  </fieldset>
                ))}
                {members.length + 1 < maxTeamSize && (
                  <button
                    type="button"
                    onClick={() => {
                      const key = nextMemberKey.current++;
                      setMembers((list) => [...list, { key, name: "", email: "" }]);
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold"
                  >
                    Add member
                  </button>
                )}
              </fieldset>
            )}

            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Additional notes (optional)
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
              {submitting ? "Confirming registration…" : teamAllowed ? "Register team" : "Confirm Registration"}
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