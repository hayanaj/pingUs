"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getPublishedEvents, isTeamEvent } from "@/services/eventsService";
import {
  createTeammatePost,
  getTeammatePosts,
  removeTeammatePost,
  restoreSpotForPostOrThread,
} from "@/services/teammatesService";
import StudentVerifyModal from "@/components/ui/StudentVerifyModal";
import TeammateChatDrawer from "@/components/teammates/TeammateChatDrawer";

const safeTrim = (val) => (typeof val === "string" ? val.trim() : "");

function TeammatesBoardContent() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams?.get("eventId") || "";
  const { user, role } = useAuth();

  const [posts, setPosts] = useState([]);
  const [teamEvents, setTeamEvents] = useState([]);
  const [filterEventId, setFilterEventId] = useState(initialEventId);
  const [searchQuery, setSearchQuery] = useState("");

  // New Post Form State
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [title, setTitle] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [spotsOpen, setSpotsOpen] = useState(1);
  const [contactInfo, setContactInfo] = useState("");
  const [description, setDescription] = useState("");

  // Chat Drawer State
  const [drawerPostId, setDrawerPostId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyActionLabel, setVerifyActionLabel] = useState(
    "post a teammate request"
  );

  const isGuest = !user || role === "guest";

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

        const now = Date.now();
        const validTeamEvents = (published ?? []).filter((ev) => {
          if (!isTeamEvent(ev)) return false;
          if (ev.enable_connect === false) return false;
          if (ev.event_date && new Date(ev.event_date).getTime() <= now) {
            return false;
          }
          return true;
        });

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

  const selectedEvent = useMemo(
    () => teamEvents.find((ev) => String(ev.id) === String(selectedEventId)) || null,
    [teamEvents, selectedEventId]
  );

  const maxSpotsForSelectedEvent = useMemo(() => {
    if (selectedEvent?.max_team_size) {
      return Math.max(1, Number(selectedEvent.max_team_size) - 1);
    }
    return 10;
  }, [selectedEvent]);

  useEffect(() => {
    if (spotsOpen > maxSpotsForSelectedEvent) {
      setSpotsOpen(maxSpotsForSelectedEvent);
    }
  }, [maxSpotsForSelectedEvent, spotsOpen]);

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (isGuest) {
      setVerifyActionLabel("post a teammate request");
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

    const boundedSpots = Math.min(
      maxSpotsForSelectedEvent,
      Math.max(1, Number(spotsOpen) || 1)
    );

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const newPost = await createTeammatePost({
        eventId: selectedEventId,
        userId: user.id,
        title: cleanTitle,
        skillsInput: skillsInput ?? "",
        spotsOpen: boundedSpots,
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

  const handleRemovePost = async (postId) => {
    try {
      await removeTeammatePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (drawerPostId === postId) {
        setDrawerPostId(null);
      }
    } catch (err) {
      setErrorMsg(err?.message || "Could not remove post.");
    }
  };

  const handleQuickRestoreSpot = async (post) => {
    try {
      const { post: updated } = await restoreSpotForPostOrThread({ post });
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, ...updated } : p))
      );
    } catch (err) {
      setErrorMsg(err?.message || "Could not restore spot.");
    }
  };

  const handleOpenPostDrawer = (post) => {
    if (isGuest) {
      setVerifyActionLabel("message a teammate request");
      setVerifyModalOpen(true);
      return;
    }
    setDrawerPostId(post.id);
  };

  // My posts (includes closed/0-spot posts so OP can still manage & restore)
  const myPosts = useMemo(
    () =>
      user?.id
        ? posts.filter(
            (p) => p.user_id === user.id && p.status !== "removed"
          )
        : [],
    [posts, user?.id]
  );

  // Active feed: hides spots_open == 0 or status == 'closed' from active search
  const activeFeedPosts = useMemo(() => {
    const q = safeTrim(searchQuery).toLowerCase();

    return posts.filter((p) => {
      if (p.status === "removed" || p.status === "closed") return false;
      if ((Number(p.spots_open) || 0) <= 0) return false;
      if (filterEventId && String(p.event_id) !== String(filterEventId)) {
        return false;
      }
      if (!q) return true;

      const inTitle = (p.title || "").toLowerCase().includes(q);
      const inDesc = (p.description || "").toLowerCase().includes(q);
      const inSkills = Array.isArray(p.skills_needed)
        ? p.skills_needed.some((s) => (s || "").toLowerCase().includes(q))
        : false;
      return inTitle || inDesc || inSkills;
    });
  }, [posts, filterEventId, searchQuery]);

  const activeDrawerPost = useMemo(
    () => posts.find((p) => p.id === drawerPostId) || null,
    [posts, drawerPostId]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
          Connect &amp; Collaborate
        </span>
        <h1 className="mt-1 text-3xl font-bold">Teammate Finder</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Find squad members for team-based FCSIT hackathons and competitions. Requests close at event start and are deleted 24 hours after the event ends.
        </p>
      </div>

      {/* Create Post Card */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Post a Teammate Request</h2>
          {isGuest && (
            <button
              type="button"
              onClick={() => {
                setVerifyActionLabel("post a teammate request");
                setVerifyModalOpen(true);
              }}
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
                      {ev.max_team_size ? ` (Max ${ev.max_team_size}/team)` : ""}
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

          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_140px]">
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
                Contact Info (Optional)
              </label>
              <input
                type="text"
                value={contactInfo ?? ""}
                onChange={(e) => setContactInfo(e.target.value ?? "")}
                placeholder={user?.email || "Telegram @handle / WhatsApp"}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Spots Open (Max {maxSpotsForSelectedEvent})
              </label>
              <input
                type="number"
                min={1}
                max={maxSpotsForSelectedEvent}
                value={spotsOpen}
                onChange={(e) =>
                  setSpotsOpen(
                    Math.min(
                      maxSpotsForSelectedEvent,
                      Math.max(1, Number(e.target.value) || 1)
                    )
                  )
                }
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
              placeholder="Share your project idea, experience level, or what you're building..."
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

      {/* OP's Own Requests (stays visible even when spots_open === 0 / Closed) */}
      {myPosts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">My Teammate Requests ({myPosts.length})</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {myPosts.map((post) => {
              const isClosed =
                post.status === "closed" || (Number(post.spots_open) || 0) <= 0;
              const maxSpots =
                Number(post.initial_spots) || Math.max(Number(post.spots_open) || 1, 1);

              return (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#B55DD5]/40 bg-[var(--bg-surface)] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#C6A0D4]">
                          {post.events?.title || "Team Event"}
                        </p>
                        <h3 className="mt-0.5 text-base font-bold">
                          {post.title}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isClosed
                            ? "bg-zinc-500/20 text-zinc-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {isClosed
                          ? "Closed (0 spots)"
                          : `${post.spots_open}/${maxSpots} open`}
                      </span>
                    </div>
                    {post.description && (
                      <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {post.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setDrawerPostId(post.id)}
                      className="rounded-lg bg-[#B55DD5] px-3 py-1.5 font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
                    >
                      Open Chats &amp; Manage
                    </button>

                    <div className="flex items-center gap-3">
                      {Number(post.spots_open) < maxSpots && (
                        <button
                          type="button"
                          onClick={() => handleQuickRestoreSpot(post)}
                          className="font-semibold text-emerald-300 hover:underline"
                        >
                          + Restore Spot
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePost(post.id)}
                        className="text-red-300 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter & Active Open Requests Feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            Open Squad Requests ({activeFeedPosts.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role or skill..."
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs focus:border-[#C6A0D4] focus:outline-none"
            />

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
        ) : activeFeedPosts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              No open teammate requests found for this filter yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {activeFeedPosts.map((post) => {
              const isOwn = user?.id === post.user_id;
              const skills = Array.isArray(post.skills_needed)
                ? post.skills_needed.filter(Boolean)
                : [];

              return (
                <article
                  key={post.id}
                  onClick={() => handleOpenPostDrawer(post)}
                  className="flex cursor-pointer flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition hover:border-[#C6A0D4]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {post.events && (
                          <Link
                            href={`/events/${post.event_id}`}
                            onClick={(e) => e.stopPropagation()}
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
                    </span>

                    <span className="font-semibold text-[#E879F9]">
                      {isOwn ? "View Chats →" : isGuest ? "Verify to Chat →" : "Message Poster →"}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <TeammateChatDrawer
        isOpen={Boolean(activeDrawerPost)}
        post={activeDrawerPost}
        currentUser={user}
        onClose={() => setDrawerPostId(null)}
        onPostUpdated={(updatedPost) =>
          setPosts((prev) =>
            prev.map((p) => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p))
          )
        }
        onRemovePost={handleRemovePost}
      />

      <StudentVerifyModal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        actionLabel={verifyActionLabel}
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