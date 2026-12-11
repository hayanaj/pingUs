"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getFeaturedEvents } from "@/services/eventsService";
import EventCard from "@/components/events/EventCard";

export default function LandingPage() {
  const { user, role } = useAuth();
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  useEffect(() => {
    let active = true;

    const loadFeatured = async () => {
      try {
        const data = await getFeaturedEvents(3);
        if (active) setFeaturedEvents(data);
      } catch {
        if (active) setFeaturedEvents([]);
      } finally {
        if (active) setLoadingEvents(false);
      }
    };

    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-6xl space-y-20 px-4 py-12 sm:py-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 sm:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#B55DD5]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#E879F9]/15 blur-3xl" />

        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C6A0D4]/30 bg-[#B55DD5]/15 px-3.5 py-1 text-xs font-semibold text-[#C6A0D4]">
            Faculty of Computer Science &amp; Information Technology · UM
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Every FCSIT event, hackathon &amp; team in{" "}
            <span className="bg-gradient-to-r from-[#C6A0D4] via-[#B55DD5] to-[#E879F9] bg-clip-text text-transparent">
              one ping.
            </span>
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Stop digging through scattered WhatsApp forwards and Instagram stories. Discover upcoming
            workshops, register in seconds, find hackathon teammates, and share post-event reviews
            with your SiswaMail account.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/events"
              className="rounded-xl bg-[#B55DD5] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
              Explore Events
            </Link>

            {!user ? (
              <Link
                href="/auth"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-3 text-sm font-semibold transition hover:border-[#C6A0D4]"
              >
                Sign In with SiswaMail
              </Link>
            ) : role === "organiser" || role === "admin" ? (
              <Link
                href="/organiser"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-3 text-sm font-semibold transition hover:border-[#C6A0D4]"
              >
                Open Organiser Portal
              </Link>
            ) : (
              <Link
                href="/teammates"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-3 text-sm font-semibold transition hover:border-[#C6A0D4]"
              >
                Find Teammates
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Core Platform Pillars */}
      <section className="grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B55DD5]/20 text-lg text-[#E879F9]">
            01
          </div>
          <h2 className="mt-4 text-lg font-bold">Centralized FCSIT Discovery</h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Filter hackathons, coding workshops, tech talks, and club activities by category,
            schedule, and seat availability—no login needed just to browse.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B55DD5]/20 text-lg text-[#E879F9]">
            02
          </div>
          <h2 className="mt-4 text-lg font-bold">Built-In Teammate Finder</h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Missing a frontend dev, UI/UX designer, or pitcher for a competition? Post your role
            requirements directly on any event page or browse open squads.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B55DD5]/20 text-lg text-[#E879F9]">
            03
          </div>
          <h2 className="mt-4 text-lg font-bold">One-Click Booking &amp; Reviews</h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Track upcoming registrations, cancel plans anytime from your profile, and rate events
            after attending to help future FCSIT cohorts.
          </p>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A0D4]">
              Happening at FCSIT
            </span>
            <h2 className="mt-1 text-2xl font-bold">Upcoming Events</h2>
          </div>

          <Link
            href="/events"
            className="text-xs font-semibold text-[#C6A0D4] hover:text-[#E879F9] hover:underline"
          >
            View all events →
          </Link>
        </div>

        {loadingEvents && (
          <div className="grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        )}

        {!loadingEvents && featuredEvents.length === 0 && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              No published events yet. Check back soon or create one from the Organiser Portal!
            </p>
          </div>
        )}

        {!loadingEvents && featuredEvents.length > 0 && (
          <div className="grid gap-5 md:grid-cols-3">
            {featuredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}