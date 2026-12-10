import Link from "next/link";

export default function Footer() {
return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-6 text-xs text-[var(--text-muted)]">
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
        <p>pingUs · FCSIT, Universiti Malaya</p>
        <div className="flex items-center gap-4">
        <Link href="/events" className="hover:text-[var(--text-primary)]">Events</Link>
        <Link href="/teammates" className="hover:text-[var(--text-primary)]">Teammates</Link>
        <Link href="/after-event" className="hover:text-[var(--text-primary)]">Reviews</Link>
        </div>
    </div>
    </footer>
);
}