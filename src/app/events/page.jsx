"use client";

import { useEffect, useState } from "react";
import { EVENT_CATEGORIES, getPublishedEvents } from "@/services/eventsService";
import EventCard from "@/components/events/EventCard";

export default function EventsDiscoveryPage() {
const [events, setEvents] = useState([]);
const [search, setSearch] = useState("");
const [category, setCategory] = useState("All");
const [loading, setLoading] = useState(true);
const [errorMsg, setErrorMsg] = useState("");

useEffect(() => {
    let active = true;

    const timer = setTimeout(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
        const data = await getPublishedEvents({ search, category });
        if (active) setEvents(data);
    } catch (err) {
        if (active) {
        setErrorMsg(err.message || "Failed to load events.");
        setEvents([]);
        }
    } finally {
        if (active) setLoading(false);
    }
    }, 200);

    return () => {
    active = false;
    clearTimeout(timer);
    };
}, [search, category]);

return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
    {/* Header */}
    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
            FCSIT Event Directory
        </span>
        <h1 className="mt-1 text-3xl font-bold">Discover Events</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
            Browse hackathons, workshops, talks, and student club activities at Universiti Malaya.
        </p>
        </div>

        {/* Search Input */}
        <div className="w-full md:w-80">
        <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, keyword, or venue..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
        />
        </div>
    </div>

    {/* Category Filter Pills */}
    <div className="flex flex-wrap gap-2">
        {EVENT_CATEGORIES.map((cat) => {
        const active = category === cat;
        return (
            <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                active
                ? "bg-[#B55DD5] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#C6A0D4]"
            }`}
            >
            {cat}
            </button>
        );
        })}
    </div>

    {errorMsg && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
        {errorMsg}
        </p>
    )}

    {/* Results Grid */}
    {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
            key={n}
            className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            />
        ))}
        </div>
    ) : events.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
        <h2 className="text-lg font-bold">No matching events found</h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
            Try clearing your search or switching back to &ldquo;All&rdquo; categories.
        </p>
        {(search || category !== "All") && (
            <button
            type="button"
            onClick={() => {
                setSearch("");
                setCategory("All");
            }}
            className="mt-4 rounded-xl bg-[#B55DD5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
            Reset Filters
            </button>
        )}
        </div>
    ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
            <EventCard key={event.id} event={event} />
        ))}
        </div>
    )}
    </main>
);
}