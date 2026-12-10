"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import RoleGuard from "@/components/layout/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import {
  deleteOrganiserEvent,
  getOrganiserEvents,
} from "@/services/organiserService";

export default function OrganiserDashboardPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    const loadMyEvents = async () => {
      setLoading(true);
      setErrorMsg("");

      try {
        const data = await getOrganiserEvents(user.id);
        if (active) setEvents(data);
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Failed to load your events.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadMyEvents();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleDelete = async (eventId, title) => {
    const confirmed = window.confirm(
      `Delete "${title}"? This will also remove its registrations and posts.`
    );
    if (!confirmed) return;

    setDeletingId(eventId);
    setErrorMsg("");

    try {
      await deleteOrganiserEvent(eventId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    } catch (err) {
      setErrorMsg(err.message || "Could not delete event.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <RoleGuard allowedRoles={["organiser", "admin"]}>
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
              Organiser Portal
            </span>
            <h1 className="mt-1 text-3xl font-bold">Manage Your Events</h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Create FCSIT events, update details, and track student registrations.
            </p>
          </div>

          <Link
            href="/organiser/events/new"
            className="rounded-xl bg-[#B55DD5] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
          >
            + Create New Event
          </Link>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {errorMsg}
          </p>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
            <h2 className="text-lg font-bold">No events created yet</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Publish your first workshop, hackathon, or club session for FCSIT students.
            </p>
            <Link
              href="/organiser/events/new"
              className="mt-4 inline-block rounded-xl bg-[#B55DD5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
              + Create Event
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/events/${ev.id}`}
                      className="text-lg font-bold text-[#C6A0D4] hover:underline"
                    >
                      {ev.title}
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        ev.status === "published"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : ev.status === "cancelled"
                          ? "bg-red-500/15 text-red-300"
                          : "bg-zinc-800 text-zinc-300"
                      }`}
                    >
                      {ev.status}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {ev.category || "Event"} · 📍 {ev.location || "FCSIT, UM"}
                    {ev.event_date
                      ? ` · 📅 ${new Date(ev.event_date).toLocaleString("en-MY", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}`
                      : ""}
                    {ev.capacity ? ` · ${ev.capacity} seats` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/organiser/events/${ev.id}/participants`}
                    className="rounded-xl bg-[#B55DD5]/20 px-3.5 py-2 text-xs font-semibold text-[#E879F9] hover:bg-[#B55DD5] hover:text-white"
                  >
                    Participants
                  </Link>
                  <Link
                    href={`/organiser/events/${ev.id}/edit`}
                    className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium hover:border-[#C6A0D4]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === ev.id}
                    onClick={() => handleDelete(ev.id, ev.title)}
                    className="rounded-xl border border-red-400/30 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    {deletingId === ev.id ? "..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </RoleGuard>
  );
}