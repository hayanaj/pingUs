"use client";

import Link from "next/link";
import { isTeamEvent } from "@/services/eventsService";

export default function EventCard({ event }) {
const teamAllowed = isTeamEvent(event);

const formattedDate = event.event_date
    ? new Date(event.event_date).toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
    })
    : "Date TBA";

const formattedTime = event.event_date
    ? new Date(event.event_date).toLocaleTimeString("en-MY", {
        hour: "2-digit",
        minute: "2-digit",
    })
    : "";

return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition hover:-translate-y-1 hover:border-[#C6A0D4]/60">
    <div>
        {/* Poster / Banner placeholder or image */}
        <div className="relative mb-4 h-40 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#B55DD5]/25 via-[var(--bg-canvas)] to-[#E879F9]/15">
        {event.banner_url ? (
            <img
            src={event.banner_url}
            alt={event.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
        ) : (
            <div className="flex h-full flex-col justify-between p-4">
            <div className="flex items-center justify-between gap-2">
                <span className="w-fit rounded-full bg-[#0A0A0C]/75 px-3 py-1 text-[11px] font-semibold text-[#C6A0D4]">
                {event.category || "FCSIT Event"}
                </span>
                <span className="rounded-full bg-[#0A0A0C]/75 px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                {teamAllowed ? "Team" : "Individual"}
                </span>
            </div>
            <p className="text-xs font-medium text-[var(--text-muted)]">
                Universiti Malaya · FCSIT
            </p>
            </div>
        )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>
            {formattedDate}
            {formattedTime ? ` · ${formattedTime}` : ""}
        </span>
        <div className="flex items-center gap-1.5">
            {event.banner_url && (
            <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
                {teamAllowed ? "Team" : "Individual"}
            </span>
            )}
            {event.capacity && (
            <span className="rounded-full bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[#E879F9]">
                {event.capacity} seats
            </span>
            )}
        </div>
        </div>

        <h3 className="mt-2 line-clamp-2 text-lg font-bold transition group-hover:text-[#C6A0D4]">
        {event.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
        {event.description || "Join fellow FCSIT students for this campus event."}
        </p>
    </div>

    <div className="mt-5 border-t border-[var(--border-subtle)] pt-3.5">
        <p className="truncate text-xs text-[var(--text-muted)]">
        📍 {event.location || "FCSIT, Universiti Malaya"}
        </p>

        <div className="mt-3 flex items-center gap-2">
        <Link
            href={`/events/${event.id}`}
            className="flex-1 rounded-xl bg-[#B55DD5] py-2 text-center text-xs font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
        >
            View Details
        </Link>
        {teamAllowed && (
            <Link
            href={`/events/${event.id}?tab=teammates`}
            className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[#C6A0D4] hover:text-[#C6A0D4]"
            >
            Teammates
            </Link>
        )}
        </div>
    </div>
    </article>
);
}