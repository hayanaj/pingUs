"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import RoleGuard from "@/components/layout/RoleGuard";
import { deleteOrganiserEvent } from "@/services/organiserService";
import {
  deleteReview,
  getAdminOverviewData,
  updateEventStatusAdmin,
  updateUserRole,
} from "@/services/reviewsAndAdminService";

const ROLE_OPTIONS = ["student", "organiser", "admin"];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("users"); // "users" | "events" | "reviews"
  const [profiles, setProfiles] = useState([]);
  const [events, setEvents] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      setLoading(true);
      setErrorMsg("");

      try {
        const data = await getAdminOverviewData();
        if (!active) return;
        setProfiles(data.profiles);
        setEvents(data.events);
        setReviews(data.reviews);
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Failed to load admin console data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const handleRoleChange = async (profileId, nextRole) => {
    setErrorMsg("");
    setToastMsg("");

    try {
      await updateUserRole(profileId, nextRole);
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, role: nextRole } : p))
      );
      setToastMsg(`Updated user role to "${nextRole}".`);
    } catch (err) {
      setErrorMsg(err.message || "Could not update user role.");
    }
  };

  const handleEventStatusChange = async (eventId, nextStatus) => {
    setErrorMsg("");
    setToastMsg("");

    try {
      await updateEventStatusAdmin(eventId, nextStatus);
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? { ...ev, status: nextStatus } : ev))
      );
      setToastMsg(`Event status changed to "${nextStatus}".`);
    } catch (err) {
      setErrorMsg(err.message || "Could not update event status.");
    }
  };

  const handleDeleteEvent = async (eventId, title) => {
    if (!window.confirm(`Permanently delete event "${title}"?`)) return;
    setErrorMsg("");

    try {
      await deleteOrganiserEvent(eventId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      setToastMsg(`Deleted event "${title}".`);
    } catch (err) {
      setErrorMsg(err.message || "Could not delete event.");
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Remove this review?")) return;
    setErrorMsg("");

    try {
      await deleteReview(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setToastMsg("Review removed.");
    } catch (err) {
      setErrorMsg(err.message || "Could not delete review.");
    }
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        {/* Header */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#E879F9]">
            Platform Administration
          </span>
          <h1 className="mt-1 text-3xl font-bold">pingUs Admin Console</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Approve FCSIT club organisers, moderate event listings, and manage community reviews.
          </p>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <p className="text-xs text-[var(--text-muted)]">Verified Users</p>
            <p className="mt-1 text-2xl font-extrabold text-[#C6A0D4]">
              {profiles.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <p className="text-xs text-[var(--text-muted)]">Total Events</p>
            <p className="mt-1 text-2xl font-extrabold text-[#C6A0D4]">
              {events.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <p className="text-xs text-[var(--text-muted)]">Submitted Reviews</p>
            <p className="mt-1 text-2xl font-extrabold text-[#C6A0D4]">
              {reviews.length}
            </p>
          </div>
        </div>

        {toastMsg && (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            {toastMsg}
          </p>
        )}
        {errorMsg && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {errorMsg}
          </p>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
          {[
            { id: "users", label: `Users & Roles (${profiles.length})` },
            { id: "events", label: `Events (${events.length})` },
            { id: "reviews", label: `Reviews (${reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-[#B55DD5] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#C6A0D4]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : (
          <>
            {/* USERS & ROLES TABLE */}
            {activeTab === "users" && (
              <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">SiswaMail / Email</th>
                      <th className="px-4 py-3 font-semibold">Current Role</th>
                      <th className="px-4 py-3 font-semibold">Assign Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {profiles.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-medium">
                          {p.full_name || "FCSIT User"}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {p.email || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-[#B55DD5]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#E879F9]">
                            {p.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={p.role || "student"}
                            onChange={(e) => handleRoleChange(p.id, e.target.value)}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs focus:border-[#C6A0D4] focus:outline-none"
                          >
                            {ROLE_OPTIONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* EVENTS MODERATION TABLE */}
            {activeTab === "events" && (
              <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Event</th>
                      <th className="px-4 py-3 font-semibold">Organiser</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {events.map((ev) => (
                      <tr key={ev.id}>
                        <td className="px-4 py-3">
                          <Link
                            href={`/events/${ev.id}`}
                            className="font-semibold text-[#C6A0D4] hover:underline"
                          >
                            {ev.title}
                          </Link>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {ev.category} · {ev.location || "FCSIT"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {ev.profiles?.full_name || ev.profiles?.email || "Organiser"}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={ev.status || "published"}
                            onChange={(e) => handleEventStatusChange(ev.id, e.target.value)}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs focus:border-[#C6A0D4] focus:outline-none"
                          >
                            <option value="published">published</option>
                            <option value="draft">draft</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev.id, ev.title)}
                            className="rounded-lg border border-red-400/30 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/10"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REVIEWS MODERATION LIST */}
            {activeTab === "reviews" && (
              <div className="space-y-3">
                {reviews.length === 0 ? (
                  <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-muted)]">
                    No reviews submitted yet.
                  </p>
                ) : (
                  reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#C6A0D4]">
                          {rev.events?.title || "Event"} ·{" "}
                          <span className="text-[#E879F9]">
                            {"★".repeat(rev.rating)}
                          </span>
                        </p>
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {rev.comment || "(No written comment)"}
                        </p>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                          By {rev.profiles?.full_name || rev.profiles?.email || "Student"} ·{" "}
                          {new Date(rev.created_at).toLocaleDateString("en-MY")}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="self-start rounded-xl border border-red-400/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10 sm:self-center"
                      >
                        Remove Review
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>
    </RoleGuard>
  );
}