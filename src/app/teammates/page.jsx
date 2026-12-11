"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getPublishedEvents, isTeamEvent } from "@/services/eventsService";
import {
  createTeammatePost,
  deleteTeammatePost,
  getTeammatePosts,
} from "@/services/teammatesService";
import StudentVerifyModal from "@/components/ui/StudentVerifyModal";

const safeTrim = (val) => (typeof val === "string" ? val.trim() : "");

function TeammatesBoardContent() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams?.get("eventId") || "";
  const { user, role } = useAuth();

  const [posts, setPosts] = useState([]);
  const [teamEvents, setTeamEvents] = useState([]);
  const [filterEventId, setFilterEventId] = useState(initialEventId);

  // New Post Form State
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [title, setTitle] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [spotsOpen, setSpotsOpen] = useState(1);
  const [contactInfo, setContactInfo] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const loadBoard = async () => {
      setLoading(true);
      setErrorMsg("");

      try {
        const [published, allPosts] = await Promise.all([
          getPublishedEvents(),
          getTeammatePosts(),
        ]);

        if (!active) return;

        const validTeamEvents = (published ?? []).filter(isTeamEvent);
        setTeamEvents(validTeamEvents);
        setPosts(allPosts ?? []);

        const isInitialValid = validTeamEvents.some(
          (ev) => String(ev.id) === String(initialEventId)
        );

        if (isInitialValid) {
          setSelectedEventId(initialEventId);
          setFilterEventId(initialEventId);
        } else {
          setFilterEventId("");
          if (validTeamEvents.length > 0) {
            setSelectedEventId(validTeamEvents[0].id);
          }
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err?.message || "Could not load teammate finder.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBoard();
    return () => {
      active = false;
    };
  }, [initialEventId]);

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!user || role === "guest") {
      setVerifyModalOpen(true);
      return;
    }

    if (!selectedEventId) {
      setErrorMsg("Please select a team-based event.");
      return;
    }

    const cleanTitle = safeTrim(title);
    const cleanDescription = safeTrim(description);
    const cleanContact = safeTrim(contactInfo) || safeTrim(user?.email);

    if (!cleanTitle) {
      setErrorMsg("Please enter the role or title needed.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const newPost = await createTeammatePost({
        eventId: selectedEventId,
        userId: user.id,
        title: cleanTitle,
        skillsInput: skillsInput ?? "",
        spotsOpen: Number(spotsOpen) || 1,
        description: cleanDescription,
        contactInfo: cleanContact,
      });

      setPosts((prev) => [newPost, ...prev]);
      setTitle("");
      setSkillsInput("");
      setSpotsOpen(1);
      setContactInfo("");
      setDescription("");
      setSuccessMsg("Your teammate request is now live!");
    } catch (err) {
      setErrorMsg(err?.message || "Could not publish teammate post.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await deleteTeammatePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setErrorMsg(err?.message || "Could not delete post.");
    }
  };

  const visiblePosts = filterEventId
    ? posts.filter((p) => String(p.event_id) === String(filterEventId))
    : posts;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
          Connect &amp; Collaborate
        </span>
        <h1 className="mt-1 text-3xl font-bold">Teammate Finder</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Find squad members for team-based FCSIT hackathons, competitions, and group challenges.
        </p>
      </div>

      {/* Create Post Card */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Post a Teammate Request</h2>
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

        <form onSubmit={handleCreatePost} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Team-Based Event
              </label>
              <select
                value={selectedEventId ?? ""}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              >
                {teamEvents.length === 0 ? (
                  <option value="">No team-based events open right now</option>
                ) : (
                  teamEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Role Needed
              </label>
              <input
                type="text"
                required
                value={title ?? ""}
                onChange={(e) => setTitle(e.target.value ?? "")}
                placeholder="e.g. Frontend Dev, UI/UX Designer, Pitcher"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_130px]">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Skills Needed (comma-separated)
              </label>
              <input
                type="text"
                value={skillsInput ?? ""}
                onChange={(e) => setSkillsInput(e.target.value ?? "")}
                placeholder="React, Figma, Python, Pitching"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Contact Info
              </label>
              <input
                type="text"
                value={contactInfo ?? ""}
                onChange={(e) => setContactInfo(e.target.value ?? "")}
                placeholder={user?.email || "Telegram @handle / WhatsApp / Email"}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Spots Open
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={spotsOpen}
                onChange={(e) => setSpotsOpen(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Pitch / Team Details
            </label>
            <textarea
              rows={3}
              required
              value={description ?? ""}
              onChange={(e) => setDescription(e.target.value ?? "")}
              placeholder="Share your project idea, experience level, or how interested teammates can reach you..."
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
            disabled={submitting || teamEvents.length === 0}
            className="rounded-xl bg-[#B55DD5] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
          >
            {submitting ? "Posting..." : "Post Teammate Request"}
          </button>
        </form>
      </section>

      {/* Filter & Open Requests Feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            Open Squad Requests ({visiblePosts.length})
          </h2>

          <select
            value={filterEventId ?? ""}
            onChange={(e) => setFilterEventId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs focus:border-[#C6A0D4] focus:outline-none"
          >
            <option value="">All Team Events</option>
            {teamEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              No teammate requests found for this filter yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visiblePosts.map((post) => {
              const isOwn = user?.id === post.user_id;
              const skills = Array.isArray(post.skills_needed)
                ? post.skills_needed.filter(Boolean)
                : [];

              return (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {post.events && (
                          <Link
                            href={`/events/${post.event_id}`}
                            className="text-xs font-semibold text-[#C6A0D4] hover:underline"
                          >
                            {post.events.title}
                          </Link>
                        )}
                        <h3 className="mt-1 text-base font-bold">
                          Looking for: {post.title || "Teammate"}
                        </h3>
                      </div>

                      <span className="rounded-full bg-[#B55DD5]/20 px-2.5 py-1 text-[11px] font-semibold text-[#E879F9]">
                        {post.spots_open || 1} spot
                        {(post.spots_open || 1) > 1 ? "s" : ""}
                      </span>
                    </div>

                    {post.description && (
                      <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {post.description}
                      </p>
                    )}

                    {skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                    <span>
                      Posted by{" "}
                      <strong className="text-[var(--text-primary)]">
                        {post.profiles?.full_name || "FCSIT Student"}
                      </strong>
                      {post.contact_info ? ` · Contact: ${post.contact_info}` : ""}
                    </span>

                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="text-red-300 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <StudentVerifyModal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        actionLabel="post a teammate request"
      />
    </div>
  );
}

export default function TeammatesPage() {
  return (
    <main className="px-4 py-10">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl">
            <div className="h-80 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          </div>
        }
      >
        <TeammatesBoardContent />
      </Suspense>
    </main>
  );
}