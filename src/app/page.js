import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      {/* Hero Section */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 md:p-12">
        <span className="inline-block rounded-full bg-[#B55DD5]/20 px-3.5 py-1 text-xs font-semibold text-[#C6A0D4]">
          FCSIT · Universiti Malaya
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
          One hub for <span className="text-[#B55DD5]">pingUs</span> events &amp; teams
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[var(--text-muted)] md:text-base">
          Discover faculty events, register online, find teammates, and share post-event feedback.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/events"
            className="rounded-xl bg-[#B55DD5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
          >
            Browse Events
          </Link>
          <Link
            href="/teammates"
            className="rounded-xl border border-[var(--border-subtle)] px-5 py-2.5 text-sm font-medium hover:border-[#C6A0D4]"
          >
            Find Teammates
          </Link>
        </div>
      </section>

      {/* Quick Feature Cards */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-semibold text-[#C6A0D4]">Upcoming FCSIT Events</h2>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            Filter workshops, talks, and competitions, then reserve your spot in a few clicks.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-semibold text-[#C6A0D4]">Teammate Finder</h2>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            Match with fellow students by skills and event tracks before registration closes.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-semibold text-[#C6A0D4]">Reviews &amp; Organiser Hub</h2>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            Rate past events and let organisers manage listings and participant lists.
          </p>
        </div>
      </section>
    </main>
  );
}