"use client";

import { useEffect, useRef, useState } from "react";
import {
getMessagesForThread,
getOrCreateRequestThread,
getThreadsForPost,
markThreadAgreedAndDeductSpot,
restoreSpotForPostOrThread,
sendThreadMessage,
setThreadStatus,
} from "@/services/teammatesService";

const STATUS_BADGES = {
pending: "bg-sky-500/15 text-sky-700 border-sky-600/30",
accepted: "bg-emerald-500/15 text-emerald-700 border-emerald-600/30",
declined: "bg-zinc-500/15 text-zinc-700 border-zinc-600/30",
};

const STATUS_LABELS = {
pending: "active",
accepted: "agreed",
declined: "closed",
};

export default function TeammateChatDrawer({
isOpen,
post,
currentUser,
onClose,
onPostUpdated,
onRemovePost,
}) {
const [threads, setThreads] = useState([]);
const [activeThreadId, setActiveThreadId] = useState(null);
const [messages, setMessages] = useState([]);
const [draft, setDraft] = useState("");
const [loadingThreads, setLoadingThreads] = useState(false);
const [loadingMessages, setLoadingMessages] = useState(false);
const [sending, setSending] = useState(false);
const [actionBusy, setActionBusy] = useState(false);
const [errorMsg, setErrorMsg] = useState("");

const messagesEndRef = useRef(null);

const isOp = Boolean(currentUser?.id && post?.user_id === currentUser.id);
const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0] || null;

useEffect(() => {
    if (!isOpen || !post?.id || !currentUser?.id) return;
    let active = true;

    const initThreads = async () => {
    setLoadingThreads(true);
    setErrorMsg("");
    setMessages([]);

    try {
        if (post.user_id === currentUser.id) {
        const postThreads = await getThreadsForPost(post.id);
        if (!active) return;
        setThreads(postThreads);
        setActiveThreadId(postThreads[0]?.id ?? null);
        } else {
        const myThread = await getOrCreateRequestThread({
            postId: post.id,
            requesterId: currentUser.id,
        });
        if (!active) return;
        setThreads(myThread ? [myThread] : []);
        setActiveThreadId(myThread?.id ?? null);
        }
    } catch (err) {
        if (active) {
        setErrorMsg(err?.message || "Could not load chat thread.");
        }
    } finally {
        if (active) setLoadingThreads(false);
    }
    };

    initThreads();
    return () => {
    active = false;
    };
}, [isOpen, post?.id, post?.user_id, currentUser?.id]);

useEffect(() => {
    if (!isOpen || !activeThread?.id) {
    setMessages([]);
    return;
    }

    let active = true;
    const loadMsgs = async () => {
    setLoadingMessages(true);
    try {
        const list = await getMessagesForThread(activeThread.id);
        if (active) setMessages(list);
    } catch (err) {
        if (active) {
        setErrorMsg(err?.message || "Could not load messages.");
        }
    } finally {
        if (active) setLoadingMessages(false);
    }
    };

    loadMsgs();
    return () => {
    active = false;
    };
}, [isOpen, activeThread?.id]);

useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [messages.length]);

if (!isOpen || !post) return null;

const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeThread?.id || !currentUser?.id || sending) return;

    setSending(true);
    setErrorMsg("");
    try {
    const sent = await sendThreadMessage({
        requestId: activeThread.id,
        senderId: currentUser.id,
        body: draft,
    });
    if (sent) {
        setMessages((prev) => [...prev, sent]);
        setDraft("");
    }
    } catch (err) {
    setErrorMsg(err?.message || "Could not send message.");
    } finally {
    setSending(false);
    }
};

const handleMarkAgreed = async () => {
    if (!activeThread || actionBusy) return;
    setActionBusy(true);
    setErrorMsg("");
    try {
    const { post: updatedPost, thread: updatedThread } =
        await markThreadAgreedAndDeductSpot({ post, thread: activeThread });

    setThreads((prev) =>
        prev.map((t) =>
        t.id === updatedThread.id ? { ...t, ...updatedThread } : t
        )
    );
    onPostUpdated?.({ ...post, ...updatedPost });
    } catch (err) {
    setErrorMsg(err?.message || "Could not mark agreed and deduct spot.");
    } finally {
    setActionBusy(false);
    }
};

const handleRestoreSpot = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg("");
    try {
    const { post: updatedPost, thread: updatedThread } =
        await restoreSpotForPostOrThread({ post, thread: activeThread });

    if (updatedThread) {
        setThreads((prev) =>
        prev.map((t) =>
            t.id === updatedThread.id ? { ...t, ...updatedThread } : t
        )
        );
    }
    onPostUpdated?.({ ...post, ...updatedPost });
    } catch (err) {
    setErrorMsg(err?.message || "Could not restore spot.");
    } finally {
    setActionBusy(false);
    }
};

