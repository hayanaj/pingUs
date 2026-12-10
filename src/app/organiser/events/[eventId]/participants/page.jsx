"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import RoleGuard from "@/components/layout/RoleGuard";
import { getEventById } from "@/services/eventsService";
import { getEventParticipants } from "@/services/organiserService";

function EventParticipantsContent() {
  const params = useParams();
  const eventId = params?.eventId;

  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!eventId) return;
    let active = true;

    const loadRoster = async () => {
      setLoading(true);
      setErrorMsg("");

      try {
        const [evData, roster] = await Promise.all([
          getEventById(eventId),
          getEventParticipants(eventId),
        ]);
        if (!active) return;
        setEvent(evData);
        setParticipants(roster);
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Could not load participants.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRoster();
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleExportCsv = () => {
    const header = ["Full Name", "Email", "Status", "Notes", "Registered At"];
    const rows = participants.map((p) => [
      `"${(p.profiles?.full_name || "Student").replace(/"/g, '""')}"`,
      `"${(p.profiles?.email || "").replace(/"/g, '""')}"`,
      `"${p.status}"`,
      `"${(p.notes || "").replace(/"/g, '""')}"`,
      `"${new Date(p.created_at).toISOString()}"`,
    ]);

    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(event?.title || "event").toLowerCase().replace(/\s+/g, "-")}-participants.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeCount = participants.filter((p) => p.status !== "cancelled").length;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <Link
        href="/organiser"
        className="inline-block text-xs font-medium text-[var(--text-muted)] hover:text-[#C6A0D4]"
      >
        ← Back to Organiser Portal
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
            Participant Roster
          </span>
          <h1 className="mt-1 text-2xl font-bold">
            {event?.title || "Event Participants"}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Active registrations: {activeCount}
            {event?.capacity ? ` / ${event.capacity} seats` : ""}
          </p>
        </div>

        {participants.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:border-[#C6A0D4]"
          >
            Export CSV
          </button>
        )}
      </div>

      {errorMsg && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {errorMsg}
        </p>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      ) : participants.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No students have registered for this event yet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
                <th className="px-4 py-3 font-semibold">Registered On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {participants.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium">
                    {p.profiles?.full_name || "FCSIT Student"}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {p.profiles?.email || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        p.status === "cancelled"
                          ? "bg-zinc-800 text-zinc-400"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {p.notes || "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">
                    {new Date(p.created_at).toLocaleDateString("en-MY")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default function EventParticipantsPage() {
  return (
    <RoleGuard allowedRoles={["organiser", "admin"]}>
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-10">
            <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          </div>
        }
      >
        <EventParticipantsContent />
      </Suspense>
    </RoleGuard>
  );
}