const handleToggleThreadClosed = async (nextStatus) => {
    if (!activeThread || actionBusy) return;
    setActionBusy(true);
    setErrorMsg("");
    try {
    const updated = await setThreadStatus(activeThread.id, nextStatus);
    setThreads((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
    );
    } catch (err) {
    setErrorMsg(err?.message || "Could not update thread status.");
    } finally {
    setActionBusy(false);
    }
};

const maxSpots =
    Number(post.initial_spots) || Math.max(Number(post.spots_open) || 1, 1);
const canRestore = Number(post.spots_open) < maxSpots;
const isPostClosed = post.status === "closed" || Number(post.spots_open) === 0;

return (
    <div
    style={{ position: "fixed", inset: 0, zIndex: 50 }}
    className="flex justify-end bg-black/65 backdrop-blur-xs"
    >
    <aside
        aria-label="Teammate chat drawer"
        style={{
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        left: "auto",
        }}
        className="flex h-full w-full max-w-xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
    >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] p-5">
        <div>
            <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-800">
                {post.events?.title || "Team Request"}
            </span>
            <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isPostClosed
                    ? "bg-zinc-500/20 text-zinc-700"
                    : "bg-[#B55DD5]/20 text-purple-800"
                }`}
            >
                {isPostClosed
                ? "Closed (0 spots)"
                : `${post.spots_open} spot${post.spots_open > 1 ? "s" : ""} open`}
            </span>
            </div>
            <h2 className="mt-1 text-lg font-bold">
            Looking for: {post.title}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Posted by {post.profiles?.full_name || "FCSIT Student"}
            {post.contact_info ? ` · ${post.contact_info}` : ""}
            </p>
        </div>

        <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[#C6A0D4]"
        >
            Close
        </button>
        </div>

        {/* OP Post-Level & Thread Agreement Controls */}
        {isOp && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3 text-xs">
            <span className="text-[var(--text-muted)]">
            Spots: {post.spots_open}/{maxSpots} open
            </span>

            <div className="flex flex-wrap items-center gap-2">
            {activeThread && activeThread.status !== "accepted" && (
                <button
                type="button"
                disabled={actionBusy || Number(post.spots_open) <= 0}
                onClick={handleMarkAgreed}
                className="rounded-lg border border-emerald-600/35 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-500/25 disabled:opacity-40"
                >
                Mark Agreed (-1 Spot)
                </button>
            )}

            {activeThread && activeThread.status === "accepted" && (
                <button
                type="button"
                disabled={actionBusy}
                onClick={handleRestoreSpot}
                className="rounded-lg border border-amber-600/40 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-500/25 disabled:opacity-40"
                >
                Undo Agreement (+1 Spot)
                </button>
            )}

            {canRestore && activeThread?.status !== "accepted" && (
                <button
                type="button"
                disabled={actionBusy}
                onClick={handleRestoreSpot}
                className="rounded-lg border border-emerald-600/40 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-500/25 disabled:opacity-50"
                >
                + Restore Spot
                </button>
            )}

            {activeThread && activeThread.status !== "declined" ? (
                <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleToggleThreadClosed("declined")}
                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:border-[#C6A0D4]"
                >
                Close Thread
                </button>
            ) : (
                activeThread && (
                <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleToggleThreadClosed("pending")}
                    className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:border-[#C6A0D4]"
                >
                    Re-open
                </button>
                )
            )}

            <button
                type="button"
                disabled={actionBusy}
                onClick={() => onRemovePost?.(post.id)}
                className="rounded-lg border border-red-600/40 bg-red-500/15 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-500/25 disabled:opacity-50"
            >
                Remove Request
            </button>
            </div>
        </div>
        )}

        {/* OP Applicant Switcher Tabs */}
        {isOp && threads.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border-subtle)] px-5 py-2.5">
            {threads.map((t) => {
            const selected = t.id === activeThread?.id;
            const showStatusPill = t.status !== "pending";
            return (
                <button
                key={t.id}
                type="button"
                onClick={() => setActiveThreadId(t.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                    ? "border-[#B55DD5] bg-[#B55DD5]/20 text-purple-900"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[#C6A0D4]"
                }`}
                >
                <span>{t.profile?.full_name || "Student"}</span>
                {showStatusPill && (
                    <span
                    className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        STATUS_BADGES[t.status] || STATUS_BADGES.pending
                    }`}
                    >
                    {STATUS_LABELS[t.status] || t.status}
                    </span>
                )}
                </button>
            );
            })}
        </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[11px] text-[var(--text-muted)]">
            Private 1-on-1 chat between poster and applicant. Feel free to share Telegram/WhatsApp handles to coordinate off-platform. Posts and chat logs are permanently deleted 24 hours after the event ends.
        </div>

        {loadingThreads || loadingMessages ? (
            <div className="space-y-2 pt-4">
            {[1, 2, 3].map((i) => (
                <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-[var(--bg-canvas)]"
                />
            ))}
            </div>
        ) : isOp && threads.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
            No students have messaged on this request yet.
            </div>
        ) : messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
            No messages yet. Say hi and introduce your skills!
            </div>
        ) : (
            messages.map((msg) => {
            const mine = msg.sender_id === currentUser?.id;
            return (
                <div
                key={msg.id}
                className={`flex flex-col ${
                    mine ? "items-end" : "items-start"
                }`}
                >
                <span className="mb-1 text-[10px] text-[var(--text-muted)]">
                    {mine ? "You" : msg.profile?.full_name || "Student"}
                </span>
                <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                    mine
                        ? "bg-[#B55DD5] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                    }`}
                >
                    {msg.body}
                </div>
                </div>
            );
            })
        )}
        <div ref={messagesEndRef} />
        </div>

        {errorMsg && (
        <p className="mx-5 mb-2 rounded-xl border border-red-600/30 bg-red-500/15 px-3.5 py-2 text-xs font-medium text-red-700">
            {errorMsg}
        </p>
        )}

        {/* Message Composer */}
        {activeThread && (
        <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-4"
        >
            <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={activeThread.status === "declined" || sending}
            placeholder={
                activeThread.status === "declined"
                ? "This thread is closed"
                : "Write a message or share your Telegram/WhatsApp..."
            }
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs focus:border-[#C6A0D4] focus:outline-none disabled:opacity-50"
            />
            <button
            type="submit"
            disabled={
                !draft.trim() || activeThread.status === "declined" || sending
            }
            className="rounded-xl bg-[#B55DD5] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
            >
            {sending ? "..." : "Send"}
            </button>
        </form>
        )}
    </aside>
    </div>
);
}